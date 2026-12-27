import { useEffect, useRef } from "react";
import { useApp } from "./common";
import { age } from "./model";
import { table, value, percentiles, quantile } from "./Growth";
import * as echarts from "echarts/core";
import { LineChart } from "echarts/charts";
import {
  GridComponent,
  TooltipComponent,
  LegendComponent,
} from "echarts/components";
import { SVGRenderer } from "echarts/renderers";
echarts.use([
  LineChart,
  GridComponent,
  TooltipComponent,
  LegendComponent,
  SVGRenderer,
]);
export default function Chart({ entries, metric }) {
  const { s } = useApp(),
    ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const c = echarts.init(ref.current, null, { renderer: "svg" });
    const rows = table(s.sex, metric);
    const points = entries
      .slice()
      .reverse()
      .map((e) => [age(s.birth, e.date), +value(e, metric).toFixed(2)]);
    if (!s.birth) {
      c.setOption({
        tooltip: { trigger: "axis", renderMode: "richText" },
        grid: { left: 40, right: 20 },
        xAxis: {
          type: "category",
          data: entries
            .slice()
            .reverse()
            .map((e) => e.date),
        },
        yAxis: { type: "value", scale: true },
        series: [{ type: "line", data: points.map((p) => p[1]) }],
      });
      const ro = new ResizeObserver(() => c.resize());
      ro.observe(ref.current!);
      return () => {
        ro.disconnect();
        c.dispose();
      };
    }
    const refs = rows.length
      ? percentiles.map((z, i) => ({
          type: "line",
          name: ["P3", "P15", "P50", "P85", "P97"][i],
          showSymbol: false,
          lineStyle: {
            width: i === 2 ? 2 : 1,
            type: i === 2 ? "solid" : "dashed",
          },
          data: rows.map((row) => [row[0], +quantile(row, z).toFixed(2)]),
        }))
      : [];
    c.setOption({
      tooltip: { trigger: "axis", renderMode: "richText" },
      legend: { type: "scroll" },
      grid: { left: 40, right: 22, top: 50, bottom: 38 },
      xAxis: {
        type: "value",
        min: Math.min(24, ...points.map((p) => p[0])),
        max: Math.max(36, ...points.map((p) => p[0])),
        minInterval: 1,
      },
      yAxis: { type: "value", scale: true },
      series: [
        ...refs,
        {
          type: "line",
          name: "实测",
          symbolSize: 8,
          color: "#197950",
          data: points,
        },
      ],
    });
    const observer = new ResizeObserver(() => c.resize());
    observer.observe(ref.current!);
    return () => {
      observer.disconnect();
      c.dispose();
    };
  }, [entries, s, metric]);
  return <div style={{ height: 230 }} ref={ref} />;
}
