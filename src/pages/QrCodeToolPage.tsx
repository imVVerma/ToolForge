import { useEffect, useState } from "react";
import { Download, QrCode } from "lucide-react";
import type { ToolDefinition } from "@/tools/registry";

const inputClass = "w-full rounded-lg border border-[#E5E5E0] bg-white px-3 py-2.5 text-sm text-[#111] outline-none focus:border-accent dark:border-[#333] dark:bg-[#151515] dark:text-[#F0F0EE]";
const labelClass = "mb-1.5 block text-xs font-medium text-[#666] dark:text-[#AAA]";

export function QrCodeToolPage(props: { tool: ToolDefinition }) {
  const [value, setValue] = useState("https://toolforge.vercel.app");
  const [size, setSize] = useState(320);
  const [correction, setCorrection] = useState("M");
  const [dark, setDark] = useState("#111111");
  const [light, setLight] = useState("#FFFFFF");
  const [image, setImage] = useState("");
  const [error, setError] = useState("");
  useEffect(() => {
    let cancelled = false;
    const text = value.trim();
    if (!text) { setImage(""); setError(""); return () => { cancelled = true; }; }
    setImage(""); setError("");
    import("qrcode").then(({ default: QRCode }) => QRCode.toDataURL(text, {
      width: size,
      margin: 2,
      errorCorrectionLevel: correction as "L" | "M" | "Q" | "H",
      color: { dark, light },
    })).then((result) => { if (!cancelled) setImage(result); }).catch((reason: unknown) => {
      if (!cancelled) setError(reason instanceof Error && reason.message.toLowerCase().includes("too big") ? "This text is too long for a QR code. Shorten it and try again." : "Could not create a QR code with these settings.");
    });
    return () => { cancelled = true; };
  }, [value, size, correction, dark, light]);

  return <div className="space-y-5">
    <header><a href={"/category/" + props.tool.categorySlug} className="text-xs text-accent">{props.tool.category}</a><h1 className="mt-2 text-2xl font-semibold text-[#111] dark:text-[#F0F0EE]">{props.tool.name}</h1><p className="mt-1 text-sm text-[#666] dark:text-[#AAA]">{props.tool.description}</p></header>
    <div className="grid gap-5 lg:grid-cols-[1.2fr_.8fr]">
      <section className="space-y-4 rounded-xl border border-[#E5E5E0] bg-[#F9F9F7] p-5 dark:border-[#2A2A2A] dark:bg-[#151515]">
        <label className="block"><span className={labelClass}>Text or link</span><textarea className={inputClass + " min-h-32 resize-y"} value={value} onChange={(event) => setValue(event.target.value)} placeholder="Paste a URL or type text to encode" maxLength={5000} /></label>
        <div className="grid gap-4 sm:grid-cols-2">
          <label><span className={labelClass}>Image size · {size} px</span><input className="w-full accent-[#7467D8]" type="range" min="128" max="1024" step="64" value={size} onChange={(event) => setSize(Number(event.target.value))} /></label>
          <label><span className={labelClass}>Error correction</span><select className={inputClass} value={correction} onChange={(event) => setCorrection(event.target.value)}><option value="L">Low · smallest code</option><option value="M">Medium · balanced</option><option value="Q">Quartile · more damage resistant</option><option value="H">High · most damage resistant</option></select></label>
          <label><span className={labelClass}>Code color</span><span className="flex items-center gap-2 rounded-lg border border-[#E5E5E0] bg-white p-2 dark:border-[#333] dark:bg-[#202020]"><input aria-label="QR code color" type="color" value={dark} onChange={(event) => setDark(event.target.value)} className="h-8 w-10 cursor-pointer rounded border-0 bg-transparent" /><span className="font-mono text-xs">{dark.toUpperCase()}</span></span></label>
          <label><span className={labelClass}>Background color</span><span className="flex items-center gap-2 rounded-lg border border-[#E5E5E0] bg-white p-2 dark:border-[#333] dark:bg-[#202020]"><input aria-label="QR background color" type="color" value={light} onChange={(event) => setLight(event.target.value)} className="h-8 w-10 cursor-pointer rounded border-0 bg-transparent" /><span className="font-mono text-xs">{light.toUpperCase()}</span></span></label>
        </div>
        <p className="text-sm leading-relaxed text-[#6B6B65]">Keep strong contrast between the code and background so phones can scan it reliably. Higher error correction can help if the printed code gets damaged.</p>
      </section>
      <section className="flex min-h-72 flex-col items-center justify-center gap-4 rounded-xl border border-[#E5E5E0] p-5 dark:border-[#2A2A2A]" aria-live="polite">
        {image ? <><img src={image} alt="Generated QR code" width={size} height={size} className="h-auto max-w-full rounded bg-white p-2" style={{ width: "min(100%, " + size + "px)" }} /><a href={image} download="qrcode.png" className="inline-flex items-center gap-2 rounded-lg bg-accent px-4 py-2.5 text-sm font-medium text-white hover:bg-accent/90"><Download size={16} />Download PNG</a></> : error ? <p role="alert" className="max-w-sm text-center text-sm text-red-600">{error}</p> : <div className="flex flex-col items-center gap-3 text-center text-sm text-[#888]"><QrCode size={36} /><span>{value.trim() ? "Creating QR code…" : "Type text or a link to create a QR code."}</span></div>}
      </section>
    </div>
    <p className="text-sm text-[#6B6B65]">Generated locally in your browser. Your text and links are not uploaded.</p>
  </div>;
}
