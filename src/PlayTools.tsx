import { useState } from "react";
import { Chips } from "./common";
import { Print } from "./utils";
import { cards, tasks } from "./data/tools.json";
export function PlayTools() {
  const [category, set] = useState("动物");
  return (
    <>
      <details className="paper">
        <summary>生活场景任务库 · 24–36 个月</summary>
        {Object.entries(tasks).map(([k, v]) => {
          const [name, step, say, safe] = v.split("|");
          return (
            <article key={k}>
              <b>
                {k} · {name}
              </b>
              <p>{step}</p>
              <p>“{say}”</p>
              <small>成人全程看护 · {safe}</small>
            </article>
          );
        })}
      </details>
      <details className="paper">
        <summary>早教卡片打印中心</summary>
        <Chips list={Object.keys(cards)} value={category} set={set} />
        <div className="printable">
          <h3>{category} · A4 打印预览</h3>
          <Print label="打印 A4 卡片" />
          <div className="flash">
            {cards[category].split(" ").map((t) => {
              const [icon, ...word] = Array.from(String(t));
              return (
                <div key={t}>
                  <span>{icon}</span>
                  {word.join("")}
                </div>
              );
            })}
          </div>
        </div>
      </details>
    </>
  );
}
