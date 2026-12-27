import { chromium, webkit } from "playwright";
import { preview } from "vite";
import assert from "node:assert/strict";
import fs from "node:fs";
import { unzipSync, zipSync } from "fflate";
import os from "node:os";
import path from "node:path";
const temp = fs.mkdtempSync(path.join(os.tmpdir(), "paradise-"));
const server = await preview({
  preview: { port: 4583, host: "127.0.0.1", strictPort: true },
});
const b =
  process.env.BROWSER === "webkit"
    ? await webkit.launch()
    : await chromium.launch({
        channel: process.env.BROWSER || "msedge",
        headless: true,
      });
const ctx = await b.newContext({ viewport: { width: 1440, height: 990 } });
const p = await ctx.newPage(),
  errors = [],
  outside = [];
p.setDefaultTimeout(8500);
p.on("pageerror", (e) => {
  errors.push(e);
  console.log(e.message);
});
p.on("console", (e) => {
  if (e.type() === "error") console.log(e.text().slice(0, 150));
});
ctx.on("request", (r) => {
  if (/^http/.test(r.url()) && !r.url().startsWith("http://127.0.0.1:4583/"))
    outside.push(r.url());
});
p.on("dialog", (d) => d.accept());
const loc = (x) => p.locator(x),
  txt = (x) => p.getByText(x, { exact: true }).first(),
  click = async (x) => {
    await txt(x).click();
    await p.waitForTimeout(100);
  },
  label = (x) => p.getByLabel(x).first(),
  fill = (x, v) => label(x).fill(v),
  see = (x) => p.getByText(x).first().waitFor(),
  ok = (x) => console.log("PASS", x);
try {
  await p.goto("http://127.0.0.1:4583/");
  await see("这是24月龄示例计划");
  await p.evaluate(async () => {
    await navigator.serviceWorker.ready;
  });
  await p.reload();
  await click("系统设置");
  await fill("昵称", "测试果果");
  const birth = new Date();
  birth.setDate(1);
  birth.setMonth(birth.getMonth() - 30);
  await fill("出生日期", birth.toISOString().slice(0, 8) + "01");
  await label("性别").selectOption("女");
  await label("头像").setInputFiles("public/192.png");
  await p.waitForTimeout(200);
  await click("保存资料");
  await see("测试果果");
  await p.reload();
  await see("测试果果");
  await click("系统设置");
  await fill("昵称", "测试团团");
  await click("保存资料");
  await see("测试团团");
  ok("资料新增修改及持久化");
  await p.screenshot({ path: path.join(temp, "home.png") });
  console.log(temp);
  assert.equal(await loc(".activity").count(), 3);
  let names = () => loc(".activity h3").allTextContents(),
    before = await names();
  await click("今日陪玩");
  await click("查看活动");
  await click("更换活动");
  assert.notDeepEqual(await names(), before);
  await click("查看活动");
  await click("开始活动");
  await click("下一步");
  await click("上一步");
  await fill("记录表现", "主动要求再玩一次");
  await fill("备注", "一起拍手");
  await click("保存记录");
  await p.reload();
  await click("继续");
  await click("完成活动");
  await click("今日陪玩");
  await see("主动要求再玩一次");
  await loc(".activity").nth(1).getByText("查看活动").click();
  await click("跳过活动");
  await see("已跳过");
  ok("推荐、更换、状态、表现和备注");
  await click("活动课程库");
  assert.equal(await loc(".activity").count(), 60);
  await label("场景").selectOption("home");
  await label("月龄").selectOption("24");
  await label("活动领域").selectOption("语言启蒙");
  await loc("input[type=search]").fill("打电话");
  assert.equal(await loc(".activity").count(), 1);
  await label("收藏").click();
  await p.waitForTimeout(120);
  await click("重置");
  await click("仅收藏");
  assert.equal(await loc(".activity").count(), 1);
  ok("组合筛选、搜索和收藏");
  await click("绘本与儿歌");
  await loc("input[type=search]").fill("小兔借伞");
  assert.equal(await loc(".cover").count(), 1);
  await click("儿歌");
  async function play() {
    const seconds = await loc("audio")
      .first()
      .evaluate(async (el) => {
        await el.play();
        el.currentTime = 3;
        await new Promise((r) => setTimeout(r, 300));
        el.pause();
        return el.currentTime;
      });
    assert(seconds >= 3);
  }
  await play();
  assert.equal(await loc("audio").count(), 30);
  await loc("audio").evaluateAll(async (els) => {
    for (const el of els) {
      await el.play();
      el.pause();
      if (Math.abs(el.duration - 10) > 0.1) throw Error("音频时长异常");
    }
  });
  ok("绘本和音频播放暂停跳转");
  await click("发育里程碑");
  await click("语言沟通");
  await loc("details.paper summary").first().click();
  await click("新增观察");
  await label("观察状态").selectOption("WITH_HELP");
  await fill("家长备注", "能指出小猫");
  await click("保存记录");
  await see("能指出小猫");
  await click("编辑");
  await label("观察状态").selectOption("INDEPENDENT");
  await click("保存记录");
  await loc("details.paper[open] summary")
    .getByText(/独立完成/)
    .waitFor();
  await click("新增观察");
  await click("保存记录");
  await see("历史 2 条");
  ok("观察新增、修改、历史");
  await click("成长档案");
  for (const kind of ["日记", "第一次"]) {
    await click(kind);
    for (let i = 0; i < 2; i++) {
      await click("＋ 新增" + kind);
      await fill("标题", kind + "测试" + i);
      await fill("内容", "散步看见小花");
      await fill("标签", "户外");
      await label("照片").setInputFiles("public/512.png");
      await p.waitForTimeout(200);
      await click("保存记录");
      await see(kind + "测试" + i);
    }
    await click("编辑");
    await fill("标题", "修改" + kind);
    await click("保存记录");
    await see("修改" + kind);
    await click("删除");
    assert.equal(await loc("article img").count(), 1);
  }
  ok("日记及第一次增改删和图片");
  await click("测量");
  for (let i = 0; i < 3; i++) {
    await click("＋ 新增测量");
    await fill("站立身高", "9" + i);
    await fill("体重", "13");
    await fill(
      "日期",
      new Date(Date.now() - 86400000 * (3 - i)).toISOString().slice(0, 10),
    );
    await click("保存记录");
  }
  await click("编辑");
  await fill("体重", "13.5");
  await click("保存记录");
  await see("13.5 kg");
  await click("删除");
  await loc("article svg").nth(2).waitFor();
  assert.equal(await loc("article svg").count(), 3);
  await see("WHO 同月龄中位数");
  ok("实测记录与双曲线");
  await click("家长课堂");
  await loc("input[type=search]").fill("咬人");
  assert.equal(await loc("summary").count(), 1);
  await loc("summary").click();
  await see("破皮及时就医");
  ok("家长课堂搜索");
  await click("系统设置");
  for (const type of ["ZIP", "JSON"]) {
    const dl = p.waitForEvent("download");
    await click("导出 " + type);
    await (await dl).saveAs(path.join(temp, "data." + type.toLowerCase()));
  }
  const files = unzipSync(fs.readFileSync(path.join(temp, "data.zip")));
  assert.equal(
    Object.keys(files).filter((x) => x.startsWith("images/")).length,
    4,
  );
  await click("删除资料");
  await see("添加宝宝资料");
  await click("系统设置");
  await click("清除全部数据");
  await see("这是24月龄示例计划");
  for (const f of ["data.zip", "data.zip", "data.json"]) {
    await click("系统设置");
    await label("选择备份").setInputFiles(path.join(temp, f));
    await see("6 条成长记录");
    await click("确认恢复");
    await see("测试团团");
  }
  ok("资料删除、清除、ZIP/JSON 备份恢复、重复恢复");
  delete files[
    Object.keys(files).find((k) => k.startsWith("images/") && k.length > 8)
  ];
  fs.writeFileSync(path.join(temp, "bad.zip"), zipSync(files));
  await click("系统设置");
  for (const buffer of [
    Buffer.from("broken"),
    Buffer.from('{"manifest":{"version":99}}'),
  ]) {
    await label("选择备份").setInputFiles({
      name: "broken.json",
      mimeType: "application/json",
      buffer,
    });
    await see("备份损坏");
    await click("知道了");
  }
  await label("选择备份").setInputFiles(path.join(temp, "bad.zip"));
  await see("备份损坏");
  await click("知道了");
  await p.reload();
  await see("测试团团");
  ok("缺失媒体拒绝导入且原始记录保留");
  await ctx.setOffline(true);
  await p.reload();
  await see("测试团团");
  await click("成长档案");
  await loc("article img").first().waitFor();
  assert(
    await loc("article img")
      .first()
      .evaluate((x) => x.naturalWidth === 512),
  );
  await click("活动课程库");
  await click("查看活动");
  await click("开始活动");
  await click("完成活动");
  await click("绘本与儿歌");
  await click("儿歌");
  await play();
  ok("离线首页、照片、课程、记录、音频");
  for (const width of [320, 375, 390, 768]) {
    await p.setViewportSize({ width, height: 844 });
    for (const x of [
      "首页",
      "今日陪玩",
      "活动库",
      "绘本儿歌",
      "活动库",
      "发育里程碑",
      "活动库",
      "家长课堂",
      "我的",
      "成长档案",
      "我的",
    ]) {
      if (["首页", "今日陪玩", "活动库", "绘本儿歌", "我的"].includes(x))
        await loc("nav").getByText(x, { exact: true }).click();
      else await loc("main").getByText(x, { exact: true }).click();
      assert(
        await p.evaluate(
          () => document.documentElement.scrollWidth <= innerWidth,
        ),
        width + x,
      );
      if (x === "首页" && width === 390)
        await p.screenshot({ path: path.join(temp, "phone.png") });
    }
  }
  assert.deepEqual(errors, []);
  assert.deepEqual(outside, []);
  ok("全页面窄屏、外部请求及运行异常检查");
} catch (e) {
  console.log((await loc("body").innerText()).slice(-450));
  throw e;
} finally {
  await b.close();
  server.httpServer.close();
}
