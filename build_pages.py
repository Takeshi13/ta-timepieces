#!/usr/bin/env python3
"""Generate static watch detail pages from the verified catalog JSON."""
import html
import json
from pathlib import Path
from urllib.parse import quote

ROOT = Path(__file__).resolve().parent
watches = json.loads((ROOT / 'data/watches.json').read_text(encoding='utf-8'))

def esc(value):
    return html.escape(str(value), quote=True)

def reserve_url(name, question=False):
    text = ('Hello, I have a question about ' if question else 'Hello, I would like to reserve ') + name + '.'
    return 'https://wa.me/000000000?text=' + quote(text, safe='')

for watch in watches:
    slug = watch['slug']
    title = watch['name'] + ' · T&A Timepieces'
    desc = watch['name'] + '. ' + watch['desc'] + ' Reserve with a 30–50% deposit.'
    canonical = 'https://ta-timepieces.netlify.app/watches/' + slug + '/'
    gallery = []
    thumbs = []
    for i, image in enumerate(watch['images']):
        src = '../../' + image['src']
        loading = 'eager' if i == 0 else 'lazy'
        high = ' fetchpriority="high"' if i == 0 else ''
        kind = image['kind'].replace(' ', ' ')
        gallery.append(f'<div class="gallery-slide {esc(kind)}" id="photo-{i+1}"><img src="{esc(src)}" width="{image["w"]}" height="{image["h"]}" alt="{esc(image["alt"])}" loading="{loading}"{high}></div>')
        thumbs.append(f'<button class="thumb" type="button" data-index="{i}" aria-label="Show image {i+1}: {esc(image["alt"])}" aria-current="{"true" if i == 0 else "false"}"><img src="{esc(src)}" width="64" height="64" alt="" loading="lazy" decoding="async"></button>')
    specs = ''.join(f'<div class="spec-row"><dt>{esc(label)}</dt><dd>{esc(value)}</dd></div>' for label, value in watch['specs'])
    php = f'₱{watch["php"]:,}'
    eur = f'€{watch["eur"]}'
    dep_php = f'{watch["dep_php"][0]}-{watch["dep_php"][1]}'
    dep_eur = f'{watch["dep_eur"][0]}-{watch["dep_eur"][1]}'
    name = esc(watch['name'])
    page = f'''<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <meta name="theme-color" content="#F5F5F7">
  <link rel="icon" href="data:image/svg+xml,%3Csvg xmlns=%27http://www.w3.org/2000/svg%27 viewBox=%270 0 32 32%27%3E%3Crect width=%2732%27 height=%2732%27 rx=%277%27 fill=%27%231D1D1F%27/%3E%3Ctext x=%2716%27 y=%2722%27 font-family=%27Arial%27 font-size=%2714%27 font-weight=%27700%27 fill=%27white%27 text-anchor=%27middle%27%3ET%26amp;A%3C/text%3E%3C/svg%3E">
  <title>{esc(title)}</title>
  <meta name="description" content="{esc(desc)}">
  <link rel="canonical" href="{canonical}">
  <meta property="og:title" content="{esc(title)}"><meta property="og:description" content="{esc(desc)}"><meta property="og:type" content="product"><meta property="og:url" content="{canonical}"><meta property="og:image" content="https://ta-timepieces.netlify.app/{esc(watch['og_image'])}"><meta property="og:image:width" content="1200"><meta property="og:image:height" content="630"><meta property="og:image:alt" content="{name}"><meta property="og:site_name" content="T&amp;A Timepieces">
  <meta name="twitter:card" content="summary_large_image"><meta name="twitter:title" content="{esc(title)}"><meta name="twitter:description" content="{esc(desc)}"><meta name="twitter:image" content="https://ta-timepieces.netlify.app/{esc(watch['og_image'])}">
  <link rel="preconnect" href="https://fonts.googleapis.com"><link rel="preconnect" href="https://fonts.gstatic.com" crossorigin><link href="https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700&amp;display=swap" rel="stylesheet">
  <link rel="stylesheet" href="../../assets/detail.css"><script defer src="../../assets/detail.js"></script>
</head>
<body>
  <header class="nav"><nav class="wrap nav-inner" aria-label="Main navigation"><a class="logo" href="../../index.html">T&amp;A Timepieces</a><div class="nav-links"><a href="../../index.html#watches">Watches</a><a href="../../index.html#how-it-works">How it works</a><a class="button small" href="https://wa.me/000000000?text=Hello%2C%20I%20would%20like%20to%20ask%20about%20T%26A%20Timepieces.">WhatsApp</a></div></nav></header>
  <main class="wrap detail-main"><a class="back-link" href="../../index.html#watches">← All watches</a><div class="detail-layout">
    <section class="gallery" aria-label="{name} photo gallery"><div class="gallery-frame"><div class="gallery-track" tabindex="0" aria-label="Swipe or use arrow keys to view photos">{''.join(gallery)}</div><button class="gallery-arrow prev" type="button" aria-label="Previous photo">‹</button><button class="gallery-arrow next" type="button" aria-label="Next photo">›</button></div><div class="gallery-dots" aria-label="Choose photo"></div><div class="thumbnails" aria-label="Photo thumbnails">{''.join(thumbs)}</div></section>
    <section class="info"><p class="eyebrow">{esc(watch['brand'])}</p><h1>{name}</h1><p class="reference">Ref. {esc(watch['ref'])}</p><div class="buy"><p class="price" data-eur="{watch['eur']}" data-php="{watch['php']}">{php}</p><div class="currency-toggle" role="group" aria-label="Display currency"><button type="button" data-currency="EUR" aria-pressed="false">EUR</button><button type="button" data-currency="PHP" aria-pressed="true">PHP</button></div><p class="deposit" data-deposit-eur="{dep_eur}" data-deposit-php="{dep_php}">Deposit ₱{watch['dep_php'][0]:,}–{watch['dep_php'][1]:,} <span>(30–50%)</span></p><div class="buy-actions"><a class="button" href="{reserve_url(watch['name'])}">Reserve</a><a class="button outline" href="{reserve_url(watch['name'], True)}">Ask on WhatsApp</a></div></div><p class="warranty">✓ Brand new, full manufacturer warranty, bought from an authorised German retailer.</p><p class="description">{esc(watch['desc'])}</p><h2>Specifications</h2><dl class="spec-list">{specs}</dl><p class="how-note">Reserve with a 30–50% deposit, then pay the balance via GCash before handover. <a href="../../index.html#how-it-works">How reserving works ›</a></p></section>
  </div></main>
  <footer class="footer"><div class="wrap">T&amp;A Timepieces — private prototype.</div></footer>
  <aside class="detail-sticky is-hidden" aria-label="Reserve {name}"><div class="sticky-top"><div class="sticky-copy"><span class="sticky-name">{name}</span><span class="sticky-price" data-eur="{watch['eur']}" data-php="{watch['php']}">{php}</span></div><a class="button" href="{reserve_url(watch['name'])}">Reserve</a></div><div class="sticky-badge-line">Brand new · full manufacturer warranty</div></aside>
</body></html>
'''
    target = ROOT / 'watches' / slug / 'index.html'
    target.parent.mkdir(parents=True, exist_ok=True)
    target.write_text(page, encoding='utf-8')
