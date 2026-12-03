# ToolForge

A standalone collection of browser-based utilities. The tool registry in src/tools/registry.ts is the single source for the homepage, search, category pages, tool routes, page titles, and sitemap.

The registry contains 25 tools over two phases. Seven image tools, 12 browser-native Phase 1 tools, and four PDF tools are available. Planned pages remain discoverable but are excluded from the sitemap until implemented.

Image and PDF files are processed in the browser and are not uploaded. Set TOOLFORGE_SITE_URL to the production origin when building for deployment; the current default is a placeholder.
