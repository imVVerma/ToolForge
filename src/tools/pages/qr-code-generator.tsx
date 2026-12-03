import { QrCodeToolPage } from "@/pages/QrCodeToolPage";
import type { ToolDefinition } from "@/tools/registry";
export default function ToolPage(props: { tool: ToolDefinition }) { return <QrCodeToolPage tool={props.tool} />; }
