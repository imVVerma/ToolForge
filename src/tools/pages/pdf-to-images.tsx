import { PdfToolPage } from "@/pages/PdfToolPage";
import type { ToolDefinition } from "@/tools/registry";
export default function ToolPage(props: { tool: ToolDefinition }) { return <PdfToolPage tool={props.tool} operation="images" />; }
