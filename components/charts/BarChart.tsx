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
  color: string;
}

interface BarChartProps {
  labels: string[];
  datasets: BarDataset[];
  height?: number;
}

export function BarChart({ labels, datasets, height = 260 }: BarChartProps) {
  return (
    <div style={{ height, position: "relative" }}>
      <Bar
        data={{
          labels,
          datasets: datasets.map(d => ({
            label: d.label,
            data: d.data,
            backgroundColor: d.color,
            borderRadius: 6,
          })),
        }}
        options={{
          maintainAspectRatio: false,
          plugins: {
            legend: {
              position: "bottom",
              labels: { color: "#A3A3A3" },
            },
          },
          scales: {
            x: {
              ticks: { color: "#A3A3A3" },
              grid: { display: false },
            },
            y: {
              ticks: { color: "#A3A3A3" },
              grid: { color: "#3A3A3A" },
              beginAtZero: true,
            },
          },
        }}
      />
    </div>
  );
}
