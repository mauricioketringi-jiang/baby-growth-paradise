import { emptyExtra, type Extra } from "./extras";
import sample from "./data/activities/a0.json";
export const activities = Object.values(
  import.meta.glob<typeof sample>("./data/activities/*.json", {
    eager: true,
    import: "default",
  }),
).sort((a, b) => +a.id.slice(1) - +b.id.slice(1));
export const domains = [...new Set(activities.map((a) => a.domain))];
export const states = ["NOT_STARTED", "IN_PROGRESS", "COMPLETED", "SKIPPED"];
export const observed = [
  "NOT_OBSERVED",
  "NOT_YET_SEEN",
  "WITH_HELP",
  "INDEPENDENT",
];
export const today = (d = new Date()) =>
  new Date(+d - d.getTimezoneOffset() * 60000).toISOString().slice(0, 10);
export function valid(s: string) {
  return (
    /^\d{4}-\d\d-\d\d$/.test(s) &&
    Number.isFinite(Date.parse(s)) &&
    new Date(s).toISOString().slice(0, 10) === s
  );
}
export function age(b: string, t = today()) {
  if (!valid(b) || !valid(t) || b > t) return -1;
  const [y, m, d] = b.split("-").map(Number),
    [Y, M, D] = t.split("-").map(Number);
  return (
    (Y - y) * 12 +
    M -
    m -
    Number(D < Math.min(d, new Date(Date.UTC(Y, M, 0)).getUTCDate()))
  );
}
export const stage = (n: number) =>
  n < 24 || n > 36
    ? "适用范围外"
    : n < 27
      ? "24～26 个月"
      : n < 30
        ? "27～29 个月"
        : "30～36 个月";
export type Entry = {
  id: string;
  kind: string;
  date: string;
  title: string;
  body: string;
  tags: string;
  image: string;
  h: number;
  w: number;
  mid: string;
  status: string;
  time: string;
};
export type Play = {
  status: string;
  step: number;
  note: string;
  reaction: string;
};
export type Data = {
  version: number;
  extra: Extra;
  name: string;
  birth: string;
  sex: string;
  avatar: string;
  pref: string[];
  fav: string[];
  plans: Record<string, string[]>;
  plays: Record<string, Play>;
  entries: Entry[];
  images: Record<string, Blob>;
};
export const blank = (): Data => ({
  version: 2,
  extra: emptyExtra(),
  name: "",
  birth: "",
  sex: "",
  avatar: "",
  pref: [],
  fav: [],
  plans: {},
  plays: {},
  entries: [],
  images: {},
});
export const initial = (): Play => ({
  status: states[0],
  step: 0,
  note: "",
  reaction: "",
});
export const groups = [["大运动"], ["认知启蒙", "精细动作"], ["语言启蒙"]];
export function recommend(
  data: Data,
  date: string,
  replace = -1,
  n = age(data.birth, date),
) {
  const old = data.plans[date] || [];
  const recent: Record<string, number> = {};
  function count(day: string, id: string) {
    const gap = (Date.parse(date) - Date.parse(day)) / 86400000;
    if (gap <= 0 || gap > 14) return;
    const status = data.plays[day + id]?.status;
    recent[id] = Math.max(
      recent[id] || 0,
      (gap === 1 ? 100 : 0) +
        (status === states[3] ? 45 : status === states[2] ? 24 : 14) / gap,
    );
  }
  for (const [day, list] of Object.entries(data.plans))
    for (const id of list) count(day, id);
  for (const k in data.plays) count(k.slice(0, 10), k.slice(10));
  // Secondary themes let optional interests influence the three fixed groups.
  const themes = {
    社交情绪: ["a0", "a3", "a9", "a13", "a19", "a40"],
    生活自理: ["a5", "a6", "a16", "a20", "a22", "a25", "a36"],
  };
  const related = (id: string) =>
    data.pref.some((d) => themes[d]?.includes(id));
  const score = (a: typeof sample) =>
    Number(data.pref.includes(a.domain)) * 3 +
    Number(related(a.id)) * 1.5 +
    Number(data.fav.includes(a.id)) * 2 -
    (recent[a.id] || 0) +
    (((Date.parse(date) / 86400000) * 13 + Number(a.id.slice(1)) * 7) % 23) /
      23;
  return groups.flatMap((g, i) => {
    const pool = activities.filter(
      (a) => a.min <= n && n <= a.max && g.includes(a.domain),
    );
    if (!pool.length) return [];
    if (i !== replace && pool.some((a) => a.id === old[i])) return [old[i]];
    return [
      (
        pool
          .filter((a) => a.id !== old[i])
          .sort((a, b) => score(b) - score(a))[0] || pool[0]
      ).id,
    ];
  });
}
