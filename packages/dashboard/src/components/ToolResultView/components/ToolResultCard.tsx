import React from "react";
import type { ToolResultView } from "../../../types/structuredToolResult";

export interface ToolResultCardProps {
  view: Extract<ToolResultView, { kind: "card" }>;
}

export const ToolResultCard: React.FC<ToolResultCardProps> = ({ view }) => (
  <dl className="grid gap-2 sm:grid-cols-2">
    {view.items.map((item) => (
      <div key={item.label} className="rounded border border-gray-700 px-3 py-2">
        <dt className="text-xs text-gray-400">{item.label}</dt>
        <dd className="text-sm font-medium text-gray-100">{String(item.value)}</dd>
      </div>
    ))}
  </dl>
);
