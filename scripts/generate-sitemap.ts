import path from "node:path";
import { mkdir, writeFile } from "node:fs/promises";
import { fileURLToPath } from "node:url";
import { toolRegistry } from "../src/tools/registry.ts";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const siteUrl = (process.env.TOOLFORGE_SITE_URL || "https://toolforge.vercel.app").replace(/\/+$/, "");
const available = toolRegistry.filter((tool) => tool.status === "available");
const categories = [...new Map(available.map((tool) => [tool.categorySlug, tool.category])).entries()];
const urls = [
  { loc: siteUrl + "/", frequency: "weekly", priority: "1.0" },
  ...categories.map(([slug]) => ({ loc: siteUrl + "/category/" + slug, frequency: "weekly", priority: "0.7" })),
  ...available.map((tool) => ({ loc: siteUrl + "/" + tool.slug, frequency: "monthly", priority: "0.8" })),
];
const xml = '<?xml version="1.0" encoding="UTF-8"?>\n' +
  '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n' +
  urls.map((url) => "  <url><loc>" + url.loc + "</loc><changefreq>" + url.frequency + "</changefreq><priority>" + url.priority + "</priority></url>").join("\n") +
  "\n</urlset>\n";
const output = path.join(root, "public", "sitemap.xml");
await mkdir(path.dirname(output), { recursive: true });
await writeFile(output, xml, "utf8");
console.log("Generated sitemap with " + urls.length + " URLs from " + toolRegistry.length + " registry entries.");