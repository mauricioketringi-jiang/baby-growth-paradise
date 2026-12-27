import { useApp } from "./common";
import type { Extra } from "./extras";
export function useExtra() {
  const app = useApp(),
    x = app.s.extra;
  return {
    ...app,
    x,
    patch: async (p: Partial<Extra>) => app.update({ extra: { ...x, ...p } }),
  };
}
export function Print({ label = "打印 / 保存 PDF" }) {
  return (
    <button
      className="noPrint"
      onClick={(e) => {
        const region = e.currentTarget.closest(".printable");
        region?.classList.add("printing");
        window.print();
        setTimeout(() => region?.classList.remove("printing"), 1000);
      }}
    >
      {label}
    </button>
  );
}
export function download(name: string, data: unknown) {
  const a = document.createElement("a");
  a.href = URL.createObjectURL(
    new Blob([JSON.stringify(data, null, 2)], { type: "application/json" }),
  );
  a.download = name + ".json";
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 30000);
}
