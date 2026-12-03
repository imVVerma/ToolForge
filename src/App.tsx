import { useEffect, useMemo, useState, type ComponentType } from "react";
import { ArrowRight, Binary, Braces, Calculator, Crop, FileImage, Files, Fingerprint, GitCompare, Image, KeyRound, Maximize2, Minimize2, Palette, Percent, QrCode, Receipt, Regex, RotateCw, Ruler, ScanLine, Search, Smartphone, TrendingUp, Type, House, Wrench, type LucideIcon } from "lucide-react";
import { toolRegistry, type ToolDefinition } from "@/tools/registry";
import { PlannedToolPage } from "@/pages/PlannedToolPage";

const pageModules = import.meta.glob("./tools/pages/*.tsx", { eager: true, import: "default" }) as Record<string, ComponentType<{ tool: ToolDefinition }>>;
const icons: Record<string, LucideIcon> = {
  text: Type, key: KeyRound, qr: QrCode, palette: Palette, percent: Percent, calculator: Calculator,
  receipt: Receipt, chart: TrendingUp, ruler: Ruler, braces: Braces, binary: Binary, fingerprint: Fingerprint,
  regex: Regex, diff: GitCompare, image: Image, compress: Minimize2, resize: Maximize2, crop: Crop,
  heic: Smartphone, pdf: FileImage, merge: Files, split: Crop, rotate: RotateCw, "pdf-image": ScanLine, metadata: Fingerprint,
};
const categories = Array.from(new Map(toolRegistry.map((entry) => [entry.categorySlug, entry.category])).entries());

function ToolCard(props: { tool: ToolDefinition }) {
  const Icon = icons[props.tool.icon] || Wrench;
  return <a href={"/" + props.tool.slug} className="group flex gap-3 rounded-xl border border-[#E5E5E0] bg-white p-4 transition hover:border-accent hover:shadow-sm dark:border-[#2A2A2A] dark:bg-[#151515]">
    <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-accent/10 text-accent dark:bg-accent-dark/10 dark:text-accent-dark"><Icon size={19} /></span>
    <span className="min-w-0 flex-1">
      <span className="flex flex-wrap items-center gap-2 text-sm font-medium text-[#111] dark:text-[#F0F0EE]">{props.tool.name}
        <span className={"rounded-full px-2 py-0.5 text-[10px] font-medium " + (props.tool.status === "available" ? "bg-emerald-50 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-200" : "bg-[#F1F0EC] text-[#6B6B65] dark:bg-[#252525] dark:text-[#AAA]")}>{props.tool.status === "available" ? "Ready" : "Planned"}</span>
      </span>
      <span className="mt-1 block text-sm leading-relaxed text-[#6B6B65] dark:text-[#AAA9A1]">{props.tool.description}</span>
    </span>
    <ArrowRight size={15} className="mt-1 shrink-0 text-[#AAA] transition group-hover:translate-x-0.5 group-hover:text-accent" />
  </a>;
}

export function ToolForgeApp() {
  const [path] = useState(window.location.pathname.replace(/\/+$/, "") || "/");
  const [query, setQuery] = useState("");
  const results = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return [];
    return toolRegistry.filter((tool) => [tool.name, tool.category, tool.description, ...tool.keywords].join(" ").toLowerCase().includes(q)).slice(0, 8);
  }, [query]);
  const tool = toolRegistry.find((entry) => path === "/" + entry.slug);
  const categorySlug = path.startsWith("/category/") ? path.slice("/category/".length) : "";
  const categoryTools = categorySlug ? toolRegistry.filter((entry) => entry.categorySlug === categorySlug) : [];
  const categoryName = categoryTools[0]?.category;
  const Page = tool?.status === "available" && tool.operation ? pageModules["./tools/pages/" + tool.slug + ".tsx"] : undefined;

  useEffect(() => {
    const title = tool ? tool.name + " | ToolForge" : categorySlug ? (categoryName || "Category") + " tools | ToolForge" : "ToolForge — Useful browser tools";
    document.title = title;
    let description = document.querySelector('meta[name="description"]');
    if (!description) { description = document.createElement("meta"); description.setAttribute("name", "description"); document.head.appendChild(description); }
    description.setAttribute("content", tool?.description || (categorySlug ? "Browse " + (categoryName || "useful") + " browser tools in ToolForge." : "Free browser tools for text, security, calculations, images, PDFs, and developers. Your files never leave your device."));
    let robots = document.querySelector('meta[name="robots"]');
    if (!robots) { robots = document.createElement("meta"); robots.setAttribute("name", "robots"); document.head.appendChild(robots); }
    robots.setAttribute("content", (tool?.status === "planned" || (Boolean(categorySlug) && !categoryTools.some((entry) => entry.status === "available"))) ? "noindex,follow" : "index,follow");
  }, [tool?.slug, tool?.status, tool?.description, categorySlug, categoryName]);

  return <div className="min-h-screen bg-white dark:bg-[#0F0F0F]">
    <header className="sticky top-0 z-40 border-b border-[#E5E5E0] bg-white/95 backdrop-blur dark:border-[#2A2A2A] dark:bg-[#0F0F0F]/95">
      <div className="mx-auto flex max-w-6xl flex-wrap items-center gap-3 px-5 py-3">
        <a href="/" className="flex items-center gap-2 text-sm font-semibold text-[#111] dark:text-[#F0F0EE]"><span className="flex h-8 w-8 items-center justify-center rounded-lg bg-accent text-white"><Wrench size={16} /></span>ToolForge</a>
        <form role="search" className="relative min-w-[160px] flex-1 sm:min-w-[220px]" onSubmit={(event) => event.preventDefault()}>
          <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-[#888]" />
          <input value={query} onChange={(event) => setQuery(event.target.value)} onKeyDown={(event) => { if (event.key === "Escape") setQuery(""); }} placeholder="Search tools…" aria-label="Search tools" className="w-full rounded-lg border border-[#E5E5E0] bg-[#F9F9F7] py-2 pl-9 pr-3 text-sm outline-none focus:border-accent dark:border-[#2A2A2A] dark:bg-[#151515] dark:text-[#F0F0EE]" />
          {query.trim() && <div className="absolute left-0 right-0 top-full z-50 mt-2 max-h-96 overflow-auto rounded-xl border border-[#E5E5E0] bg-white p-2 shadow-xl dark:border-[#333] dark:bg-[#171717]">
            {results.length ? results.map((entry) => <a key={entry.slug} href={"/" + entry.slug} className="block rounded-lg px-3 py-2 hover:bg-[#F5F5F2] dark:hover:bg-[#222]"><span className="flex items-center justify-between gap-3 text-sm font-medium text-[#111] dark:text-[#F0F0EE]">{entry.name}<span className="text-[10px] uppercase tracking-wide text-[#888]">{entry.status === "available" ? "Ready" : "Planned"}</span></span><span className="mt-0.5 block text-xs text-[#777]">{entry.category} · {entry.keywords.slice(0, 3).join(", ")}</span></a>) : <p className="px-3 py-4 text-sm text-[#777]">No tools match that search.</p>}
          </div>}
        </form>
        {path === "/" ? <a href="/#categories" className="hidden shrink-0 text-sm font-medium text-[#555] hover:text-accent dark:text-[#AAA] sm:inline">Categories</a> : <a href="/" aria-label="Home" title="Home" className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-[#E5E5E0] text-[#555] transition hover:border-accent hover:text-accent dark:border-[#333] dark:text-[#CCC]"><House size={17} /><span className="sr-only">Home</span></a>}
      </div>
    </header>
    <main className="mx-auto max-w-6xl space-y-7 px-5 py-8">
      {tool ? Page ? <div className="mx-auto max-w-3xl"><Page tool={tool} /></div> : <PlannedToolPage tool={tool} /> :
        categorySlug ? <section className="space-y-5"><div><a href="/" className="text-xs text-accent">All tools</a><h1 className="mt-2 text-2xl font-semibold text-[#111] dark:text-[#F0F0EE]">{categoryName || "Category"} tools</h1><p className="mt-1 text-sm text-[#777]">Browse every tool in this category.</p></div><div className="grid gap-3 sm:grid-cols-2">{categoryTools.map((entry) => <ToolCard key={entry.slug} tool={entry} />)}</div></section> :
        path === "/" ? <section className="space-y-8">
          <div className="max-w-2xl"><p className="text-xs font-semibold uppercase tracking-[.16em] text-accent">Free tools · no account</p><h1 className="mt-3 text-3xl font-semibold tracking-tight text-[#111] dark:text-[#F0F0EE] sm:text-4xl">Useful tools that work in your browser.</h1><p className="mt-3 text-base text-[#666] dark:text-[#AAA]">Your files never leave your device. Search the growing collection or browse by category.</p></div>
          <section id="categories"><h2 className="mb-3 text-sm font-semibold uppercase tracking-wide text-[#666] dark:text-[#AAA]">Browse by category</h2><div className="flex flex-wrap gap-2">{categories.map(([slug, name]) => <a key={slug} href={"/#group-" + slug} className="rounded-full border border-[#E5E5E0] px-3 py-1.5 text-sm text-[#555] hover:border-accent hover:text-accent dark:border-[#333] dark:text-[#BBB]">{name}</a>)}</div></section>
          <section className="space-y-6"><h2 className="text-sm font-semibold uppercase tracking-wide text-[#666] dark:text-[#AAA]">Tools by group</h2>{categories.map(([slug, name]) => { const grouped = toolRegistry.filter((entry) => entry.categorySlug === slug); return <section key={slug} id={"group-" + slug} className="space-y-3"><div className="flex items-center justify-between"><h3 className="text-lg font-semibold text-[#111] dark:text-[#F0F0EE]">{name} <span className="text-xs font-normal text-[#777]">({grouped.length})</span></h3><a href={"/category/" + slug} className="text-sm text-accent">View group</a></div><div className="grid gap-3 sm:grid-cols-2">{grouped.map((entry) => <ToolCard key={entry.slug} tool={entry} />)}</div></section>; })}</section>
        </section> : <section className="py-16 text-center"><h1 className="text-xl font-semibold text-[#111] dark:text-[#F0F0EE]">Page not found</h1><a href="/" className="mt-3 inline-block text-sm text-accent">Browse tools</a></section>}
    </main>
    <footer className="mx-auto flex max-w-6xl items-center justify-between gap-3 border-t border-[#E5E5E0] px-5 py-5 text-xs text-[#777] dark:border-[#2A2A2A] dark:text-[#999]"><span>ToolForge · private browser tools</span><span>{toolRegistry.length} tools</span><a href="/sitemap.xml">XML sitemap</a></footer>
  </div>;
}
