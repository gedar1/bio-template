import React from "react";
import type { ToolResultView } from "../../../types/structuredToolResult";

export interface ToolResultTableProps {
  view: Extract<ToolResultView, { kind: "table" }>;
}

const displayValue = (value: unknown): string => {
  if (value === null || value === undefined) return "—";
  if (typeof value === "object") return JSON.stringify(value);
  return String(value);
};

export const ToolResultTable: React.FC<ToolResultTableProps> = ({ view }) => (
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
                {displayValue(row[column.key])}
              </td>
            ))}
          </tr>
        ))}
      </tbody>
    </table>
  </div>
);
