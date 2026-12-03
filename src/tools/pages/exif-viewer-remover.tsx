import { ExifToolPage } from "@/pages/ExifToolPage";
import type { ToolDefinition } from "@/tools/registry";
export default function ToolPage(props: { tool: ToolDefinition }) { return <ExifToolPage tool={props.tool} />; }
