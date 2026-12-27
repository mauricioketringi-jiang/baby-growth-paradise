import { useState, useEffect, createContext, useContext } from "react";
import { Heart } from "lucide-react";
import { blank, type Data } from "./model";
export const Context = createContext({
  s: blank(),
  update: async (p: Partial<Data>) => false,
  go: (i: number) => {},
  date: "",
  notice: (v: string) => {},
});
export const useApp = () => useContext(Context);
export function Photo({ blob }: { blob?: Blob }) {
  const [url, set] = useState("");
  useEffect(() => {
    const u = blob ? URL.createObjectURL(blob) : "";
    set(u);
    return () => URL.revokeObjectURL(u);
  }, [blob]);
  return <img loading="lazy" alt="图片加载失败" src={url || "./192.png"} />;
}
export function toggle<T>(l: T[], id: T) {
  return l.includes(id) ? l.filter((v) => v !== id) : [...l, id];
}
export function Fav({ id }) {
  const { s, update } = useApp(),
    active = s.fav.includes(id);
  return (
    <button
      className="icon"
      aria-label={active ? "取消收藏" : "收藏"}
      aria-pressed={active}
      onClick={() => update({ fav: toggle(s.fav, id) })}
    >
      <Heart
        size={20}
        color={active ? "#df725f" : "#83968d"}
        fill={active ? "#df725f" : "none"}
      />
    </button>
  );
}
export function Chips({ list, value, set }) {
  return (
    <div className="row tabs">
      {list.map((v) => (
        <button
          key={v}
          className={value === v ? "primary" : ""}
          onClick={() => set(v)}
        >
          {v}
        </button>
      ))}
    </div>
  );
}
export function Search({ q, set }) {
  return (
    <input
      type="search"
      placeholder="搜索关键词…"
      value={q}
      onChange={(e) => set(e.target.value)}
    />
  );
}
export function fields(pairs) {
  return pairs.map(([k, v]) => (
    <div key={k}>
      <h4>{k}</h4>
      <p>{v}</p>
    </div>
  ));
}
