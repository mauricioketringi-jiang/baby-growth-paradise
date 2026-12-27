import { chromium } from "playwright";
import { preview, createServer } from "vite";
import assert from "node:assert/strict";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
const v = await createServer({
  server: { middlewareMode: true, hmr: false },
  appType: "custom",
});
try {
  const { quantile, zscore, table } = await v.ssrLoadModule("/src/Growth.tsx");
  for (const sex of ["男", "女"])
    for (const k of ["h", "w", "bmi"]) {
      const rows = table(sex, k);
      assert.equal(rows.length, 13);
      for (const [i, row] of rows.entries()) {
        assert.equal(row[0], 24 + i);
        for (const z of [-3, -1.880793608, 0, 1, 3])
          assert(Math.abs(zscore(row, quantile(row, z)) - z) < 1e-8);
        assert(
          Math.abs(zscore(row, 2 * quantile(row, 3) - quantile(row, 2)) - 4) <
            1e-7,
        );
      }
    }
  assert.equal(table("女", "h")[0][2], 85.7153);
  assert.equal(table("男", "bmi")[0][2], 16.0189);
  const { week, generate, shopping, nutrition } =
    await v.ssrLoadModule("/src/planning.ts");
  const { emptyExtra } = await v.ssrLoadModule("/src/extras.ts");
  const x = emptyExtra(),
    days = week("2026-12-31");
  x.menus = generate(x, days);
  for (const [k, d] of days.entries()) {
    assert.equal(new Set(x.menus[d]).size, 5);
    assert(!x.menus[d].includes(-1));
    if (k)
      for (const i of [0, 2, 4])
        assert.notEqual(x.menus[d][i], x.menus[days[k - 1]][i]);
  }
  x.menus = { [days[0]]: [0, -1, -1, -1, -1], [days[1]]: [0, -1, -1, -1, -1] };
  x.stock = [{ name: "香蕉", g: 30, flag: "普通" }];
  assert.equal(shopping(x, days).find((a) => a.name === "香蕉").need, 60);
  assert(nutrition(0).values.includes("112.7"));
  console.log("PASS WHO 78 行与 Z 反算、跨年周计划、库存扣减、营养估算");
} finally {
  await v.close();
}
const server = await preview({
  preview: { port: 4597, host: "127.0.0.1", strictPort: true },
});
const b = await chromium.launch({ channel: "msedge" });
const ctx = await b.newContext({ viewport: { width: 375, height: 812 } });
const p = await ctx.newPage(),
  errors = [];
p.on("console", (e) => {
  if (e.type() === "error") console.log(e.text().slice(0, 130));
});
p.on("pageerror", (err) => errors.push(err.message));
p.setDefaultTimeout(4500);
const temp = fs.mkdtempSync(path.join(os.tmpdir(), "v11-"));
const click = async (x) => {
  await p.getByRole("button", { name: x, exact: true }).first().click();
  await p.waitForTimeout(120);
};
const see = (x) => p.getByText(x).filter({ visible: true }).first().waitFor();
const label = (x) => p.getByLabel(x).first();
const fill = (k, v) => label(k).fill(v);
const width = async () =>
  assert.equal(
    await p.evaluate(() => document.documentElement.scrollWidth),
    375,
  );
const dl = async (x) => {
  const w = p.waitForEvent("download");
  await click(x);
  const a = await w;
  const f = path.join(temp, a.suggestedFilename());
  await a.saveAs(f);
  return f;
};
try {
  await p.goto("http://127.0.0.1:4597/");
  await p.evaluate(() => navigator.serviceWorker.ready);
  await click("我的");
  await click("营养食谱");
  await see("共 12 道");
  await width();
  await p.locator("input[type=search]").fill("香蕉");
  await see("共 2 道");
  await click("早餐");
  await see("共 1 道");
  await click("收藏菜品");
  await click("家庭食材");
  await fill("食材名称", "香蕉");
  await fill("克数", "50");
  await label("饮食限制").selectOption("过敏");
  await click("保存食材");
  await click("菜谱");
  await see("共 10 道");
  await click("家庭食材");
  await click("修改");
  await label("饮食限制").selectOption("普通");
  await click("保存食材");
  await click("每周食谱");
  await click("生成一周食谱");
  assert.equal(await p.locator(".mealrow select").count(), 35);
  await p.locator(".mealrow select").first().selectOption("0");
  await click("收藏搭配");
  await click("知道了");
  await width();
  await click("采购清单");
  await fill("食材名称", "测试采购");
  await fill("克数", "100");
  await click("添加采购");
  await p.locator("input[type=checkbox]").first().click();
  await p.waitForTimeout(150);
  await p.reload();
  await click("采购清单");
  assert(await p.locator("input[type=checkbox]").first().isChecked());
  await dl("导出清单");
  await click("饮食记录");
  await fill("吃了什么", "香蕉燕麦糊");
  await fill("过敏或不适反应", "无");
  await click("保存饮食记录");
  await see("吃了什么 ·");
  console.log("PASS 营养页、筛选、食材过敏、换菜、搭配、采购勾选、饮食记录");
  await click("今日陪玩");
  await click("15分钟");
  await see("体验第一轮");
  await p.getByText("自定义活动 ·").click();
  await p.getByPlaceholder("活动名称").fill("散步");
  await p.getByPlaceholder("分钟", { exact: true }).fill("10");
  await click("添加活动");
  await see("散步 ·");
  await click("绘本儿歌");
  await click("出版绘本");
  await see("9780399226908");
  await click("手指谣与节奏");
  await see("指尖开花");
  await click("儿歌");
  await click("加入列表");
  await click("播放列表");
  await see("1 / 1");
  await click("真人朗读");
  assert(
    await p
      .locator("audio")
      .first()
      .evaluate(async (a) => {
        await a.play();
        a.pause();
        return a.duration > 20;
      }),
  );
  await label("导入或替换朗读").setInputFiles("public/0.mp3");
  await see("已保存真人录音");
  await click("知道了");
  await click("我的");
  await fill("备份密码", "test passphrase");
  const zip = await dl("导出 ZIP"),
    json = await dl("导出 JSON");
  assert(!fs.readFileSync(json, "utf8").includes("散步"));
  await fill("备份密码", "bad password");
  await label("选择备份").setInputFiles(json);
  await see("密码错误");
  await click("知道了");
  for (const f of [zip, json]) {
    await fill("备份密码", "test passphrase");
    await label("选择备份").setInputFiles(f);
    await see("1 条饮食记录");
    await click("确认恢复");
    await see("今天玩什么");
    await click("我的");
  }
  await click("营养食谱");
  await click("饮食记录");
  await see("吃了什么 ·");
  console.log(
    "PASS 时间档、自定义、书目、播放列表、音频导入、加密 ZIP/JSON 双向恢复、错误密码",
  );
  await click("首页");
  await click("每月成长报告");
  await see("成长报告");
  await width();
  await click("我的");
  await click("发育里程碑");
  await click("30月");
  await dl("导出观察记录");
  await click("活动库");
  await p.getByText("早教卡片打印中心").click();
  await click("水果");
  assert.equal(await p.locator(".flash div").count(), 8);
  await p.evaluate(() => {
    window.print = () => {};
  });
  await click("打印 A4 卡片");
  await p.emulateMedia({ media: "print" });
  assert(await p.locator(".flash").isVisible());
  assert(!(await p.locator("nav").isVisible()));
  assert((await p.pdf({ preferCSSPageSize: true })).length > 1000);
  await p.emulateMedia({ media: "screen" });
  await ctx.setOffline(true);
  await p.reload();
  await click("我的");
  await click("营养食谱");
  await see("共 12 道");
  assert(
    await p.evaluate(async () => {
      const im = new Image();
      im.src = "./dishes.webp";
      await im.decode();
      return im.width > 0;
    }),
  );
  assert.deepEqual(errors, []);
  console.log("PASS 月报、观察导出、A4 卡片打印布局、离线食谱和图片");
} finally {
  await b.close();
  server.httpServer.close();
}
