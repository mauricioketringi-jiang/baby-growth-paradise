import { useState } from "react";
import { Chips, Search, toggle, fields } from "./common";
import { Print, useExtra, download } from "./utils";
import { recipes, foods, source } from "./data/food.json";
import {
  week,
  generate,
  choices,
  excluded,
  nutrition,
  slots,
  shopping,
} from "./planning";
import { age } from "./model";
import type { Stock, Log } from "./extras";
const safety =
  "24–36 月龄 · 坐直进食，成人全程看护。按咀嚼能力从软碎逐渐过渡到能轻压碎的小块。葡萄纵切四小条并去籽，避免整粒坚果、硬块、黏团。彻底熟制，生熟分开，不额外加盐、糖或高钠调味料。核对包装及交叉接触风险。";
function Recipe({ i }) {
  const { x, patch } = useExtra(),
    a = recipes[i],
    n = nutrition(i);
  return (
    <article className="recipe">
      <div
        role="img"
        aria-label={a.name + "成品示意图"}
        style={{
          backgroundImage: "url(./dishes.webp)",
          backgroundSize: "400% 300%",
          backgroundPosition:
            ((i % 4) * 100) / 3 + "% " + Math.floor(i / 4) * 50 + "%",
        }}
      />
      <small>
        AI 成品示意 · {a.tag} · {a.time} 分钟 · {a.time >= 30 ? "常规" : "简单"}
      </small>
      <div className="between">
        <h3>{a.name}</h3>
        <button onClick={() => patch({ stars: toggle(x.stars, i) })}>
          {x.stars.includes(i) ? "取消常用" : "收藏菜品"}
        </button>
      </div>
      <p>{a.ingredients.map((j) => j.name + j.g + "g").join("、")}</p>
      <small>过敏原 · {n.allergy || "未列常见项，仍需核对个体史"}</small>
      <details>
        <summary>制作步骤与营养</summary>
        {fields([
          [
            "做法",
            a.steps
              .split("。")
              .filter(Boolean)
              .map((t, k) => (
                <span className="line" key={k}>
                  {k + 1}. {t}
                </span>
              )),
          ],
          ["整份原料估算", n.values],
          [
            "搭配与替换",
            "可搭配" +
              recipes[a.pair].name +
              "。替换建议：" +
              a.sub +
              "。换料须重新核对过敏原与营养。",
          ],
          [
            "保存与复热",
            "建议现做现吃。未接触餐具的余量一小时内分装冷藏，24 小时内仅复热一次至中心 74℃，搅匀放温。吃剩的丢弃。",
          ],
          [
            "安全",
            safety +
              (a.tag === "亲子共做"
                ? "孩子只参与远离热源、压拌放凉的食材，刀火由成人处理。"
                : ""),
          ],
          [
            "依据",
            "乐园原创做法 · CoFID 2021 表 1.3 " +
              n.refs +
              "。按可食部分生重估算，鸡胸与豆腐按熟重，苹果按含皮条目近似，微量计零，不含烹调损耗。",
          ],
        ])}
        <a href={source} target="_blank" rel="noreferrer">
          食物成分原表
        </a>
      </details>
    </article>
  );
}
function Browse() {
  const { x } = useExtra(),
    [q, set] = useState(""),
    [filter, choose] = useState("全部");
  const list = recipes.filter(
    (a) =>
      !excluded(x, a.i) &&
      [a.name, ...a.ingredients.map((i) => i.name)]
        .join("")
        .includes(q.trim()) &&
      (filter === "全部" ||
        a.tag === filter ||
        a.slots.includes(filter) ||
        (filter === "常用" && x.stars.includes(a.i)) ||
        (filter === "库存足够" &&
          a.ingredients.every((i) =>
            x.stock.some((z) => z.name === i.name && z.g >= i.g),
          ))),
  );
  return (
    <>
      <Search q={q} set={set} />
      <Chips
        list={[
          "全部",
          ...slots,
          "营养搭配",
          "家常幼儿餐",
          "食欲不佳",
          "亲子共做",
          "常用",
          "库存足够",
        ]}
        value={filter}
        set={choose}
      />
      <p>共 {list.length} 道 · 自动隐藏已标记过敏或不喜欢的食材</p>
      <div className="grid">
        {list.map((a) => (
          <Recipe key={a.i} i={a.i} />
        ))}
      </div>
    </>
  );
}
function Plan({ days }) {
  const { x, patch, notice } = useExtra(),
    [focus, set] = useState("");
  const write = (d: string, row: number[]) =>
    patch({ menus: { ...x.menus, [d]: row } });
  return (
    <div className="printable">
      <h3>{days[0]} 起 · 一周搭配</h3>
      <small>
        仅为单品搭配灵感，不代表全日营养量。空缺餐次请另行安排。标记食材后需复核已有计划。
      </small>
      <div className="row noPrint">
        <button
          className="primary"
          onClick={() => {
            if (
              days.some((d) => x.menus[d]) &&
              !confirm("重新生成会替换本周计划，继续吗？")
            )
              return;
            set("");
            patch({
              menus: generate(x, days, (x.menus[days[0]]?.[0] ?? -1) + 1),
            });
          }}
        >
          生成一周食谱
        </button>
        <select
          aria-label="查看日期"
          value={focus}
          onChange={(e) => set(e.target.value)}
        >
          <option value="">全周</option>
          {days.map((d) => (
            <option key={d}>{d}</option>
          ))}
        </select>
        <Print label="打印食谱 / PDF" />
      </div>
      {days
        .filter((d) => !focus || focus === d)
        .map((d) => {
          const row = x.menus[d] || Array(5).fill(-1);
          return (
            <article key={d}>
              <b>{d}</b>
              <div className="mealrow">
                {slots.map((v, k) => (
                  <label key={v}>
                    {v}
                    <select
                      className="noPrint"
                      value={excluded(x, row[k]) ? -1 : row[k]}
                      onChange={(e) => {
                        const next = row.slice();
                        next[k] = +e.target.value;
                        write(d, next);
                      }}
                    >
                      <option value={-1}>待安排</option>
                      {choices(x, k).map((a) => (
                        <option key={a.i} value={a.i}>
                          {a.name}
                        </option>
                      ))}
                    </select>
                    {excluded(x, row[k]) ? (
                      <strong>含已标记食材，请更换</strong>
                    ) : (
                      <span className="printOnly">
                        {recipes[row[k]]?.name || "待安排"}
                      </span>
                    )}
                  </label>
                ))}
              </div>
              <div className="row noPrint">
                <button
                  disabled={row.includes(-1) || row.some((i) => excluded(x, i))}
                  onClick={async () => {
                    if (x.presets.some((a) => a.join() === row.join()))
                      return notice("已收藏此搭配");
                    if (await patch({ presets: [...x.presets, row] }))
                      notice("已收藏当天搭配");
                  }}
                >
                  收藏搭配
                </button>
                {x.presets.map((p, j) => (
                  <button
                    key={j}
                    disabled={p.some((i) => excluded(x, i))}
                    title={p.map((i) => recipes[i].name).join("、")}
                    onClick={() => write(d, p)}
                  >
                    套用搭配 {j + 1}
                  </button>
                ))}
              </div>
            </article>
          );
        })}
    </div>
  );
}
function StockForm({ manual = false }) {
  const { x, patch } = useExtra(),
    key = manual ? "manual" : "stock",
    list = x[key];
  const [name, set] = useState(manual ? "" : foods[0].name),
    [g, amount] = useState(""),
    [flag, mark] = useState("普通");
  const save = (next: Stock[]) => patch({ [key]: next });
  return (
    <>
      <form
        className="row noPrint"
        onSubmit={async (e) => {
          e.preventDefault();
          if (!name.trim()) return;
          const item = { name: name.trim(), g: +g, flag };
          if (await save([...list.filter((a) => a.name !== item.name), item]))
            amount("");
        }}
      >
        <input
          required
          list="ingredients"
          aria-label="食材名称"
          placeholder="食材名称"
          value={name}
          onChange={(e) => set(e.target.value)}
        />
        <datalist id="ingredients">
          {foods.map((a) => (
            <option key={a.name}>{a.name}</option>
          ))}
        </datalist>
        <input
          type="number"
          required
          min={manual ? 1 : 0}
          aria-label="克数"
          placeholder="克数"
          value={g}
          onChange={(e) => amount(e.target.value)}
        />
        {!manual && (
          <select
            aria-label="饮食限制"
            value={flag}
            onChange={(e) => mark(e.target.value)}
          >
            <option>普通</option>
            <option>过敏</option>
            <option>不喜欢</option>
          </select>
        )}
        <button className="primary">{manual ? "添加采购" : "保存食材"}</button>
      </form>
      <small className="noPrint">
        同名更新数量。请用下拉列表中的准确名称，系统不会识别别名及复合食品。
      </small>
      {list.map((a) => (
        <div key={a.name} className="between paper noPrint">
          {a.name} · {a.g} g {a.flag}
          <button
            onClick={() => {
              set(a.name);
              amount(String(a.g));
              mark(a.flag);
            }}
          >
            修改
          </button>
          <button onClick={() => save(list.filter((v) => v !== a))}>
            删除
          </button>
        </div>
      ))}
    </>
  );
}
function Shop({ days }) {
  const { x, patch } = useExtra(),
    items = shopping(x, days);
  return (
    <div className="printable">
      <h3>采购清单 · {days[0]} 起</h3>
      <StockForm manual />
      <p>
        已扣除家庭库存，已标记限制的菜品不参与自动汇总。采购重量按配方口径，另留处理损耗。
      </p>
      {items.map((a) => {
        const k = JSON.stringify([days[0], a.name, a.need]);
        return (
          <label className="row paper" key={k}>
            <input
              style={{ width: "auto" }}
              type="checkbox"
              checked={x.checked.includes(k)}
              onChange={() => patch({ checked: toggle(x.checked, k) })}
            />
            {a.group} · {a.name}　总需 {a.g} g　还需 {a.need} g
          </label>
        );
      })}
      {!items.length && <p>请先生成周计划或添加采购项。</p>}
      <button
        className="noPrint"
        onClick={() =>
          download(
            "采购" + days[0],
            items.map((a) => ({
              ...a,
              done: x.checked.includes(
                JSON.stringify([days[0], a.name, a.need]),
              ),
            })),
          )
        }
      >
        导出清单
      </button>
      <Print />
    </div>
  );
}
function Logs() {
  const { x, patch, date } = useExtra();
  const names = {
    date: "日期",
    food: "吃了什么",
    amount: "大致食用量",
    like: "接受程度",
    fresh: "新食材",
    reaction: "过敏或不适反应",
    note: "家长备注",
  };
  return (
    <>
      <form
        onSubmit={async (e) => {
          e.preventDefault();
          const form = e.currentTarget,
            l = Object.fromEntries(new FormData(form)) as unknown as Log;
          if (l.food.trim() && (await patch({ logs: [l, ...x.logs] })))
            form.reset();
        }}
      >
        {Object.entries(names).map(([k, v]) => (
          <label key={k}>
            {v}
            <input
              name={k}
              required={k === "date" || k === "food"}
              type={k === "date" ? "date" : "text"}
              defaultValue={k === "date" ? date : ""}
              max={date}
            />
          </label>
        ))}
        <button className="primary">保存饮食记录</button>
      </form>
      {x.logs.map((l, i) => (
        <article key={i}>
          {Object.entries(names).map(
            ([k, v]) =>
              l[k] && (
                <p key={k}>
                  {v} · {l[k]}
                </p>
              ),
          )}
          <button
            onClick={() =>
              confirm("删除饮食记录？") &&
              patch({ logs: x.logs.filter((a) => a !== l) })
            }
          >
            删除
          </button>
        </article>
      ))}
    </>
  );
}
export default function Food() {
  const { date, s } = useExtra(),
    [tab, set] = useState("菜谱"),
    [start, choose] = useState(date),
    days = week(start),
    n = age(s.birth, date);
  return (
    <>
      <details className="paper">
        <summary>24–36 个月 · 进食安全与过敏提醒</summary>
        <p>
          {safety}{" "}
          不适时停止食用并咨询医生，出现呼吸困难立即联系急救。仅作家庭观察，不能替代诊疗。
        </p>
        <small>NHS 儿童饮食安全与过敏指南 · FoodSafety.gov 安全中心温度</small>
      </details>
      {(n < 24 || n > 36) && (
        <p className="warn">请核对月龄，仅供 24–36 个月参考。</p>
      )}
      <Chips
        list={["菜谱", "每周食谱", "家庭食材", "采购清单", "饮食记录"]}
        value={tab}
        set={set}
      />
      {["每周食谱", "采购清单"].includes(tab) && (
        <label className="noPrint">
          选择周内任意一天
          <input
            type="date"
            value={start}
            onChange={(e) => choose(e.target.value || date)}
          />
        </label>
      )}
      {tab === "菜谱" ? (
        <Browse />
      ) : tab === "每周食谱" ? (
        <Plan days={days} />
      ) : tab === "家庭食材" ? (
        <StockForm />
      ) : tab === "采购清单" ? (
        <Shop days={days} />
      ) : (
        <Logs />
      )}
    </>
  );
}
