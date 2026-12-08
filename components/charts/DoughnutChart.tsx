"use client";
import React, { useMemo } from "react";
import { Doughnut } from "react-chartjs-2";
import {
  Chart as ChartJS,
  ArcElement,
  Tooltip,
  Legend,
  type Plugin,
} from "chart.js";

ChartJS.register(ArcElement, Tooltip, Legend);

interface DoughnutChartProps {
  labels: string[];
  data: number[];
  colors?: string[];
  height?: number;
  /** Small caption under the center number. */
  centerLabel?: string;
}

const TEXT_MUTED = "#8A8A8A";
const TEXT_STRONG = "#F5F5F5";
const DEFAULT_COLORS = ["#22C55E", "#F59E0B", "#F97316", "#EF4444"];

export function DoughnutChart({
  labels,
  data,
  colors = DEFAULT_COLORS,
  height = 260,
  centerLabel = "Total",
}: DoughnutChartProps) {
  const total = data.reduce((sum, v) => sum + v, 0);
  const segmentColors = useMemo(
    () => data.map((_, i) => colors[i] ?? DEFAULT_COLORS[i] ?? DEFAULT_COLORS[DEFAULT_COLORS.length - 1]),
    [colors, data]
  );

  // Draws the total in the middle of the ring.
  const centerText: Plugin<"doughnut"> = useMemo(
    () => ({
      id: "centerText",
      afterDraw(chart) {
        const { ctx, chartArea } = chart;
        const x = (chartArea.left + chartArea.right) / 2;
        const y = (chartArea.top + chartArea.bottom) / 2;
        ctx.save();
        ctx.textAlign = "center";
        ctx.textBaseline = "middle";
        ctx.fillStyle = TEXT_STRONG;
        ctx.font = "600 28px Inter, system-ui, sans-serif";
        ctx.fillText(String(total), x, y - 8);
        ctx.fillStyle = TEXT_MUTED;
        ctx.font = "400 12px Inter, system-ui, sans-serif";
        ctx.fillText(centerLabel, x, y + 16);
        ctx.restore();
      },
    }),
    [total, centerLabel]
  );

  return (
    <div style={{ height, position: "relative" }}>
      <Doughnut
        plugins={[centerText]}
        data={{
          labels,
          datasets: [
            {
              data,
              backgroundColor: segmentColors,
              hoverBackgroundColor: segmentColors,
              borderWidth: 0,
              spacing: 3,
              borderRadius: 6,
              hoverOffset: 4,
            },
          ],
        }}
        options={{
          maintainAspectRatio: false,
          cutout: "76%",
          layout: { padding: 6 },
          animation: { duration: 600, easing: "easeOutQuart" },
          plugins: {
            legend: {
              position: "bottom",
              labels: {
                color: TEXT_MUTED,
                usePointStyle: true,
                pointStyle: "circle",
                boxWidth: 6,
                boxHeight: 6,
                padding: 14,
                font: { size: 12 },
                // Append each count to its label: "Injection  4"
                generateLabels(chart) {
                  const ds = chart.data.datasets[0];
                  const colors = ds.backgroundColor as string[];
                  return (chart.data.labels ?? []).map((label, i) => ({
                    text: `${label}  ${ds.data[i]}`,
                    fillStyle: colors[i],
                    strokeStyle: colors[i],
                    fontColor: TEXT_MUTED,
                    pointStyle: "circle" as const,
                    hidden: !chart.getDataVisibility(i),
                    index: i,
                  }));
                },
              },
            },
            tooltip: {
              backgroundColor: "#171717",
              borderColor: "#2E2E2E",
              borderWidth: 1,
              titleColor: "#F5F5F5",
              bodyColor: "#BDBDBD",
              padding: 10,
              cornerRadius: 8,
              boxPadding: 4,
              usePointStyle: true,
              callbacks: {
                label: (ctx) => {
                  const value = ctx.parsed;
                  const pct = total ? Math.round((value / total) * 100) : 0;
                  return ` ${value} (${pct}%)`;
                },
              },
            },
          },
        }}
      />
    </div>
  );
}