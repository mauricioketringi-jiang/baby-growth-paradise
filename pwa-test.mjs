import { chromium } from "playwright";
import { preview } from "vite";
import assert from "node:assert/strict";
let server;
const url = "http://127.0.0.1:4598/";
const launch = async (dir) => {
  if (server) await new Promise((resolve) => server.httpServer.close(resolve));
  server = await preview({
    build: { outDir: dir },
    preview: { host: "127.0.0.1", port: 4598, strictPort: true },
  });
};
const b = await chromium.launchPersistentContext("", {
  channel: "msedge",
  headless: true,
});
try {
  await launch("../baby-growth-paradise/dist");
  const ctx = b;
  let p = await ctx.newPage();
  p.setDefaultTimeout(12000);
  await p.goto(url);
  await p.evaluate(async () => {
    await navigator.serviceWorker.ready;
  });
  await p.reload();
  assert(!(await p.getByText("营养食谱", { exact: true }).count()));
  await launch("dist");
  await p.evaluate(async () => {
    const r = await navigator.serviceWorker.ready;
    await r.update();
  });
  await p.waitForFunction(
    async () => !!(await navigator.serviceWorker.ready).waiting,
  );
  const worker = await p.evaluateHandle(
    async () => (await navigator.serviceWorker.ready).waiting,
  );
  console.log("ready to activate");
  await p.close();
  await new Promise((r) => setTimeout(r, 1500));
  p = await ctx.newPage();
  p.on("pageerror", (e) => console.log(e.message));
  p.on("console", (m) => console.log(m.text().slice(0, 120)));
  await p.goto(url);
  console.log(
    (await p.locator("body").innerText()).slice(0, 160),
    await p.locator("script").first().getAttribute("src"),
  );
  p.setDefaultTimeout(6000);
  await p.getByRole("button", { name: "营养食谱" }).first().waitFor();
  console.log("PASS 实际 V1.0 SW 安装、切换 V1.1、关闭旧页面后使用新资源");
  const client = await ctx.newCDPSession(p);
  await client.send("Page.enable");
  const { installabilityErrors: errors } = await client.send(
    "Page.getInstallabilityErrors",
  );
  console.log("installability", errors);
  assert.equal(errors.length, 0);
  const { url: manifest } = await client.send("Page.getAppManifest");
  assert(manifest.endsWith("manifest.webmanifest"));
  await ctx.setOffline(true);
  await p.reload();
  await p.getByRole("button", { name: "营养食谱" }).first().click();
  await p.getByText("共 12 道", { exact: false }).waitFor();
  console.log("PASS 安装条件、离线更新后访问");
} finally {
  await b.close();
  server?.httpServer.close();
}
