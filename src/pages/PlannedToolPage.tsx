import type { ToolDefinition } from "@/tools/registry";

export function PlannedToolPage(props: { tool: ToolDefinition }) {
  return <section className="space-y-4 rounded-xl border border-[#E5E5E0] bg-[#F9F9F7] p-6 dark:border-[#2A2A2A] dark:bg-[#151515]">
    <span className="inline-flex rounded-full bg-amber-100 px-2.5 py-1 text-xs font-medium text-amber-900 dark:bg-amber-950 dark:text-amber-100">Planned · Phase {props.tool.phase}</span>
    <h1 className="text-2xl font-semibold text-[#111] dark:text-[#F0F0EE]">{props.tool.name}</h1>
    <p className="text-sm text-[#6B6B65] dark:text-[#AAA]">{props.tool.description}</p>
    <p className="text-sm text-[#6B6B65] dark:text-[#AAA]">This tool is in the ToolForge roadmap. Processing will happen locally in your browser.</p>
  </section>;
}