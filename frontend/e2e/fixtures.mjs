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
    cwd: root, stdio: ["pipe", "ignore", "inherit", "pipe"],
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
  server: [async ({}, use) => {
    const profile = await mkdtemp(join(tmpdir(), "deferred-ha-"));
    let instance;
    try {
      instance = await start(profile);
      console.log("Testing HA", instance.version);
      await use({
        get current() { return instance; },
        restart: async () => {
          await instance.stop();
          instance = undefined;
          instance = await start(profile, true);
        },
      });
    } finally {
      try { await instance?.stop(); }
      finally { await rm(profile, { recursive: true, force: true }); }
    }
  }, { scope: "worker", timeout: 120_000 }],
  panel: async ({ page, server }, use, testInfo) => {
    const failures = [];
    // The restart test deliberately takes the browser offline. HA lazy-loads
    // its own disconnect dialog at that point. Match its exact failed URL,
    // keeping the console attachment and failing on any panel exception.
    const unavailable = new Set();
    const origin = server.current.url;
    page.on("requestfailed", request => {
      if (request.failure()?.errorText === "net::ERR_INTERNET_DISCONNECTED" &&
          request.url().startsWith(origin + "/frontend_latest/")) {
        unavailable.add("Failed to fetch dynamically imported module: " + request.url());
      }
    });
    page.on("websocket", socket => {
      const requests = new Map();
      socket.on("framesent", ({payload}) => {
        if (typeof payload !== "string") return;
        const {id, type} = JSON.parse(payload);
        if (id) requests.set(id, type);
      });
      socket.on("framereceived", ({payload}) => {
        if (typeof payload !== "string") return;
        const frame = JSON.parse(payload);
        for (const msg of Array.isArray(frame) ? frame : [frame]) {
          if (msg.error?.code === "unknown_command") log.push("Unknown WS command " + requests.get(msg.id));
        }
      });
    });
    const log = [];
    page.on("pageerror", error => failures.push(error.message));
    page.on("console", event => {
      if (event.type() === "error") log.push(event.text());
    });
    const panel = page.locator("deferred-actions-panel");
    await page.addInitScript(() => {
      window.addEventListener("unhandledrejection", (event) => {
        console.error("Unhandled rejection", event.reason?.code, event.reason?.message);
      });
    });
    await login(page, server, "admin");
    await expect(panel.locator("h1")).toHaveText("Deferred Actions", {timeout: 30_000});
    await use(panel);
    if (log.length) await testInfo.attach("console errors", { body: log.join("\n"), contentType: "text/plain" });
    expect(failures.filter(message => !unavailable.has(message)), log.join("\n")).toEqual([]);
    expect(log.filter(text => /deferred.actions/i.test(text))).toEqual([]);
  },
});

export async function login(page, server, role) {
  const { url, tokens } = server.current;
  await page.addInitScript(({ url, token }) => {
    if (location.origin !== url) return;
    localStorage.setItem("hassTokens", JSON.stringify({
      access_token: token, token_type: "Bearer", expires_in: 3600, expires: Date.now() + 3600000,
      hassUrl: url, clientId: url + "/",
    }));
  }, { url, token: tokens[role] });
  await page.goto(url + "/deferred-actions");
}

export async function command(page, operation, data = {}) {
  return page.locator("home-assistant").evaluate((root, { operation, data }) =>
    root.hass.callWS({ type: "deferred_actions/" + operation, data }), { operation, data });
}

export { expect };
