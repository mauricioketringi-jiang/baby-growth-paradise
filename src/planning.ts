import { today, age, recommend, blank, type Data } from "./model";
import { recipes, foods } from "./data/food.json";
import type { Extra } from "./extras";
export const slots = ["早餐", "上午加餐", "午餐", "下午加餐", "晚餐"];
export const shift = (date: string, n: number) =>
  new Date(Date.parse(date) + n * 86400000).toISOString().slice(0, 10);
export function week(date = today()) {
  const first = shift(date, -((new Date(date).getUTCDay() + 6) % 7));
  return Array.from({ length: 7 }, (_, i) => shift(first, i));
}
export function calendar(s: Data, date: string) {
  const copy = s.birth ? { ...s, plans: { ...s.plans } } : blank();
  return week(date).map((d) => {
    const plan =
      d < date
        ? copy.plans[d] || []
        : recommend(copy, d, -1, s.birth ? age(s.birth, d) : 24);
    copy.plans[d] = plan;
    return { d, plan };
  });
}
export function excluded(x: Extra, i: number) {
  return recipes[i]?.ingredients.some((j) =>
    x.stock.some((k) => k.name === j.name && k.flag !== "普通"),
  );
}
export function choices(x: Extra, k: number) {
  return recipes.filter((a) => a.slots.includes(slots[k]) && !excluded(x, a.i));
}
export function generate(x: Extra, days: string[], offset = 0) {
  const menus = { ...x.menus };
  for (const [d, date] of days.entries()) {
    const prev = menus[shift(date, -1)] || [];
    const row: number[] = [];
    for (let k = 0; k < 5; k++) {
      const pool = choices(x, k)
        .map((a) => a.i)
        .filter((i) => !row.includes(i));
      const fresh = pool.filter((i) => !prev.includes(i));
      const alt = pool.filter((i) => prev[k] !== i);
      const picks = fresh.length ? fresh : alt.length ? alt : pool;
      row.push(picks[(d + k + offset) % picks.length] ?? -1);
    }
    menus[date] = row;
  }
  return menus;
}
export function shopping(x: Extra, days: string[]) {
  const map = new Map<string, number>();
  for (const d of days)
    for (const i of x.menus[d] || [])
      if (!excluded(x, i))
        for (const a of recipes[i]?.ingredients || [])
          map.set(a.name, (map.get(a.name) || 0) + a.g);
  for (const a of x.manual) map.set(a.name, (map.get(a.name) || 0) + a.g);
  return [...map]
    .map(([name, g]) => ({
      name,
      g,
      group: foods.find((a) => a.name === name)?.group || "其他",
      need: Math.max(0, g - (x.stock.find((a) => a.name === name)?.g || 0)),
    }))
    .sort((a, b) => a.group.localeCompare(b.group));
}
export function nutrition(i: number) {
  const items = recipes[i].ingredients.map((j) => ({
    ...foods.find((a) => a.name === j.name)!,
    g: j.g,
  }));
  return {
    values: ["蛋白质", "脂肪", "碳水", "能量"]
      .map(
        (label, k) =>
          label +
          Math.round(
            items.reduce((n, a) => n + (a.g * a.nut[k]) / 100, 0) * 10,
          ) /
            10 +
          (k === 3 ? " kcal" : " g"),
      )
      .join(" · "),
    allergy: items
      .map((a) => a.allergy)
      .filter(Boolean)
      .join("、"),
    refs: items.map((a) => a.id).join(" / "),
  };
}
