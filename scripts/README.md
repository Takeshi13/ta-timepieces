# Storefront build and QA

Run `node scripts/build.mjs` to regenerate the catalogue data outputs in one idempotent pass. The JSON files in `data/` are the source for clothing and accessory card attributes, their detail page title, canonical URL and Open Graph metadata, watch detail metadata, `assets/watches-data.js`, and `sitemap.xml`. The build checks that every live product slug is present in `functions/_catalogue.json` without rewriting its stable entries. The sitemap keeps the stable order of the fixed site URLs followed by clothing, accessories and watches in data order. The build also applies the requested cache tag to CSS, JavaScript and WebP references while leaving SVG files untouched.

Use `node scripts/build.mjs --check` to compare generated outputs without writing. It exits 1 and lists the drift if anything is out of sync. Use `node scripts/build.mjs --version 20261226perf1` to choose a cache tag; `20261227cartfix` is the default.

Run `node scripts/qa.mjs` to check internal links, OG function entries, assets, markup, catalogue counts, browser errors, responsive overflow, image integrity, search and price sort, lightbox, mobile actions, manifest and service worker. It uses headless Chrome with CDP and a temporary local static server, writes the requested viewport screenshots to `qa-screenshots/`, then terminates Chrome and removes `.tmp-work` on exit. The tested site is served from the repository at a free local port.

Run `python3 scripts/convert_images.py` only when intentionally converting embedded raster product images. Existing WebP files are preserved; conflicts are reported in `scripts/image-report.json`.
