import type { ReactNode } from "react";
import { ArrowDownToLine, FileImage, ShieldCheck, X } from "lucide-react";
import { DropZone } from "@/components/DropZone";
import { formatBytes } from "@/lib/fileUtils";

export type FileOutput = { name: string; blob: Blob; url: string; originalSize?: number };

interface FileToolLayoutProps {
  title: string;
  description: string;
  acceptedFormats: string;
  files: File[];
  multiple?: boolean;
  accept?: Record<string, string[]>;
  busy: boolean;
  progress: number;
  outputs: FileOutput[];
  onFiles: (files: File[]) => void;
  onRemove: (index: number) => void;
  onProcess: () => void;
  onReset: () => void;
  actionLabel: string;
  children: ReactNode;
}

export function FileToolLayout(props: FileToolLayoutProps) {
  return <div className="space-y-6">
    <section className="space-y-5 rounded-xl border border-[#E5E5E0] bg-[#F9F9F7] p-5 dark:border-[#2A2A2A] dark:bg-[#151515]">
      <div><h1 className="text-xl font-semibold text-[#111] dark:text-[#F0F0EE]">{props.title}</h1><p className="mt-1 text-sm text-[#6B6B65] dark:text-[#888880]">{props.description}</p></div>
      <DropZone onFiles={props.onFiles} accept={props.accept || { "image/*": [".jpg", ".jpeg", ".png", ".webp", ".avif", ".gif", ".bmp", ".heic", ".heif"] }} multiple={props.multiple} label={props.files.length ? "Drop more files" : "Drop files here or browse"} sublabel={props.acceptedFormats + " · up to 50 MB each"} />
      {props.files.length > 0 && <div className="space-y-2">{props.files.map((file, index) => <div key={file.name + "-" + index} className="flex items-center gap-3 rounded-lg border border-[#E5E5E0] px-3 py-2.5 dark:border-[#2A2A2A]">
        <FileImage size={17} className="shrink-0 text-accent dark:text-accent-dark" /><span className="min-w-0 flex-1 truncate text-sm text-[#111] dark:text-[#F0F0EE]">{file.name}</span><span className="shrink-0 text-xs text-[#777]">{formatBytes(file.size)}</span>
        <button aria-label={"Remove " + file.name} onClick={() => props.onRemove(index)} className="rounded p-1 text-[#777] hover:bg-black/5 hover:text-red-500"><X size={15} /></button>
      </div>)}</div>}
      {props.children}
      {props.busy && <div className="space-y-1.5" aria-live="polite"><div className="flex justify-between text-xs text-[#6B6B65] dark:text-[#AAA]"><span>Processing locally in your browser</span><span>{props.progress}%</span></div><div className="h-2 overflow-hidden rounded-full bg-[#E5E5E0] dark:bg-[#2A2A2A]"><div className="h-full rounded-full bg-accent transition-all dark:bg-accent-dark" style={{ width: props.progress + "%" }} /></div></div>}
      <div className="flex flex-col gap-3 sm:flex-row"><button onClick={props.onProcess} disabled={!props.files.length || props.busy} className="h-11 flex-1 rounded-lg bg-accent px-4 text-sm font-medium text-white hover:bg-accent/90 disabled:cursor-not-allowed disabled:opacity-50 dark:bg-accent-dark">{props.busy ? "Processing…" : props.actionLabel}</button>
        {props.files.length > 0 && <button onClick={props.onReset} disabled={props.busy} className="h-11 rounded-lg border border-[#E5E5E0] px-4 text-sm text-[#555] hover:bg-white disabled:opacity-50 dark:border-[#333] dark:text-[#CCC] dark:hover:bg-[#202020]">Clear</button>}
      </div>
    </section>
    {props.outputs.length > 0 && <section className="space-y-4"><h2 className="text-sm font-semibold text-[#111] dark:text-[#F0F0EE]">Result preview</h2>{props.outputs.map((output) => <article key={output.url} className="overflow-hidden rounded-xl border border-[#E5E5E0] dark:border-[#2A2A2A]">
      <div className="flex items-center gap-3 border-b border-[#E5E5E0] px-4 py-3 dark:border-[#2A2A2A]"><ShieldCheck size={18} className="shrink-0 text-emerald-600" /><div className="min-w-0 flex-1"><p className="truncate text-sm font-medium text-[#111] dark:text-[#F0F0EE]">{output.name}</p><p className="text-xs text-[#777]">{formatBytes(output.blob.size)}{output.originalSize ? " · from " + formatBytes(output.originalSize) + (output.blob.size < output.originalSize ? " · " + Math.round((1 - output.blob.size / output.originalSize) * 100) + "% smaller" : "") : ""}</p></div><a href={output.url} download={output.name} className="inline-flex items-center gap-2 rounded-lg bg-accent px-3 py-2 text-xs font-medium text-white dark:bg-accent-dark"><ArrowDownToLine size={14} />Download</a></div>
      {output.blob.type.startsWith("image/") ? <img src={output.url} alt={output.name + " preview"} className="mx-auto max-h-[520px] max-w-full object-contain p-4" /> : <iframe title={output.name + " preview"} src={output.url} className="h-[420px] w-full border-0" />}
    </article>)}</section>}
    <p className="flex items-start gap-2 text-sm leading-relaxed text-[#6B6B65] dark:text-[#AAA9A1]"><ShieldCheck size={14} className="mt-0.5 shrink-0" />Your files never leave your device. Processing happens in this browser tab.</p>
  </div>;
}
