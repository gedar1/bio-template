import React from "react";
import type { ToolResultViewProps } from "./ToolResultView.types";
import type { ToolResultPoint } from "../../types/structuredToolResult";

const valueOf = (value: unknown): string => {
  if (value === null || value === undefined) return "—";
  if (typeof value === "object") return JSON.stringify(value);
  return String(value);
};

const pointsView = (points: ToolResultPoint[]) => (
  <div className="flex flex-col gap-2">
    {points.map((point) => (
      <div key={point.label} className="flex items-center gap-3 text-sm">
        <span className="min-w-24 text-gray-400">{point.label}</span>
        <div className="h-2 flex-1 rounded bg-gray-700">
          <div
            className="h-2 rounded bg-blue-500"
            style={{
              width: `${Math.min(100, Math.max(0, Number(point.value) || 0))}%`,
            }}
          />
        </div>
        <span className="font-medium text-gray-200">{valueOf(point.value)}</span>
      </div>
    ))}
  </div>
);

export const ToolResultView: React.FC<ToolResultViewProps> = ({ view }) => {
  return (
    <section className="flex flex-col gap-3 rounded-md border border-gray-700 bg-gray-900/60 p-3">
      {view.title && <h3 className="text-sm font-semibold text-gray-100">{view.title}</h3>}

      {view.kind === "table" && (
        <div className="overflow-x-auto">
          <table className="min-w-full text-left text-xs text-gray-300">
            <thead>
              <tr className="border-b border-gray-700">
                {view.columns.map((column) => (
                  <th key={column.key} className="px-2 py-1.5 font-medium text-gray-400">
                    {column.label}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {view.rows.map((row, index) => (
                <tr key={index} className="border-b border-gray-800 last:border-0">
                  {view.columns.map((column) => (
                    <td key={column.key} className="whitespace-nowrap px-2 py-1.5">
                      {valueOf(row[column.key])}
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {view.kind === "card" && (
        <dl className="grid gap-2 sm:grid-cols-2">
          {view.items.map((item) => (
            <div key={item.label} className="rounded border border-gray-700 px-3 py-2">
              <dt className="text-xs text-gray-400">{item.label}</dt>
              <dd className="text-sm font-medium text-gray-100">{valueOf(item.value)}</dd>
            </div>
          ))}
        </dl>
      )}

      {view.kind === "series" && pointsView(view.points)}
      {view.kind === "chart" && pointsView(view.points)}
    </section>
  );
};
