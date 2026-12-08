"use client";
import React from "react";
import { Bar } from "react-chartjs-2";
import {
  Chart as ChartJS,
  BarElement,
  CategoryScale,
  LinearScale,
  Tooltip,
  Legend,
} from "chart.js";

ChartJS.register(BarElement, CategoryScale, LinearScale, Tooltip, Legend);

interface BarDataset {
  label: string;
  data: number[];
  /** Optional. Falls back to the grey ramp below. */
  color?: string;
}

interface BarChartProps {
  labels: string[];
  datasets: BarDataset[];
  height?: number;
}

const GREY_RAMP = ["#333333", "#444444", "#666666", "#999999", "#B3B3B3", "#CCCCCC"];

const TEXT_MUTED = "#8A8A8A";
const GRID = "rgba(255, 255, 255, 0.06)";

export function BarChart({ labels, datasets, height = 260 }: BarChartProps) {
  return (
    <div style={{ height, position: "relative" }}>
      <Bar
        data={{
          labels,
          datasets: datasets.map(d => ({
            label: d.label,
            data: d.data,
            backgroundColor: d.color ?? d.data.map((_, barIndex) => GREY_RAMP[barIndex % GREY_RAMP.length]),
            hoverBackgroundColor: "#FFFFFF",
            borderRadius: { topLeft: 6, topRight: 6, bottomLeft: 0, bottomRight: 0 },
            borderSkipped: false,
            maxBarThickness: 28,
            categoryPercentage: 0.7,
            barPercentage: 0.9,
          })),
        }}
        options={{
          maintainAspectRatio: false,
          interaction: { mode: "index", intersect: false },
          animation: { duration: 500, easing: "easeOutQuart" },
          plugins: {
            legend: {
              position: "bottom",
              align: "start",
              labels: {
                color: TEXT_MUTED,
                usePointStyle: true,
                pointStyle: "circle",
                boxWidth: 6,
                boxHeight: 6,
                padding: 16,
                font: { size: 12 },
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
            },
          },
          scales: {
            x: {
              border: { display: false },
              grid: { display: false },
              ticks: { color: TEXT_MUTED, font: { size: 12 }, padding: 8 },
            },
            y: {
              beginAtZero: true,
              border: { display: false },
              grid: { color: GRID },
              ticks: {
                color: TEXT_MUTED,
                font: { size: 12 },
                padding: 8,
                maxTicksLimit: 5,
              },
            },
          },
        }}
      />
    </div>
  );
}