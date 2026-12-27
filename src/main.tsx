import React, { useEffect, useRef, useState } from "react";
import { createRoot } from "react-dom/client";
import {
  Utensils,
  House,
  CalendarDays,
  Blocks,
  BookOpen,
  ClipboardList,
  Sprout,
  GraduationCap,
  Settings2,
  ChevronRight,
  ShieldCheck,
  Plus,
} from "lucide-react";
import {
  blank,
  activities,
  age,
  stage,
  recommend,
  today,
  states,
  type Data,
} from "./model";
import { Context, Photo } from "./common";
import { Detail, Library, Card, Reading, Parents, status } from "./library";
import { DailyTools, Summary } from "./Dashboard";
import "./v11.css";
const Food = React.lazy(() => import("./Food"));
const Records = React.lazy(() =>
  import("./records").then((m) => ({ default: m.Records })),
);
const Settings = React.lazy(() =>
  import("./records").then((m) => ({ default: m.Settings })),
);
import parents from "./data/parents.json";
import { read, save, backupDue, dismissReminder, exportFile } from "./storage";
import "./base.css";
import styles from "./Home.module.css";
const pages = [
  "首页",
  "今日陪玩",
  "活动课程库",
  "绘本与儿歌",
  "发育里程碑",
  "成长档案",
  "家长课堂",
  "系统设置",
  "营养食谱",
];
const icons = [
  House,
  CalendarDays,
  Blocks,
  BookOpen,
  ClipboardList,
  Sprout,
  GraduationCap,
  Settings2,
  Utensils,
];
class Boundary extends React.Component<React.PropsWithChildren> {
  state = { error: false };
  static getDerivedStateFromError() {
    return { error: true };
  }
  render() {
    return this.state.error ? (
      <p>页面暂时无法显示，请刷新重试。请勿清除已有站点数据。</p>
    ) : (
      this.props.children
    );
  }
}
const paths = [
  "home",
  "daily",
  "activities",
  "reading",
  "milestones",
  "growth",
  "parents",
  "settings",
  "nutrition",
];
function currentRoute() {
  const path = location.hash.slice(2);
  const active = activities.find((a) => path === "activity/" + a.id) ?? null;
  const origin = paths.indexOf(history.state?.origin);
  return {
    page: active
      ? origin >= 0
        ? origin
        : 2
      : path === "growth/report"
        ? 5
        : Math.max(0, paths.indexOf(path)),
    active,
  };
}
function App({ data }: { data: Data }) {
  const [historyDate, filterDate] = useState(""),
    [waiting, wait] = useState<ServiceWorker | null>(null);
  const [s, set] = useState(data),
    [{ page, active }, route] = useState(currentRoute),
    [date, day] = useState(today()),
    [msg, notice] = useState(""),
    [online, network] = useState(navigator.onLine),
    busy = useRef(false);
  function go(i: number) {
    if (location.hash !== "#/" + paths[i])
      history.pushState(null, "", "#/" + paths[i]);
    route(currentRoute());
    notice("");
    window.scrollTo(0, 0);
  }
  function open(a: (typeof activities)[number] | null) {
    notice("");
    if (a) history.pushState({ origin: paths[page] }, "", "#/activity/" + a.id);
    else if (history.state?.origin) {
      history.back();
      return;
    } else history.replaceState(null, "", "#/" + paths[page]);
    route(currentRoute());
  }
  useEffect(() => {
    const sync = () => {
      route(currentRoute());
      notice("");
    };
    window.addEventListener("hashchange", sync);
    return () => window.removeEventListener("hashchange", sync);
  }, []);
  const n = age(s.birth, date);
  const [hidden, hide] = useState("");
  useEffect(() => {
    const sync = () => hide(backupDue(s, date) ? "" : date);
    window.addEventListener("backup-change", sync);
    window.addEventListener("storage", sync);
    return () => {
      window.removeEventListener("backup-change", sync);
      window.removeEventListener("storage", sync);
    };
  }, [s, date]);
  const sample = !s.birth;
  const plan = sample ? recommend(blank(), date, -1, 24) : recommend(s, date),
    list = plan.map((id) => activities.find((a) => a.id === id)!);
  const done = sample
    ? 0
    : plan.filter((id) => s.plays[date + id]?.status === states[2]).length;
  async function update(p: Partial<Data>) {
    if (busy.current) {
      notice("正在保存，请稍后重试");
      return false;
    }
    busy.current = true;
    try {
      const next = { ...s, ...p };
      await save(next);
      set(next);
      return true;
    } catch (err) {
      notice(
        err instanceof Error && err.message === "conflict"
          ? "另一个标签页已经更新数据，请刷新后重试。"
          : "无法保存，请检查浏览器存储权限和剩余空间。原记录未改动。",
      );
      return false;
    } finally {
      busy.current = false;
    }
  }
  useEffect(() => {
    if (
      !sample &&
      (plan.length || s.plans[date]) &&
      plan.join() !== s.plans[date]?.join()
    )
      void update({ plans: { ...s.plans, [date]: plan } });
  }, [date, s.birth, plan.join()]);
  useEffect(() => {
    const refresh = () => {
      network(navigator.onLine);
      if (!document.hidden && !document.querySelector("[role=dialog]"))
        day(today());
    };
    const timer = setInterval(refresh, 15000);
    window.addEventListener("online", refresh);
    window.addEventListener("offline", refresh);
    if (import.meta.env.PROD) {
      if ("serviceWorker" in navigator)
        navigator.serviceWorker
          .register("./sw.js")
          .then((r) => {
            const ready = () => {
              if (r.waiting && navigator.serviceWorker.controller)
                wait(r.waiting);
            };
            ready();
            r.addEventListener("updatefound", () => {
              const worker = r.installing;
              worker?.addEventListener("statechange", ready);
            });
            window.addEventListener("online", () =>
              r.update().catch(() => notice("暂时无法检查更新")),
            );
          })
          .catch(() => notice("离线服务注册失败，请检查安全连接和存储权限"));
      else notice("当前环境不支持离线安装，请使用 HTTPS");
    }
    return () => {
      clearInterval(timer);
      window.removeEventListener("online", refresh);
      window.removeEventListener("offline", refresh);
    };
  }, []);
  const start = new Date();
  start.setDate(start.getDate() - ((start.getDay() + 6) % 7));
  const week = Object.entries(s.plays).filter(
    ([k, p]) =>
      k.slice(0, 10) >= today(start) &&
      k.slice(0, 10) <= date &&
      p.status === states[2],
  );
  for (const item of s.extra.custom)
    if (
      item.date >= today(start) &&
      item.date <= date &&
      item.state === "已完成"
    )
      week.push([
        item.date,
        { step: 0, status: states[2], reaction: "", note: "" },
      ]);
  const article =
    parents[Math.floor(Date.parse(date) / 86400000) % parents.length];
  function link(i: number, mobile = false) {
    const Icon = icons[i];
    return (
      <button
        key={i}
        className={
          page === i || (mobile && i === 7 && page >= 4) ? "chosen" : ""
        }
        onClick={() => go(i)}
      >
        <Icon size={21} />
        {mobile && i === 7
          ? "我的"
          : mobile && i === 3
            ? "绘本儿歌"
            : mobile && i === 2
              ? "活动库"
              : pages[i]}
      </button>
    );
  }
  const recent = [...s.entries]
    .sort((a, b) => b.date.localeCompare(a.date))
    .slice(0, 3);
  const daily = (
    <>
      <div className="between">
        <h2>{page ? "今日计划" : "今天玩什么"}</h2>
        <button className="link" onClick={() => go(page ? 2 : 1)}>
          {page ? "活动库" : "全部计划"}
          <ChevronRight size={16} />
        </button>
      </div>
      {list.length ? (
        <div className="grid">
          {list.map((a) => (
            <Card a={a} open={open} key={a.id} />
          ))}
        </div>
      ) : (
        <article className="between">
          <span>
            {s.birth
              ? "当前月龄超出 24–36 个月，暂停自动推荐。"
              : "先填写出生日期，获取适龄活动。"}
          </span>
          <button className="primary" onClick={() => go(7)}>
            设置资料
          </button>
        </article>
      )}
    </>
  );
  return (
    <Context.Provider value={{ s, date, update, go, notice }}>
      <aside>
        <div className="brand">
          <img src="192.png" alt="" />
          宝宝成长乐园
        </div>
        {pages.map((v, i) => link(i))}
        <small>
          V1.1 <ShieldCheck size={17} /> 数据仅存本机
        </small>
      </aside>
      <nav>{[0, 1, 2, 3, 7].map((i) => link(i, true))}</nav>
      <main>
        <header className="between">
          <div className="row">
            <button className="avatar" onClick={() => go(7)}>
              <Photo blob={s.images[s.avatar]} />
            </button>
            <div>
              <b>{s.name || "添加宝宝资料"}</b>
              <small className="line">
                {s.birth ? n + " 个月 · " + stage(n) : "专属家庭成长空间"}
              </small>
            </div>
          </div>
          <small>
            {online ? "" : "当前离线 · "}
            {date}
          </small>
        </header>
        {waiting && (
          <div className="panel between">
            新版已就绪，请先保存当前编辑内容。
            <button
              onClick={() => {
                navigator.serviceWorker.addEventListener(
                  "controllerchange",
                  () => location.reload(),
                  { once: true },
                );
                waiting.postMessage({ type: "SKIP_WAITING" });
              }}
            >
              更新并刷新
            </button>
          </div>
        )}
        <React.Suspense fallback={<p>正在加载…</p>}>
          {msg && (
            <div className="warn alert" role="alert">
              {msg}
              <button onClick={() => notice("")}>知道了</button>
            </div>
          )}
          {sample && page < 2 && (
            <div className="panel between">
              <span>这是24月龄示例计划，填写宝宝出生日期后换成适龄计划</span>
              <button className="primary" onClick={() => go(7)}>
                填写出生日期
              </button>
            </div>
          )}
          {page === 0 && hidden !== date && backupDue(s, date) && (
            <div className="warn between">
              <span>成长记录只保存在本机，建议导出备份</span>
              <div className="row">
                <button
                  className="primary"
                  onClick={() =>
                    exportFile(s, false).catch(() =>
                      notice("导出失败，请检查可用空间"),
                    )
                  }
                >
                  导出备份
                </button>
                <button
                  aria-label="关闭备份提醒"
                  onClick={() => {
                    dismissReminder(date);
                    hide(date);
                  }}
                >
                  关闭
                </button>
              </div>
            </div>
          )}
          {page !== 0 && <h1>{pages[page]}</h1>}
          {active && (
            <Detail
              key={active.id}
              a={active}
              close={() => open(null)}
              swap={(id) => ({
                ...s.plans,
                [date]: recommend(s, date, plan.indexOf(id)),
              })}
            />
          )}
          {page === 0 ? (
            <>
              <div className={styles.hero}>
                <div>
                  <small>
                    亲子时光　/　
                    {new Date().toLocaleDateString("zh-CN", {
                      weekday: "long",
                    })}
                  </small>
                  <h1>{s.name || "宝贝"}，今天一起玩吧！</h1>
                  <p>
                    {list.length
                      ? "今日活动已完成 " + done + " / " + list.length
                      : "每天一点陪伴，记录成长的小惊喜。"}
                  </p>
                  <button
                    className="primary"
                    onClick={() => go(list.length ? 1 : 7)}
                  >
                    {list.length ? "开始陪玩" : "完善宝宝资料"}
                    <ChevronRight size={17} />
                  </button>
                </div>
              </div>
              {daily}
              <Summary />
              <div className="two">
                <div>
                  <h2>本周陪伴</h2>
                  <article>
                    <b>
                      完成 {week.length} 项活动 · 陪伴{" "}
                      {new Set(week.map(([k]) => k.slice(0, 10))).size} 天
                    </b>
                    <div className={styles.days}>
                      {Array.from("一二三四五六日").map((v, i) => {
                        const d = new Date(start);
                        d.setDate(d.getDate() + i);
                        const count = week.filter(([k]) =>
                          k.startsWith(today(d)),
                        ).length;
                        return (
                          <div key={v}>
                            {v}
                            <span className={count ? styles.done : ""}>
                              {count || "·"}
                            </span>
                          </div>
                        );
                      })}
                    </div>
                  </article>
                </div>
                <div>
                  <div className="between">
                    <h2>成长足迹</h2>
                    <button className="link" onClick={() => go(5)}>
                      <Plus size={16} />
                      记一笔
                    </button>
                  </div>
                  <article>
                    {recent.length ? (
                      recent.map((e) => (
                        <p key={e.id}>
                          {e.date}　{e.title || e.kind}
                        </p>
                      ))
                    ) : (
                      <p>还没有记录，写下今天的小发现吧。</p>
                    )}
                  </article>
                </div>
              </div>
              <div className="between">
                <h2>家长课堂</h2>
                <button className="link" onClick={() => go(6)}>
                  更多文章
                </button>
              </div>
              <details className="paper">
                <summary>
                  {article.name} · {article.issue}
                </summary>
                <p>{article.how}</p>
                <b>{article.say}</b>
              </details>
            </>
          ) : page === 1 ? (
            <>
              <p>
                完成 {done} / {plan.length}　·　全程由成人陪伴
              </p>
              {daily}
              <DailyTools list={list} />
              <h2>陪玩记录</h2>
              <label>
                查询日期
                <input
                  type="date"
                  max={date}
                  value={historyDate}
                  onChange={(e) => filterDate(e.target.value)}
                />
              </label>
              {s.extra.custom
                .filter((c) => c.date <= date && c.date.startsWith(historyDate))
                .map((c, i) => (
                  <article key={i}>
                    {c.date} · {c.title} · {c.state}
                  </article>
                ))}
              {Object.entries(s.plays)
                .filter(([k]) => k.startsWith(historyDate))
                .sort(([a], [b]) => b.localeCompare(a))
                .map(([k, p]) => (
                  <article key={k}>
                    {k.slice(0, 10)} ·{" "}
                    {activities.find((a) => a.id === k.slice(10))?.name} ·{" "}
                    {status[states.indexOf(p.status)]}
                    <p>
                      {p.reaction} {p.note}
                    </p>
                  </article>
                ))}
            </>
          ) : page === 2 ? (
            <Library open={open} />
          ) : page === 3 ? (
            <Reading />
          ) : page === 4 ? (
            <Records key="obs" obs />
          ) : page === 5 ? (
            <Records key={location.hash} />
          ) : page === 6 ? (
            <Parents />
          ) : page === 8 ? (
            <Food />
          ) : (
            <>
              <div className="mobileMore">
                {[4, 5, 6, 8].map((i) => link(i))}
              </div>
              <Settings />
            </>
          )}
        </React.Suspense>
      </main>
    </Context.Provider>
  );
}
const root = createRoot(document.getElementById("root")!);
read()
  .then((data) =>
    root.render(
      <Boundary>
        <App data={data} />
      </Boundary>,
    ),
  )
  .catch(() =>
    root.render(
      <p>
        无法打开本地数据库，请允许站点存储、检查空间后刷新。已有数据未被覆盖。
        <button onClick={() => location.reload()}>重试</button>
      </p>,
    ),
  );
