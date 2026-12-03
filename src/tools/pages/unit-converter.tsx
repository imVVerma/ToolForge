import { BasicToolPage } from "@/pages/BasicToolPage";
import type { ToolDefinition } from "@/tools/registry";
export default function ToolPage(props: { tool: ToolDefinition }) { return <BasicToolPage tool={props.tool} />; }