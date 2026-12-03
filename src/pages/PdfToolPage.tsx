import { useEffect, useState, type ReactNode } from "react";
import { toast } from "sonner";
import { ArrowDownToLine, ArrowDown, ArrowUp, FileText, ShieldCheck, X } from "lucide-react";
import pdfWorkerUrl from "pdfjs-dist/build/pdf.worker.min.mjs?url";
import { DropZone } from "@/components/DropZone";
import { formatBytes } from "@/lib/fileUtils";
import type { ToolDefinition } from "@/tools/registry";

type PdfOperation = "merge" | "split" | "edit" | "images";
type Output = { name: string; blob: Blob; url: string };
const inputClass = "w-full rounded-lg border border-[#E5E5E0] bg-white px-3 py-2 text-sm text-[#111] outline-none focus:border-[#7467D8] dark:border-[#333] dark:bg-[#151515] dark:text-[#F0F0EE]";
function Field(props: { label: string; children: ReactNode }) { return <label className="block space-y-1.5"><span className="text-xs font-medium text-[#6B6B65] dark:text-[#AAA9A1]">{props.label}</span>{props.children}</label>; }
function parsePages(input: string, total: number): number[] {
  if (!input.trim()) return Array.from({ length: total }, (_, index) => index);
  const pages = new Set<number>();
  for (const part of input.split(",").map((value) => value.trim()).filter(Boolean)) {
    const range = /^(\d+)(?:\s*-\s*(\d+))?$/.exec(part);
    if (!range) throw new Error("Enter pages like 1-3, 5, 8-10.");
    const first = Number(range[1]); const last = Number(range[2] || first);
    if (first < 1 || last < first || last > total) throw new Error(`Pages must be between 1 and ${total}.`);
    for (let page = first; page <= last; page++) pages.add(page - 1);
  }
  if (!pages.size) throw new Error("Choose at least one page.");
  return [...pages].sort((a, b) => a - b);
}
function asPdfBlob(bytes: Uint8Array) { const safe = new Uint8Array(bytes.length); safe.set(bytes); return new Blob([safe.buffer], { type: "application/pdf" }); }

export function PdfToolPage(props: { tool: ToolDefinition; operation: PdfOperation }) {
  const { operation, tool } = props;
  const [files, setFiles] = useState<File[]>([]);
  const [outputs, setOutputs] = useState<Output[]>([]);
  const [busy, setBusy] = useState(false);
  const [progress, setProgress] = useState(0);
  const [pagesInput, setPagesInput] = useState("");
  const [deleteInput, setDeleteInput] = useState("");
  const [rotation, setRotation] = useState("90");
  const [rotatePages, setRotatePages] = useState("");
  useEffect(() => () => outputs.forEach((item) => URL.revokeObjectURL(item.url)), [outputs]);
  const addFiles = (incoming: File[]) => {
    const pdfs = incoming.filter((file) => file.type === "application/pdf" || file.name.toLowerCase().endsWith(".pdf"));
    if (pdfs.length !== incoming.length) toast.error("Choose PDF files only.");
    const valid = pdfs.filter((file) => file.size <= 50 * 1024 * 1024);
    if (valid.length !== pdfs.length) toast.error("Each PDF must be 50 MB or smaller.");
    setFiles((current) => {
      const next = operation === "merge" ? [...current, ...valid] : valid.slice(0, 1);
      if (next.reduce((sum, file) => sum + file.size, 0) > 200 * 1024 * 1024) { toast.error("The combined file size limit is 200 MB."); return current; }
      return next;
    });
    setOutputs([]);
  };
  const reset = () => { setFiles([]); setOutputs([]); setProgress(0); setPagesInput(""); setDeleteInput(""); setRotatePages(""); };
  const moveFile = (index: number, offset: number) => setFiles((current) => { const next = [...current]; const target = index + offset; if (target < 0 || target >= next.length) return current; [next[index], next[target]] = [next[target], next[index]]; return next; });
  const removeFile = (index: number) => setFiles((current) => current.filter((_, currentIndex) => currentIndex !== index));
  const process = async () => {
    if (!files.length || (operation === "merge" && files.length < 2)) return;
    setBusy(true); setProgress(0); setOutputs([]);
    const created: Output[] = [];
    try {
      if (operation === "merge") {
        const { PDFDocument } = await import("pdf-lib"); const merged = await PDFDocument.create();
        for (let i = 0; i < files.length; i++) {
          const source = await PDFDocument.load(await files[i].arrayBuffer());
          const copied = await merged.copyPages(source, source.getPageIndices()); copied.forEach((page) => merged.addPage(page));
          setProgress(Math.round(((i + 1) / files.length) * 100));
        }
        const blob = asPdfBlob(await merged.save()); created.push({ name: "merged.pdf", blob, url: URL.createObjectURL(blob) });
      } else if (operation === "split") {
        const { PDFDocument } = await import("pdf-lib"); const source = await PDFDocument.load(await files[0].arrayBuffer()); const selected = parsePages(pagesInput, source.getPageCount());
        const result = await PDFDocument.create(); const copied = await result.copyPages(source, selected); copied.forEach((page) => result.addPage(page));
        const blob = asPdfBlob(await result.save()); created.push({ name: files[0].name.replace(/\.pdf$/i, "") + "-pages.pdf", blob, url: URL.createObjectURL(blob) }); setProgress(100);
      } else if (operation === "edit") {
        const { PDFDocument, degrees } = await import("pdf-lib"); const source = await PDFDocument.load(await files[0].arrayBuffer()); const count = source.getPageCount();
        const removed = new Set(deleteInput.trim() ? parsePages(deleteInput, count) : []);
        const rotated = new Set(rotatePages.trim() ? parsePages(rotatePages, count) : Array.from({ length: count }, (_, index) => index));
        const pageIndices = source.getPageIndices().filter((index) => !removed.has(index));
        if (!pageIndices.length) throw new Error("At least one page must remain in the PDF.");
        const result = await PDFDocument.create(); const pages = await result.copyPages(source, pageIndices);
        pages.forEach((page, index) => { if (rotated.has(pageIndices[index])) page.setRotation(degrees((page.getRotation().angle + Number(rotation)) % 360)); result.addPage(page); });
        const blob = asPdfBlob(await result.save()); created.push({ name: files[0].name.replace(/\.pdf$/i, "") + "-edited.pdf", blob, url: URL.createObjectURL(blob) }); setProgress(100);
      } else {
        const pdfjs = await import("pdfjs-dist"); pdfjs.GlobalWorkerOptions.workerSrc = pdfWorkerUrl; const loadingTask = pdfjs.getDocument({ data: await files[0].arrayBuffer() }); const pdfDocument = await loadingTask.promise;
        for (let pageNumber = 1; pageNumber <= pdfDocument.numPages; pageNumber++) {
          const page = await pdfDocument.getPage(pageNumber); const viewport = page.getViewport({ scale: 1.6 });
          const canvas = document.createElement("canvas"); canvas.width = Math.ceil(viewport.width); canvas.height = Math.ceil(viewport.height);
          const context = canvas.getContext("2d"); if (!context) throw new Error("Could not start PDF rendering in this browser.");
          await page.render({ canvas, canvasContext: context, viewport }).promise;
          const blob = await new Promise<Blob>((resolve, reject) => canvas.toBlob((value: Blob | null) => value ? resolve(value) : reject(new Error("Could not create a page image.")), "image/png"));
          created.push({ name: `${files[0].name.replace(/\.pdf$/i, "")}-page-${pageNumber}.png`, blob, url: URL.createObjectURL(blob) });
          page.cleanup(); setProgress(Math.round((pageNumber / pdfDocument.numPages) * 100));
        }
        await loadingTask.destroy();
      }
      setOutputs(created); toast.success(operation === "images" ? "Page images are ready." : "Your PDF is ready.");
    } catch (error) {
      created.forEach((item) => URL.revokeObjectURL(item.url));
      toast.error(error instanceof Error ? error.message : "This PDF could not be processed. It may be encrypted or damaged.");
    } finally { setBusy(false); }
  };
  const multi = operation === "merge";
  const ready = files.length > 0 && (operation !== "merge" || files.length > 1);
  const title = operation === "images" ? "Render PDF pages as images" : tool.name;
  const action = operation === "merge" ? "Merge PDFs" : operation === "split" ? "Extract pages" : operation === "edit" ? "Apply page changes" : "Convert pages to PNG";
  return <div className="space-y-6">
    <section className="space-y-5 rounded-xl border border-[#E5E5E0] bg-[#F9F9F7] p-5 dark:border-[#2A2A2A] dark:bg-[#151515]">
      <div><h1 className="text-xl font-semibold text-[#111] dark:text-[#F0F0EE]">{title}</h1><p className="mt-1 text-sm text-[#6B6B65] dark:text-[#888880]">{tool.description}</p></div>
      <DropZone onFiles={addFiles} accept={{ "application/pdf": [".pdf"] }} multiple={multi} label={files.length ? "Drop more PDFs" : "Drop PDF files here or browse"} sublabel="PDF · up to 50 MB each, 200 MB total" />
      {files.length > 0 && <div className="space-y-2">{files.map((file, index) => <div key={file.name + index} className="flex items-center gap-3 rounded-lg border border-[#E5E5E0] px-3 py-2.5 dark:border-[#2A2A2A]"><FileText size={17} className="shrink-0 text-red-500" /><span className="min-w-0 flex-1 truncate text-sm">{file.name}</span><span className="text-xs text-[#777]">{formatBytes(file.size)}</span>{operation === "merge" && <><button aria-label="Move up" disabled={!index} onClick={() => moveFile(index, -1)} className="rounded p-1 disabled:opacity-30"><ArrowUp size={15} /></button><button aria-label="Move down" disabled={index === files.length - 1} onClick={() => moveFile(index, 1)} className="rounded p-1 disabled:opacity-30"><ArrowDown size={15} /></button></>}<button aria-label={"Remove " + file.name} onClick={() => removeFile(index)} className="rounded p-1 text-[#777] hover:text-red-500"><X size={15} /></button></div>)}</div>}
      {operation === "merge" && <p className="text-sm text-[#6B6B65]">Use the arrows to choose the page order. Add at least two PDFs to merge.</p>}
      {operation === "split" && <Field label="Pages to extract (for example, 1-3, 5, 8-10)"><input className={inputClass} value={pagesInput} onChange={(event) => setPagesInput(event.target.value)} placeholder="Leave blank to include every page" /></Field>}
      {operation === "edit" && <div className="grid gap-4 sm:grid-cols-2"><Field label="Pages to delete (for example, 2, 5-7)"><input className={inputClass} value={deleteInput} onChange={(event) => setDeleteInput(event.target.value)} placeholder="Leave blank to keep all pages" /></Field><Field label="Rotate these pages"><select className={inputClass} value={rotation} onChange={(event) => setRotation(event.target.value)}><option value="90">90° clockwise</option><option value="180">180°</option><option value="270">90° counterclockwise</option></select><input className={inputClass + " mt-2"} value={rotatePages} onChange={(event) => setRotatePages(event.target.value)} placeholder="Pages (blank = all pages)" /></Field></div>}
      {busy && <div className="space-y-1.5" aria-live="polite"><div className="flex justify-between text-xs text-[#777]"><span>Processing locally in your browser</span><span>{progress}%</span></div><div className="h-2 overflow-hidden rounded-full bg-[#E5E5E0] dark:bg-[#2A2A2A]"><div className="h-full bg-accent transition-all" style={{ width: progress + "%" }} /></div></div>}
      <div className="flex gap-3"><button onClick={process} disabled={!ready || busy} className="h-11 flex-1 rounded-lg bg-accent px-4 text-sm font-medium text-white disabled:cursor-not-allowed disabled:bg-[#E5E5E0] disabled:text-[#6B6B65] disabled:opacity-100 dark:disabled:bg-[#2A2A2A] dark:disabled:text-[#AAA]">{busy ? "Processing…" : action}</button>{files.length > 0 && <button onClick={reset} disabled={busy} className="h-11 rounded-lg border border-[#E5E5E0] px-4 text-sm dark:border-[#333]">Clear</button>}</div>
    </section>
    {outputs.length > 0 && <section className="space-y-3"><h2 className="text-sm font-semibold">Result{outputs.length > 1 ? `s (${outputs.length})` : " preview"}</h2><div className={outputs.length > 1 ? "grid gap-3 sm:grid-cols-2" : "space-y-3"}>{outputs.map((output) => <article key={output.url} className="overflow-hidden rounded-xl border border-[#E5E5E0] dark:border-[#2A2A2A]">{output.blob.type === "application/pdf" ? <><div className="flex items-center gap-3 px-4 py-3"><ShieldCheck size={18} className="text-emerald-600" /><span className="min-w-0 flex-1 truncate text-sm font-medium">{output.name} · {formatBytes(output.blob.size)}</span><a href={output.url} download={output.name} className="inline-flex items-center gap-2 rounded-lg bg-accent px-3 py-2 text-xs text-white"><ArrowDownToLine size={14} />Download</a></div><iframe title={output.name + " preview"} src={output.url} className="h-[420px] w-full border-0" /></> : <><img src={output.url} alt={output.name} className="max-h-72 w-full bg-[#F9F9F7] object-contain" /><div className="flex items-center gap-3 border-t border-[#E5E5E0] px-3 py-2"><span className="min-w-0 flex-1 truncate text-xs">{output.name} · {formatBytes(output.blob.size)}</span><a href={output.url} download={output.name} className="inline-flex items-center gap-2 rounded-lg bg-accent px-3 py-2 text-xs text-white"><ArrowDownToLine size={14} />Download</a></div></>}</article>)}</div></section>}
    <p className="flex items-start gap-2 text-sm leading-relaxed text-[#6B6B65] dark:text-[#AAA9A1]"><ShieldCheck size={14} className="mt-0.5 shrink-0" />Your PDFs stay on your device. Processing happens in this browser tab.</p>
  </div>;
}
