# T&A Timepieces

Static watch catalog. The site root is this repository, and Netlify publishes `.` with no build command (`netlify.toml`).

## Layout

- `index.html` — homepage
- `watches/<slug>/index.html` — one detail page per watch
- `assets/` — photos, Open Graph images, `detail.css`, and `detail.js`
- `data/watches.json` — catalog source: names, prices, specs, slugs, and image paths
- `build_pages.py` — regenerates the individual watch pages from the catalog

## Regenerate watch pages

Edit `data/watches.json`, then from the repository root:

```bash
python3 build_pages.py
```

That rewrites `watches/<slug>/index.html` for every entry. The homepage is maintained separately.
