import { chromium } from "playwright";
import { preview } from "vite";
import assert from "node:assert/strict";
import fs from "node:fs";
import { setTimeout as sleep } from "node:timers/promises";
const logFile = "stability-" + Date.now() + ".jsonl";
const start = Date.now();
const log = (status, data = {}) =>
  fs.appendFileSync(
    logFile,
    JSON.stringify({
      iso: new Date().toISOString(),
      elapsed: Date.now() - start,
      status,
      ...data,
    }) + "\n",
  );
log("start", { pid: process.pid, targetHours: 72 });
const server = await preview({
  preview: { port: 4599, host: "127.0.0.1", strictPort: true },
});
const ctx = await chromium.launchPersistentContext("", {
  channel: "msedge",
  headless: true,
  viewport: { width: 375, height: 812 },
});
const p = await ctx.newPage();
p.setDefaultTimeout(15000);
let errors = 0,
  last = start,
  elapsed = 0,
  i = 0;
p.on("pageerror", (e) => {
  errors++;
  log("error", { message: e.message });
});
try {
  await p.goto("http://127.0.0.1:4599/#/nutrition");
  await p.evaluate(async () => {
    await navigator.serviceWorker.ready;
  });
  while (true) {
    const gap = Date.now() - last;
    last = Date.now();
    if (gap > 360000) {
      errors++;
      log("gap", { gap });
    }
    elapsed += Math.min(300000, gap);
    const offline = i % 2 === 1;
    await ctx.setOffline(offline);
    await p.reload();
    await p.getByRole("button", { name: "家庭食材", exact: true }).click();
    await p.getByLabel("克数").fill(String(i + 1));
    await p.getByRole("button", { name: "保存食材" }).click();
    await p.getByText("燕麦 · " + (i + 1) + " g").waitFor();
    await p.reload();
    await p.getByRole("button", { name: "家庭食材", exact: true }).click();
    await p.getByText("燕麦 · " + (i + 1) + " g").waitFor();
    assert.equal(
      await p.evaluate(() => document.documentElement.scrollWidth),
      375,
    );
    log("sample", {
      i,
      offline,
      errors,
      elapsedChecked: elapsed,
      heap: await p.evaluate(() => performance.memory?.usedJSHeapSize),
    });
    if (elapsed >= 72 * 3600000) break;
    i++;
    await sleep(Math.max(0, 300000 - (Date.now() - last)));
  }
  log(errors ? "failed" : "passed", { errors });
} catch (e) {
  log("failed", { message: e.message });
  process.exitCode = 1;
} finally {
  await ctx.close();
  server.httpServer.close();
}
