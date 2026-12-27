import { useState } from "react";
import { recipes } from "./data/food.json";
import { useExtra } from "./utils";
import { week, calendar, excluded } from "./planning";
import { activities, states } from "./model";
import { Chips, Photo } from "./common";
export function Calendar() {
  const { s, date, x } = useExtra();
  return (
    <details className="paper">
      <summary>本周活动日历</summary>
      {calendar(s, date).map(({ d, plan }) => (
        <p key={d}>
          <b>
            {d} {d > date ? "预计" : ""}
          </b>
          　
          {[
            ...plan.map(
              (id) =>
                activities.find((a) => a.id === id)?.name +
                (s.plays[d + id]?.status === states[2] ? " ✓" : ""),
            ),
            ...x.custom.filter((c) => c.date === d).map((c) => c.title),
          ].join("、") || "暂无安排"}
        </p>
      ))}
    </details>
  );
}
export function Summary() {
  const { s, date, x, go } = useExtra(),
    days = week(date),
    entries = [...s.entries].sort((a, b) => b.date.localeCompare(a.date)),
    last = entries.find((e) => e.kind === "测量"),
    photo = entries.find((e) => e.image);
  return (
    <>
      <Calendar />
      <div className="two">
        <article>
          <h3>本周饮食</h3>
          <p>
            已安排{" "}
            {
              days
                .flatMap((d) => x.menus[d] || [])
                .filter((i) => i >= 0 && !excluded(x, i)).length
            }{" "}
            / 35 餐
          </p>
          <p>
            今天 ·{" "}
            {x.menus[date]
              ?.map((i) =>
                excluded(x, i) ? "请更换" : recipes[i]?.name || "待定",
              )
              .join("、") || "还没有计划"}
          </p>
          <button onClick={() => go(8)}>营养食谱</button>
        </article>
        <article>
          <h3>成长速览</h3>
          {photo && (
            <div className="mini">
              <Photo blob={s.images[photo.image]} />
              <small>
                {photo.date} · {photo.title}
              </small>
            </div>
          )}
          <p>
            {last
              ? last.date + " · " + last.h + " cm / " + last.w + " kg"
              : "还没有身高体重记录"}
          </p>
          <button
            onClick={() => {
              go(5);
              location.hash = "/growth/report";
            }}
          >
            每月成长报告
          </button>
        </article>
      </div>
    </>
  );
}
export function DailyTools({ list }) {
  const { x, date, patch, s, notice } = useExtra(),
    mode = x.budget[date] || "30分钟";
  const [d, set] = useState(date);
  return (
    <>
      <Chips
        list={["15分钟", "30分钟", "充裕时间"]}
        value={mode}
        set={(v) => patch({ budget: { ...x.budget, [date]: v } })}
      />
      <article>
        <b>今日节奏 · {mode}</b>
        {list.map((a) => (
          <p key={a.id}>
            {a.name} ·{" "}
            {mode === "15分钟"
              ? "5 分钟，体验第一轮"
              : mode === "30分钟"
                ? "10 分钟，含准备与休息"
                : a.minutes + " 分钟，可加进阶玩法"}
          </p>
        ))}
        <small>根据孩子兴趣随时结束。自定义活动另计时间。</small>
      </article>
      <Calendar />
      <details className="paper">
        <summary>
          自定义活动 · {x.custom.filter((c) => c.date === d).length} 项
        </summary>
        <label>
          安排日期
          <input
            type="date"
            value={d}
            onChange={(e) => set(e.target.value || date)}
          />
        </label>
        <form
          className="row"
          onSubmit={async (e) => {
            e.preventDefault();
            const form = e.currentTarget,
              fd = new FormData(form),
              title = String(fd.get("title")).trim();
            if (!title) return;
            if (
              await patch({
                custom: [
                  ...x.custom,
                  {
                    title,
                    minutes: Number(fd.get("minutes")),
                    date: d,
                    state: "未开始",
                  },
                ],
              })
            )
              form.reset();
          }}
        >
          <input placeholder="活动名称" name="title" required />
          <input
            name="minutes"
            type="number"
            min="1"
            max="180"
            placeholder="分钟"
            required
          />
          <button>添加活动</button>
        </form>
        {x.custom
          .filter((c) => c.date === d)
          .map((c, i) => (
            <div className="row" key={i}>
              {c.title} · {c.minutes} 分钟 · {c.state}
              {["已完成", "已跳过", "未开始"].map((state) => (
                <button
                  key={state}
                  disabled={c.state === state || d > date}
                  onClick={() =>
                    s.birth
                      ? patch({
                          custom: x.custom.map((v) =>
                            v === c ? { ...c, state } : v,
                          ),
                        })
                      : notice("请先建档")
                  }
                >
                  {state === "未开始" ? "重置" : state}
                </button>
              ))}
              <button
                onClick={() =>
                  patch({ custom: x.custom.filter((v) => v !== c) })
                }
              >
                移除
              </button>
            </div>
          ))}
      </details>
    </>
  );
}
