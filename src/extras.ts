import type { Data } from "./model";
export type Stock = { name: string; g: number; flag: string };
export type Log = {
  date: string;
  food: string;
  amount: string;
  like: string;
  fresh: string;
  reaction: string;
  note: string;
};
export type Custom = {
  date: string;
  title: string;
  minutes: number;
  state: string;
};
export type Extra = {
  stock: Stock[];
  logs: Log[];
  custom: Custom[];
  menus: Record<string, number[]>;
  presets: number[][];
  stars: number[];
  checked: string[];
  manual: Stock[];
  budget: Record<string, string>;
  playlist: string[];
  voices: Record<string, string>;
  progress: Record<string, number>;
};
export const emptyExtra = (): Extra => ({
  stock: [],
  logs: [],
  custom: [],
  menus: {},
  presets: [],
  stars: [],
  checked: [],
  manual: [],
  budget: {},
  playlist: [],
  voices: {},
  progress: {},
});
export function migrate(s: Data) {
  if (s.version === 1) {
    s.extra = emptyExtra();
    s.version = 2;
  }
  const x = s.extra;
  const obj = (v) => v && Object.getPrototypeOf(v) === Object.prototype;
  const num = (v) => Number.isFinite(v) && v >= 0;
  const strings = (...v) => v.every((a) => typeof a === "string");
  const date = (v) =>
    typeof v === "string" &&
    /^\d{4}-\d\d-\d\d$/.test(v) &&
    Number.isFinite(Date.parse(v));
  const dish = (v) => Number.isInteger(v) && v >= 0 && v < 12;
  const menu = (v) =>
    Array.isArray(v) && v.length === 5 && v.every((i) => dish(i) || i === -1);
  const song = (v) => /^s([0-9]|[12][0-9])$/.test(v);
  if (
    s.version !== 2 ||
    !obj(x) ||
    ![
      x.stock,
      x.logs,
      x.custom,
      x.presets,
      x.stars,
      x.checked,
      x.manual,
      x.playlist,
    ].every(Array.isArray) ||
    ![x.menus, x.budget, x.voices, x.progress].every(obj) ||
    ![...x.stock, ...x.manual].every(
      (i) => strings(i.name, i.flag) && num(i.g),
    ) ||
    !x.logs.every(
      (l) =>
        date(l.date) &&
        strings(l.food, l.amount, l.like, l.fresh, l.reaction, l.note),
    ) ||
    !x.custom.every(
      (c) => date(c.date) && strings(c.title, c.state) && num(c.minutes),
    ) ||
    !Object.entries(x.menus).every(([d, m]) => date(d) && menu(m)) ||
    !x.presets.every(menu) ||
    !x.stars.every(dish) ||
    !x.checked.every((v) => strings(v)) ||
    !x.playlist.every(song) ||
    !Object.entries(x.budget).every(([d, m]) => date(d) && strings(m)) ||
    !Object.entries(x.voices).every(
      ([k, v]) =>
        song(k) &&
        typeof v === "string" &&
        /^data:audio\/[\w.+-]+(?:;codecs=[\w.,-]+)?;base64,[\w+/]+=*$/.test(v),
    ) ||
    !Object.entries(x.progress).every(([k, v]) => song(k) && num(v))
  )
    throw Error("扩展数据格式异常");
  return s;
}
