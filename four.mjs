import { chromium } from "playwright";
import assert from "node:assert/strict";
import { preview } from "vite";
import path from "node:path";
const server = await preview({
  preview: { port: 4595, host: "127.0.0.1", strictPort: true },
});
const url = "http://127.0.0.1:4595/";
const b = await chromium.launch({ channel: "msedge" });
const ctx = await b.newContext({
  viewport: { width: 375, height: 812 },
  permissions: ["clipboard-write", "clipboard-read"],
});
ctx.setDefaultTimeout(5500);
const p = await ctx.newPage();
const btn = (x, page = p) =>
  page.getByRole("button", { name: x, exact: true }).first();
const click = async (x) => {
  await btn(x).click();
  await p.waitForTimeout(120);
};
const see = (x) => p.getByText(x).first().waitFor();
const one = (q) => p.locator(q).first();
const snapshot = (page) =>
  page.evaluate(
    async () =>
      new Promise((res, rej) => {
        const req = indexedDB.open("paradise");
        req.onsuccess = () => {
          const db = req.result;
          const r = db
            .transaction("family")
            .objectStore("family")
            .get("current");
          r.onsuccess = () => {
            res(r.result);
            db.close();
          };
          r.onerror = rej;
        };
      }),
  );
try {
  await p.goto(url);
  await see("这是24月龄示例计划");
  for (const x of ["首页", "今日陪玩", "活动库", "绘本儿歌", "我的"]) {
    await p.locator("nav").getByText(x, { exact: true }).click();
    await p.reload();
    await p.locator("nav .chosen").getByText(x, { exact: true }).waitFor();
    assert(
      await p.evaluate(
        () =>
          document.documentElement.scrollWidth === 375 &&
          [...document.querySelectorAll("nav button")].every(
            (e) =>
              e.scrollWidth <= e.clientWidth &&
              e.getBoundingClientRect().bottom <= innerHeight,
          ),
      ),
    );
    if (["首页", "今日陪玩"].includes(x)) {
      assert.equal(await p.locator(".activity").count(), 3);
      const badges = await p.locator(".badge").allTextContents();
      assert(
        badges[0] === "大运动" &&
          ["精细动作", "认知启蒙"].includes(badges[1]) &&
          badges[2] === "语言启蒙",
      );
      assert(
        (await p.locator(".foot small").allTextContents()).every((t) =>
          t.startsWith("24"),
        ),
      );
    }
    if (x === "活动库")
      assert(
        await one(".filters").evaluate((e) => e.scrollWidth > e.clientWidth),
      );
  }
  console.log("PASS 375px 五入口、刷新、无横向溢出、示例分组、滑动筛选");
  await click("首页");
  await click("查看活动");
  const title = await one(".sticky b").innerText();
  assert(
    await one("section").evaluate(
      (e) => e.clientHeight === innerHeight && e.scrollWidth <= e.clientWidth,
    ),
  );
  await click("完成打卡");
  await see("请先建档");
  await click("知道了");
  assert(!(await snapshot(p)));
  await click("分享");
  await see("已复制，可发给家人");
  const copied = await p.evaluate(() => navigator.clipboard.readText());
  assert.equal(copied, p.url());
  const other = await ctx.newPage();
  await other.goto(copied);
  await other.locator(".sticky b").waitFor();
  assert.equal(await other.locator(".sticky b").innerText(), title);
  await other.close();
  await click("知道了");
  await click("关闭");
  await click("填写出生日期");
  await p.getByLabel("出生日期").waitFor();
  console.log("PASS 全屏详情、拦截打卡、未写示例、剪贴板直达、建档入口");
  const old = await b.newContext({ serviceWorkers: "block" });
  const q = await old.newPage();
  q.setDefaultTimeout(5000);
  const tap = async (x) => {
    await btn(x, q).click();
    await q.waitForTimeout(130);
  };
  await q.route(url + "**", (r) => {
    let file = new URL(r.request().url()).pathname.slice(1) || "index.html";
    return r.fulfill({ path: path.join("../baby-growth-paradise/dist", file) });
  });
  await q.goto(url);
  await tap("系统设置");
  const days = (n) => {
    const d = new Date();
    d.setDate(d.getDate() - n);
    return new Date(+d - d.getTimezoneOffset() * 60000)
      .toISOString()
      .slice(0, 10);
  };
  await q.getByLabel("昵称").fill("升级测试");
  await q.getByLabel("出生日期").fill(days(915));
  await q.getByLabel("性别").selectOption("女");
  await q.getByLabel("头像").setInputFiles("public/192.png");
  await q.waitForTimeout(180);
  await tap("保存资料");
  await q.getByLabel("收藏", { exact: true }).first().click();
  await q.waitForTimeout(150);
  await tap("查看活动");
  await tap("开始活动");
  await tap("完成活动");
  await tap("成长档案");
  await tap("＋ 新增日记");
  await q.getByLabel("照片").setInputFiles("public/512.png");
  await q.waitForTimeout(120);
  await q.getByLabel("标题").fill("升级前日记");
  await q.getByLabel("日期").fill(days(40));
  await tap("保存记录");
  const before = await snapshot(q);
  assert(
    Object.values(before.plays).some((p) => p.status === "COMPLETED") &&
      before.entries.length === 1,
  );
  assert.equal(Object.keys(before.images).length, 2);
  assert.equal(before.fav.length, 1);
  await q.unrouteAll();
  await q.goto(url + "?upgrade=1");
  const banner = q.getByText("成长记录只保存在本机，建议导出备份");
  await banner.waitFor();
  assert.deepEqual(await snapshot(q), before);
  await tap("营养食谱");
  await tap("每周食谱");
  await tap("生成一周食谱");
  const { extra, version, ...rest } = await snapshot(q);
  assert.equal(version, 2);
  assert.deepEqual({ ...rest, version: 1 }, before);
  await tap("首页");
  await q.getByLabel("关闭备份提醒").click();
  await q.reload();
  await q.getByText("升级测试", { exact: true }).waitFor();
  assert.equal(await banner.count(), 0);
  for (const n of [29, 30]) {
    await q.evaluate((date) => {
      localStorage.removeItem("paradise.reminderDismissed");
      localStorage.setItem("paradise.lastExport", date);
    }, days(n));
    await q.reload();
    await q.getByText("升级测试", { exact: true }).waitFor();
    assert.equal(await banner.count(), Number(n === 30));
  }
  const dl = q.waitForEvent("download");
  await tap("导出备份");
  assert.equal(
    (await dl).suggestedFilename(),
    "baby-growth-backup-" + days(0).replaceAll("-", "") + ".json",
  );
  await q.reload();
  await q.getByText("升级测试", { exact: true }).waitFor();
  assert.equal(await banner.count(), 0);
  console.log(
    "PASS 旧版资料、打卡、日记快照一致，关闭提醒、29/30天边界、直接下载和文件名",
  );
} finally {
  await b.close();
  server.httpServer.close();
}
