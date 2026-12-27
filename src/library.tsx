import { PlayTools } from "./PlayTools";
import { Published, Voices, Queue, QueueButton, Rhymes } from "./ReadingPlus";
import { useState } from "react";
import { activities, age, domains, initial, states } from "./model";
import { Chips, Search, Fav, fields, useApp } from "./common";
import books from "./data/books.json";
import songs from "./data/songs.json";
import parents from "./data/parents.json";
import {
  MessagesSquare,
  Footprints,
  Hand,
  Shapes,
  Smile,
  Shirt,
  ArrowRight,
} from "lucide-react";
export const status = ["未开始", "进行中", "已完成", "已跳过"];
export function Card({ a, open }) {
  const { s, date } = useApp(),
    p = (s.birth && s.plays[date + a.id]) || initial(),
    i = domains.indexOf(a.domain),
    Icon = [MessagesSquare, Footprints, Hand, Shapes, Smile, Shirt][i];
  return (
    <article className={"activity c" + i}>
      <div className="between">
        <span className="badge">
          <Icon size={18} />
          {a.domain}
        </span>
        <Fav id={a.id} />
      </div>
      <h3>{a.name}</h3>
      <small>
        {a.minutes} 分钟　·　{a.material}
      </small>
      <div className="between foot">
        <small>
          {p.status === states[0]
            ? a.min + "–36 月龄"
            : status[states.indexOf(p.status)]}
        </small>
        <button onClick={() => open(a)}>
          {p.status === states[1] ? "继续" : "查看活动"}{" "}
          <ArrowRight size={16} />
        </button>
      </div>
    </article>
  );
}
export function Detail({ a, close, swap }) {
  const { s, date, update, notice } = useApp(),
    k = date + a.id,
    p = (s.birth && s.plays[k]) || initial(),
    [note, set] = useState(p.note),
    [reaction, react] = useState(p.reaction);
  async function share() {
    const url = new URL(location.pathname, location.origin);
    url.hash = "/activity/" + a.id;
    try {
      await navigator.clipboard.writeText(url.href);
      notice("已复制，可发给家人");
    } catch {
      window.prompt("浏览器未允许自动复制，请手动复制链接", url.href);
    }
  }
  const write = async (changes = {}, exit = false) => {
    if (
      (await update({
        plays: { ...s.plays, [k]: { ...p, note, reaction, ...changes } },
      })) &&
      exit
    )
      close();
  };
  const n = age(s.birth, date),
    ok = n >= a.min && n <= a.max;
  return (
    <div className="shade">
      <section role="dialog" aria-modal="true">
        <div className="between sticky">
          <b>{a.name}</b>
          <button onClick={share}>分享</button>
          <Fav id={a.id} />
          <button
            onClick={() =>
              note !== p.note || reaction !== p.reaction
                ? write({}, true)
                : close()
            }
          >
            关闭
          </button>
        </div>
        <p>
          {a.domain} · {a.min}–36 个月 · {a.minutes} 分钟 ·{" "}
          {status[states.indexOf(p.status)]}
        </p>
        <p className="warn">{a.safe}</p>
        {!s.birth ? (
          <button
            className="primary"
            onClick={() => notice("请先建档，填写宝宝出生日期后再打卡")}
          >
            完成打卡
          </button>
        ) : ok ? (
          <div className="panel">
            {p.status === states[1] ? (
              <>
                <b>
                  第 {p.step + 1} / 3 步　{a.steps[p.step]}
                </b>
                <div className="row">
                  <button
                    disabled={!p.step}
                    onClick={() => write({ step: p.step - 1 })}
                  >
                    上一步
                  </button>
                  {p.step < 2 && (
                    <button
                      className="primary"
                      onClick={() => write({ step: p.step + 1 })}
                    >
                      下一步
                    </button>
                  )}
                  <button
                    className="primary"
                    onClick={() => write({ status: states[2] }, true)}
                  >
                    完成活动
                  </button>
                </div>
              </>
            ) : (
              <button
                className="primary"
                onClick={() => write({ step: 0, status: states[1] })}
              >
                {p.status === states[0] ? "开始活动" : "重新开始"}
              </button>
            )}
            {states.indexOf(p.status) < 2 && (
              <button onClick={() => write({ status: states[3] }, true)}>
                跳过活动
              </button>
            )}
            {s.plans[date]?.includes(a.id) && (
              <button
                onClick={async () => {
                  if (
                    await update({
                      plays: { ...s.plays, [k]: { ...p, note, reaction } },
                      plans: swap(a.id),
                    })
                  )
                    close();
                }}
              >
                更换活动
              </button>
            )}
          </div>
        ) : (
          <p>请核对生日，仅适龄时开放操作。</p>
        )}
        {fields([
          ["活动目标", a.goal],
          ["准备时间与空间", a.prepMinutes + " 分钟 · " + a.space],
          ["替代材料", a.alternative],
          ["结束信号", a.stop],
          ["材料与准备", a.material + " · " + a.prep],
          [
            "玩法",
            a.steps.map((t, i) => (
              <span className="line" key={i}>
                {i + 1}. {t}
              </span>
            )),
          ],
          ["可以这样说", a.speech],
          ["可能反应与观察", a.reaction],
          ["难度调整", a.adjust],
          ["来源", a.source],
        ])}
        {s.birth && (
          <>
            <label>
              记录表现
              <input value={reaction} onChange={(e) => react(e.target.value)} />
            </label>
            <label>
              备注
              <textarea value={note} onChange={(e) => set(e.target.value)} />
            </label>
            <button onClick={() => write({}, true)}>保存记录</button>
          </>
        )}
      </section>
    </div>
  );
}
export function Library({ open }) {
  const { s, go } = useApp(),
    [filters, set] = useState<Record<string, string>>({}),
    [q, search] = useState(""),
    [fav, star] = useState(false);
  const scene = {
    home: "居家",
    rainy: "雨天",
    outdoor: "户外",
    travel: "旅途",
    bedtime: "睡前",
  };
  const list = activities.filter(
    (a) =>
      (!fav || s.fav.includes(a.id)) &&
      [a.name, a.goal, a.material, a.domain, a.prep, ...a.steps]
        .join(" ")
        .includes(q.trim()) &&
      Object.entries(filters).every(
        ([key, v]) =>
          !v ||
          (key === "age"
            ? a.min <= +v && +v <= a.max
            : key === "scene"
              ? a.scene.includes(v)
              : String(a[key]) === v),
      ),
  );
  return (
    <>
      <div className="row">
        <button onClick={() => go(3)}>绘本与儿歌</button>
        <button onClick={() => go(4)}>发育里程碑</button>
        <button onClick={() => go(6)}>家长课堂</button>
      </div>
      <PlayTools />
      <article className="row filters">
        <Search q={q} set={search} />
        {Object.entries({
          age: "月龄",
          domain: "活动领域",
          scene: "场景",
          minutes: "时长",
          type: "材料类型",
          level: "难度",
        }).map(([k, label]) => (
          <select
            aria-label={label}
            key={k}
            value={filters[k] || ""}
            onChange={(e) => set({ ...filters, [k]: e.target.value })}
          >
            <option value="">{label}</option>
            {(k === "age"
              ? Array.from({ length: 13 }, (_, i) => i + 24)
              : k === "scene"
                ? Object.keys(scene)
                : [...new Set(activities.map((a) => a[k]))]
            ).map((v) => (
              <option key={v} value={v}>
                {scene[v] || v}
                {k === "age" ? "个月" : k === "minutes" ? "分钟" : ""}
              </option>
            ))}
          </select>
        ))}
        <button className={fav ? "primary" : ""} onClick={() => star(!fav)}>
          仅收藏
        </button>
        <button
          onClick={() => {
            set({});
            search("");
            star(false);
          }}
        >
          重置
        </button>
      </article>
      <p>共 {list.length} 项活动</p>
      <div className="grid">
        {list.map((a) => (
          <Card key={a.id} a={a} open={open} />
        ))}
      </div>
    </>
  );
}
export function Reading() {
  const { s, notice } = useApp(),
    [tab, set] = useState("绘本"),
    [q, search] = useState(""),
    [fav, star] = useState(false);
  const match = (a) =>
    [a.name, a.author, a.story, a.category, a.words, a.goal]
      .join(" ")
      .includes(q.trim()) &&
    (!fav || s.fav.includes(a.id));
  return (
    <>
      <Chips
        list={[
          "绘本",
          "儿歌",
          "出版绘本",
          "手指谣与节奏",
          "播放列表",
          "真人朗读",
        ]}
        value={tab}
        set={(v) => {
          search("");
          set(v);
        }}
      />
      {tab === "出版绘本" ? (
        <>
          <Search q={q} set={search} />
          <Published q={q} />
        </>
      ) : tab === "手指谣与节奏" ? (
        <Rhymes />
      ) : tab === "播放列表" ? (
        <Queue />
      ) : tab === "真人朗读" ? (
        <Voices />
      ) : (
        <>
          <div className="row">
            <Search q={q} set={search} />
            <button className={fav ? "primary" : ""} onClick={() => star(!fav)}>
              仅收藏
            </button>
          </div>
          <small>
            共 {(tab === "绘本" ? books : songs).filter(match).length} 项
          </small>
          <div className="grid">
            {tab === "绘本"
              ? books.filter(match).map((b) => (
                  <article key={b.id}>
                    <img
                      loading="lazy"
                      className="cover"
                      src={b.cover}
                      alt={b.name}
                    />
                    <div className="between">
                      <b>{b.name}</b>
                      <Fav id={b.id} />
                    </div>
                    <small>24–36 个月 · {b.goal}</small>
                    <p>{b.story}</p>
                    <details>
                      <summary>共读指南</summary>
                      <p>{b.tip}</p>
                      <b>{b.q}</b>
                      <p>
                        {b.author} · {b.source}
                      </p>
                    </details>
                  </article>
                ))
              : songs.filter(match).map((a) => (
                  <article key={a.id}>
                    <div className="between">
                      <b>{a.name}</b>
                      <Fav id={a.id} />
                    </div>
                    <small>{a.category} · 24–36 个月 · 10 秒</small>
                    <p>{a.words}</p>
                    <QueueButton id={a.id} />
                    <audio
                      controls
                      preload="none"
                      src={a.audio}
                      onPlay={(e) =>
                        document.querySelectorAll("audio").forEach((el) => {
                          if (el !== e.target) el.pause();
                        })
                      }
                      onError={() => notice("音频加载失败，请联网刷新后重试")}
                    />
                    <small>{a.source}</small>
                  </article>
                ))}
          </div>
        </>
      )}
    </>
  );
}
export function Parents() {
  const [q, set] = useState("");
  return (
    <>
      <Search q={q} set={set} />
      <p>家庭沟通建议 · 每个孩子的反应都可能不同</p>
      {parents
        .filter((p) => JSON.stringify(p).includes(q.trim()))
        .map((p) => (
          <details className="paper" key={p.id}>
            <summary>
              {p.name}　<small>{p.issue}</small>
            </summary>
            {fields([
              ["可能原因", p.why],
              ["常见误区", p.avoid],
              ["试试这样做", p.how],
              ["沟通示例", p.say],
              ["寻求帮助", p.help],
              [
                "参考及更新",
                <a href={p.source} target="_blank" rel="noreferrer">
                  {new URL(p.source).hostname} · {p.updated}
                </a>,
              ],
            ])}
          </details>
        ))}
    </>
  );
}
