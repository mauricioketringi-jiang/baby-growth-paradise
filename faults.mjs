import { chromium } from "playwright";
import { preview } from "vite";
import assert from "node:assert/strict";
const server = await preview({
  preview: { port: 4584, host: "127.0.0.1", strictPort: true },
});
const browser = await chromium.launch({ channel: "msedge" });
const url = "http://127.0.0.1:4584/";
try {
  const blocked = await browser.newPage();
  await blocked.addInitScript(() => {
    Object.defineProperty(window, "indexedDB", { value: undefined });
  });
  await blocked.goto(url);
  await blocked.getByText("无法打开本地数据库").waitFor({ timeout: 5000 });
  console.log("PASS IndexedDB 不可用提示");
  const p = await browser.newPage();
  p.setDefaultTimeout(5000);
  await p.addInitScript(() => {
    navigator.serviceWorker.register = async () => {
      throw Error("模拟失败");
    };
  });
  await p.goto(url);
  await p.getByText("离线服务注册失败").waitFor();
  await p.getByText("知道了").click();
  await p.getByText("系统设置", { exact: true }).first().click();
  await p.getByLabel("昵称").fill("测试宝宝");
  await p.getByLabel("出生日期").fill("2099-01-01");
  assert(!(await p.getByLabel("出生日期").evaluate((e) => e.checkValidity())));
  await p.getByLabel("出生日期").fill("2024-04-02");
  await p.getByLabel("性别").selectOption("男");
  await p.getByLabel("头像").setInputFiles({
    name: "bad.png",
    mimeType: "image/png",
    buffer: Buffer.from("invalid"),
  });
  await p.getByText("图片无法读取").waitFor();
  await p.getByText("知道了").click();
  await p.evaluate(() => {
    IDBObjectStore.prototype.put = () => {
      throw new DOMException("full", "QuotaExceededError");
    };
  });
  await p.getByText("保存资料").click();
  await p.getByText("无法保存").waitFor();
  console.log("PASS 注册异常、未来生日、损坏图片及写入空间不足提示");
  const ctx = await browser.newContext();
  const a = await ctx.newPage(),
    b = await ctx.newPage();
  for (const page of [a, b]) {
    await page.goto(url);
    await page.getByText("活动课程库", { exact: true }).first().click();
    await page.waitForTimeout(250);
  }
  await a.getByRole("button", { name: "收藏", exact: true }).first().click();
  await a.getByLabel("取消收藏").waitFor();
  await b.getByRole("button", { name: "收藏", exact: true }).nth(1).click();
  await b.getByText("另一个标签页").waitFor({ timeout: 4000 });
  console.log("PASS 标签页并发写保护");
} finally {
  await browser.close();
  server.httpServer.close();
}
