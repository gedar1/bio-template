import React from "react";
import type { ToolResultViewProps } from "./ToolResultView.types";
import { ToolResultCard } from "./components/ToolResultCard";
import { ToolResultChart } from "./components/ToolResultChart";
import { ToolResultTable } from "./components/ToolResultTable";

export const ToolResultView: React.FC<ToolResultViewProps> = ({ view }) => (
  <section className="flex flex-col gap-3 rounded-md border border-gray-700 bg-gray-900/60 p-3">
    {view.title && (
      <h3 className="text-sm font-semibold text-gray-100">{view.title}</h3>
    )}
    {view.kind === "table" && <ToolResultTable view={view} />}
    {view.kind === "card" && <ToolResultCard view={view} />}
    {(view.kind === "series" || view.kind === "chart") && (
      <ToolResultChart view={view} />
    )}
  </section>
);
