import { ImageToolPage } from "@/pages/ImageToolPage";
import type { ToolDefinition } from "@/tools/registry";
export default function ToolPage(props: { tool: ToolDefinition }) { return <ImageToolPage tool={props.tool} operation="compress" />; }