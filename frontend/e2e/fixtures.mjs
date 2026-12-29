import { spawn } from "node:child_process";
import { once } from "node:events";
import { mkdtemp, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { test as base, expect } from "@playwright/test";

const root = fileURLToPath(new URL("../../", import.meta.url));

async function start(profile, restart = false) {
  const child = spawn(process.env.HA_PYTHON || "python", ["scripts/ha_harness.py", profile], {
    env: { ...process.env, HA_RESTART_PROBE: restart ? "1" : "" },
    cwd: root,
    stdio: ["pipe", "ignore", "inherit", "pipe"],
  });
  const exit = once(child, "exit");
  const stop = async () => {
    if (child.exitCode === null) child.stdin.end("stop\n");
    const timeout = setTimeout(() => child.kill("SIGKILL"), 20_000);
    const [code] = await exit.finally(() => clearTimeout(timeout));
    expect(code, "Home Assistant must shut down cleanly").toBe(0);
  };
  let message = "";
  try {
    for await (const chunk of child.stdio[3]) message += chunk;
    if (!message) throw new Error("HA did not start");
    return { ...JSON.parse(message), stop };
  } catch (error) {
    await stop();
    throw error;
  }
}

export const test = base.extend({
  server: [
    async ({}, use) => {
      const profile = await mkdtemp(join(tmpdir(), "deferred-ha-"));
      let instance;
      try {
        instance = await start(profile);
        console.log("Testing HA", instance.version);
        await use({
          get current() {
            return instance;
          },
          restart: async () => {
            await instance.stop();
            instance = undefined;
            instance = await start(profile, true);
          },
        });
      } finally {
        try {
          await instance?.stop();
        } finally {
          await rm(profile, { recursive: true, force: true });
        }
      }
    },
    { scope: "worker", timeout: 120_000 },
  ],
  panel: async ({ page, server, browserName }, use, testInfo) => {
    const failures = [];
    // The restart test deliberately takes the browser offline. HA lazy-loads
    // its own disconnect dialog at that point. Match its exact failed URL,
    // keeping the console attachment and failing on any panel exception.
    const unavailable = new Set();
    const origin = server.current.url;
    page.on("requestfailed", (request) => {
      if (!testInfo.tags.includes("@offline") || !request.url().startsWith(origin + "/frontend_latest/"))
        return;
      const failure = request.failure()?.errorText;
      if (failure === "net::ERR_INTERNET_DISCONNECTED") {
        unavailable.add("Failed to fetch dynamically imported module: " + request.url());
      } else if (
        browserName === "webkit" &&
        request.resourceType() === "script" &&
        failure === "WebKit encountered an internal error"
      ) {
        // WebKit's pageerror has no URL. Only allow it when we saw the
        // corresponding failed HA shell module during the offline test.
        unavailable.add("TypeError: Importing a module script failed.");
      }
    });
    // HA 2024.12 and 2025.12 ha-sidebar also unsubscribes its old persistent notification
    // ID after reconnect. Only account for that precise WS response and its
    // corresponding rejection, never for a panel or unknown subscription.
    const notificationIds = new Set();
    let staleSidebarResponses = 0;
    const subscribedSockets = new Set();
    let liveSubscriptions;
    page.on("websocket", (socket) => {
      const requests = new Map();
      const previousNotifications = new Set(notificationIds);
      const sidebarUnsubscribes = new Set();
      // HA can remove and remount a custom panel while finishing startup.
      // Count live streams on each socket, including any requests in flight.
      const subscriptions = new Set();
      const panelUnsubscribes = new Set();
      socket.on("close", () => subscriptions.clear());
      socket.on("framesent", ({ payload }) => {
        if (typeof payload !== "string") return;
        const { id, type, subscription } = JSON.parse(payload);
        if (!id) return;
        if (type === "persistent_notification/subscribe") notificationIds.add(id);
        // IDs restart on each socket. An old sidebar ID may now belong
        // to an unrelated one-off request such as frontend/get_translations.
        if (
          type === "unsubscribe_events" &&
          previousNotifications.has(subscription) &&
          requests.get(subscription) !== "deferred_actions/subscribe"
        )
          sidebarUnsubscribes.add(id);
        if (type === "deferred_actions/subscribe") {
          if (subscriptions.size) failures.push("Duplicate panel subscription");
          subscriptions.add(id);
        }
        if (type === "unsubscribe_events" && subscriptions.delete(subscription)) {
          panelUnsubscribes.add(id);
        }
        requests.set(id, type);
      });
      socket.on("framereceived", ({ payload }) => {
        if (typeof payload !== "string") return;
        const frame = JSON.parse(payload);
        for (const msg of Array.isArray(frame) ? frame : [frame]) {
          const type = requests.get(msg.id);
          if (msg.error?.code === "unknown_command") log.push("Unknown WS command " + type);
          if (msg.type === "result" && type === "deferred_actions/subscribe") {
            if (msg.success) {
              subscribedSockets.add(socket);
              liveSubscriptions = subscriptions;
            } else failures.push("Panel subscription rejected: " + msg.error?.code);
          }
          if (msg.error && panelUnsubscribes.has(msg.id)) {
            failures.push("Panel unsubscribe rejected: " + msg.error.code);
          }
          if (
            msg.error?.code === "not_found" &&
            msg.error.message === "Subscription not found." &&
            sidebarUnsubscribes.has(msg.id)
          )
            staleSidebarResponses++;
        }
      });
    });
    const log = [];
    const legacy = /^202[45]\.12\./.test(server.current.version);
    const webkitThemeMessage =
      legacy && browserName === "webkit"
        ? "null is not an object (evaluating 'this.hass.config.recovery_mode')"
        : undefined;
    let requestedPanel = false;
    let initialThemeError;
    let webkitThemeStack;
    page.on("request", (request) => {
      if (request.url().startsWith(origin + "/deferred_actions_frontend/")) requestedPanel = true;
    });
    page.on("pageerror", (error) => {
      // HA can receive its initial theme before its config. Require the exact
      // shell stack before the first panel request and one clean second load.
      if (legacy && !requestedPanel && !initialThemeError) {
        if (
          browserName === "chromium" &&
          error.message === "Cannot read properties of null (reading 'recovery_mode')" &&
          ["HTMLElement", "n"].some((owner) =>
            error.stack?.includes(`at ${owner}._applyTheme (${origin}/frontend_latest/app.`),
          )
        ) {
          initialThemeError = error.stack;
          return;
        }
        // WebKit reports only the HA promise dispatcher here. Also require
        // the original rejection's first frame from the same HA instance.
        if (
          webkitThemeStack &&
          error.message === `TypeError: ${webkitThemeMessage}` &&
          error.stack?.includes(`at unknown (${origin}/frontend_latest/core.`)
        ) {
          initialThemeError = webkitThemeStack + "\n" + error.stack;
          return;
        }
      }
      failures.push(error.message);
    });
    page.on("console", (event) => {
      if (event.type() === "error") log.push(event.text());
      if (
        webkitThemeMessage &&
        !requestedPanel &&
        event.type() === "debug" &&
        event.text().startsWith(`HA theme rejection _applyTheme@${origin}/frontend_latest/app.`)
      ) {
        webkitThemeStack = event.text();
      }
    });
    const panel = page.locator("deferred-actions-panel");
    const launchTransition = server.current.version.startsWith("2025.12.");
    await page.addInitScript(({ oldHA, launchTransition, webkitThemeMessage }) => {
      // HA 2025.12 sometimes asks twice to remove the same splash screen.
      // Observe both calls without changing their arguments or results.
      // Only the first transition's ready promise can be superseded.
      let superseded;
      if (launchTransition && document.startViewTransition) {
        const original = document.startViewTransition;
        let first;
        document.startViewTransition = function (...args) {
          const screen = document.getElementById("ha-launch-screen");
          const transition = original.apply(this, args);
          if (screen && new Error().stack?.includes(location.origin + "/frontend_latest/app.")) {
            if (first?.screen === screen) {
              superseded = first.transition.ready;
              document.startViewTransition = original;
              first = undefined;
            } else {
              first = { screen, transition };
            }
          }
          return transition;
        };
      }
      window.addEventListener("unhandledrejection", (event) => {
        console.error("Unhandled rejection", event.reason?.code, event.reason?.message);
        if (
          webkitThemeMessage &&
          event.reason?.name === "TypeError" &&
          event.reason.message === webkitThemeMessage
        ) {
          console.debug("HA theme rejection", event.reason.stack);
        }
        if (
          superseded &&
          event.promise === superseded &&
          event.reason?.name === "AbortError" &&
          [
            "Old view transition aborted by new view transition.",
            "Transition was skipped. New ViewTransition started",
          ].includes(event.reason.message)
        ) {
          // HA's crash reporter would try to load the injected WebKit
          // stack frame via web-inspector://. Keep this one in the test log.
          event.preventDefault();
          event.stopImmediatePropagation();
        }
        if (
          oldHA &&
          event.reason?.code === "not_found" &&
          event.reason?.message === "Subscription not found."
        ) {
          // The exact WS owner and count are checked below, since Chromium
          // only reports the bare string "Object" to pageerror.
          event.preventDefault();
        }
      });
    }, { oldHA: legacy, launchTransition, webkitThemeMessage });
    await login(page, server, "admin");
    await expect(panel.locator("h1")).toHaveText("Deferred Actions", { timeout: 30_000 });
    if (initialThemeError) {
      await testInfo.attach("HA launch theme error", { body: initialThemeError, contentType: "text/plain" });
      // Let the first shell finish its outstanding requests. Reloading
      // while they are in flight causes WebKit to reject those fetches.
      await expect.poll(() => panel.evaluate((element) => element.nativeReady)).toBe(true);
      await page.waitForLoadState("networkidle", { timeout: 15_000 });
      await page.reload();
      await expect(panel.locator("h1")).toHaveText("Deferred Actions", { timeout: 30_000 });
    }
    await use(panel);
    if (log.length)
      await testInfo.attach("console errors", { body: log.join("\n"), contentType: "text/plain" });
    const stale = log.filter((line) => line === "Unhandled rejection not_found Subscription not found.");
    if (testInfo.tags.includes("@offline")) {
      expect(subscribedSockets.size).toBeGreaterThanOrEqual(2);
      expect(liveSubscriptions?.size).toBe(1);
    }
    if (stale.length) {
      expect(legacy && testInfo.tags.includes("@offline")).toBe(true);
      expect(staleSidebarResponses).toBe(1);
      expect(stale).toHaveLength(1);
    }
    expect(
      failures.filter((message) => !unavailable.has(message)),
      log.join("\n"),
    ).toEqual([]);
    expect(log.filter((text) => /deferred.actions/i.test(text))).toEqual([]);
  },
});

export async function login(page, server, role) {
  const { url, tokens } = server.current;
  await page.addInitScript(
    ({ url, token }) => {
      if (location.origin !== url) return;
      localStorage.setItem(
        "hassTokens",
        JSON.stringify({
          access_token: token,
          token_type: "Bearer",
          expires_in: 3600,
          expires: Date.now() + 3600000,
          hassUrl: url,
          clientId: url + "/",
        }),
      );
    },
    { url, token: tokens[role] },
  );
  await page.goto(url + "/deferred-actions");
}

export async function command(page, operation, data = {}) {
  return page
    .locator("home-assistant")
    .evaluate(
      (root, { operation, data }) => root.hass.callWS({ type: "deferred_actions/" + operation, data }),
      { operation, data },
    );
}

export { expect };
