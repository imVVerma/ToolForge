import { useEffect, useRef, useState, type PointerEvent, type ReactNode } from "react";
import { toast } from "sonner";
import { FileToolLayout, type FileOutput } from "@/components/FileToolLayout";
import type { ImageOperation, ToolDefinition } from "@/tools/registry";

const HEIC_EXT = /\.(heic|heif)$/i;
const FORMATS = [["image/jpeg", "JPG"], ["image/png", "PNG"], ["image/webp", "WebP"]] as const;
const inputClass = "w-full rounded-lg border border-[#E5E5E0] bg-white px-3 py-2 text-sm text-[#111] outline-none focus:border-[#7467D8] dark:border-[#333] dark:bg-[#151515] dark:text-[#F0F0EE]";
function isHeic(file: File) { return HEIC_EXT.test(file.name) || /image\/(heic|heif)/i.test(file.type); }
function outputName(file: File, mime: string) {
  const ext = mime === "image/jpeg" ? "jpg" : mime === "image/png" ? "png" : "webp";
  return file.name.replace(/\.[^.]+$/, "") + "." + ext;
}
async function loadImage(file: File): Promise<ImageBitmap> {
  let source: Blob = file;
  if (isHeic(file)) {
    const { default: heic2any } = await import("heic2any");
    const result = await heic2any({ blob: file, toType: "image/png" });
    source = Array.isArray(result) ? result[0] : result;
  }
  return createImageBitmap(source);
}
function drawBitmap(bitmap: ImageBitmap, width = bitmap.width, height = bitmap.height) {
  const canvas = document.createElement("canvas");
  canvas.width = width; canvas.height = height;
  const context = canvas.getContext("2d");
  if (!context) throw new Error("Your browser could not start image processing.");
  context.drawImage(bitmap, 0, 0, width, height);
  return canvas;
}
function canvasBlob(canvas: HTMLCanvasElement, type: string, quality: number) {
  let source = canvas;
  if (type === "image/jpeg") {
    const flattened = document.createElement("canvas");
    flattened.width = canvas.width; flattened.height = canvas.height;
    const context = flattened.getContext("2d");
    if (!context) return Promise.reject(new Error("Your browser could not start image processing."));
    context.fillStyle = "#fff"; context.fillRect(0, 0, flattened.width, flattened.height); context.drawImage(canvas, 0, 0);
    source = flattened;
  }
  return new Promise<Blob>((resolve, reject) => source.toBlob((blob) => blob ? resolve(blob) : reject(new Error("Could not create the output image.")), type, quality));
}
function Field(props: { label: string; children: ReactNode }) {
  return <label className="block space-y-1.5"><span className="text-xs font-medium text-[#6B6B65] dark:text-[#AAA9A1]">{props.label}</span>{props.children}</label>;
}

export function ImageToolPage(props: { tool: ToolDefinition; operation: ImageOperation }) {
  const operation = props.operation;
  const [files, setFiles] = useState<File[]>([]);
  const [format, setFormat] = useState("image/jpeg");
  const [quality, setQuality] = useState(82);
  const [width, setWidth] = useState(1200);
  const [height, setHeight] = useState(1200);
  const [keepRatio, setKeepRatio] = useState(true);
  const [pageSize, setPageSize] = useState("a4");
  const [crop, setCrop] = useState({ x: 0.1, y: 0.1, w: 0.8, h: 0.8 });
  const [dragStart, setDragStart] = useState<{ x: number; y: number } | null>(null);
  const [outputs, setOutputs] = useState<FileOutput[]>([]);
  const [busy, setBusy] = useState(false);
  const [progress, setProgress] = useState(0);
  const [activeFile, setActiveFile] = useState(0);
  const cropRef = useRef<HTMLDivElement>(null);
  const cropFile = operation === "crop" ? files[activeFile] : undefined;
  const [cropPreview, setCropPreview] = useState("");

  useEffect(() => {
    let url = ""; let cancelled = false;
    setCropPreview("");
    if (cropFile) loadImage(cropFile).then((bitmap) => {
      const canvas = drawBitmap(bitmap); bitmap.close(); return canvasBlob(canvas, "image/png", 1);
    }).then((blob) => { if (!cancelled) { url = URL.createObjectURL(blob); setCropPreview(url); } }).catch(() => {
      if (!isHeic(cropFile)) { url = URL.createObjectURL(cropFile); setCropPreview(url); }
    });
    return () => { cancelled = true; if (url) URL.revokeObjectURL(url); };
  }, [cropFile]);
  useEffect(() => () => outputs.forEach((output) => URL.revokeObjectURL(output.url)), [outputs]);

  const addFiles = (incoming: File[]) => {
    const accepted = operation === "heic" ? incoming.filter(isHeic) : incoming.filter((file) => file.type.startsWith("image/") || isHeic(file));
    if (accepted.length !== incoming.length) toast.error(operation === "heic" ? "Choose HEIC or HEIF photos." : "Choose a supported image file.");
    const small = accepted.filter((file) => file.size <= 50 * 1024 * 1024);
    if (small.length !== accepted.length) toast.error("Each image must be 50 MB or smaller.");
    setFiles((current) => operation === "crop" ? small.slice(0, 1) : [...current, ...small]);
    setOutputs([]); setActiveFile(0);
  };
  const removeFile = (index: number) => { setFiles((current) => current.filter((_, i) => i !== index)); setOutputs([]); setActiveFile(0); };
  const reset = () => { setFiles([]); setOutputs([]); setActiveFile(0); setProgress(0); setCrop({ x: 0.1, y: 0.1, w: 0.8, h: 0.8 }); };

  const processImages = async () => {
    if (!files.length || (operation === "crop" && !cropFile)) return;
    setBusy(true); setProgress(0); setOutputs([]);
    const created: FileOutput[] = [];
    try {
      const selected = operation === "crop" ? [cropFile as File] : files;
      for (let index = 0; index < selected.length; index++) {
        const file = selected[index]; const bitmap = await loadImage(file);
        let canvas: HTMLCanvasElement;
        if (operation === "resize") {
          const outWidth = Math.max(1, Math.min(12000, Number(width) || 1));
          const outHeight = keepRatio ? Math.max(1, Math.round(outWidth * bitmap.height / bitmap.width)) : Math.max(1, Math.min(12000, Number(height) || 1));
          canvas = drawBitmap(bitmap, outWidth, outHeight);
        } else if (operation === "crop") {
          const sx = Math.round(crop.x * bitmap.width); const sy = Math.round(crop.y * bitmap.height);
          const sw = Math.max(1, Math.round(crop.w * bitmap.width)); const sh = Math.max(1, Math.round(crop.h * bitmap.height));
          canvas = document.createElement("canvas"); canvas.width = sw; canvas.height = sh;
          const context = canvas.getContext("2d"); if (!context) throw new Error("Your browser could not start image processing.");
          context.drawImage(bitmap, sx, sy, sw, sh, 0, 0, sw, sh);
        } else canvas = drawBitmap(bitmap);
        bitmap.close();
        const blob = await canvasBlob(canvas, format, quality / 100);
        created.push({ name: outputName(file, format), blob, url: URL.createObjectURL(blob), originalSize: file.size });
        setProgress(Math.round(((index + 1) / selected.length) * 100));
      }
      setOutputs(created); toast.success("Your image is ready.");
    } catch (error) {
      created.forEach((output) => URL.revokeObjectURL(output.url));
      toast.error(error instanceof Error ? error.message : "This image could not be processed in your browser.");
    } finally { setBusy(false); }
  };

  const processPdf = async () => {
    if (!files.length) return;
    setBusy(true); setProgress(0); setOutputs([]);
    try {
      const { PDFDocument } = await import("pdf-lib"); const pdf = await PDFDocument.create();
      for (let index = 0; index < files.length; index++) {
        const bitmap = await loadImage(files[index]); const png = await canvasBlob(drawBitmap(bitmap), "image/png", 1); bitmap.close();
        const embedded = await pdf.embedPng(await png.arrayBuffer());
        const pageWidth = pageSize === "fit" ? embedded.width * 0.75 : pageSize === "letter" ? 612 : 595.28;
        const pageHeight = pageSize === "fit" ? embedded.height * 0.75 : pageSize === "letter" ? 792 : 841.89;
        const page = pdf.addPage([pageWidth, pageHeight]); const margin = pageSize === "fit" ? 0 : 24;
        const scale = Math.min((pageWidth - 2 * margin) / embedded.width, (pageHeight - 2 * margin) / embedded.height);
        const drawWidth = embedded.width * scale; const drawHeight = embedded.height * scale;
        page.drawImage(embedded, { x: (pageWidth - drawWidth) / 2, y: (pageHeight - drawHeight) / 2, width: drawWidth, height: drawHeight });
        setProgress(Math.round(((index + 1) / files.length) * 100));
      }
      const bytes = await pdf.save(); const buffer = new Uint8Array(bytes.length); buffer.set(bytes);
      const blob = new Blob([buffer.buffer], { type: "application/pdf" });
      setOutputs([{ name: "images.pdf", blob, url: URL.createObjectURL(blob) }]);
    } catch (error) { toast.error(error instanceof Error ? error.message : "These images could not be added to a PDF."); }
    finally { setBusy(false); }
  };

  const pointerDown = (event: PointerEvent<HTMLDivElement>) => {
    const rect = cropRef.current?.getBoundingClientRect(); if (!rect) return;
    const x = Math.max(0, Math.min(1, (event.clientX - rect.left) / rect.width)); const y = Math.max(0, Math.min(1, (event.clientY - rect.top) / rect.height));
    setDragStart({ x, y }); setCrop({ x, y, w: 0, h: 0 }); event.currentTarget.setPointerCapture(event.pointerId);
  };
  const pointerMove = (event: PointerEvent<HTMLDivElement>) => {
    if (!dragStart) return;
    const rect = cropRef.current?.getBoundingClientRect(); if (!rect) return;
    const x = Math.max(0, Math.min(1, (event.clientX - rect.left) / rect.width)); const y = Math.max(0, Math.min(1, (event.clientY - rect.top) / rect.height));
    setCrop({ x: Math.min(x, dragStart.x), y: Math.min(y, dragStart.y), w: Math.abs(x - dragStart.x), h: Math.abs(y - dragStart.y) });
  };

  const choices = operation === "heic" ? FORMATS.filter(([mime]) => mime !== "image/webp") : FORMATS;
  const formats = operation === "heic" ? "HEIC, HEIF" : "JPG, PNG, WebP, AVIF, GIF, BMP, HEIC";
  const accept = operation === "heic" ? { "image/heic": [".heic", ".heif"], "image/heif": [".heic", ".heif"] } : undefined;
  const action = operation === "pdf" ? "Create PDF" : operation === "compress" ? "Compress images" : operation === "resize" ? "Resize images" : operation === "crop" ? "Crop image" : operation === "heic" ? "Convert HEIC photos" : "Convert images";

  return <FileToolLayout title={props.tool.name} description={props.tool.description} acceptedFormats={formats} accept={accept} files={files} multiple={operation !== "crop"} busy={busy} progress={progress} outputs={outputs} onFiles={addFiles} onRemove={removeFile} onProcess={operation === "pdf" ? processPdf : processImages} onReset={reset} actionLabel={action}>
    {operation !== "pdf" && <div className="grid gap-4 sm:grid-cols-2">
      <Field label="Output format"><select className={inputClass} value={format} onChange={(event) => setFormat(event.target.value)}>{choices.map(([mime, label]) => <option key={mime} value={mime}>{label}</option>)}</select></Field>
      <Field label={format === "image/png" ? "PNG is lossless; quality setting is not used" : "Output quality · " + quality + "%"}><input className="w-full accent-[#7467D8]" type="range" min={30} max={100} value={quality} onChange={(event) => setQuality(Number(event.target.value))} disabled={format === "image/png"} /></Field>
    </div>}
    {operation === "resize" && <div className="grid gap-4 sm:grid-cols-3">
      <Field label="Width (px)"><input className={inputClass} type="number" min="1" max="12000" value={width} onChange={(event) => setWidth(Number(event.target.value))} /></Field>
      <Field label="Height (px)"><input className={inputClass} type="number" min="1" max="12000" value={height} onChange={(event) => setHeight(Number(event.target.value))} disabled={keepRatio} /></Field>
      <label className="flex items-end gap-2 pb-2 text-sm text-[#555] dark:text-[#BBB]"><input type="checkbox" checked={keepRatio} onChange={(event) => setKeepRatio(event.target.checked)} />Keep proportions</label>
    </div>}
    {operation === "pdf" && <Field label="PDF page size"><select className={inputClass} value={pageSize} onChange={(event) => setPageSize(event.target.value)}><option value="a4">A4</option><option value="letter">US Letter</option><option value="fit">Fit each page to image</option></select></Field>}
    {operation === "crop" && cropPreview && <div className="space-y-2"><p className="text-xs text-[#6B6B65] dark:text-[#AAA]">Drag over the image to choose the crop area.</p>
      <div ref={cropRef} className="relative mx-auto w-fit max-w-full touch-none cursor-crosshair overflow-hidden rounded-lg bg-black/5 dark:bg-white/5" onPointerDown={pointerDown} onPointerMove={pointerMove} onPointerUp={() => setDragStart(null)}>
        <img src={cropPreview} alt="Crop preview" className="block h-auto max-w-full" draggable={false} />
        <div className="pointer-events-none absolute border-2 border-white shadow-[0_0_0_9999px_rgba(0,0,0,.42)]" style={{ left: (crop.x * 100) + "%", top: (crop.y * 100) + "%", width: (crop.w * 100) + "%", height: (crop.h * 100) + "%" }} />
      </div>
    </div>}
  </FileToolLayout>;
}