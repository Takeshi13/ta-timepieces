# T&A Timepieces

Static watch catalog, version 6. The site root is this repository. Netlify publishes `.` with no build command (`netlify.toml`).

## Layout

- `index.html` — homepage
- `watches/<slug>/index.html` — one detail page per watch
- `terms/` — draft terms and conditions
- `reserve/` — reserve and deposit flow
- `404.html` — not found
- `assets/` — photos (full size, responsive widths, and thumbs), Open Graph images, Inter fonts, and CSS/JS
- `_headers` — cache and security headers for Netlify
- `robots.txt`, `sitemap.xml`

`netlify.toml` only sets `publish = "."`. It has no `[[headers]]` block, so it does not overlap the rules in `_headers`.

## Contact placeholders

This version does not ship `data/site.json`. Placeholders are in the HTML:

- WhatsApp number `000000000` in the nav, the contact section, and the reserve page's `#contact-data` JSON
- Messenger `PLACEHOLDER` and Viber `PLACEHOLDER` on `/reserve/`
- GCash number, account name, deadlines, and handover wording in square brackets on `/reserve/` and `/terms/`

## Categories

Each watch card has a `data-category` (`sport`, `diver`, `dress`, `field`, `chronograph`). The homepage does not render a category filter, so categories stay hidden. There is no `showCategories` flag in this drop.

## Prices

Prices default to PHP, with an EUR toggle. A note under the catalog says Philippine import charges of about 17.6% may apply above ₱10,000.

## Regenerating pages

v6 is the finished HTML. The archive has no build script, and the previous `build_pages.py` / `data/watches.json` generator is not part of this version. Edit the HTML pages directly.
