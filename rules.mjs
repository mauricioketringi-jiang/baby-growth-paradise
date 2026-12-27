import { createServer } from "vite";
import assert from "node:assert/strict";
const v = await createServer({
  server: { middlewareMode: true, hmr: false },
  appType: "custom",
});
try {
  const {
    age,
    stage,
    activities,
    domains,
    recommend,
    blank,
    states,
    initial,
    groups,
  } = await v.ssrLoadModule("/src/model.ts");
  for (const [b, t, n] of [
    ["2024-02-29", "2025-02-28", 12],
    ["2024-01-31", "2024-02-29", 1],
    ["2024-01-31", "2024-03-30", 1],
    ["2023-12-30", "2024-01-30", 1],
    ["2025-02-29", "2026-01-01", -1],
    ["2030-01-01", "2026-01-01", -1],
  ])
    assert.equal(age(b, t), n);
  assert.deepEqual([23, 24, 26, 27, 29, 30, 36, 37].map(stage), [
    "适用范围外",
    "24～26 个月",
    "24～26 个月",
    "27～29 个月",
    "27～29 个月",
    "30～36 个月",
    "30～36 个月",
    "适用范围外",
  ]);
  assert.deepEqual(
    domains.map((d) => activities.filter((a) => a.domain === d).length),
    [12, 10, 10, 12, 8, 8],
  );
  for (const a of activities)
    assert(
      a.steps.length === 3 &&
        a.safe &&
        a.adjust &&
        a.speech &&
        a.goal &&
        a.prep &&
        a.material &&
        a.source &&
        a.reaction,
    );
  const s = blank();
  s.birth = "2023-01-31";
  let last = [];
  for (let i = 0; i < 365; i++) {
    const date = new Date(Date.UTC(2025, 0, 31 + i)).toISOString().slice(0, 10);
    const plan = recommend(s, date);
    assert.equal(plan.length, 3);
    plan.forEach((id, k) => {
      const a = activities.find((a) => a.id === id);
      assert(groups[k].includes(a.domain) && a.min <= age(s.birth, date));
      assert(!last.includes(id));
      s.plays[date + id] = { ...initial(), status: states[i % 4] };
    });
    s.plans[date] = last = plan;
  }
  assert.deepEqual(recommend(s, "2026-03-01"), []);
  assert.deepEqual(recommend(s, "2025-01-30"), []);
  console.log(
    "PASS 自然月/月末/闰年/阶段边界，60项活动及365日适龄和连续重复检查",
  );
} finally {
  await v.close();
}
