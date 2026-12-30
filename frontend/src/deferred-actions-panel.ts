import { DialogFocus } from "./dialog-focus";
import { LitElement, css, html, nothing } from "lit";
import { customElement, property, state } from "lit/decorators.js";
import { createJob, listJobs, operateJob, runFor, runForOptions, subscribeJobs, updateJob, type ActionPair } from "./api";
import {
  assertSendable,
  fromYaml,
  hasSelection,
  presentError,
  toYaml,
  UserFacingError,
  type EditorList,
  type VisualTarget,
} from "./editor-model";
import { fallbackTarget, loadEditors, nativeEditor } from "./native-editors";
import {
  compareJobs,
  buildJobPreview,
  durationLabel,
  effectiveOverdueLabel,
  groupActiveJobs,
  historyOutcome,
  isHistoryStatus,
  localDate,
  matchesJobSearch,
  relativeTime,
  resolutionHints,
  snoozePresets,
} from "./format";
import { isoToLocalInput, localInputToIso } from "./timezone";
import type { DeferredJob, HomeAssistant, PushEvent, QueueSummary } from "./types";

type Tab = "Active" | "Paused" | "Failed" | "History" | "All";
type EditorMode = "visual" | "yaml";
type ScheduleMode = "delay" | "absolute";
type CreationKind = "later" | "run_for";
type QuickDialog = { job: DeferredJob; kind: "reschedule" | "extend" | "snooze" | "duplicate" };
const conflictLabels: Record<string, string> = {
  keep_all: "Keep both actions",
  replace_same_key: "Replace the existing action",
  cancel_same_key: "Cancel the existing action",
  reject_same_key: "Do not create this action",
};

@customElement("deferred-actions-panel")
export class DeferredActionsPanel extends LitElement {
  @property({ attribute: false }) hass!: HomeAssistant;
  @state() private jobs: DeferredJob[] = [];
  @state() private summary: QueueSummary = { pending: 0, paused: 0, failed: 0 };
  @state() private tab: Tab = "Active";
  @state() private selected?: DeferredJob;
  @state() private editor?: { job?: DeferredJob; mode: EditorMode };
  @state() private creationKind: CreationKind = "later";
  @state() private scheduleMode: ScheduleMode = "delay";
  @property({ type: Boolean }) narrow = false;
  @state() private nativeReady?: boolean;
  @state() private visualActions: EditorList = [];
  @state() private resolutionEntities: string[] = [];
  @state() private actionYaml = "";
  @state() private conditionMode: EditorMode = "visual";
  @state() private visualConditions: EditorList = [];
  @state() private conditionsYaml = "";
  @state() private conditionFailure: "skip" | "cancel" | "fail" = "skip";
  @state() private overduePolicy = "";
  @state() private overdueGraceMinutes = "";
  @state() private validUntil = "";
  @state() private editTime = "";
  @state() private runForTarget: VisualTarget = {};
  @state() private runForStart = "";
  @state() private runForEnd = "";
  @state() private runForPairs: ActionPair[] = [];
  @state() private checkingTarget = false;
  @state() private targetError?: string;
  private chosenPair?: { start: string; end: string };
  private targetRequest = 0;
  @state() private jobKey = "";
  @state() private previewDelay = 20;
  @state() private previewUnit = "minutes";
  @state() private confirmAction?: { operation: string; job: DeferredJob };
  @state() private errorDetails?: string;
  @state() private menuJobId?: string;
  @state() private quickDialog?: QuickDialog;
  @state() private error?: string;
  @state() private saving = false;
  @state() private queueError?: ReturnType<typeof presentError>;
  @state() private backgroundError?: ReturnType<typeof presentError>;
  private draftId = 0;
  // HA can remove a custom panel while reconnecting. Keep only a short-lived
  // in-memory snapshot in this tab, never write action data to browser storage.
  private static pendingDraft?: {
    owner: string;
    state: ReturnType<DeferredActionsPanel["captureDraft"]>;
    expires: number;
  };
  private static expiryTimer?: number;
  private draftOwner?: string;
  private draftFields: Record<string, string> = {};
  @state() private recoverable = false;
  private originalYaml?: { action: string; condition: string; imprecise: boolean };
  @state() private operations = new Set<string>();
  @state() private quarantined = 0;
  @state() private storageHealthy = true;
  @state() private defaultConflict?: string;
  private trackedConnection?: HomeAssistant["connection"];
  private refreshAgain = false;
  private retryPanel?: ReturnType<typeof setTimeout>;
  private waitingForSocket = false;
  private readonly onDisconnected = () => {
    // Subscription IDs belong to one socket. Never unsubscribe an old ID
    // on its replacement, where HA may have assigned it to another client.
    this.socketGeneration++;
    this.resetSession();
    this.waitingForSocket = true;
  };
  private readonly onReady = () => {
    if (!this.waitingForSocket) return;
    this.waitingForSocket = false;
    void this.prepareEditors();
    void this.initialize(this.connectionGeneration);
  };
  @state() private search = "";
  @state() private tagFilter = "";
  private unsubscribe?: () => void;
  private clock?: number;
  private editorTimer?: number;
  @state() private editorLoad?: AbortController;
  private panelSize?: ResizeObserver;
  private readonly dialogs = new DialogFocus();
  private connectionGeneration = 0;
  private socketGeneration = 0;
  private refreshing = false;
  private bufferedPush: PushEvent[] = [];
  private readonly dismissOutsideMenu = (event: Event) => {
    if (!this.menuJobId) return;
    const menu = this.shadowRoot?.querySelector(".menu")?.parentElement;
    if (!menu || !event.composedPath().includes(menu)) this.menuJobId = undefined;
  };

  connectedCallback(): void {
    super.connectedCallback();
    // A fixed overlay spans the viewport, including the area behind HA's
    // docked sidebar. Use the actual panel bounds in either text direction.
    this.panelSize = new ResizeObserver(() => {
      const { left, right } = this.getBoundingClientRect();
      this.style.setProperty("--panel-left", Math.max(0, left) + "px");
      this.style.setProperty(
        "--panel-right",
        Math.max(0, document.documentElement.clientWidth - right) + "px",
      );
    });
    this.panelSize.observe(this);
    document.addEventListener("click", this.dismissOutsideMenu, true);
    document.addEventListener("focusin", this.dismissOutsideMenu, true);
    this.clock = window.setInterval(() => this.requestUpdate(), 1000);
    if (this.hasUpdated) this.bindConnection();
  }

  disconnectedCallback(): void {
    this.rememberDraft();
    document.removeEventListener("click", this.dismissOutsideMenu, true);
    document.removeEventListener("focusin", this.dismissOutsideMenu, true);
    this.menuJobId = undefined;
    this.detachConnection();
    this.panelSize?.disconnect();
    if (this.clock) window.clearInterval(this.clock);
    this.clock = undefined;
    window.clearTimeout(this.editorTimer);
    super.disconnectedCallback();
  }

  protected firstUpdated(): void {
    this.bindConnection();
  }

  private async prepareEditors(): Promise<void> {
    if (this.nativeReady || this.editorLoad || !this.isConnected || this.waitingForSocket) return;
    const attempt = new AbortController();
    this.editorLoad = attempt;
    const ready = await loadEditors(this.hass, attempt.signal);
    if (attempt.signal.aborted || this.editorLoad !== attempt) return;
    this.editorLoad = undefined;
    // Enabling visual mode must never replace a YAML draft on a late retry.
    this.nativeReady = ready;
    if (!this.nativeReady && this.editor) {
      this.editor = { ...this.editor, mode: "yaml" };
      this.conditionMode = "yaml";
    }
  }

  protected willUpdate(): void {
    if (this.shadowRoot) this.dialogs.capture(this.shadowRoot);
  }

  private keyDown(event: KeyboardEvent): void {
    if (event.key === "Escape" && this.menuJobId && !this.hasDialog) {
      this.shadowRoot?.querySelector<HTMLButtonElement>('.menu-wrap button[aria-expanded="true"]')?.focus();
      this.menuJobId = undefined;
      event.stopPropagation();
      return;
    }
    this.dialogs.handleKey(event, () => {
      if (this.confirmAction) this.confirmAction = undefined;
      else if (this.quickDialog) this.quickDialog = undefined;
      else if (this.editor) this.editor = undefined;
      else this.selected = undefined;
      this.error = undefined;
      this.errorDetails = undefined;
    });
  }

  private get hasDialog(): boolean {
    return !!(this.editor || this.selected || this.quickDialog || this.confirmAction);
  }

  protected updated(changed: Map<PropertyKey, unknown>) {
    if (this.shadowRoot) this.dialogs.update(this.shadowRoot);
    if (changed.has("hass")) {
      if (this.draftOwner && this.hass?.user && this.owner !== this.draftOwner) {
        this.editor = undefined;
        this.draftOwner = undefined;
        this.draftId++;
      }
      if (this.trackedConnection !== this.hass?.connection) this.bindConnection();
    }
    if (!["editor", "creationKind", "conditionMode", "nativeReady"].some((key) => changed.has(key))) return;
    window.clearTimeout(this.editorTimer);
    if (!this.editor || !this.nativeReady) return;
    // ha-selector loads its children lazily. If a future HA version drops
    // one of these elements, never leave the user with an empty field.
    this.editorTimer = window.setTimeout(() => {
      if (!this.editor || !this.isConnected) return;
      const fields = this.renderRoot.querySelectorAll<HTMLElement & { name: string }>("ha-selector");
      if (Array.from(fields).some((field) => !customElements.get("ha-selector-" + field.name))) {
        if (this.editor.mode === "visual") this.switchActionMode();
        if (this.conditionMode === "visual") this.switchConditionMode();
        this.nativeReady = false;
      }
    }, 10000);
  }

  private resetSession(): void {
    this.editorLoad?.abort();
    this.editorLoad = undefined;
    this.connectionGeneration += 1;
    clearTimeout(this.retryPanel);
    this.retryPanel = undefined;
    this.waitingForSocket = false;
    this.unsubscribe = undefined;
    this.refreshing = false;
    this.refreshAgain = false;
    this.bufferedPush = [];
  }

  private detachConnection(): void {
    this.trackedConnection?.removeEventListener?.("ready", this.onReady);
    this.trackedConnection?.removeEventListener?.("disconnected", this.onDisconnected);
    this.trackedConnection = undefined;
    if (this.unsubscribe) void Promise.resolve(this.unsubscribe()).catch(() => undefined);
    this.resetSession();
  }

  private bindConnection(): void {
    this.detachConnection();
    if (!this.isConnected || !this.hass?.connection) return;
    this.trackedConnection = this.hass.connection;
    this.trackedConnection.addEventListener?.("ready", this.onReady);
    this.trackedConnection.addEventListener?.("disconnected", this.onDisconnected);
    this.waitingForSocket = this.trackedConnection.connected === false;
    if (!this.waitingForSocket) {
      void this.prepareEditors();
      void this.initialize(this.connectionGeneration);
    }
  }

  private retrySetup(generation: number, attempt: number, next: () => void): boolean {
    // Limit setup retries to about two minutes on this socket.
    if (attempt >= 28) return false;
    this.retryPanel = setTimeout(() => {
      if (generation === this.connectionGeneration) next();
    }, Math.min(250 * 2 ** attempt, 5000));
    return true;
  }

  private isStarting(error: unknown): boolean {
    const code = (error as { code?: string } | null)?.code;
    return code === "not_loaded" || code === "unknown_command";
  }

  private async initialize(generation: number, attempt = 0): Promise<void> {
    this.refreshing = true;
    const connection = this.hass.connection;
    const socket = this.socketGeneration;
    const retry = () => this.retrySetup(generation, attempt, () => void this.initialize(generation, attempt + 1));
    try {
      // HA can reconnect a mounted panel while bootstrapping integrations.
      // get_panels is a core command. Our entry publishes its panel only
      // after registering the custom commands on this instance.
      const panels = await this.hass.callWS<Record<string, unknown>>({ type: "get_panels" });
      if (generation !== this.connectionGeneration) return;
      if (!panels["deferred-actions"]) {
        if (retry()) return;
        throw new UserFacingError("Deferred Actions is unavailable. Check integration setup.");
      }
      const unsubscribe = await subscribeJobs(this.hass, (event) => {
        if (generation === this.connectionGeneration) this.handlePush(event);
      });
      if (generation !== this.connectionGeneration) {
        // Detaching a live panel needs cleanup. After a disconnect, the same
        // connection object may already be using this ID on its new socket.
        if (socket === this.socketGeneration && connection.connected !== false) await unsubscribe();
        return;
      }
      this.unsubscribe = unsubscribe;
    } catch (error) {
      if (generation === this.connectionGeneration) {
        // The entry can briefly unload after get_panels and before subscribe.
        if (this.isStarting(error) && retry()) return;
        this.refreshing = false;
        this.queueError = presentError(error, "load");
      }
      return;
    }
    this.refreshing = false;
    await this.refresh();
  }

  private async refresh(attempt = 0): Promise<void> {
    if (this.waitingForSocket) return;
    if (this.refreshing) {
      this.refreshAgain = true;
      return;
    }
    clearTimeout(this.retryPanel);
    this.refreshing = true;
    const generation = this.connectionGeneration;
    try {
      const result = await listJobs(this.hass);
      if (generation !== this.connectionGeneration) return;
      this.queueError = undefined;
      this.jobs = result.jobs;
      this.quarantined = result.quarantined ?? 0;
      this.storageHealthy = result.storage_healthy ?? true;
      this.defaultConflict = result.default_conflict_mode;
      this.checkForDraft();
      if (this.selected) this.selected = result.jobs.find((job) => job.id === this.selected?.id);
      this.recalculate();
    } catch (error) {
      if (generation !== this.connectionGeneration) return;
      // The subscription survives entry reloads. Retry only the read so an
      // unavailable list page never causes duplicate live subscriptions.
      if (this.isStarting(error) &&
          this.retrySetup(generation, attempt, () => void this.refresh(attempt + 1))) return;
      this.queueError = presentError(error, "load");
    } finally {
      if (generation === this.connectionGeneration) {
        this.refreshing = false;
        const buffered = this.bufferedPush.splice(0);
        const again = this.refreshAgain || buffered.some((event) => event.event === "history_cleaned");
        this.refreshAgain = false;
        for (const event of buffered) if (event.event !== "history_cleaned") this.applyPush(event);
        if (again) void this.refresh();
      }
    }
  }

  private handlePush(event: PushEvent): void {
    if (event.event === "queue_reloaded") {
      this.bufferedPush = [];
      void this.refresh();
      return;
    }
    if (this.refreshing) {
      this.bufferedPush.push(event);
      return;
    }
    this.applyPush(event);
  }

  private applyPush(event: PushEvent): void {
    if (event.event === "history_cleaned") {
      void this.refresh();
      return;
    }
    if (event.event === "storage_health" && event.storage_healthy !== undefined) {
      this.storageHealthy = event.storage_healthy;
      return;
    }
    if (event.event === "queue_summary" && event.summary) {
      this.summary = event.summary;
      return;
    }
    if (event.event === "job_deleted" && event.job_id) {
      this.jobs = this.jobs.filter((job) => job.id !== event.job_id);
      if (this.selected?.id === event.job_id) this.selected = undefined;
    } else if (event.job) {
      const index = this.jobs.findIndex((job) => job.id === event.job?.id);
      if (index >= 0 && this.jobs[index]!.revision > event.job.revision) return;
      this.jobs =
        index < 0
          ? [...this.jobs, event.job]
          : this.jobs.map((job) => (job.id === event.job?.id ? event.job! : job));
      if (this.selected?.id === event.job.id) this.selected = event.job;
    }
    this.recalculate();
  }

  private recalculate(): void {
    if (this.tagFilter && !this.jobs.some((job) => job.tags.includes(this.tagFilter))) {
      this.tagFilter = "";
    }
    const pending = this.jobs
      .filter((job) => job.status === "pending")
      .sort(compareJobs);
    this.summary = {
      pending: pending.length,
      paused: this.jobs.filter((job) => job.status === "paused").length,
      failed: this.jobs.filter((job) => job.status === "failed").length,
      next_job_name: pending[0]?.name,
      next_execution_local: pending[0]?.execute_at_local,
    };
  }

  private visibleJobs(): DeferredJob[] {
    return this.jobs
      .filter(
        (job) =>
          this.tab === "All" ||
          (this.tab === "Active" && ["pending", "executing"].includes(job.status)) ||
          (this.tab === "Paused" && job.status === "paused") ||
          (this.tab === "Failed" && job.status === "failed") ||
          (this.tab === "History" && isHistoryStatus(job.status)),
      )
      .filter((job) => matchesJobSearch(job, this.search))
      .filter((job) => !this.tagFilter || job.tags.includes(this.tagFilter))
      .sort(compareJobs);
  }

  private get timeZone(): string {
    return this.hass?.config?.time_zone ?? "UTC";
  }

  private async operate(
    operation: string,
    job: DeferredJob,
    data: Record<string, unknown> = {},
  ): Promise<void> {
    this.menuJobId = undefined;
    if (["cancel", "delete", "execute_now", "stop"].includes(operation)) {
      this.error = undefined;
      this.errorDetails = undefined;
      this.confirmAction = { operation, job };
      return;
    }
    await this.performOperation(operation, job, data);
  }

  private async performOperation(
    operation: string,
    job: DeferredJob,
    data: Record<string, unknown> = {},
  ): Promise<void> {
    const dialog = this.quickDialog;
    const key = operation + "/" + job.id;
    if (this.operations.has(key)) return;
    this.operations = new Set(this.operations).add(key);
    this.error = undefined;
    this.errorDetails = undefined;
    try {
      await operateJob(this.hass, operation, job.id, { ...data, expected_revision: job.revision });
      if (operation === "delete" && this.selected?.id === job.id) this.selected = undefined;
    } catch (error) {
      if (this.editor || this.confirmAction || dialog !== this.quickDialog ||
          (this.selected && this.selected.id !== job.id)) {
        this.backgroundError = presentError(error);
      } else {
        this.setError(error);
      }
    } finally {
      const active = new Set(this.operations);
      active.delete(key);
      this.operations = active;
    }
  }

  private setError(error: unknown): void {
    const presented = presentError(error);
    this.error = presented.message;
    this.errorDetails = presented.details;
  }

  private get owner(): string | undefined {
    return this.hass?.user?.is_admin ? this.hass.user.id : undefined;
  }

  private captureDraft(form: HTMLFormElement) {
    const values = new FormData(form);
    const fields: Record<string, string> = {};
    for (const key of ["name", "description", "tags", "date", "time", "conflict_mode"]) {
      if (values.has(key)) fields[key] = String(values.get(key));
    }
    return structuredClone({
      editor: this.editor!,
      draftFields: fields,
      creationKind: this.creationKind,
      scheduleMode: this.scheduleMode,
      visualActions: this.visualActions,
      actionYaml: this.editor?.mode === "visual" ? toYaml(this.visualActions) : this.actionYaml,
      conditionMode: this.conditionMode,
      visualConditions: this.visualConditions,
      conditionsYaml: this.conditionMode === "visual" ? toYaml(this.visualConditions) : this.conditionsYaml,
      resolutionEntities: this.resolutionEntities,
      conditionFailure: this.conditionFailure,
      overduePolicy: this.overduePolicy,
      overdueGraceMinutes: this.overdueGraceMinutes,
      validUntil: this.validUntil,
      editTime: this.editTime,
      jobKey: this.jobKey,
      previewDelay: this.previewDelay,
      previewUnit: this.previewUnit,
      runForTarget: this.runForTarget,
      chosenPair: this.chosenPair,
    });
  }

  private rememberDraft(): void {
    const form = this.shadowRoot?.querySelector<HTMLFormElement>("form.editor-dialog");
    // A disconnected request may already have taken effect. Never offer to
    // repeat an in-flight save or run_for start as a fresh draft.
    if (!this.draftOwner || !this.editor || !form || this.saving) return;
    DeferredActionsPanel.pendingDraft = {
      owner: this.draftOwner,
      state: this.captureDraft(form),
      expires: Date.now() + 30 * 60_000,
    };
    window.clearTimeout(DeferredActionsPanel.expiryTimer);
    DeferredActionsPanel.expiryTimer = window.setTimeout(() => {
      DeferredActionsPanel.pendingDraft = undefined;
    }, 30 * 60_000);
  }

  private checkForDraft(): void {
    const draft = DeferredActionsPanel.pendingDraft;
    if (!draft) return;
    if (draft.expires <= Date.now() || draft.owner !== this.owner || this.editor) {
      this.discardDraft();
      return;
    }
    this.recoverable = true;
  }

  private discardDraft(): void {
    window.clearTimeout(DeferredActionsPanel.expiryTimer);
    DeferredActionsPanel.pendingDraft = undefined;
    this.recoverable = false;
  }

  private restoreDraft(): void {
    const draft = DeferredActionsPanel.pendingDraft;
    this.discardDraft();
    if (!draft || draft.owner !== this.owner || draft.expires <= Date.now()) return;
    // Keep the original job revision and precision checks. Never rebase a
    // stale edit onto a newer job just because a socket reconnected.
    this.openEditor(draft.state.editor.job);
    Object.assign(this, draft.state);
    if (this.nativeReady === false) {
      this.editor = { ...draft.state.editor, mode: "yaml" };
      this.conditionMode = "yaml";
    }
    if (hasSelection(this.runForTarget)) void this.selectRunForTarget(this.runForTarget);
  }

  private openEditor(job?: DeferredJob): void {
    void this.prepareEditors();
    this.draftOwner = this.owner;
    this.draftFields = {};
    this.draftId++;
    this.saving = false;
    const sequence = job?.sequence ?? [];
    this.visualActions = structuredClone(sequence);
    this.actionYaml = toYaml(sequence);
    this.visualConditions = structuredClone(job?.conditions ?? []);
    this.conditionMode = this.nativeReady === false ? "yaml" : "visual";
    this.conditionsYaml = job?.conditions.length ? toYaml(job.conditions) : "";
    this.originalYaml = undefined;
    if (job) {
      this.originalYaml = { action: this.actionYaml, condition: this.conditionsYaml, imprecise: false };
      try {
        assertSendable([job.sequence, job.conditions]);
      } catch {
        this.originalYaml.imprecise = true;
      }
    }
    this.runForTarget = {};
    this.targetRequest++;
    this.checkingTarget = false;
    this.targetError = undefined;
    this.chosenPair = undefined;
    this.runForPairs = [];
    this.runForStart = this.runForEnd = "";
    this.resolutionEntities = [...resolutionHints(job)];
    this.conditionFailure = job?.condition_failure ?? "skip";
    this.overduePolicy = job?.overdue_policy ?? "";
    this.overdueGraceMinutes = job?.overdue_grace ? String(job.effective_overdue_grace_minutes) : "";
    this.validUntil = job?.valid_until ? isoToLocalInput(job.valid_until, this.timeZone) : "";
    this.editTime = job ? isoToLocalInput(job.execute_at, this.timeZone) : "";
    this.scheduleMode = job ? "absolute" : "delay";
    this.creationKind = "later";
    this.jobKey = job?.job_key ?? "";
    this.previewDelay = 20;
    this.previewUnit = "minutes";
    this.editor = { job, mode: this.nativeReady === false ? "yaml" : "visual" };
    this.menuJobId = undefined;
    this.error = undefined;
    this.errorDetails = undefined;
  }

  private openRunFor(): void {
    this.openEditor();
    this.creationKind = "run_for";
  }

  private primaryOperation(job: DeferredJob): { label: string; icon: string; operation: string } | undefined {
    if (job.status === "executing") return { label: "Stop", icon: "mdi:stop", operation: "stop" };
    if (job.status === "pending") return { label: "Pause", icon: "mdi:pause", operation: "pause" };
    if (job.status === "paused") return { label: "Resume", icon: "mdi:play", operation: "resume" };
    if (["failed", "missed"].includes(job.status))
      return { label: "Run now", icon: "mdi:play", operation: "execute_now" };
    if (["completed", "cancelled", "skipped", "expired"].includes(job.status))
      return { label: "Schedule again", icon: "mdi:calendar-plus", operation: "duplicate" };
    return undefined;
  }

  private renderMenu(job: DeferredJob) {
    if (this.menuJobId !== job.id) return nothing;
    return html`<div class="menu" @click=${(event: Event) => event.stopPropagation()}>
      <button
        @click=${() => {
          this.selected = job;
          this.menuJobId = undefined;
        }}
      >
        <ha-icon icon="mdi:information-outline"></ha-icon>View details
      </button>
      ${["pending", "paused"].includes(job.status)
        ? html` <button @click=${() => this.openEditor(job)}>
              <ha-icon icon="mdi:pencil-outline"></ha-icon>Edit
            </button>
            <button
              @click=${() => {
                this.showQuickDialog(job, "reschedule");
              }}
            >
              <ha-icon icon="mdi:calendar-clock"></ha-icon>Reschedule
            </button>
            ${job.status === "pending"
              ? html`<button
                  @click=${() => {
                    this.showQuickDialog(job, "snooze");
                  }}
                >
                  <ha-icon icon="mdi:timer-plus-outline"></ha-icon>Snooze
                </button>`
              : html`<button
                  @click=${() => {
                    this.showQuickDialog(job, "extend");
                  }}
                >
                  <ha-icon icon="mdi:timer-plus-outline"></ha-icon>Extend
                </button>`}`
        : nothing}
      ${["pending", "paused", "failed", "missed"].includes(job.status)
        ? html`<button @click=${() => this.operate("execute_now", job)}>
            <ha-icon icon="mdi:play"></ha-icon>Run now
          </button>`
        : nothing}
      <button
        @click=${() => {
          this.showQuickDialog(job, "duplicate");
        }}
      >
        <ha-icon icon=${isHistoryStatus(job.status) ? "mdi:calendar-plus" : "mdi:content-copy"}></ha-icon
        >${isHistoryStatus(job.status) ? "Schedule again" : "Duplicate"}
      </button>
      ${["pending", "paused"].includes(job.status)
        ? html`<button class="warning" @click=${() => this.operate("cancel", job)}>
            <ha-icon icon="mdi:cancel"></ha-icon>Cancel
          </button>`
        : nothing}
      ${job.status !== "executing"
        ? html`<button class="danger" @click=${() => this.operate("delete", job)}>
            <ha-icon icon="mdi:delete-outline"></ha-icon>Delete
          </button>`
        : nothing}
    </div>`;
  }

  private renderTime(job: DeferredJob) {
    if (job.status === "pending")
      return html`${localDate(job.execute_at, this.timeZone)} · ${relativeTime(job.execute_at)}`;
    if (isHistoryStatus(job.status)) {
      const timestamp = job.completed_at || job.modified_at;
      return html`${job.completed_at ? "Finished" : "Last updated"} ${localDate(timestamp, this.timeZone)}`;
    }
    return html`Scheduled for ${localDate(job.execute_at, this.timeZone)}`;
  }

  private renderJob(job: DeferredJob) {
    const primary = this.primaryOperation(job);
    return html`<article
      class="job"
      @click=${() => {
        this.selected = job;
      }}
    >
      <div class="job-icon">
        <ha-icon icon=${job.status === "failed" ? "mdi:alert-circle-outline" : "mdi:clock-outline"}></ha-icon>
      </div>
      <div class="job-body">
        <div class="job-head">
          <h3><button class="job-title" aria-label=${`View details for ${job.name}`}>${job.name}</button></h3>
          ${job.status !== "pending"
            ? html`<span class="status ${job.status}">${job.status}</span>`
            : nothing}
        </div>
        <div class="time">${this.renderTime(job)}</div>
        ${job.needs_review && ["pending", "paused"].includes(job.status)
          ? html`<p class="review">Review the actions and save to confirm who should run them.</p>`
          : nothing}
        ${job.waiting_for_targets ? html`<p>Waiting for targets to become available</p>` : nothing}
        <p>${this.jobActionLabel(job)}</p>
        ${isHistoryStatus(job.status) || job.status === "failed"
          ? html`<p class="compact outcome">${historyOutcome(job)}</p>`
          : job.terminal_reason
            ? html`<p class="compact">${job.terminal_reason}</p>`
            : nothing}
        ${job.last_error ? html`<div class="error compact">${job.last_error}</div>` : nothing}
      </div>
      <div class="row-actions" @click=${(event: Event) => event.stopPropagation()}>
        ${primary
          ? html`<button
              class="quiet"
              ?disabled=${this.operations.has(primary.operation + "/" + job.id)}
              @click=${() =>
                primary.operation === "duplicate"
                  ? this.showQuickDialog(job, "duplicate")
                  : this.operate(primary.operation, job)}
            >
              <ha-icon icon=${primary.icon}></ha-icon>${primary.label}
            </button>`
          : nothing}
        <div class="menu-wrap">
          <button
            class="icon"
            title="More actions"
            aria-label=${`More actions for ${job.name}`}
            aria-expanded=${String(this.menuJobId === job.id)}
            @click=${() => {
              this.menuJobId = this.menuJobId === job.id ? undefined : job.id;
            }}
          >
            <ha-icon icon="mdi:dots-vertical"></ha-icon></button
          >${this.renderMenu(job)}
        </div>
      </div>
    </article>`;
  }

  private renderDetails(job: DeferredJob) {
    return html`<div
      class="overlay"
      @click=${() => {
        this.selected = undefined;
      }}
    >
      <section
        class="dialog wide"
        role="dialog"
        aria-modal="true"
        aria-labelledby="job-details"
        tabindex="-1"
        @click=${(e: Event) => e.stopPropagation()}
      >
        <header>
          <div>
            <h2 id="job-details">${job.name}</h2>
            <span class="status ${job.status}">${job.status}</span>
          </div>
          <button
            class="icon"
            title="Close"
            aria-label="Close"
            @click=${() => {
              this.selected = undefined;
            }}
          >
            <ha-icon icon="mdi:close"></ha-icon>
          </button>
        </header>
        <section class="detail-summary">
          <div>
            <span>Scheduled</span><strong>${localDate(job.execute_at, this.timeZone)}</strong
            ><small
              >${job.status === "pending"
                ? relativeTime(job.execute_at)
                : isHistoryStatus(job.status)
                  ? this.renderTime(job)
                  : ""}</small
            >
          </div>
          <div>
            <span>Outcome / action</span
            ><strong
              >${isHistoryStatus(job.status) || job.status === "failed"
                ? historyOutcome(job)
                : this.jobActionLabel(job)}</strong
            >
          </div>
        </section>
        ${!this.editor && !this.quickDialog && !this.confirmAction ? this.renderError() : nothing}
        <section class="preview">
          <ha-icon icon="mdi:eye-outline"></ha-icon>
          <div>
            <strong>What will happen</strong
            ><span
              >${buildJobPreview({
                sequence: job.sequence,
                when: `At ${localDate(job.execute_at, this.timeZone)}`,
                hasConditions: job.has_conditions,
                conditionFailure: job.condition_failure,
                overdue: effectiveOverdueLabel(job),
                validUntil: job.valid_until ? localDate(job.valid_until, this.timeZone) : undefined,
              })}</span
            >
          </div>
        </section>
        ${job.description ? html`<p>${job.description}</p>` : nothing}
        <div class="detail-actions">
          ${job.status === "executing"
            ? html`<button @click=${() => this.operate("stop", job)}>Stop</button>`
            : nothing}
          ${["pending", "paused"].includes(job.status)
            ? html`<button class="primary" @click=${() => this.openEditor(job)}>Edit action</button
                ><button
                  @click=${() => {
                    this.showQuickDialog(job, "reschedule");
                  }}
                >
                  Change time
                </button>`
            : nothing}
        </div>
        ${job.status === "pending"
          ? html`<div class="snooze">
              <span>Snooze</span>
              <div class="chips">
                ${snoozePresets.map(
                  (minutes) =>
                    html`<button @click=${() => this.operate("snooze", job, { duration: { minutes } })}>
                      +${minutes < 60 ? `${minutes} min` : "1 hour"}
                    </button>`,
                )}
              </div>
              <button
                class="link"
                @click=${() => {
                  this.showQuickDialog(job, "snooze");
                }}
              >
                Custom
              </button>
            </div>`
          : nothing}
        <details>
          <summary>Additional information</summary>
          <dl>
            ${Object.entries({
              "Job ID": job.id,
              Status: job.status,
              "Scheduled UTC": job.execute_at,
              "Don’t run after": job.valid_until
                ? `${localDate(job.valid_until, this.timeZone)} (${job.valid_until})`
                : "—",
              Conditions: job.has_conditions
                ? `Yes — ${job.condition_failure === "skip" ? "skip this run" : job.condition_failure === "cancel" ? "cancel the action" : "mark as failed"} if not met`
                : "None",
              "Overdue behavior": effectiveOverdueLabel(job),
              Created: job.created_at,
              Modified: job.modified_at,
              Completed: job.completed_at || "—",
              Source: job.source,
              "Job key": job.job_key || "—",
              Tags: job.tags.join(", ") || "—",
              "Resolved targets": job.target_entities.join(", ") || "—",
              "Resolution hints": resolutionHints(job).join(", ") || "—",
              Revision: String(job.revision),
              "Terminal reason": job.terminal_reason || "—",
              "Last error": job.last_error || "—",
            }).map(
              ([label, value]) =>
                html`<dt>${label}</dt>
                  <dd>${value}</dd>`,
            )}
          </dl>
        </details>
        <details>
          <summary>Action sequence YAML</summary>
          <pre>${toYaml(job.sequence)}</pre>
        </details>
        ${job.has_conditions
          ? html`<details>
              <summary>Execution conditions YAML</summary>
              <pre>${toYaml(job.conditions)}</pre>
            </details>`
          : nothing}
        <details>
          <summary>Attribution and diagnostics</summary>
          <pre>${JSON.stringify(job.attribution, null, 2)}</pre>
          ${Object.keys(job.linkage).length
            ? html`<pre>${JSON.stringify(job.linkage, null, 2)}</pre>`
            : nothing}
        </details>
      </section>
    </div>`;
  }

  private editorConditionCount(): number | undefined {
    if (this.conditionMode === "visual") return this.visualConditions.length;
    return this.previewYamlList(this.conditionsYaml, true)?.length;
  }

  private editorActionStatus(): string {
    if (this.editor?.mode !== "visual") return "YAML";
    const count = this.visualActions.length;
    return `${count} ${count === 1 ? "action" : "actions"}`;
  }

  private editorScheduleStatus(): string {
    if (this.scheduleMode === "absolute") return "Date & time";
    return `In ${durationLabel(this.previewDelay, this.previewUnit)}`;
  }

  private renderEditor() {
    const job = this.editor?.job;
    const runForEditor = !job && this.creationKind === "run_for";
    return html`<div class="overlay">
      <form
        class="dialog editor-dialog"
        role="dialog"
        aria-modal="true"
        aria-labelledby="editor-heading"
        tabindex="-1"
        @submit=${(event: SubmitEvent) => this.saveEditor(event)}
      >
        <header class="editor-header">
          <h2 id="editor-heading">
            ${job
              ? "Edit deferred action"
              : runForEditor
                ? "Run something for a while"
                : "Do something later"}
          </h2>
          <button
            type="button"
            class="icon"
            title="Close"
            aria-label="Close"
            @click=${() => {
              this.editor = undefined;
            }}
          >
            <ha-icon icon="mdi:close"></ha-icon></button
          >${this.renderError()}
        </header>
        <div class="editor-body" ?inert=${this.saving}>
          ${this.originalYaml?.imprecise
            ? html`<p role="status">Some large numbers may appear rounded in this browser.
                Unchanged actions and conditions keep their exact stored values.
                Use an HA action to edit these numbers.</p>`
            : nothing}
          ${this.nativeReady === false
            ? html`<p role="status">
                Home Assistant’s editors are unavailable. Use YAML or select targets below.
                <button type="button" class="link" ?disabled=${!!this.editorLoad || this.waitingForSocket}
                  @click=${() => this.prepareEditors()}>
                  ${this.editorLoad ? "Loading editors…" : "Retry visual editor"}
                </button>
              </p>`
            : nothing}
          ${!job
            ? html`<div class="segmented creation-kind">
                <button
                  type="button"
                  class=${this.creationKind === "later" ? "active" : ""}
                  @click=${() => {
                    this.creationKind = "later";
                  }}
                >
                  Do something later</button
                ><button
                  type="button"
                  class=${runForEditor ? "active" : ""}
                  @click=${() => {
                    this.creationKind = "run_for";
                  }}
                >
                  Run something for a while
                </button>
              </div>`
            : nothing}
          <label class="editor-name"
            >Name<input name="name" required .value=${this.draftFields.name ?? job?.name ?? ""} placeholder="Turn off office heater"
          /></label>
          ${runForEditor
            ? this.renderRunForFields()
            : html`
                ${this.renderScheduleFields()}
                <section class="editor-section action-editor">
                  <div class="section-head">
                    <div>
                      <h3>Actions</h3>
                      <small>What should Home Assistant do?</small>
                    </div>
                    <div class="section-tools">
                      <span class="section-status">${this.editorActionStatus()}</span
                      ><button
                        type="button"
                        class="link editor-mode-toggle"
                        ?disabled=${!this.nativeReady}
                        @click=${() => this.switchActionMode()}
                      >
                        ${this.editor?.mode === "visual" ? "Edit in YAML" : "Use visual editor"}
                      </button>
                    </div>
                  </div>
                  ${this.editor?.mode === "visual"
                    ? this.nativeReady
                      ? nativeEditor(
                          this.hass,
                          "action",
                          this.visualActions,
                          (value) => {
                            if (!value || Array.isArray(value)) this.visualActions = value ?? [];
                          },
                          this.narrow,
                        )
                      : html`<p role="status">Loading Home Assistant editors…</p>`
                    : html`<label
                        >Action sequence YAML<textarea
                          class="yaml"
                          name="yaml"
                          .value=${this.actionYaml}
                          @input=${(event: InputEvent) => {
                            this.actionYaml = (event.currentTarget as HTMLTextAreaElement).value;
                          }}
                        ></textarea
                        ><small
                          >Enter a single action or a list of actions. Unknown fields are kept when switching
                          views.</small
                        ></label
                      >`}
                  ${this.nativeReady === false ? this.renderFallbackTargets() : nothing}
                </section>
                ${this.renderNormalOptions(job)}
              `}
          <details class="editor-disclosure advanced developer-options">
            <summary>
              <span class="disclosure-copy"
                ><strong>Developer and automation options</strong
                ><small>Job key, tags, and resolution hints</small></span
              ><span class="disclosure-meta"
                ><span class="section-status">Advanced</span><ha-icon icon="mdi:chevron-down"></ha-icon
              ></span>
            </summary>
            <div class="disclosure-body">
              <label
                >Job key<input
                  name="job_key"
                  .value=${this.jobKey}
                  @input=${(event: InputEvent) => {
                    this.jobKey = (event.currentTarget as HTMLInputElement).value;
                  }}
                /><small>Optional stable identifier for automations.</small></label
              >
              ${!job && this.jobKey.trim()
                ? html`<label
                    >When another action has this job key<select name="conflict_mode">
                      <option value="">Integration default${this.defaultConflict && conflictLabels[this.defaultConflict]
                        ? ` · ${conflictLabels[this.defaultConflict]}` : ""}</option>
                      ${Object.entries(conflictLabels).map(([key, label]) => html`<option value=${key}
                        .selected=${key === this.draftFields.conflict_mode}>${label}</option>`)}
                    </select></label
                  >`
                : nothing}
              <label
                >Tags<input
                  name="tags"
                  .value=${this.draftFields.tags ?? job?.tags.join(", ") ?? ""}
                  placeholder="heating, office"
                /><small>Separate tags with commas.</small></label
              >
              ${!runForEditor
                ? html`<div class="hints">
                    Resolution entity hints
                    ${this.nativeReady
                      ? nativeEditor(
                          this.hass,
                          "entity",
                          this.resolutionEntities,
                          (value) => {
                            this.resolutionEntities = value ?? [];
                          },
                          this.narrow,
                        )
                      : html`<input
                          aria-label="Resolution entity hints"
                          .value=${this.resolutionEntities.join(", ")}
                          @change=${(event: Event) => {
                            this.resolutionEntities = (event.currentTarget as HTMLInputElement).value
                              .split(",")
                              .map((value) => value.trim())
                              .filter(Boolean);
                          }}
                        />`}
                    <small>Use these to find a job without changing its targets.</small>
                  </div>`
                : nothing}
            </div>
          </details>
        </div>
        <footer class="editor-footer">
          <div class="editor-footer-preview">
            <ha-icon icon="mdi:eye-outline"></ha-icon>
            <div><strong>Summary</strong><span>${this.editorPreview(job)}</span></div>
          </div>
          <div class="footer-actions">
            <button
              type="button"
              @click=${() => {
                this.editor = undefined;
              }}
            >
              ${this.saving ? "Close" : "Cancel"}</button
            ><button class="primary" ?disabled=${this.saving || (runForEditor && this.checkingTarget)}>
              ${this.saving ? "Saving…" : job ? "Save" : "Create"}
            </button>
          </div>
        </footer>
      </form>
    </div>`;
  }

  private readSchedule(form: FormData): Record<string, unknown> {
    if (this.scheduleMode === "absolute") {
      const local = `${String(form.get("date"))}T${String(form.get("time"))}`;
      return { execute_at: this.localWallTimeToIso(local) };
    }
    const value = Number(form.get("delay_value"));
    if (!Number.isFinite(value) || value <= 0)
      throw new UserFacingError("Delay must be greater than zero");
    return { delay: { [String(form.get("delay_unit"))]: value } };
  }

  private renderScheduleFields() {
    if (this.editor?.job)
      return html`<section class="editor-section schedule-editor">
        <label
          >Scheduled time (${this.timeZone})<input
            name="execute_at"
            type="datetime-local"
            required
            .value=${this.editTime}
            @input=${(event: Event) => {
              this.editTime = (event.currentTarget as HTMLInputElement).value;
            }}
        /></label>
      </section>`;
    return html`<section class="editor-section schedule-editor">
      <div class="section-head">
        <div>
          <h3>When</h3>
          <small>Times use Home Assistant’s time zone (${this.timeZone}).</small>
        </div>
        <span class="section-status">${this.editorScheduleStatus()}</span>
      </div>
      <div class="segmented">
        <button
          type="button"
          class=${this.scheduleMode === "delay" ? "active" : ""}
          @click=${() => {
            this.scheduleMode = "delay";
          }}
        >
          After a delay</button
        ><button
          type="button"
          class=${this.scheduleMode === "absolute" ? "active" : ""}
          @click=${() => {
            this.scheduleMode = "absolute";
          }}
        >
          At a date and time
        </button>
      </div>
      ${this.scheduleMode === "delay"
        ? html`<div class="delay-row">
              <input
                name="delay_value"
                aria-label="Duration"
                type="number"
                min="1"
                .value=${String(this.previewDelay)}
                @input=${(event: InputEvent) => {
                  this.previewDelay = Number((event.currentTarget as HTMLInputElement).value);
                }}
              /><select
                name="delay_unit"
                aria-label="Duration unit"
                .value=${this.previewUnit}
                @change=${(event: Event) => {
                  this.previewUnit = (event.currentTarget as HTMLSelectElement).value;
                }}
              >
                <option value="minutes">minutes</option>
                <option value="hours">hours</option>
                <option value="days">days</option>
              </select>
            </div>
            <div class="chips">
              ${[5, 15, 30, 60].map(
                (minutes) =>
                  html`<button
                    type="button"
                    class=${this.previewUnit === "minutes" && this.previewDelay === minutes ? "active" : ""}
                    @click=${() => {
                      this.previewDelay = minutes;
                      this.previewUnit = "minutes";
                    }}
                  >
                    ${minutes < 60 ? `${minutes} min` : "1 hour"}
                  </button>`,
              )}
            </div>`
        : html`<div class="two">
            <label>Date<input name="date" type="date" .value=${this.draftFields.date ?? ""} required /></label
            ><label>Time<input name="time" type="time" .value=${this.draftFields.time ?? ""} required /></label>
          </div>`}
    </section>`;
  }

  private async selectRunForTarget(target: VisualTarget): Promise<void> {
    const request = ++this.targetRequest;
    this.runForTarget = target;
    this.runForPairs = [];
    this.runForStart = this.runForEnd = "";
    this.targetError = undefined;
    this.checkingTarget = hasSelection(target);
    if (!this.checkingTarget) {
      this.chosenPair = undefined;
      return;
    }
    try {
      const pairs = await runForOptions(this.hass, target);
      if (request !== this.targetRequest) return;
      this.runForPairs = pairs;
      const chosen = this.chosenPair;
      if (chosen && !pairs.some((p) => p.explicit && p.start === chosen.start) && this.actionsFor(chosen.start).includes(chosen.end)) {
        this.runForStart = chosen.start;
        this.runForEnd = chosen.end;
        return;
      }
      this.chosenPair = undefined;
      const pair = pairs.length === 1 ? pairs[0] : undefined;
      // Never choose a physical access action or a domain in a mixed area on the user's behalf.
      if (pair && !pair.explicit && !/^(?:cover|lock)\./.test(pair.start)) {
        this.runForStart = pair.start;
        this.runForEnd = pair.end;
      }
      if (!pairs.length)
        this.targetError = "No matching action pair. Choose compatible entities or use explicit run_for sequences in HA.";
    } catch (error) {
      if (request !== this.targetRequest) return;
      const reason = presentError(error);
      this.targetError = reason.details ?? reason.message;
    } finally {
      if (request === this.targetRequest) this.checkingTarget = false;
    }
  }

  private actionsFor(start: string): string[] {
    const pair = this.runForPairs.find((p) => p.start === start || p.end === start);
    return pair ? (pair.explicit ? [pair.end] : [pair.start, pair.end]) : [];
  }

  private renderRunForFields() {
    const actions = this.runForPairs.flatMap((pair) => pair.explicit ? [pair.start] : [pair.start, pair.end]);
    const selected = this.runForPairs.find((p) => p.start === this.runForStart || p.end === this.runForStart);
    const preview = selected && ((this.runForTarget.exclude && hasSelection(this.runForTarget.exclude)) || this.runForPairs.length > 1)
      ? { entity_id: selected.entities } : this.runForTarget;
    return html`<section class="editor-section run-for-editor">
      <div class="section-head">
        <div>
          <h3>Run for</h3>
          <small>Start something now, then automatically stop or reverse it later.</small>
        </div>
        <span class="section-status">${durationLabel(this.previewDelay, this.previewUnit)}</span>
      </div>
      <label>Description<textarea name="description" .value=${this.draftFields.description ?? ""}></textarea></label>
      <div class="run-target">
        <h4>Target</h4>
        ${this.nativeReady
          ? nativeEditor(
              this.hass,
              "target",
              this.runForTarget,
              (value) => {
                void this.selectRunForTarget(value ?? {});
              },
              this.narrow,
            )
          : fallbackTarget(this.hass, this.runForTarget, (value) => {
              void this.selectRunForTarget(value);
            })}
        <small>Choose entities, devices or areas. The same entities receive both actions.</small>
        ${this.checkingTarget ? html`<small role="status">Checking available actions…</small>` : nothing}
        ${this.targetError ? html`<small role="alert">${this.targetError}</small>` : nothing}
        ${this.runForPairs.length > 1 && !selected
          ? html`<small role="status">Choose which type of device to control.</small>` : nothing}
        ${selected ? html`<small>Applies to ${selected.entities.map((id) =>
          this.hass.states?.[id]?.attributes.friendly_name ?? id).join(", ")}.</small>` : nothing}
        ${selected?.combined ? html`<small role="status">Each device type receives its own turn-off command.
          This includes devices already on when the timer starts.</small>` : selected?.explicit ? html`<small role="status">The end action does not restore previous settings.
          If the start fails or is interrupted, check the device manually. Automatic recovery is unavailable.</small>` : nothing}
      </div>
      <div class="two">
        ${this.renderService("Start action", this.runForStart, actions, (action) => {
          this.runForStart = action;
          const inverse = this.actionsFor(action).find((candidate) => candidate !== action);
          this.runForEnd = inverse === "lock.unlock" ? "" : inverse ?? "";
          this.chosenPair = { start: action, end: this.runForEnd };
        })}
        ${this.renderService("End action", this.runForEnd, this.actionsFor(this.runForStart), (action) => {
          this.runForEnd = action;
          this.chosenPair = { start: this.runForStart, end: action };
        })}
      </div>
      <label
        >Duration
        <div class="delay-row">
          <input
            name="delay_value"
            aria-label="Duration"
            type="number"
            min="1"
            .value=${String(this.previewDelay)}
            @input=${(event: InputEvent) => {
              this.previewDelay = Number((event.currentTarget as HTMLInputElement).value);
            }}
          /><select
            name="delay_unit"
            aria-label="Duration unit"
            .value=${this.previewUnit}
            @change=${(event: Event) => {
              this.previewUnit = (event.currentTarget as HTMLSelectElement).value;
            }}
          >
            <option value="minutes">minutes</option>
            <option value="hours">hours</option>
            <option value="days">days</option>
          </select>
        </div></label
      >
      ${this.renderLateOptions("If the end action is late")}
      <div class="timeline">
        <div><span>Now</span><strong>${this.actionLabel(this.runForStart, preview)}</strong></div>
        <ha-icon icon="mdi:arrow-right"></ha-icon>
        <div>
          <span>After ${durationLabel(this.previewDelay, this.previewUnit)}</span
          ><strong>${this.actionLabel(this.runForEnd, preview)}</strong>
        </div>
      </div>
    </section>`;
  }

  private renderFallbackTargets() {
    const steps = this.previewYamlList(this.actionYaml);
    if (!steps || steps.length !== 1) return nothing;
    const [step] = steps;
    if (
      !step ||
      !(step.action || step.service) ||
      step.entity_id ||
      (step.data && typeof step.data === "object" && "entity_id" in step.data)
    )
      return nothing;
    if (step.target && (typeof step.target !== "object" || Array.isArray(step.target))) return nothing;
    return html`<details>
      <summary>Choose action targets</summary>
      ${fallbackTarget(this.hass, (step.target as VisualTarget) ?? {}, (target) => {
        this.actionYaml = toYaml([{ ...step, target }]);
      })}
    </details>`;
  }

  private renderService(label: string, value: string, actions: string[], update: (next: string) => void) {
    return html`<label
      >${label}<select
        aria-label=${label}
        ?disabled=${!actions.length}
        required
        @change=${(event: Event) => update((event.currentTarget as HTMLSelectElement).value)}
      >
        <option value="" .selected=${!value}>Choose an action</option>
        ${actions.map(
          (action) => html`<option value=${action} .selected=${action === value}
            >${this.actionLabel(action, {})} · ${action.startsWith("combined.") ? "combined devices" : action.split(".")[0]?.replaceAll("_", " ")}</option>`,
        )}
      </select></label
    >`;
  }

  private renderNormalOptions(job?: DeferredJob) {
    const conditionCount = this.editorConditionCount();
    const conditionStatus =
      conditionCount === undefined
        ? "Check YAML"
        : conditionCount === 0
          ? "None"
          : `${conditionCount} ${conditionCount === 1 ? "condition" : "conditions"}`;
    const hasConditions = conditionCount === undefined || conditionCount > 0;
    const moreOptionsConfigured = Boolean(job?.description || this.validUntil || this.overduePolicy);
    return html` <details class="editor-disclosure conditions-editor">
        <summary>
          <span class="disclosure-copy"
            ><strong>Conditions</strong
            ><small>Only run this action when specific conditions are true.</small></span
          ><span class="disclosure-meta"
            ><span class="section-status">${conditionStatus}</span><ha-icon icon="mdi:chevron-down"></ha-icon
          ></span>
        </summary>
        <div class="disclosure-body">
          <div class="section-head">
            <span class="hint">Conditions are checked when the action is due.</span
            ><button
              type="button"
              class="link editor-mode-toggle"
              ?disabled=${!this.nativeReady}
              @click=${() => this.switchConditionMode()}
            >
              ${this.conditionMode === "visual" ? "Edit in YAML" : "Use visual editor"}
            </button>
          </div>
          ${this.conditionMode === "visual"
            ? this.nativeReady
              ? nativeEditor(
                  this.hass,
                  "condition",
                  this.visualConditions,
                  (value) => {
                    if (!value || Array.isArray(value)) this.visualConditions = value ?? [];
                  },
                  this.narrow,
                )
              : html`<p role="status">Loading Home Assistant editors…</p>`
            : html`<label
                >Conditions YAML<textarea
                  class="yaml small-yaml"
                  .value=${this.conditionsYaml}
                  @input=${(event: InputEvent) => {
                    this.conditionsYaml = (event.currentTarget as HTMLTextAreaElement).value;
                  }}
                ></textarea
                ><small>Existing and advanced Home Assistant conditions are preserved here.</small></label
              >`}
          ${hasConditions
            ? html`<label
                >If the conditions aren’t met<select
                  name="condition_failure"
                  .value=${this.conditionFailure}
                  @change=${(event: Event) => {
                    this.conditionFailure = (event.currentTarget as HTMLSelectElement).value as
                      | "skip"
                      | "cancel"
                      | "fail";
                  }}
                >
                  <option value="skip">Skip this run and keep it in history</option>
                  <option value="cancel">Cancel the action</option>
                  <option value="fail">Mark the action as failed</option>
                </select></label
              >`
            : nothing}
        </div>
      </details>
      <details class="editor-disclosure more-options">
        <summary>
          <span class="disclosure-copy"
            ><strong>More options</strong><small>Description, expiry, and offline behaviour</small></span
          ><span class="disclosure-meta"
            ><span class="section-status">${moreOptionsConfigured ? "Configured" : "Optional"}</span
            ><ha-icon icon="mdi:chevron-down"></ha-icon
          ></span>
        </summary>
        <div class="disclosure-body">
          <label>Description<textarea name="description" .value=${this.draftFields.description ?? job?.description ?? ""}></textarea></label>
          <label
            >Don’t run after<input
              name="valid_until"
              type="datetime-local"
              .value=${this.validUntil}
              @input=${(event: InputEvent) => {
                this.validUntil = (event.currentTarget as HTMLInputElement).value;
              }}
            /><small>The action will never begin at or after this cutoff.</small></label
          >
          ${this.renderLateOptions("If this action is late")}
        </div>
      </details>`;
  }

  private renderLateOptions(label: string) {
    return html`<label
      >${label}<select
        name="overdue_policy"
        .value=${this.overduePolicy}
        @change=${(event: Event) => {
          this.overduePolicy = (event.currentTarget as HTMLSelectElement).value;
        }}
      >
        <option value="">Use the integration default</option>
        <option value="execute">Run as soon as possible, even after a long outage</option>
        <option value="execute_within_grace">
          Run it within the grace period
        </option>
        <option value="skip">Skip the late action</option>
      </select></label
    >
    ${this.overduePolicy === "execute_within_grace"
      ? html`<label
          >Grace period (minutes)<input
            name="overdue_grace_minutes"
            type="number"
            step="any"
            min="0"
            .value=${this.overdueGraceMinutes}
            @input=${(event: InputEvent) => {
              this.overdueGraceMinutes = (event.currentTarget as HTMLInputElement).value;
            }}
            placeholder="Use integration default"
          /><small>How late the action may be and still run.</small></label
        >`
      : html`<input name="overdue_grace_minutes" type="hidden" .value=${this.overdueGraceMinutes} />`}`;
  }

  private async saveEditor(event: SubmitEvent): Promise<void> {
    event.preventDefault();
    if (this.saving || !this.editor) return;
    const draftId = this.draftId;
    this.error = undefined;
    this.errorDetails = undefined;
    const job = this.editor?.job;
    const formElement = event.currentTarget as HTMLFormElement;
    const form = new FormData(formElement);
    const mode = form.get("conflict_mode");
    const conflict = mode ? { conflict_mode: String(mode) } : {};
    try {
      if (!this.editor?.job && this.creationKind === "run_for") {
        const value = Number(form.get("delay_value"));
        const unit = String(form.get("delay_unit"));
        if (!Number.isFinite(value) || value <= 0)
          throw new UserFacingError("Duration must be greater than zero");
        if (
          !this.runForStart ||
          !this.runForEnd ||
          !hasSelection(this.runForTarget) ||
          !this.actionsFor(this.runForStart).includes(this.runForEnd)
        )
          throw new UserFacingError("Choose a target, start action, and end action");
        this.saving = true;
        const selected = this.runForPairs.find((pair) => pair.start === this.runForStart);
        await runFor(this.hass, {
          ...(selected?.explicit ? { panel_entities: selected.entities } : {}),
          name: String(form.get("name")),
          description: String(form.get("description") ?? "") || undefined,
          duration: { [unit]: value },
          start_action: this.runForStart,
          end_action: this.runForEnd,
          overdue_policy: this.overduePolicy || undefined,
          overdue_grace: this.overduePolicy === "execute_within_grace" && this.overdueGraceMinutes
            ? { minutes: Number(this.overdueGraceMinutes) } : undefined,
          target: this.runForTarget,
          job_key: String(form.get("job_key") ?? "") || undefined,
          tags: String(form.get("tags") ?? "")
            .split(",")
            .map((tag) => tag.trim())
            .filter(Boolean),
          ...conflict,
        });
        await this.refresh();
        if (this.draftId === draftId) this.editor = undefined;
        return;
      }
      const sequence = this.editor?.mode === "visual" ? this.visualActions : this.readDraftYaml(this.actionYaml);
      if (!sequence.length) throw new UserFacingError("Add at least one action.");
      const conditions =
        this.conditionMode === "visual" ? this.visualConditions : this.readDraftYaml(this.conditionsYaml, true);
      const grace = String(form.get("overdue_grace_minutes") ?? "");
      const originalGrace = job?.overdue_grace ? String(job.effective_overdue_grace_minutes) : "";
      const cutoff =
        job?.valid_until && this.validUntil === isoToLocalInput(job.valid_until, this.timeZone)
          ? job.valid_until
          : this.validUntil
            ? this.localWallTimeToIso(this.validUntil)
            : null;
      const tagText = String(form.get("tags") ?? "");
      const description = String(form.get("description") ?? "");
      const common = {
        name: String(form.get("name")).trim(),
        // Preserve API values the text controls cannot round-trip on their own.
        description: job && description === (job.description ?? "").replace(/\r\n?/g, "\n")
          ? job.description ?? null
          : description || null,
        job_key: this.jobKey === job?.job_key ? job.job_key : this.jobKey.trim() || null,
        tags: job && tagText === job.tags.join(", ").replace(/[\r\n]/g, "")
          ? job.tags
          : tagText.split(",").map((tag) => tag.trim()).filter(Boolean),
        target_entities: this.resolutionEntities,
        sequence,
        conditions,
        condition_failure: this.conditionFailure,
        overdue_policy: this.overduePolicy || null,
        overdue_grace:
          grace === originalGrace ? (job?.overdue_grace ?? null) : grace ? { minutes: Number(grace) } : null,
        valid_until: cutoff,
      };
      this.saving = true;
      if (job) {
        const previous: Record<string, unknown> = { ...job, target_entities: resolutionHints(job) };
        const changes: Record<string, unknown> = Object.fromEntries(
          Object.entries(common).filter(
            ([key, value]) => JSON.stringify(previous[key] ?? null) !== JSON.stringify(value),
          ),
        );
        // Retain seconds, fractions and the original DST fold on untouched fields.
        if (this.editTime !== isoToLocalInput(job.execute_at, this.timeZone)) {
          changes.execute_at = this.localWallTimeToIso(this.editTime);
        }
        if (job.needs_review && !Object.keys(changes).length) changes.name = job.name;
        if (Object.keys(changes).length) {
          await updateJob(this.hass, { job_id: job.id, expected_revision: job.revision, ...changes });
        }
      } else {
        await createJob(this.hass, {
          ...common,
          ...this.readSchedule(form),
          ...conflict,
        });
      }
      if (this.draftId === draftId) this.editor = undefined;
    } catch (error) {
      if (this.draftId === draftId && this.editor) this.setError(error);
      else this.backgroundError = presentError(error);
    } finally {
      if (this.draftId === draftId) this.saving = false;
    }
  }

  private switchActionMode(): void {
    if (!this.editor) return;
    try {
      if (this.editor.mode === "visual") {
        this.actionYaml = toYaml(this.visualActions);
        this.editor = { ...this.editor, mode: "yaml" };
      } else {
        this.visualActions = this.readDraftYaml(this.actionYaml);
        this.editor = { ...this.editor, mode: "visual" };
      }
    } catch (error) {
      this.setError(error);
    }
  }

  private switchConditionMode(): void {
    try {
      if (this.conditionMode === "visual") {
        this.conditionsYaml = toYaml(this.visualConditions);
        this.conditionMode = "yaml";
      } else {
        this.visualConditions = this.readDraftYaml(this.conditionsYaml, true);
        this.conditionMode = "visual";
      }
    } catch (error) {
      this.setError(error);
    }
  }

  private jobActionLabel(job: DeferredJob): string {
    const step = job.sequence[0];
    if (job.sequence.length !== 1 || !step) return job.action_summary;
    const action = step.action ?? step.service;
    const target = step.target as VisualTarget | undefined;
    if (typeof action !== "string" || !/^(?:valve\.(?:open|close)_valve|cover\.(?:open|close)_cover|vacuum\.(?:start|stop)|(?:climate|water_heater|siren)\.turn_(?:on|off))$/.test(action)
      || !target || Object.keys(target).length !== 1 || !target.entity_id) return job.action_summary;
    const ids = Array.isArray(target.entity_id) ? target.entity_id : [target.entity_id];
    if (ids.length !== 1 || !this.hass.states?.[ids[0]!]?.attributes.friendly_name) return job.action_summary;
    return this.actionLabel(action, target);
  }

  private actionLabel(action: string, target: VisualTarget): string {
    if (!action) return "Choose an action";
    const verb = action.split(".").pop()?.replace(/^media_/, "").replace(/^(open|close)_(valve|cover)$/, "$1").replaceAll("_", " ") ?? "Run action";
    const label = verb.charAt(0).toUpperCase() + verb.slice(1);
    // Native pickers can leave empty lists in front of the active selection.
    const kinds = ["entity_id", "device_id", "area_id", "floor_id", "label_id"] as const;
    const selections = kinds.flatMap((kind) => {
      const value = target[kind];
      const ids = Array.isArray(value) ? value : value ? [value] : [];
      return ids.filter(Boolean).map((id) => ({ kind, id }));
    });
    if (!selections.length) return label;
    const { kind, id } = selections[0]!;
    const device = kind === "device_id" ? this.hass.devices?.[id] : undefined;
    const name =
      (kind === "entity_id" && this.hass.states?.[id]?.attributes.friendly_name) ||
      device?.name_by_user || device?.name ||
      (kind === "area_id" && this.hass.areas?.[id]?.name) ||
      id.split(".").pop()?.replaceAll("_", " ");
    const more = selections.length > 1 ? ` and ${selections.length - 1} more` : "";
    return `${label} ${name}${more}`;
  }

  private editorPreview(job?: DeferredJob): string {
    const sequence =
      this.editor?.mode === "visual" ? this.visualActions : this.previewYamlList(this.actionYaml);
    if (this.creationKind === "run_for" && !job && (!this.runForStart || !this.runForEnd))
      return "Choose a target and two actions to preview the schedule.";
    if (this.creationKind === "run_for" && !job) {
      const pair = this.runForPairs.find((p) => p.start === this.runForStart || p.end === this.runForStart);
      const target = pair ? { entity_id: pair.entities } : this.runForTarget;
      return buildJobPreview({
        sequence: [],
        when: "Now",
        runFor: {
          startLabel: pair?.combined ? "Turn on the selected devices" : this.actionLabel(this.runForStart, target),
          endLabel: pair?.combined ? "Turn them off" : this.actionLabel(this.runForEnd, target),
          duration: durationLabel(this.previewDelay, this.previewUnit),
        },
      });
    }
    if (!sequence) return "Preview unavailable until the action YAML is a valid list.";
    const conditions =
      this.conditionMode === "visual"
        ? this.visualConditions
        : this.previewYamlList(this.conditionsYaml, true);
    if (!conditions) return "Preview unavailable until the conditions YAML is a valid list.";
    return buildJobPreview({
      sequence,
      when: job
        ? `Scheduled for ${this.editTime.replace("T", " ")} (${this.timeZone})`
        : this.scheduleMode === "delay"
          ? `In ${durationLabel(this.previewDelay, this.previewUnit)}`
          : "At the selected date and time",
      hasConditions: conditions.length > 0,
      conditionFailure: this.conditionFailure,
      overdue: this.previewOverdueLabel(),
      validUntil: this.validUntil ? this.previewValidUntil() : undefined,
    });
  }

  private readDraftYaml(value: string, conditions = false): EditorList {
    const job = this.editor?.job;
    // A JS number might already be rounded by the WebSocket parser. Leave
    // untouched fields out of updates, even when only YAML is available.
    if (job && value === this.originalYaml?.[conditions ? "condition" : "action"]) {
      return structuredClone(conditions ? job.conditions : job.sequence);
    }
    return fromYaml(value, conditions);
  }

  private previewYamlList(value: string, conditions = false): Record<string, unknown>[] | undefined {
    try {
      return this.readDraftYaml(value, conditions);
    } catch {
      return undefined;
    }
  }

  private previewOverdueLabel(): string {
    if (!this.overduePolicy) return "Offline handling follows the integration default";
    if (this.overduePolicy === "execute") return "Run when Home Assistant comes back";
    if (this.overduePolicy === "skip") return "Don’t run when Home Assistant comes back";
    return this.overdueGraceMinutes
      ? `Run only if at most ${durationLabel(this.overdueGraceMinutes, "minutes")} late`
      : "Run only within the configured grace period";
  }

  private localWallTimeToIso(value: string): string {
    try {
      return localInputToIso(value, this.timeZone);
    } catch (error) {
      const issue = error instanceof Error ? error.message : "";
      if (issue.includes("twice"))
        throw new UserFacingError(
          `This time occurs twice in ${this.timeZone}. Choose another time or use an action with an explicit UTC offset.`,
        );
      throw new UserFacingError(
        `Choose a valid date and time in the Home Assistant time zone (${this.timeZone}).`,
      );
    }
  }

  private previewValidUntil(): string | undefined {
    try {
      return localDate(localInputToIso(this.validUntil, this.timeZone), this.timeZone);
    } catch {
      return undefined;
    }
  }

  private showQuickDialog(job: DeferredJob, kind: QuickDialog["kind"]): void {
    if (kind === "duplicate") {
      this.draftFields = {};
      this.scheduleMode = "delay";
      this.previewDelay = 20;
      this.previewUnit = "minutes";
    }
    this.menuJobId = undefined;
    this.error = undefined;
    this.errorDetails = undefined;
    this.quickDialog = { job, kind };
  }

  private renderQuickDialog() {
    const dialog = this.quickDialog;
    if (!dialog) return nothing;
    const [date, time] = isoToLocalInput(dialog.job.execute_at, this.timeZone).split("T");
    const pending = this.operations.has(dialog.kind + "/" + dialog.job.id);
    const labels = {
      reschedule: "Reschedule action",
      extend: "Change remaining time",
      snooze: "Snooze action",
      duplicate: isHistoryStatus(dialog.job.status) ? "Schedule action again" : "Duplicate action",
    };
    return html`<div class="overlay">
      <form
        class="dialog small"
        role="dialog"
        aria-modal="true"
        aria-labelledby="quick-heading"
        tabindex="-1"
        @submit=${(event: SubmitEvent) => this.submitQuickDialog(event)}
      >
        <header>
          <h2 id="quick-heading">${labels[dialog.kind]}</h2>
          <button
            type="button"
            class="icon"
            aria-label="Close"
            @click=${() => {
              this.quickDialog = undefined;
              this.error = undefined;
              this.errorDetails = undefined;
            }}
          >
            <ha-icon icon="mdi:close"></ha-icon>
          </button>
        </header>
        ${this.renderError()}
        ${dialog.kind === "duplicate"
          ? html`<div ?inert=${pending}>${this.renderScheduleFields()}</div>`
          : dialog.kind === "reschedule"
          ? html`<small>${this.timeZone}</small>
              <div class="two">
                <label>Date<input name="date" type="date" ?disabled=${pending} .value=${date} required /></label
                ><label>Time<input name="time" type="time" ?disabled=${pending} .value=${time} required /></label>
              </div>`
          : html`<label
              >${dialog.kind === "extend"
                ? "Minutes to add (negative reduces time)"
                : "Minutes to snooze"}<input
                name="minutes"
                ?disabled=${pending}
                type="number"
                min=${dialog.kind === "extend" ? nothing : "1"}
                .value=${dialog.kind === "extend" ? "15" : "20"}
                required
            /></label>`}
        <footer>
          <button
            type="button"
            @click=${() => {
              this.quickDialog = undefined;
              this.error = undefined;
              this.errorDetails = undefined;
            }}
          >
            Cancel</button
          ><button class="primary" ?disabled=${pending}>
            ${dialog.kind === "duplicate"
              ? isHistoryStatus(dialog.job.status)
                ? "Schedule again"
                : "Duplicate"
              : "Apply"}
          </button>
        </footer>
      </form>
    </div>`;
  }

  private async submitQuickDialog(event: SubmitEvent): Promise<void> {
    event.preventDefault();
    const dialog = this.quickDialog;
    if (!dialog || this.operations.has(dialog.kind + "/" + dialog.job.id)) return;
    this.error = undefined;
    this.errorDetails = undefined;
    const form = new FormData(event.currentTarget as HTMLFormElement);
    if (dialog.kind === "duplicate") {
      try {
        await this.operate("duplicate", dialog.job, this.readSchedule(form));
      } catch (error) {
        this.setError(error);
        return;
      }
    } else if (dialog.kind === "reschedule") {
      try {
        const wallTime = `${String(form.get("date"))}T${String(form.get("time"))}`;
        // The minute picker loses seconds and the original offset of a repeated hour.
        if (wallTime !== isoToLocalInput(dialog.job.execute_at, this.timeZone)) {
          await this.operate("reschedule", dialog.job, { execute_at: this.localWallTimeToIso(wallTime) });
        }
      } catch (error) {
        this.setError(error);
        return;
      }
    } else {
      const minutes = Number(form.get("minutes"));
      if (
        !Number.isFinite(minutes) ||
        (dialog.kind === "snooze" ? minutes <= 0 : minutes === 0)
      ) {
        this.error = "Enter a valid number of minutes";
        return;
      }
      await this.operate(dialog.kind, dialog.job, { duration: { minutes } });
    }
    if (!this.error && this.quickDialog === dialog) this.quickDialog = undefined;
  }

  private renderConfirmation() {
    const confirmation = this.confirmAction;
    if (!confirmation) return nothing;
    const isDelete = confirmation.operation === "delete";
    const isCancel = confirmation.operation === "cancel";
    const isStop = confirmation.operation === "stop";
    const title = isStop
      ? "Stop this running action?"
      : isDelete
        ? "Delete this record permanently?"
        : isCancel
          ? "Cancel this deferred action?"
          : "Run this action now?";
    const explanation = isStop
      ? "This stops the remaining steps. Earlier device changes will remain."
      : isDelete
        ? "This permanently removes the record and its history. This cannot be undone."
        : isCancel
          ? "The action will not run, but the cancelled record will remain in history."
          : "This bypasses the remaining delay. Conditions are checked again at run time; Run now does not bypass them.";
    return html`<div
      class="overlay"
      @click=${() => {
        this.confirmAction = undefined;
      }}
    >
      <section
        class="dialog small confirmation"
        role="alertdialog"
        aria-modal="true"
        aria-labelledby="confirm-heading"
        tabindex="-1"
        @click=${(event: Event) => event.stopPropagation()}
      >
        <header>
          <h2 id="confirm-heading">${title}</h2>
          <button
            class="icon"
            title="Close"
            aria-label="Close"
            @click=${() => {
              this.confirmAction = undefined;
            }}
          >
            <ha-icon icon="mdi:close"></ha-icon>
          </button>
        </header>
        ${this.renderError()}
        <p><strong>${confirmation.job.name}</strong></p>
        <p>${explanation}</p>
        <footer>
          <button
            @click=${() => {
              this.confirmAction = undefined;
            }}
          >
            Keep it</button
          ><button
            class=${isDelete ? "danger" : isCancel ? "warning" : "primary"}
            ?disabled=${this.operations.has(confirmation.operation + "/" + confirmation.job.id)}
            @click=${async () => {
              const current = this.confirmAction;
              this.confirmAction = undefined;
              if (current) await this.performOperation(current.operation, current.job);
            }}
          >
            ${isStop ? "Stop" : isDelete ? "Delete permanently" : isCancel ? "Cancel action" : "Run now"}
          </button>
        </footer>
      </section>
    </div>`;
  }

  private renderError() {
    const background = !this.error && !this.hasDialog ? this.backgroundError : undefined;
    const queue = !this.error && !this.hasDialog && !background ? this.queueError : undefined;
    const message = background?.message ?? queue?.message ?? this.error;
    const details = background ? background.details : queue ? queue.details : this.errorDetails;
    if (!message) return nothing;
    return html`<div class="banner" role="alert">
      <div>
        ${background ? "Earlier request failed. " : ""}${message}${details
          ? html`<code>${details}</code>`
          : nothing}
      </div>
      <button
        type="button"
        class="icon"
        aria-label="Dismiss error"
        @click=${() => {
          if (background) this.backgroundError = undefined;
          else if (queue) this.queueError = undefined;
          else {
            this.error = undefined;
            this.errorDetails = undefined;
          }
        }}
      >
        <ha-icon icon="mdi:close"></ha-icon>
      </button>
    </div>`;
  }

  private menuButton() {
    if (customElements.get("ha-menu-button")) {
      return html`<ha-menu-button .hass=${this.hass} .narrow=${this.narrow}></ha-menu-button>`;
    }
    return html`<button
      class="icon app-menu"
      aria-label="Open Home Assistant menu"
      @click=${() =>
        this.dispatchEvent(new CustomEvent("hass-toggle-menu", { bubbles: true, composed: true }))}
    >
      <ha-icon icon="mdi:menu"></ha-icon>
    </button>`;
  }

  protected render() {
    const visible = this.visibleJobs();
    const running = this.jobs.filter((job) => job.status === "executing").length;
    const active = visible.filter((job) => ["pending", "paused", "executing"].includes(job.status));
    const inactive = visible.filter((job) => !["pending", "paused", "executing"].includes(job.status));
    const groups = groupActiveJobs(active, new Date(), this.timeZone);
    const tags = [...new Set(this.jobs.flatMap((job) => job.tags))].sort();
    return html`<ha-card @keydown=${this.keyDown}>
      <div class="queue-content" ?inert=${this.hasDialog}>
        <header class="top">
          <div class="heading">
            ${this.menuButton()}
            <h1>Deferred Actions</h1>
          </div>
          <div class="create-actions">
            <button @click=${() => this.openRunFor()}>
              <ha-icon icon="mdi:timer-play-outline"></ha-icon>Run for a while</button
            ><button class="primary" @click=${() => this.openEditor()}>
              <ha-icon icon="mdi:clock-plus-outline"></ha-icon>Do something later
            </button>
          </div>
        </header>
        ${this.recoverable && DeferredActionsPanel.pendingDraft?.owner === this.owner
          ? html`<div class="review">
              <span role="status">There are unsaved changes in this tab.</span>
              <button @click=${this.restoreDraft}>Restore draft</button>
              <button @click=${this.discardDraft}>Discard draft</button>
            </div>` : nothing}
        ${!this.editor && !this.quickDialog && !this.selected && !this.confirmAction
          ? this.renderError()
          : nothing}
        <nav aria-label="Filter jobs">
          ${(["Active", "Paused", "Failed", "History"] as Tab[]).map(
            (tab) =>
              html`<button
                aria-pressed=${String(this.tab === tab)}
                class=${this.tab === tab ? "active" : ""}
                @click=${() => {
                  this.tab = tab;
                }}
              >
                ${tab}${tab === "History"
                  ? nothing
                  : html`<span
                      >${tab === "Active"
                        ? this.summary.pending + running
                        : tab === "Paused"
                          ? this.summary.paused
                          : this.summary.failed}</span
                    >`}
              </button>`,
          )}<button
            aria-pressed=${String(this.tab === "All")}
            aria-label="All actions"
            class=${this.tab === "All" ? "active" : ""}
            title="All actions"
            @click=${() => {
              this.tab = "All";
            }}
          >
            <ha-icon icon="mdi:format-list-bulleted"></ha-icon>
          </button>
        </nav>
        ${!this.storageHealthy
          ? html`<p class="review" role="alert">
              Deferred Actions can’t confirm storage writes. New runs are paused until storage recovers.
              Late actions can miss their grace period. Check affected devices and Home Assistant Repairs.
            </p>`
          : nothing}
        ${this.quarantined
          ? html`<p class="review" role="status">
              ${this.quarantined} saved records need review. Check Home Assistant Repairs before restoring a
              backup.
            </p>`
          : nothing}
        <section class="next">
          <ha-icon icon="mdi:clock-outline"></ha-icon><span>Next:</span
          ><strong>${this.summary.next_job_name ?? "No pending actions"}</strong>${this.summary
            .next_execution_local
            ? html`<small
                >${localDate(this.summary.next_execution_local, this.timeZone)} ·
                ${relativeTime(this.summary.next_execution_local)}</small
              >`
            : nothing}
        </section>
        <section class="queue-tools">
          <label
            ><ha-icon icon="mdi:magnify"></ha-icon
            ><input
              type="search"
              aria-label="Search deferred actions"
              placeholder="Search name, key, tags, or targets"
              .value=${this.search}
              @input=${(event: InputEvent) => {
                this.search = (event.currentTarget as HTMLInputElement).value;
              }} /></label
          ><select
            aria-label="Filter by tag"
            .value=${this.tagFilter}
            @change=${(event: Event) => {
              this.tagFilter = (event.currentTarget as HTMLSelectElement).value;
            }}
          >
            <option value="" .selected=${!this.tagFilter}>All tags</option>
            ${tags.map((tag) => html`<option value=${tag} .selected=${tag === this.tagFilter}>${tag}</option>`)}
          </select>
        </section>
        <main>
          ${visible.length
            ? html`${groups.map(
                (group) =>
                  html`<section class="queue-group">
                    <h2>${group.label}<span>${group.jobs.length}</span></h2>
                    ${group.jobs.map((job) => this.renderJob(job))}
                  </section>`,
              )}${inactive.length
                ? html`<section class="queue-group">
                    ${active.length
                      ? html`<h2>
                          ${this.tab === "History" ? "History" : "Other"}<span>${inactive.length}</span>
                        </h2>`
                      : nothing}${inactive.map((job) => this.renderJob(job))}
                  </section>`
                : nothing}`
            : html`<div class="empty">
                <ha-icon icon="mdi:calendar-check"></ha-icon>
                <p>No matching ${this.tab.toLowerCase()} deferred actions.</p>
              </div>`}
        </main>
      </div>
      ${this.selected ? this.renderDetails(this.selected) : nothing}${this.editor
        ? this.renderEditor()
        : nothing}${this.renderQuickDialog()}${this.renderConfirmation()}
    </ha-card>`;
  }

  static styles = css`
    .heading {
      display: flex;
      align-items: center;
      gap: 8px;
    }
    .app-menu {
      display: none;
    }
    .job .job-title {
      font: inherit;
      border: 0;
      color: inherit;
      background: none;
      padding: 0;
      text-align: left;
      overflow-wrap: anywhere;
    }
    .job .job-title:hover {
      text-decoration: underline;
    }
    :focus-visible {
      outline: 3px solid var(--primary-text-color);
      outline-offset: 2px;
    }
    .review {
      color: var(--warning-color);
      font-weight: 500;
    }
    .dialog .banner {
      flex: 1 0 100%;
      max-height: 23vh;
      overflow: auto;
      overflow-wrap: anywhere;
      box-sizing: border-box;
    }
    .dialog .banner code {
      white-space: pre-wrap;
    }
    .dialog .editor-header {
      flex-wrap: wrap;
    }
    ha-selector {
      display: block;
      min-width: 0;
      margin: 12px 0;
    }
    .run-target h4 {
      margin-bottom: 4px;
    }
    .fallback-target {
      display: grid;
      grid-template-columns: repeat(auto-fit, minmax(170px, 1fr));
      gap: 12px;
    }
    :host {
      display: block;
      isolation: isolate;
      color: var(--primary-text-color);
      background: var(--primary-background-color);
      min-height: 100vh;
    }
    ha-card {
      max-width: 980px;
      margin: 24px auto;
      padding: 24px;
      background: var(--card-background-color);
      box-sizing: border-box;
    }
    .top {
      display: flex;
      justify-content: space-between;
      align-items: center;
      gap: 16px;
    }
    .top h1 {
      margin: 0;
      font-size: 28px;
    }
    .create-actions {
      display: flex;
      gap: 8px;
      flex-wrap: wrap;
      justify-content: flex-end;
    }
    button {
      display: inline-flex;
      align-items: center;
      justify-content: center;
      gap: 7px;
      border: 1px solid var(--divider-color);
      border-radius: 10px;
      padding: 9px 12px;
      background: var(--secondary-background-color);
      color: var(--primary-text-color);
      cursor: pointer;
    }
    button.primary {
      background: var(--primary-color);
      color: var(--text-primary-color);
      border-color: var(--primary-color);
    }
    button.danger {
      color: var(--error-color);
    }
    button.warning {
      color: var(--warning-color);
    }
    button.quiet,
    button.icon,
    button.link {
      background: none;
    }
    button.icon {
      padding: 8px;
      border: 0;
    }
    button.link {
      border: 0;
      color: var(--primary-color);
      padding: 4px;
    }
    button:disabled {
      opacity: 0.5;
    }
    nav {
      display: flex;
      align-items: end;
      gap: 4px;
      border-bottom: 1px solid var(--divider-color);
      margin-top: 20px;
    }
    nav button {
      border: 0;
      background: none;
      border-radius: 0;
    }
    nav button span {
      min-width: 20px;
      padding: 2px 6px;
      border-radius: 999px;
      background: var(--secondary-background-color);
      font-size: 12px;
    }
    nav button.active {
      color: var(--primary-color);
      border-bottom: 3px solid var(--primary-color);
    }
    .next {
      display: flex;
      align-items: center;
      gap: 8px;
      padding: 12px 4px;
      color: var(--secondary-text-color);
    }
    .next strong {
      color: var(--primary-text-color);
    }
    .next small {
      margin-left: auto;
    }
    main {
      display: flex;
      flex-direction: column;
      border-top: 1px solid var(--divider-color);
    }
    .job {
      position: relative;
      display: grid;
      grid-template-columns: auto 1fr auto;
      gap: 14px;
      align-items: center;
      padding: 16px 4px;
      border-bottom: 1px solid var(--divider-color);
      cursor: pointer;
    }
    .job:hover {
      background: var(--secondary-background-color);
    }
    .job-icon {
      color: var(--primary-color);
    }
    .job-head {
      display: flex;
      align-items: center;
      gap: 8px;
    }
    .job h3 {
      margin: 0;
      font-size: 16px;
    }
    .job p {
      margin: 5px 0 0;
      color: var(--secondary-text-color);
    }
    .job p.outcome {
      color: var(--primary-text-color);
      font-weight: 500;
    }
    .time {
      color: var(--secondary-text-color);
      font-size: 13px;
      margin-top: 4px;
    }
    .status {
      font-size: 12px;
      border-radius: 999px;
      padding: 3px 7px;
      background: var(--secondary-background-color);
      text-transform: capitalize;
    }
    .status.failed {
      color: var(--error-color);
    }
    .row-actions {
      display: flex;
      align-items: center;
      gap: 4px;
    }
    .row-actions ha-icon {
      --mdc-icon-size: 18px;
    }
    .menu-wrap {
      position: relative;
    }
    .menu {
      position: absolute;
      z-index: 4;
      right: 0;
      top: 100%;
      display: flex;
      flex-direction: column;
      min-width: 210px;
      padding: 6px;
      background: var(--card-background-color);
      border: 1px solid var(--divider-color);
      border-radius: 12px;
      box-shadow: var(--ha-card-box-shadow, 0 4px 14px rgba(0, 0, 0, 0.2));
    }
    .menu button {
      justify-content: flex-start;
      border: 0;
      background: none;
    }
    .queue-tools {
      display: flex;
      gap: 10px;
      margin: 4px 0 12px;
    }
    .queue-tools label {
      display: flex;
      align-items: center;
      gap: 8px;
      flex: 1;
      min-width: 0;
      border: 1px solid var(--divider-color);
      border-radius: 10px;
      padding: 0 10px;
    }
    .queue-tools input,
    .queue-tools select {
      font: inherit;
      color: var(--primary-text-color);
      background: transparent;
      border: 0;
      padding: 10px;
      min-width: 0;
    }
    .queue-tools input {
      flex: 1;
      scroll-margin-block: 40px;
    }
    .queue-tools select {
      border: 1px solid var(--divider-color);
      border-radius: 10px;
    }
    .queue-group > h2 {
      display: flex;
      gap: 8px;
      align-items: center;
      margin: 18px 4px 4px;
      font-size: 14px;
      color: var(--secondary-text-color);
      text-transform: uppercase;
      letter-spacing: 0.04em;
    }
    .queue-group > h2 span {
      font-size: 11px;
      border-radius: 999px;
      padding: 2px 6px;
      background: var(--secondary-background-color);
    }
    .error,
    .banner {
      color: var(--error-color);
      padding: 10px;
      background: color-mix(in srgb, var(--error-color) 10%, transparent);
      border-radius: 10px;
    }
    .error.compact {
      margin-top: 8px;
    }
    .banner {
      display: flex;
      justify-content: space-between;
      margin: 12px 0;
    }
    .banner code {
      display: block;
      margin-top: 4px;
      color: var(--primary-text-color);
      font: inherit;
      overflow-wrap: anywhere;
    }
    .empty {
      text-align: center;
      padding: 56px;
      color: var(--secondary-text-color);
    }
    .empty ha-icon {
      --mdc-icon-size: 48px;
    }
    .overlay {
      position: fixed;
      z-index: 10;
      inset: 0 var(--panel-right, 0) 0 var(--panel-left, 0);
      grid-template-columns: minmax(0, 1fr);
      grid-template-rows: minmax(0, 1fr);
      background: rgba(0, 0, 0, 0.48);
      display: grid;
      place-items: center;
      padding: 16px;
    }
    .dialog {
      width: min(620px, 100%);
      max-height: 90vh;
      overflow: auto;
      background: var(--card-background-color);
      border-radius: 16px;
      padding: 20px;
      box-sizing: border-box;
    }
    .dialog.wide {
      width: min(820px, 100%);
    }
    .dialog.small {
      width: min(480px, 100%);
    }
    .dialog header,
    .dialog footer,
    .section-head {
      display: flex;
      justify-content: space-between;
      align-items: center;
      gap: 8px;
    }
    .dialog header h2,
    .section-head h3 {
      margin: 0;
    }
    .dialog header > div {
      display: flex;
      align-items: center;
      gap: 10px;
    }
    .dialog label {
      display: flex;
      flex-direction: column;
      gap: 6px;
      margin: 14px 0;
    }
    .dialog input,
    .dialog textarea,
    .dialog select {
      font: inherit;
      padding: 10px;
      border: 1px solid var(--divider-color);
      border-radius: 8px;
      color: var(--primary-text-color);
      background: var(--primary-background-color);
    }
    .dialog textarea {
      min-height: 70px;
    }
    .dialog textarea.yaml {
      min-height: 260px;
      font-family: monospace;
    }
    .dialog textarea.small-yaml {
      min-height: 150px;
    }
    .dialog footer {
      margin-top: 20px;
      justify-content: flex-end;
    }
    .two {
      display: grid;
      grid-template-columns: 1fr 1fr;
      gap: 12px;
    }
    .action-editor,
    .advanced {
      border: 1px solid var(--divider-color);
      border-radius: 12px;
      padding: 14px;
      margin-top: 16px;
    }
    .segmented,
    .delay-row,
    .chips,
    .detail-actions {
      display: flex;
      gap: 8px;
    }
    .creation-kind {
      margin: 16px 0;
    }
    .segmented button {
      flex: 1;
    }
    .segmented .active {
      border-color: var(--primary-color);
      color: var(--primary-color);
    }
    .delay-row input {
      flex: 1;
      min-width: 0;
    }
    .delay-row select {
      min-width: 130px;
    }
    .chips {
      flex-wrap: wrap;
      margin-top: 10px;
    }
    .chips button {
      padding: 6px 9px;
    }
    .advanced summary,
    details summary {
      cursor: pointer;
      font-weight: 600;
    }
    .hint {
      color: var(--secondary-text-color);
    }
    .preview {
      display: flex;
      gap: 12px;
      align-items: center;
      padding: 14px;
      margin-top: 16px;
      border-radius: 12px;
      background: color-mix(in srgb, var(--primary-color) 9%, transparent);
    }
    .preview div {
      display: flex;
      flex-direction: column;
      gap: 3px;
    }
    .timeline {
      display: grid;
      grid-template-columns: 1fr auto 1fr;
      align-items: center;
      gap: 12px;
    }
    .timeline div {
      min-width: 0;
      overflow-wrap: anywhere;
      display: flex;
      flex-direction: column;
      padding: 12px;
      border-radius: 10px;
      background: var(--secondary-background-color);
    }
    .timeline span {
      color: var(--secondary-text-color);
      font-size: 12px;
    }
    .detail-summary {
      display: grid;
      grid-template-columns: 1fr 1fr;
      gap: 12px;
      margin: 18px 0;
    }
    .detail-summary > div {
      display: flex;
      flex-direction: column;
      gap: 4px;
      padding: 14px;
      border: 1px solid var(--divider-color);
      border-radius: 12px;
    }
    .detail-summary span,
    .detail-summary small {
      color: var(--secondary-text-color);
    }
    details {
      margin-top: 14px;
    }
    dl {
      display: grid;
      grid-template-columns: minmax(130px, auto) 1fr;
      gap: 8px 16px;
    }
    dt {
      font-weight: 600;
    }
    dd {
      margin: 0;
      overflow-wrap: anywhere;
    }
    pre {
      padding: 12px;
      overflow: auto;
      background: var(--secondary-background-color);
      border-radius: 10px;
      white-space: pre-wrap;
    }
    .editor-dialog {
      width: min(1000px, 100%);
      padding: 0;
    }
    .editor-header {
      position: sticky;
      z-index: 3;
      top: 0;
      padding: 22px 28px;
      background: var(--card-background-color);
      border-bottom: 1px solid var(--divider-color);
    }
    .editor-body {
      padding: 0 28px 24px;
    }
    .editor-name {
      margin: 20px 0 4px;
    }
    .editor-section {
      margin-top: 20px;
      padding: 22px 0 0;
      border-top: 1px solid var(--divider-color);
    }
    .editor-section > .section-head {
      margin-bottom: 16px;
    }
    .section-head > div:first-child,
    .disclosure-copy,
    .editor-footer-preview div {
      display: flex;
      flex-direction: column;
      gap: 3px;
    }
    .section-head small,
    .disclosure-copy small,
    .editor-footer-preview span {
      color: var(--secondary-text-color);
      font-weight: 400;
    }
    .section-tools,
    .disclosure-meta,
    .footer-actions {
      display: flex;
      align-items: center;
      gap: 10px;
    }
    .section-status {
      display: inline-flex;
      align-items: center;
      white-space: nowrap;
      padding: 4px 8px;
      border-radius: 999px;
      background: var(--secondary-background-color);
      color: var(--secondary-text-color);
      font-size: 12px;
      font-weight: 500;
    }
    .editor-mode-toggle {
      font-size: 13px;
    }
    .action-editor,
    .advanced {
      border: 0;
      border-radius: 0;
      padding: 22px 0 0;
    }
    .action-editor .chips button.active {
      border-color: var(--primary-color);
      color: var(--primary-color);
    }
    .editor-disclosure {
      margin-top: 0;
      padding: 0;
      border: 0;
      border-top: 1px solid var(--divider-color);
      border-radius: 0;
    }
    .editor-disclosure > summary {
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 16px;
      padding: 18px 0;
      list-style: none;
    }
    .editor-disclosure > summary::-webkit-details-marker {
      display: none;
    }
    .editor-disclosure > summary::marker {
      content: "";
    }
    .disclosure-copy {
      min-width: 0;
    }
    .disclosure-copy strong {
      font-size: 16px;
    }
    .disclosure-copy small {
      font-size: 13px;
    }
    .disclosure-meta ha-icon {
      transition: transform 0.16s ease;
    }
    .editor-disclosure[open] .disclosure-meta ha-icon {
      transform: rotate(180deg);
    }
    .disclosure-body {
      padding: 0 0 22px;
    }
    .disclosure-body > .section-head {
      margin: 0 0 10px;
    }
    .editor-footer {
      position: sticky;
      z-index: 3;
      bottom: 0;
      margin: 0;
      padding: 14px 28px;
      display: flex;
      align-items: center;
      gap: 20px;
      background: var(--card-background-color);
      border-top: 1px solid var(--divider-color);
      box-shadow: 0 -8px 24px rgba(0, 0, 0, 0.12);
    }
    .editor-footer-preview {
      display: flex;
      align-items: center;
      gap: 10px;
      flex: 1;
      min-width: 0;
    }
    .editor-footer-preview ha-icon {
      flex: none;
      color: var(--primary-color);
    }
    .editor-footer-preview span {
      font-size: 13px;
      line-height: 1.35;
    }
    .footer-actions {
      flex: none;
    }
    @media (max-width: 700px) {
      ha-card {
        margin: 0;
        padding: 16px;
        min-height: 100vh;
        border-radius: 0;
      }
      .top {
        align-items: flex-start;
        flex-direction: column;
      }
      .create-actions {
        width: 100%;
      }
      .create-actions button {
        flex: 1;
      }
      .top h1 {
        font-size: 24px;
      }
      .next {
        flex-wrap: wrap;
      }
      .next small {
        width: 100%;
        margin-left: 32px;
      }
      .queue-tools {
        flex-direction: column;
      }
      .job {
        grid-template-columns: auto 1fr;
      }
      .row-actions {
        grid-column: 2;
      }
      .row-actions .quiet {
        flex: 1;
      }
      .overlay {
        padding: 0;
      }
      .dialog {
        width: 100%;
        height: 100%;
        max-height: none;
        border-radius: 0;
      }
      .two,
      .detail-summary,
      .timeline {
        grid-template-columns: 1fr;
      }
      .timeline > ha-icon {
        transform: rotate(90deg);
        justify-self: center;
      }
      .creation-kind {
        flex-direction: column;
      }
      dl {
        grid-template-columns: 1fr;
      }
      dd {
        margin-bottom: 8px;
      }
    }
    @media (max-width: 700px) {
      .editor-dialog {
        height: 100%;
        max-height: none;
        border-radius: 0;
      }
      .editor-header {
        padding: 16px;
      }
      .editor-body {
        padding: 0 16px 20px;
      }
      .editor-section > .section-head {
        align-items: flex-start;
        flex-wrap: wrap;
      }
      .section-tools {
        width: 100%;
        justify-content: space-between;
      }
      .editor-disclosure > summary {
        padding: 16px 0;
      }
      .disclosure-meta {
        gap: 6px;
      }
      .editor-footer {
        padding: 12px 16px;
        gap: 10px;
        align-items: stretch;
        flex-direction: column;
      }
      .editor-footer-preview {
        align-items: flex-start;
      }
      .footer-actions {
        justify-content: flex-end;
      }
      .footer-actions button {
        flex: 1;
      }
    }
    .queue-content,
    .job-body,
    .job-head,
    .editor-body {
      min-width: 0;
      overflow-wrap: anywhere;
    }
    .top .heading {
      min-width: 0;
    }
    .dialog {
      scroll-padding: 98px 0 120px;
    }
    .dialog input,
    .dialog select,
    .dialog textarea,
    .two > *,
    .delay-row > * {
      min-width: 0;
      max-width: 100%;
      box-sizing: border-box;
    }
    nav {
      flex-wrap: wrap;
      overflow: visible;
      align-items: stretch;
    }
    nav button {
      min-width: 0;
      justify-content: center;
    }
    @media (max-width: 870px) {
      .top {
        flex-wrap: wrap;
      }
      .heading .app-menu {
        display: inline-flex;
      }
      .dialog {
        scroll-padding-bottom: 180px;
      }
    }
    @media (max-width: 530px) {
      .top .heading {
        gap: 4px;
      }
      .top h1 {
        font-size: 22px;
      }
      .create-actions button {
        min-height: 44px;
      }
      nav {
        display: grid;
        grid-template-columns: repeat(4, minmax(0, 1fr)) 36px;
        gap: 2px;
      }
      nav button {
        flex-direction: column;
        padding: 8px 1px;
        gap: 4px;
        font-size: 12px;
      }
      nav button span {
        min-width: 16px;
        max-width: 100%;
        box-sizing: border-box;
        padding: 2px 6px;
      }
      .editor-footer-preview span {
        max-height: 4.2em;
        overflow: auto;
      }
      .dialog .delay-row {
        display: grid;
        grid-template-columns: 1fr 1fr;
      }
      .menu-wrap .menu {
        max-width: calc(100vw - 54px);
        max-height: 50vh;
        overflow: auto;
      }
      .editor-header h2 {
        max-width: calc(100% - 56px);
        font-size: 20px;
      }
      .job .job-head {
        flex-wrap: wrap;
      }
      .dialog input,
      .dialog textarea,
      .dialog select {
        font-size: 16px;
      }
    }
    :host {
      --action-text: color-mix(in srgb, var(--primary-color) 45%, var(--primary-text-color));
      --action-fill: color-mix(in srgb, var(--primary-color) 60%, black);
    }
    button.primary {
      color: white;
      background: var(--action-fill);
      border-color: var(--action-fill);
    }
    nav button.active,
    button.link,
    .segmented .active,
    .chips button.active {
      color: var(--action-text);
    }
    .review,
    button.warning {
      color: color-mix(in srgb, var(--warning-color) 35%, var(--primary-text-color));
    }
    button.danger,
    .status.failed,
    .error,
    .banner {
      color: color-mix(in srgb, var(--error-color) 45%, var(--primary-text-color));
    }
    .dialog .section-status,
    .queue-content .time {
      color: color-mix(in srgb, var(--secondary-text-color) 50%, var(--primary-text-color));
    }
    .dialog ha-selector {
      --mdc-theme-primary: var(--action-text);
      --primary-color: var(--action-text);
    }
    .dialog small,
    .editor-footer-preview span,
    .section-head small,
    .disclosure-copy small {
      color: color-mix(in srgb, var(--secondary-text-color) 70%, var(--primary-text-color));
    }
  `;
}

declare global {
  interface HTMLElementTagNameMap {
    "deferred-actions-panel": DeferredActionsPanel;
  }
}
