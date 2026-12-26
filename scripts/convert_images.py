#!/usr/bin/env python3
"""Convert embedded product raster SVG wrappers into responsive sibling WebP files."""
import base64, io, json, pathlib, re
from PIL import Image
ROOT=pathlib.Path(__file__).resolve().parents[1]
CONFLICTS=[]; mappings={}; referenced_bytes=0; bytes400=0; bytes1000=0
for p in (ROOT/'assets').rglob('*.svg'):
    source=p.read_text(errors='ignore')
    m=re.search(r'<image[^>]+href="data:image/[\w.+-]+;base64,([^"]+)"',source)
    if not m: continue
    try:
        raw=base64.b64decode(m.group(1)); im=Image.open(io.BytesIO(raw)); im.load()
    except Exception: continue
    referenced_bytes += p.stat().st_size
    stem=p.with_suffix('')
    outputs=[]
    for width in (400,1000):
        dest=pathlib.Path(f'{stem}-{width}.webp')
        if dest.exists() and dest not in [pathlib.Path(x) for x in outputs]:
            # Keep every existing WebP intact. Reuse an existing generated image only if its dimensions match.
            try:
                existing=Image.open(dest)
                if existing.width <= width and existing.width == min(width,im.width):
                    outputs.append(str(dest.relative_to(ROOT))); continue
            except Exception: pass
            CONFLICTS.append(str(dest.relative_to(ROOT)))
            dest=pathlib.Path(f'{stem}-perf1-{width}.webp')
        if not dest.exists():
            w=min(width,im.width); h=max(1,round(im.height*w/im.width))
            out=im.convert('RGB') if im.mode not in ('RGB','RGBA') else im.copy()
            if out.size!=(w,h): out=out.resize((w,h),Image.Resampling.LANCZOS)
            out.save(dest,'WEBP',quality=90,method=6)
        outputs.append(str(dest.relative_to(ROOT)))
    mappings[str(p.relative_to(ROOT))]=outputs
    bytes400 += pathlib.Path(outputs[0]).stat().st_size; bytes1000 += pathlib.Path(outputs[1]).stat().st_size
# Replace only references whose SVG is an embedded raster wrapper; vector logo SVGs remain unchanged.
for p in ROOT.rglob('*'):
    if not p.is_file() or p.suffix.lower() not in {'.html','.js','.json','.css'}: continue
    try: text=p.read_text()
    except (UnicodeDecodeError,OSError): continue
    old=text
    for src,(small,large) in mappings.items():
        text=text.replace('/'+src, '/'+large).replace(src,large)
    if text!=old: p.write_text(text)
report={'converted_images':len(mappings),'referenced_svg_bytes':referenced_bytes,'new_400_set_bytes':bytes400,'new_1000_set_bytes':bytes1000,'conflicts':CONFLICTS}
(ROOT/'scripts/image-report.json').write_text(json.dumps(report,indent=2)+'\n')
print(json.dumps(report,indent=2))
