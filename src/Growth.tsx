import { useState } from "react";
import { useApp, Photo } from "./common";
import { Print, download } from "./utils";
import { age, observed, states } from "./model";
import milestones from "./data/milestones.json";
import tables from "./data/lms.json";
export const percentiles = [
  -1.880793608, -1.036433389, 0, 1.036433389, 1.880793608,
];
export function quantile(row: number[], z: number) {
  const [, l, m, s] = row;
  return l === 0 ? m * Math.exp(s * z) : m * Math.pow(1 + l * s * z, 1 / l);
}
export function zscore(row: number[], v: number) {
  const [, l, m, s] = row;
  const raw = l === 0 ? Math.log(v / m) / s : ((v / m) ** l - 1) / (l * s);
  if (Math.abs(raw) <= 3) return raw;
  const sign = Math.sign(raw),
    outer = quantile(row, sign * 3),
    inner = quantile(row, sign * 2);
  return sign * 3 + (v - outer) / Math.abs(outer - inner);
}
export const metrics = ["h", "w", "bmi"];
export const value = (e, k) => (k === "bmi" ? e.w / (e.h / 100) ** 2 : e[k]);
export const table = (sex, k): number[][] =>
  tables[metrics.indexOf(k)][sex]?.rows || [];
export function scores(s, e) {
  const n = age(s.birth, e.date);
  return (
    "BMI " +
    value(e, "bmi").toFixed(1) +
    " kg/m² · " +
    (n < 24 || n > 36 || !s.sex
      ? "仅显示实测"
      : metrics
          .map(
            (k, i) =>
              ["身高", "体重", "BMI"][i] +
              " Z " +
              zscore(table(s.sex, k)[n - 24], value(e, k)).toFixed(2),
          )
          .join(" / "))
  );
}
export function Observation({ list, limit, setLimit }) {
  const { s, date } = useApp(),
    n = age(s.birth, date),
    domains = [...new Set(milestones.map((m) => m.domain))];
  const status = (m) => list.find((e) => e.mid === m.id)?.status || observed[0];
  return (
    <article>
      <h3>
        观察时间线 · 还有{" "}
        {
          milestones.filter((m) => m.age <= n && status(m) === observed[0])
            .length
        }{" "}
        项到龄未观察
      </h3>
      <div className="row">
        {[0, 24, 30, 36].map((a) => (
          <button
            key={a}
            className={a === limit ? "primary" : ""}
            onClick={() => setLimit(a)}
          >
            {a ? a + "月" : "全部月龄"}
          </button>
        ))}
      </div>
      <details>
        <summary>六领域与历史对比</summary>
        <small>
          依次为未观察 / 尚未出现 / 提示下完成 / 独立完成。仅统计最近状态。
        </small>
        {domains.map((d) => (
          <p key={d}>
            {d}　
            {observed
              .map(
                (o) =>
                  milestones.filter(
                    (m) =>
                      m.domain === d &&
                      (!limit || m.age === limit) &&
                      status(m) === o,
                  ).length,
              )
              .join(" / ")}
          </p>
        ))}
        {milestones
          .filter((m) => list.filter((e) => e.mid === m.id).length > 1)
          .map((m) => (
            <p key={m.id}>
              {m.name} ·{" "}
              {list
                .filter((e) => e.mid === m.id)
                .reverse()
                .map(
                  (e) =>
                    e.date +
                    " " +
                    ["未观察", "尚未出现", "提示下完成", "独立完成"][
                      observed.indexOf(e.status)
                    ],
                )
                .join(" → ")}
            </p>
          ))}
      </details>
      <button
        onClick={() =>
          download(
            "观察记录-" + date,
            list.map((e) => ({
              ...e,
              source: milestones.find((m) => m.id === e.mid)?.source,
            })),
          )
        }
      >
        导出观察记录
      </button>
    </article>
  );
}
export function Report({ tab }) {
  const { s, date } = useApp(),
    [month, set] = useState(date.slice(0, 7)),
    monthly = tab === "月报";
  const entries = s.entries
    .filter(
      (e) =>
        (!monthly || e.date.startsWith(month)) && (tab !== "照片" || e.image),
    )
    .sort((a, b) => b.date.localeCompare(a.date));
  return (
    <article className="printable">
      {monthly && (
        <>
          <label className="noPrint">
            报告月份
            <input
              type="month"
              value={month}
              onChange={(e) => set(e.target.value || date.slice(0, 7))}
            />
          </label>
          <h2>
            {s.name} · {month} 成长报告
          </h2>
          <p>
            陪玩完成{" "}
            {Object.entries(s.plays).filter(
              ([k, v]) => k.startsWith(month) && v.status === states[2],
            ).length +
              s.extra.custom.filter(
                (c) => c.date.startsWith(month) && c.state === "已完成",
              ).length}{" "}
            项 · 饮食记录{" "}
            {s.extra.logs.filter((l) => l.date.startsWith(month)).length} 条 ·
            成长及观察记录 {entries.length} 条
          </p>
          <Print label="导出月报 PDF / 打印" />
        </>
      )}
      {!entries.length && <p>暂无记录</p>}
      {entries.map((e) => (
        <div className="event" key={e.id}>
          <b>
            {e.date} · {e.kind} {e.title}
          </b>
          {e.image && <Photo blob={s.images[e.image]} />}
          <p>
            {e.kind === "测量"
              ? e.h + " cm / " + e.w + " kg · " + scores(s, e)
              : e.body}
          </p>
          {e.kind === "观察" && (
            <small>
              {
                ["未观察", "尚未出现", "提示下完成", "独立完成"][
                  observed.indexOf(e.status)
                ]
              }
            </small>
          )}
        </div>
      ))}
    </article>
  );
}
