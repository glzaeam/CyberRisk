"use client";
import React from "react";
import { Doughnut } from "react-chartjs-2";
import { Chart as ChartJS, ArcElement, Tooltip, Legend } from "chart.js";

ChartJS.register(ArcElement, Tooltip, Legend);

interface DoughnutChartProps {
  labels: string[];
  data: number[];
  colors: string[];
  height?: number;
}

export function DoughnutChart({ labels, data, colors, height = 260 }: DoughnutChartProps) {
  return (
    <div style={{ height, position: "relative" }}>
      <Doughnut
        data={{
          labels,
          datasets: [{
            data,
            backgroundColor: colors,
            borderColor: "var(--color-surface)",
            borderWidth: 3,
          }],
        }}
        options={{
          maintainAspectRatio: false,
          cutout: "65%",
          plugins: {
            legend: {
              position: "bottom",
              labels: {
                color: "#A3A3A3",
                padding: 16,
                font: { size: 12 },
              },
            },
          },
        }}
      />
    </div>
  );
}
