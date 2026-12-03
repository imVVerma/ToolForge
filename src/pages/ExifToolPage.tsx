import { useEffect, useState } from "react";
import { ArrowDownToLine, Image as ImageIcon, ShieldCheck } from "lucide-react";
import { toast } from "sonner";
import { DropZone } from "@/components/DropZone";
import { formatBytes } from "@/lib/fileUtils";
import type { ToolDefinition } from "@/tools/registry";

type MetadataItem = { label: string; value: string };
type Output = { name: string; blob: Blob; url: string };
const supported = { "image/jpeg": [".jpg", ".jpeg"], "image/png": [".png"], "image/webp": [".webp"], "image/avif": [".avif"], "image/gif": [".gif"], "image/bmp": [".bmp"] };
const inputClass = "w-full rounded-lg border border-[#E5E5E0] bg-white px-3 py-2 text-sm text-[#111] dark:border-[#333] dark:bg-[#151515] dark:text-[#F0F0EE]";
function extractExif(buffer: ArrayBuffer): MetadataItem[] {
  const view = new DataView(buffer); const items: MetadataItem[] = [];
  if (view.byteLength < 4 || view.getUint16(0, false) !== 0xffd8) return items;
  let cursor = 2; let tiff = -1;
  while (cursor + 4 <= view.byteLength) {
    if (view.getUint8(cursor) !== 0xff) { cursor++; continue; }
    while (cursor < view.byteLength && view.getUint8(cursor) === 0xff) cursor++;
    const marker = view.getUint8(cursor); if (marker === 0xda || marker === 0xd9) break;
    if (cursor + 3 >= view.byteLength) break;
    const length = view.getUint16(cursor + 1, false); if (length < 2 || cursor + 1 + length > view.byteLength) break;
    const payload = cursor + 3;
    if (marker === 0xe1 && length >= 8 && view.getUint8(payload) === 0x45 && view.getUint8(payload + 1) === 0x78 && view.getUint8(payload + 2) === 0x69 && view.getUint8(payload + 3) === 0x66 && view.getUint8(payload + 4) === 0 && view.getUint8(payload + 5) === 0) { tiff = payload + 6; break; }
    cursor += length + 1;
  }
  if (tiff < 0 || tiff + 8 > view.byteLength) return items;
  const order = view.getUint16(tiff, false); if (order !== 0x4949 && order !== 0x4d4d) return items;
  const little = order === 0x4949; const u16 = (at: number) => view.getUint16(at, little); const u32 = (at: number) => view.getUint32(at, little);
  if (u16(tiff + 2) !== 42) return items;
  const readIfd = (relative: number) => {
    const start = tiff + relative; if (start < tiff || start + 2 > view.byteLength) return [] as Array<{ tag: number; type: number; count: number; entry: number }>;
    const count = Math.min(u16(start), 512); const entries = [] as Array<{ tag: number; type: number; count: number; entry: number }>;
    for (let i = 0; i < count; i++) { const entry = start + 2 + i * 12; if (entry + 12 > view.byteLength) break; entries.push({ tag: u16(entry), type: u16(entry + 2), count: u32(entry + 4), entry }); }
    return entries;
  };
  const dataAt = (entry: { type: number; count: number; entry: number }, size: number) => entry.count * size <= 4 ? entry.entry + 8 : tiff + u32(entry.entry + 8);
  const value = (entry: { type: number; count: number; entry: number }) => {
    const at = dataAt(entry, entry.type === 3 ? 2 : entry.type === 4 ? 4 : 1);
    if (entry.type === 2) { let text = ""; for (let i = 0; i < Math.min(entry.count, 512) && at + i < view.byteLength; i++) { const code = view.getUint8(at + i); if (!code) break; text += String.fromCharCode(code); } return text.trim(); }
    if (entry.type === 3) return at + 2 <= view.byteLength ? u16(at) : 0;
    if (entry.type === 4) return at + 4 <= view.byteLength ? u32(at) : 0;
    if (entry.type === 5 || entry.type === 10) { if (at + 8 > view.byteLength) return 0; const numerator = entry.type === 10 ? view.getInt32(at, little) : u32(at); const denominator = u32(at + 4); return denominator ? numerator / denominator : 0; }
    return "";
  };
  const ifd0Offset = u32(tiff + 4); const ifd0 = readIfd(ifd0Offset);
  const find = (entries: typeof ifd0, tag: number) => entries.find((entry) => entry.tag === tag);
  const push = (label: string, v: unknown) => { if (v !== undefined && v !== "" && v !== 0) items.push({ label, value: String(v) }); };
  push("Camera make", find(ifd0, 0x010f) && value(find(ifd0, 0x010f)!));
  push("Camera model", find(ifd0, 0x0110) && value(find(ifd0, 0x0110)!));
  push("Date taken", find(ifd0, 0x0132) && value(find(ifd0, 0x0132)!));
  const exifPointer = find(ifd0, 0x8769); const exifIfd = exifPointer ? readIfd(Number(value(exifPointer))) : [];
  const exifTags: Array<[number, string]> = [[0x9003, "Original date"], [0x829a, "Exposure time"], [0x829d, "Aperture (f-number)"], [0x8827, "ISO speed"], [0x920a, "Focal length"], [0xa434, "Lens model"]];
  for (const [tag, label] of exifTags) { const found = find(exifIfd, tag); if (found) { const raw = value(found); push(label, tag === 0x829d && typeof raw === "number" ? `f/${raw}` : tag === 0x920a && typeof raw === "number" ? `${raw} mm` : tag === 0x829a && typeof raw === "number" ? `${raw} sec` : raw); } }
  const gpsPointer = find(ifd0, 0x8825);
  if (gpsPointer) {
    const gps = readIfd(Number(value(gpsPointer))); const gpsText = (tag: number) => { const found = find(gps, tag); return found ? String(value(found)) : ""; };
    const coord = (tag: number, refTag: number) => { const found = find(gps, tag); if (!found || found.type !== 5 || found.count < 3) return ""; const at = dataAt(found, 8); if (at + 24 > view.byteLength) return ""; const parts = [0, 8, 16].map((offset) => { const denominator = u32(at + offset + 4); return denominator ? u32(at + offset) / denominator : 0; }); const decimal = parts[0] + parts[1] / 60 + parts[2] / 3600; const ref = gpsText(refTag); return `${ref === "S" || ref === "W" ? -decimal : decimal}`; };
    const latitude = coord(2, 1); const longitude = coord(4, 3); if (latitude && longitude) push("GPS coordinates", `${latitude}, ${longitude}`);
  }
  return items;
}
function humanType(file: File) { return file.type || file.name.split(".").pop()?.toUpperCase() || "Image"; }

export function ExifToolPage(props: { tool: ToolDefinition }) {
  const [file, setFile] = useState<File | null>(null);
  const [previewUrl, setPreviewUrl] = useState("");
  const [metadata, setMetadata] = useState<MetadataItem[]>([]);
  const [dimensions, setDimensions] = useState("");
  const [loading, setLoading] = useState(false);
  const [busy, setBusy] = useState(false);
  const [output, setOutput] = useState<Output | null>(null);
  const [error, setError] = useState("");
  useEffect(() => {
    if (!file) { setPreviewUrl(""); return; }
    const url = URL.createObjectURL(file); setPreviewUrl(url);
    return () => URL.revokeObjectURL(url);
  }, [file]);
  useEffect(() => () => { if (output) URL.revokeObjectURL(output.url); }, [output]);
  const selectFile = async (incoming: File[]) => {
    const next = incoming[0]; if (!next) return;
    if (next.size > 50 * 1024 * 1024) { toast.error("Choose an image smaller than 50 MB."); return; }
    setFile(next); setOutput(null); setMetadata([]); setDimensions(""); setError(""); setLoading(true);
    try {
      const [items, bitmap] = await Promise.all([next.arrayBuffer().then(extractExif), createImageBitmap(next)]);
      setMetadata(items); setDimensions(`${bitmap.width.toLocaleString()} × ${bitmap.height.toLocaleString()} px`); bitmap.close();
    } catch { setError("This image could not be read by your browser. Try a JPEG, PNG, or WebP image."); }
    finally { setLoading(false); }
  };
  const removeMetadata = async () => {
    if (!file) return;
    setBusy(true); setError("");
    try {
      const bitmap = await createImageBitmap(file);
      if (bitmap.width * bitmap.height > 100_000_000) { bitmap.close(); throw new Error("This image is too large to safely process in the browser."); }
      const canvas = document.createElement("canvas"); canvas.width = bitmap.width; canvas.height = bitmap.height;
      const context = canvas.getContext("2d"); if (!context) { bitmap.close(); throw new Error("Could not start image processing in this browser."); }
      context.drawImage(bitmap, 0, 0); bitmap.close();
      const blob = await new Promise<Blob>((resolve, reject) => canvas.toBlob((result) => result ? resolve(result) : reject(new Error("Could not create the metadata-free image.")), "image/png"));
      const result = { name: file.name.replace(/\.[^.]+$/, "") + "-metadata-free.png", blob, url: URL.createObjectURL(blob) };
      setOutput(result); toast.success("A metadata-free PNG is ready to download.");
    } catch (reason) { setError(reason instanceof Error ? reason.message : "Could not remove image metadata."); }
    finally { setBusy(false); }
  };
  return <div className="space-y-5">
    <header><a href={"/category/" + props.tool.categorySlug} className="text-xs text-accent">{props.tool.category}</a><h1 className="mt-2 text-2xl font-semibold text-[#111] dark:text-[#F0F0EE]">{props.tool.name}</h1><p className="mt-1 text-sm text-[#666] dark:text-[#AAA]">{props.tool.description}</p></header>
    <section className="space-y-5 rounded-xl border border-[#E5E5E0] bg-[#F9F9F7] p-5 dark:border-[#2A2A2A] dark:bg-[#151515]">
      <DropZone onFiles={selectFile} accept={supported} multiple={false} label={file ? "Choose a different image" : "Drop an image here or browse"} sublabel="JPEG, PNG, WebP, AVIF, GIF, or BMP · up to 50 MB" />
      {file && <div className="grid gap-5 md:grid-cols-[minmax(0,1fr)_minmax(0,1.2fr)]">
        <div className="space-y-3"><img src={previewUrl} alt="Selected image preview" className="max-h-80 w-full rounded-lg bg-white object-contain p-2 dark:bg-[#202020]" /><div className="rounded-lg bg-white p-3 text-xs dark:bg-[#202020]"><p className="truncate font-medium">{file.name}</p><p className="mt-1 text-[#777]">{humanType(file)} · {dimensions || "Reading dimensions…"} · {formatBytes(file.size)}</p></div></div>
        <div className="space-y-3"><h2 className="text-sm font-semibold">Image metadata</h2>{loading ? <p className="text-sm text-[#777]">Reading image details…</p> : <>{metadata.length ? <dl className="divide-y divide-[#E5E5E0] rounded-lg border border-[#E5E5E0] bg-white px-3 dark:divide-[#333] dark:border-[#333] dark:bg-[#202020]">{metadata.map((item) => <div key={item.label} className="flex flex-wrap justify-between gap-2 py-2.5 text-xs"><dt className="text-[#777]">{item.label}</dt><dd className="break-all text-right font-medium">{item.value}</dd></div>)}</dl> : <p className="rounded-lg border border-[#E5E5E0] bg-white p-3 text-sm leading-relaxed text-[#6B6B65] dark:border-[#333] dark:bg-[#202020]">No readable EXIF fields were found. Camera and GPS metadata are most commonly stored in JPEG files.</p>}</>}
          <button onClick={removeMetadata} disabled={busy || loading} className="inline-flex h-11 w-full items-center justify-center gap-2 rounded-lg bg-accent px-4 text-sm font-medium text-white disabled:opacity-50">{busy ? "Removing metadata…" : "Remove metadata and create PNG"}</button>
          <p className="text-sm leading-relaxed text-[#6B6B65]">The image is re-encoded as PNG, which removes embedded EXIF metadata. The PNG may be larger than the original.</p>
        </div>
      </div>}
      {error && <p role="alert" className="rounded-lg bg-red-50 p-3 text-sm text-red-700 dark:bg-red-950 dark:text-red-200">{error}</p>}
    </section>
    {output && <section className="overflow-hidden rounded-xl border border-[#E5E5E0] dark:border-[#2A2A2A]"><div className="flex flex-wrap items-center gap-3 border-b border-[#E5E5E0] px-4 py-3 dark:border-[#333]"><ShieldCheck size={18} className="text-emerald-600" /><div className="min-w-0 flex-1"><p className="truncate text-sm font-medium">{output.name}</p><p className="text-xs text-[#777]">{formatBytes(output.blob.size)} · metadata removed</p></div><a href={output.url} download={output.name} className="inline-flex items-center gap-2 rounded-lg bg-accent px-3 py-2 text-xs font-medium text-white"><ArrowDownToLine size={14} />Download PNG</a></div><img src={output.url} alt="Metadata-free result preview" className="mx-auto max-h-[520px] max-w-full object-contain p-4" /></section>}
    <p className="flex items-start gap-2 text-sm leading-relaxed text-[#6B6B65] dark:text-[#AAA9A1]"><ImageIcon size={14} className="mt-0.5 shrink-0" />Your image stays on this device. Metadata inspection and removal happen locally in this browser tab.</p>
  </div>;
}
