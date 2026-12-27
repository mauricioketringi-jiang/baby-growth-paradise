import { useState, useRef, useEffect } from "react";
import { useApp, Chips, Photo, toggle } from "./common";
import { age, observed, blank, domains, type Data, type Entry } from "./model";
import { photo, exportFile, restore, resetReminder } from "./storage";
import milestones from "./data/milestones.json";
import {
  table,
  metrics,
  scores,
  value,
  percentiles,
  quantile,
  zscore,
  Observation,
  Report,
} from "./Growth";
import { lazy, Suspense } from "react";
const Chart = lazy(() => import("./Chart"));
const labels = ["未观察", "尚未出现", "提示下完成", "独立完成"];
function Upload({ pick }) {
  const { notice } = useApp();
  return (
    <input
      type="file"
      accept="image/jpeg,image/png,image/webp"
      onChange={async (e) => {
        const el = e.currentTarget,
          f = el.files?.[0];
        if (f)
          try {
            pick(await photo(f));
          } catch (err) {
            el.value = "";
            notice(String(err));
          }
      }}
    />
  );
}
function media(s: Data, blob: Blob | null, old: string) {
  const id = blob ? crypto.randomUUID() : old;
  return { id, images: blob ? { ...s.images, [id]: blob } : s.images };
}
function Editor({ entry, close }: { entry: Entry; close: () => void }) {
  const { s, update, date } = useApp(),
    [e, set] = useState(entry),
    [blob, pick] = useState<Blob | null>(null);
  const measure = e.kind === "测量",
    obs = e.kind === "观察";
  return (
    <div className="shade">
      <section role="dialog">
        <form
          onSubmit={async (ev) => {
            ev.preventDefault();
            if (measure) {
              const n = age(s.birth, e.date);
              const unusual = metrics.some((k) => {
                const row = table(s.sex, k)[n - 24];
                return row && Math.abs(zscore(row, value(e, k))) > 3;
              });
              if (
                (unusual || e.h > 200 || e.w > 100 || e.h < 30 || e.w < 1) &&
                !confirm("测量值需核对，请确认日期、厘米和千克单位。仍保存吗？")
              )
                return;
            }
            const { id, images } = media(s, blob, e.image);
            const item = {
              ...e,
              image: id,
              time: new Date().toLocaleString("zh-CN"),
            };
            if (
              await update({
                entries: [item, ...s.entries.filter((x) => x.id !== item.id)],
                images,
              })
            )
              close();
          }}
        >
          <h2>
            {e.kind} · {obs ? e.title : "记录"}
          </h2>
          <label>
            日期
            <input
              required
              type="date"
              min={s.birth || "1900-01-01"}
              max={date}
              value={e.date}
              onChange={(v) => set({ ...e, date: v.target.value })}
            />
          </label>
          {measure ? (
            <>
              {["h", "w"].map((k) => (
                <label key={k}>
                  {k === "h" ? "站立身高 (cm)" : "体重 (kg)"}
                  <input
                    type="number"
                    required
                    min="0.01"
                    step="0.01"
                    value={e[k] || ""}
                    onChange={(v) => set({ ...e, [k]: Number(v.target.value) })}
                  />
                </label>
              ))}
            </>
          ) : (
            <>
              {obs ? (
                <label>
                  观察状态
                  <select
                    value={e.status}
                    onChange={(v) => set({ ...e, status: v.target.value })}
                  >
                    {observed.map((v, i) => (
                      <option key={v} value={v}>
                        {labels[i]}
                      </option>
                    ))}
                  </select>
                </label>
              ) : (
                <label>
                  标题
                  <input
                    required
                    pattern=".*\S.*"
                    value={e.title}
                    onChange={(v) => set({ ...e, title: v.target.value })}
                  />
                </label>
              )}
              <label>
                {obs ? "家长备注" : "内容"}
                <textarea
                  value={e.body}
                  onChange={(v) => set({ ...e, body: v.target.value })}
                />
              </label>
              {!obs && (
                <>
                  <label>
                    标签
                    <input
                      value={e.tags}
                      onChange={(v) => set({ ...e, tags: v.target.value })}
                    />
                  </label>
                  <label>
                    照片
                    <Upload pick={pick} />
                  </label>
                  {(blob || e.image) && (
                    <>
                      <Photo blob={blob || s.images[e.image]} />
                      <button
                        type="button"
                        onClick={() => {
                          pick(null);
                          set({ ...e, image: "" });
                        }}
                      >
                        移除照片
                      </button>
                    </>
                  )}
                </>
              )}
            </>
          )}

          <div className="row">
            <button className="primary">保存记录</button>
            <button type="button" onClick={close}>
              取消
            </button>
          </div>
        </form>
      </section>
    </div>
  );
}
export function Records({ obs = false }) {
  const { s, date, update } = useApp(),
    [limit, setLimit] = useState(0),
    [tab, set] = useState(
      obs ? "全部" : location.hash.endsWith("/report") ? "月报" : "日记",
    ),
    [edit, open] = useState<Entry | null>(null);
  const create = (mid = "", title = "") =>
    open({
      id: crypto.randomUUID(),
      title,
      kind: obs ? "观察" : tab,
      date,
      mid,
      body: "",
      image: "",
      tags: "",
      h: 0,
      w: 0,
      time: "",
      status: observed[0],
    });
  const list = s.entries
    .filter((e) => e.kind === (obs ? "观察" : tab))
    .sort((a, b) => b.date.localeCompare(a.date));
  const history = (e: Entry) => (
    <article key={e.id}>
      <small>
        {e.date}　{e.tags} {obs ? "· 更新于 " + e.time : ""}
      </small>
      <h3>
        {obs
          ? labels[observed.indexOf(e.status)]
          : tab === "测量"
            ? e.h + " cm　" + e.w + " kg"
            : e.title}
      </h3>
      {e.kind === "测量" && <p>{scores(s, e)}</p>}
      <p>{e.body}</p>
      {e.image && <Photo blob={s.images[e.image]} />}
      <div className="row">
        <button onClick={() => open(e)}>编辑</button>
        <button
          onClick={() =>
            confirm("删除这条记录？") &&
            update({ entries: s.entries.filter((v) => v.id !== e.id) })
          }
        >
          删除
        </button>
      </div>
    </article>
  );
  return (
    <>
      {edit && <Editor entry={edit} close={() => open(null)} />}
      {obs ? (
        <>
          <p className="warn">
            这些观察不用于诊断。若孩子失去曾掌握的能力，或你有明显担忧，请尽早联系儿科或儿童保健专业人员进行评估。
          </p>
          <Observation list={list} limit={limit} setLimit={setLimit} />
          <Chips
            list={["全部", ...new Set(milestones.map((m) => m.domain))]}
            value={tab}
            set={set}
          />
          {milestones
            .filter(
              (m) =>
                (!limit || m.age === limit) &&
                (tab === "全部" || tab === m.domain),
            )
            .map((m) => {
              const records = list.filter((e) => e.mid === m.id);
              return (
                <details className="paper" key={m.id}>
                  <summary>
                    {m.name}　
                    <small>
                      {m.age} 月 · {m.domain} ·{" "}
                      {
                        labels[
                          observed.indexOf(records[0]?.status || observed[0])
                        ]
                      }
                    </small>
                  </summary>
                  <p>
                    {m.method}。观察自然发生的行为，记录孩子获得了什么帮助。
                  </p>
                  <p>陪伴建议 · {m.tip}</p>
                  <small>
                    {m.id === "m40" ? "家庭延续观察 · 参考 30 月龄" : ""} CDC ·{" "}
                    {m.source}
                  </small>
                  <div className="row">
                    <button onClick={() => create(m.id, m.name)}>
                      新增观察
                    </button>
                    历史 {records.length} 条
                  </div>
                  {records.map(history)}
                </details>
              );
            })}
        </>
      ) : (
        <>
          <Chips
            list={["日记", "第一次", "测量", "时间轴", "照片", "月报"]}
            value={tab}
            set={set}
          />
          {["时间轴", "照片", "月报"].includes(tab) ? (
            <Report tab={tab} />
          ) : (
            <>
              <button className="primary" onClick={() => create()}>
                ＋ 新增{tab}
              </button>
              {tab === "测量" && (
                <article>
                  <small>
                    WHO 同月龄中位数为 P50 · 24–36
                    整月龄，横轴为月龄，按性别匹配。Z
                    值仅供核对，不作诊断。缺资料仅展示历史实测。
                  </small>
                  {((s.birth && s.sex) || list.length > 0) &&
                    metrics.map((k) => (
                      <div key={k}>
                        <h4>
                          {k === "h"
                            ? "身高 cm"
                            : k === "w"
                              ? "体重 kg"
                              : "BMI kg/m²"}
                        </h4>
                        <Suspense fallback={<p>加载曲线…</p>}>
                          <Chart entries={list} metric={k} />
                        </Suspense>
                      </div>
                    ))}
                </article>
              )}
              {list.length ? list.map(history) : <p>还没有{tab}记录。</p>}
            </>
          )}
        </>
      )}
    </>
  );
}
export function Settings() {
  const [password, pass] = useState("");
  const { s, update, date, notice, go } = useApp(),
    [p, set] = useState(s),
    [blob, pick] = useState<Blob | null>(null),
    [preview, show] = useState<Data | null>(null);
  async function apply(data: Data) {
    if (await update(data)) {
      if (data === preview || data.entries.length === 0) resetReminder();
      set(data);
      pick(null);
      show(null);
      go(0);
    }
  }
  return (
    <div className="two">
      <article>
        <h3>宝宝资料</h3>
        <form
          onSubmit={async (e) => {
            e.preventDefault();
            if (s.entries.some((x) => x.date < p.birth))
              return notice("出生日期晚于已有记录，请核对");
            const { id, images } = media(s, blob, p.avatar);
            await apply({
              ...s,
              name: p.name.trim(),
              sex: p.sex,
              birth: p.birth,
              pref: p.pref,
              avatar: id,
              images,
              plans:
                s.birth === p.birth
                  ? s.plans
                  : Object.fromEntries(
                      Object.entries(s.plans).filter(([k]) => k !== date),
                    ),
            });
          }}
        >
          <label>
            昵称
            <input
              required
              pattern=".*\S.*"
              maxLength={24}
              value={p.name}
              onChange={(e) => set({ ...p, name: e.target.value })}
            />
          </label>
          <label>
            出生日期
            <input
              required
              type="date"
              min="1900-01-01"
              max={date}
              value={p.birth}
              onChange={(e) => set({ ...p, birth: e.target.value })}
            />
          </label>
          <label>
            性别
            <select
              required
              value={p.sex}
              onChange={(e) => set({ ...p, sex: e.target.value })}
            >
              <option value="">请选择</option>
              <option>男</option>
              <option>女</option>
            </select>
          </label>
          <label>
            头像
            <Upload pick={pick} />
          </label>
          <div className="avatar">
            <Photo blob={blob || s.images[p.avatar]} />
          </div>
          <h4>活动偏好 · 下次生成计划时生效</h4>
          <div className="row">
            {domains.map((d) => (
              <button
                type="button"
                key={d}
                className={p.pref.includes(d) ? "primary" : ""}
                onClick={() => set({ ...p, pref: toggle(p.pref, d) })}
              >
                {d}
              </button>
            ))}
          </div>
          <button className="primary">保存资料</button>
        </form>
        <button
          onClick={() =>
            confirm("移除宝宝资料和头像？成长记录将保留。") &&
            apply({ ...s, name: "", birth: "", sex: "", avatar: "", pref: [] })
          }
        >
          删除资料
        </button>
      </article>
      <div>
        <article>
          <h3>备份与恢复</h3>
          <label>
            备份密码（可选）
            <input
              type="password"
              autoComplete="off"
              value={password}
              onChange={(e) => pass(e.target.value)}
            />
          </label>
          <small>
            留空为明文。加密至少八位，恢复前先输入相同密码，遗失无法找回。首页快捷导出为明文。
          </small>
          <div className="row">
            {["ZIP", "JSON"].map((t) => (
              <button
                key={t}
                onClick={() =>
                  exportFile(s, t === "ZIP", password).catch((err) =>
                    notice("导出失败：" + String(err)),
                  )
                }
              >
                导出 {t}
              </button>
            ))}
          </div>
          <label>
            选择备份
            <input
              type="file"
              accept=".zip,.json"
              onChange={async (e) => {
                const f = e.target.files?.[0];
                e.target.value = "";
                show(null);
                if (f)
                  try {
                    show(await restore(f, password));
                  } catch (err) {
                    notice("备份损坏或版本不兼容，原数据未变。" + String(err));
                  }
              }}
            />
          </label>
          {preview && (
            <div className="panel">
              <b>恢复预览 · {preview.name || "未命名"}</b>
              <p>
                {preview.entries.length} 条成长记录，
                {Object.keys(preview.plays).length} 项活动，
                {Object.keys(preview.images).length} 张图片，
                {preview.extra.logs.length} 条饮食记录，
                {Object.keys(preview.extra.voices).length}{" "}
                条录音。将替换本机数据。
              </p>
              <button onClick={() => apply(preview)}>确认恢复</button>
              <button onClick={() => show(null)}>取消</button>
            </div>
          )}
        </article>
        <article>
          <h3>隐私与存储</h3>
          <p>
            所有个人数据仅保存在当前浏览器的 IndexedDB
            中，不上传、不统计。清理站点数据、隐私浏览结束或空间紧张可能导致丢失，请定期备份。
          </p>
          <button
            className="danger"
            onClick={() =>
              confirm("清除全部记录及照片？") &&
              confirm("无法撤销，确定永久清除？") &&
              apply(blank())
            }
          >
            清除全部数据
          </button>
          <p>宝宝成长乐园 V1.1 · 适合 24–36 个月家庭</p>
        </article>
      </div>
    </div>
  );
}
