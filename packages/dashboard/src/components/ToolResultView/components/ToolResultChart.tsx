import React from "react";
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Line,
  LineChart,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import type { ToolResultPoint, ToolResultView } from "../../../types/structuredToolResult";

export interface ToolResultChartProps {
  view: Extract<ToolResultView, { kind: "series" | "chart" }>;
}

const COLORS = ["#60a5fa", "#34d399", "#fbbf24", "#f87171", "#a78bfa", "#fb7185"];

function numericPoints(points: ToolResultPoint[]) {
  return points.map((point) => ({
    label: point.label,
    value: typeof point.value === "number" ? point.value : Number(point.value) || 0,
  }));
}

const PointList: React.FC<{ points: ToolResultPoint[] }> = ({ points }) => (
  <div className="flex flex-col gap-2">
    {points.map((point) => (
      <div key={point.label} className="flex items-center justify-between gap-3 text-sm">
        <span className="text-gray-400">{point.label}</span>
        <span className="font-medium text-gray-200">{String(point.value)}</span>
      </div>
    ))}
  </div>
);

export const ToolResultChart: React.FC<ToolResultChartProps> = ({ view }) => {
  if (view.kind === "series") return <PointList points={view.points} />;

  const data = numericPoints(view.points);
  if (view.chart === "pie") {
    return (
      <div className="h-56 w-full">
        <ResponsiveContainer width="100%" height="100%">
          <PieChart>
            <Pie data={data} dataKey="value" nameKey="label" cx="50%" cy="50%" outerRadius={80}>
              {data.map((point, index) => (
                <Cell key={point.label} fill={COLORS[index % COLORS.length]} />
              ))}
            </Pie>
            <Tooltip />
          </PieChart>
        </ResponsiveContainer>
      </div>
    );
  }

  if (view.chart === "line") {
    return (
      <div className="h-56 w-full">
        <ResponsiveContainer width="100%" height="100%">
          <LineChart data={data}>
            <CartesianGrid strokeDasharray="3 3" stroke="#374151" />
            <XAxis dataKey="label" stroke="#9ca3af" />
            <YAxis stroke="#9ca3af" />
            <Tooltip />
            <Line type="monotone" dataKey="value" stroke="#60a5fa" strokeWidth={2} />
          </LineChart>
        </ResponsiveContainer>
      </div>
    );
  }

  return (
    <div className="h-56 w-full">
      <ResponsiveContainer width="100%" height="100%">
        <BarChart data={data}>
          <CartesianGrid strokeDasharray="3 3" stroke="#374151" />
          <XAxis dataKey="label" stroke="#9ca3af" />
          <YAxis stroke="#9ca3af" />
          <Tooltip />
          <Bar dataKey="value" fill="#60a5fa" />
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
};
