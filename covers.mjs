import * as icons from "lucide-react";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import fs from "node:fs";
import books from "./src/data/books.json" with { type: "json" };
fs.mkdirSync("public/covers", { recursive: true });
books.forEach(({ name, icon, cover }, i) => {
  const svg = renderToStaticMarkup(
    createElement(icons[icon], {
      size: 90,
      x: 65,
      y: 104,
      strokeWidth: 1.5,
      color: "#32554a",
      fill: "#fffbee",
    }),
  );
  fs.writeFileSync(
    "public/" + cover,
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 220 278"><rect width="220" height="278" rx="15" fill="${["#ffdaaa", "#bbe0cd", "#c7e3ff", "#f5ced5"][i % 4]}"/><circle cx="110" cy="149" r="66" fill="#ffffff66"/><path fill="#ffffff55" d="M0 235Q60 195 120 230T220 216V278H0"/>${svg}<g text-anchor="middle" fill="#29483f"><text x="110" y="54" font-size="21" font-weight="bold">${name}</text><text x="110" y="250" font-size="11">乐园小绘本 · ${i + 1}</text></g></svg>`,
  );
});
