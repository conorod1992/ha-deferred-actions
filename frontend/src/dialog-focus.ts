/** Keep the panel's own dialogs keyboard accessible without making HA pickers inert. */
const controls =
  "button:enabled,summary,select:enabled,input:enabled:not([type=hidden]),textarea:enabled,[tabindex='0']";

export class DialogFocus {
  private active?: HTMLElement;
  private source?: HTMLElement;
  private readonly returnTo = new WeakMap<HTMLElement, HTMLElement>();

  capture(root: ShadowRoot): void {
    const source = root.activeElement as HTMLElement | null;
    this.source =
      source?.closest(".menu-wrap")?.querySelector<HTMLButtonElement>("button.icon") ?? source ?? undefined;
  }

  update(root: ShadowRoot): void {
    const dialogs = Array.from(root.querySelectorAll<HTMLElement>(".overlay > .dialog"));
    const next = dialogs.at(-1);
    if (this.active === next) return;
    const previous = this.active;
    this.active = next;
    for (const dialog of dialogs) dialog.inert = dialog !== next;
    const restore = previous && this.returnTo.get(previous);
    if (previous && !previous.isConnected) {
      this.returnTo.delete(previous);
      if (restore?.isConnected && (!next || next.contains(restore))) {
        restore.focus({ preventScroll: true });
        return;
      }
    }
    if (next) {
      if (this.source) this.returnTo.set(next, this.source);
      const initial =
        next.querySelector<HTMLElement>("input[name=name], input[name=date], input[name=minutes]") ??
        next.querySelector<HTMLElement>("header button") ??
        next;
      initial.focus({ preventScroll: true });
    } else {
      root.querySelector<HTMLElement>(".create-actions .primary")?.focus({ preventScroll: true });
    }
  }

  handleKey(event: KeyboardEvent, dismiss: () => void): void {
    const dialog = this.active;
    if (!dialog || event.defaultPrevented) return;
    const path = event.composedPath();
    if (!path.includes(dialog)) return;
    if (event.key === "Escape") {
      // HA owns its popovers and nested picker dialogs.
      if (
        path.some(
          (node) =>
            node instanceof Element &&
            node.matches(
              "[role=combobox][aria-expanded=true], [popover]:popover-open, ha-dialog, ha-picker-combo-box",
            ),
        )
      )
        return;
      event.preventDefault();
      event.stopPropagation();
      dismiss();
    } else if (event.key === "Tab") {
      const buttons = Array.from(dialog.querySelectorAll<HTMLElement>(controls)).filter(
        (el) => el.getClientRects().length > 0 && !el.closest("[inert]"),
      );
      const first = buttons[0];
      const last = buttons.at(-1);
      if (!first || !last) {
        event.preventDefault();
        dialog.focus();
      } else if (event.shiftKey && path.includes(first)) {
        event.preventDefault();
        last.focus();
      } else if (!event.shiftKey && path.includes(last)) {
        event.preventDefault();
        first.focus();
      }
    }
  }
}
