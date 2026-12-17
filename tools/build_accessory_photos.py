#!/usr/bin/env python3
"""Build square product images for the accessory catalogue from the prepared manifest."""

import json
from pathlib import Path

import numpy as np
from PIL import Image, ImageChops, ImageDraw, ImageFilter

ROOT = Path(__file__).resolve().parents[1]
MANIFEST = Path('/workspace/stilhaus-acc-photos-1217/photo-manifest.json')
OUT = ROOT / 'assets' / 'accessories'
WHITE_PRODUCT_PREFIXES = (
    'arte-antwerp-heart-logo-socks-', 'arte-antwerp-swirl-uniform-socks-',
    'arte-antwerp-circle-logo-socks-', 'nude-project-all-day-socks-black-3xpack-v1-',
    '6pm-tennis-socks-white-2-pack-', '6pm-logo-tube-socks-white-',
    'pegador-zenith-',
)


def whiten_background(image, bg, tolerance, fill_holes=True):
    """Whiten border background and sufficiently large enclosed background holes."""
    w, h = image.size
    # Work on a small mask so the iterative component expansion is bounded.
    array = np.asarray(image, dtype=np.int16)
    delta = np.max(np.abs(array - np.asarray(bg, dtype=np.int16)), axis=2)
    candidates = Image.fromarray(np.where(delta <= tolerance, 255, 0).astype(np.uint8))
    sw, sh = min(450, w), min(450, h)
    mask = np.asarray(candidates.resize((sw, sh), Image.Resampling.NEAREST)) != 0
    seed = np.zeros_like(mask)
    seed[0, :] = mask[0, :]
    seed[-1, :] = mask[-1, :]
    seed[:, 0] |= mask[:, 0]
    seed[:, -1] |= mask[:, -1]
    while True:
        grown = seed.copy()
        grown[1:, :] |= seed[:-1, :]
        grown[:-1, :] |= seed[1:, :]
        grown[:, 1:] |= seed[:, :-1]
        grown[:, :-1] |= seed[:, 1:]
        grown[1:, 1:] |= seed[:-1, :-1]
        grown[:-1, :-1] |= seed[1:, 1:]
        grown[1:, :-1] |= seed[:-1, 1:]
        grown[:-1, 1:] |= seed[1:, :-1]
        grown &= mask
        if np.array_equal(grown, seed):
            break
        seed = grown
    if fill_holes:
        # Label remaining near-background regions on the bounded mask. Only
        # sizeable components are treated as holes; small product details stay.
        hole_candidates = (np.asarray(
            Image.fromarray(np.where(delta <= 7, 255, 0).astype(np.uint8))
            .resize((sw, sh), Image.Resampling.NEAREST)
        ) != 0) & ~seed
        visited = seed.copy()
        min_pixels = int(np.ceil(.002 * sw * sh))
        for sy, sx in zip(*np.nonzero(hole_candidates & ~visited)):
            if visited[sy, sx]:
                continue
            stack = [(int(sy), int(sx))]
            visited[sy, sx] = True
            component = []
            while stack:
                y, x = stack.pop()
                component.append((y, x))
                for dy in (-1, 0, 1):
                    for dx in (-1, 0, 1):
                        ny, nx = y + dy, x + dx
                        if (0 <= ny < sh and 0 <= nx < sw and
                                hole_candidates[ny, nx] and not visited[ny, nx]):
                            visited[ny, nx] = True
                            stack.append((ny, nx))
            if len(component) >= min_pixels:
                yy, xx = zip(*component)
                seed[yy, xx] = True
    mask_image = Image.fromarray(seed.astype(np.uint8) * 255).resize((w, h), Image.Resampling.BILINEAR)
    mask = mask_image.filter(ImageFilter.GaussianBlur(radius=1.5))
    return Image.composite(Image.new('RGB', image.size, (255, 255, 255)), image, mask)


def background_colour(image):
    w, h = image.size
    corners = [image.crop((0, 0, min(12, w), min(12, h))),
               image.crop((max(0, w - 12), 0, w, min(12, h)))]
    pixels = [p for corner in corners for p in corner.get_flattened_data()]
    return tuple(sorted(p[c] for p in pixels)[len(pixels) // 2] for c in range(3))


def feather_edges(image, bg):
    """Blend a cropped image's edges into its corner-matched background."""
    w, h = image.size
    ramps = []
    for length, fraction in ((h, .05), (w, .05), (h, .14), (w, .05)):
        span = max(1, round(length * fraction))
        # Smoothstep from background at the edge to original image inside.
        ramps.append([((i + 1) / span) ** 2 * (3 - 2 * ((i + 1) / span))
                      for i in range(span)])
    top, left, bottom, right = ramps
    alpha = Image.new('L', (w, h))
    vals = []
    for y in range(h):
        ay = top[y] if y < len(top) else 1.0
        if y >= h - len(bottom):
            ay = min(ay, bottom[h - 1 - y])
        for x in range(w):
            ax = left[x] if x < len(left) else 1.0
            if x >= w - len(right):
                ax = min(ax, right[w - 1 - x])
            vals.append(round(255 * min(ax, ay)))
    alpha.putdata(vals)
    return Image.composite(image, Image.new('RGB', (w, h), bg), alpha)


def process(photo, dest):
    im = Image.open(photo['local']).convert('RGB')
    if dest.name.startswith('pegador-almelo-canvas-tote-bag-deep-brown-v0-1.'):
        w, h = im.size
        # The requested square uses the full width and the bottom third-to-end.
        im = im.crop((0, h - w, w, h)) if h >= w else im.crop((0, round(h / 3), w, round(h / 3) + w))
        im = im.resize((900, 900), Image.Resampling.LANCZOS)
        dest.parent.mkdir(parents=True, exist_ok=True)
        im.save(dest, 'WEBP', quality=80, method=6)
        return
    cropped = bool(photo.get('crop'))
    if photo.get('crop'):
        w, h = im.size
        x0, y0, x1, y1 = photo['crop']
        im = im.crop((round(x0*w), round(y0*h), round(x1*w), round(y1*h)))
    bg = background_colour(im)
    w, h = im.size
    if cropped:
        im = feather_edges(im, bg)
    # Blur before thresholding so isolated texture/noise does not inflate the bounds.
    blurred = im.filter(ImageFilter.GaussianBlur(radius=max(1, min(w, h) / 250)))
    solid_bg = Image.new('RGB', blurred.size, bg)
    diff = ImageChops.difference(blurred, solid_bg)
    diff = ImageChops.lighter(ImageChops.lighter(diff.getchannel('R'), diff.getchannel('G')), diff.getchannel('B'))
    def threshold_bbox(level):
        return diff.point(lambda v: 255 if v > level else 0).getbbox()

    bbox = threshold_bbox(18)
    used_low_threshold = False
    if bbox:
        primary_area = (bbox[2] - bbox[0]) * (bbox[3] - bbox[1])
        if primary_area < .06 * w * h:
            low_bbox = threshold_bbox(6)
            if low_bbox:
                low_area = (low_bbox[2] - low_bbox[0]) * (low_bbox[3] - low_bbox[1])
                if low_area > primary_area:
                    bbox = low_bbox
                    used_low_threshold = True
    bbox_area = ((bbox[2] - bbox[0]) * (bbox[3] - bbox[1]) / (w * h)) if bbox else 0
    used_full_fallback = not bbox or bbox_area < .01
    if used_full_fallback:
        bbox = (0, 0, w, h)
        bbox_area = 1.0
    product = im.crop(bbox)
    side = max(product.size)
    target = round(900 * 0.84)
    product.thumbnail((target, target), Image.Resampling.LANCZOS)
    canvas = Image.new('RGB', (900, 900), bg)
    canvas.paste(product, ((900-product.width)//2, (900-product.height)//2))
    tolerance = 12
    white_product = any(dest.name.startswith(prefix) for prefix in WHITE_PRODUCT_PREFIXES)
    white_arte_sock = dest.name.startswith((
        'arte-antwerp-heart-logo-socks-v0-1.webp',
        'arte-antwerp-swirl-uniform-socks-v0-1.webp',
        'arte-antwerp-circle-logo-socks-v0-1.webp',
    ))
    sock_skip_whitening = False
    if white_arte_sock:
        tolerance = 3
        # Assess actual product pixels within its trimmed placement, excluding
        # the canvas background.
        px0, py0 = (900-product.width)//2, (900-product.height)//2
        product_array = np.asarray(canvas.crop((px0, py0, px0+product.width, py0+product.height)), dtype=np.int16)
        nonwhite = np.max(np.abs(product_array - 255), axis=2) > 6
        sock_skip_whitening = np.count_nonzero(nonwhite) < .40 * product.width * product.height
    if white_product and not white_arte_sock:
        # Compare visible content after whitening with the content inside the
        # trim bbox. A loss above 35% means the pale product was swallowed.
        source_array = np.asarray(canvas, dtype=np.int16)
        bg_delta = np.max(np.abs(source_array - np.asarray(bg, dtype=np.int16)), axis=2)
        trim_content = int(np.count_nonzero(bg_delta > 18))
        test = whiten_background(canvas, bg, tolerance)
        test_array = np.asarray(test, dtype=np.int16)
        white_delta = np.max(np.abs(test_array - 255), axis=2)
        retained = int(np.count_nonzero(white_delta > 18))
        if trim_content and retained < .65 * trim_content:
            tolerance = 5
    product_mean = np.asarray(product, dtype=np.float32).mean(axis=(0, 1))
    allow_holes = not white_arte_sock and not np.all(product_mean > 225)
    if not sock_skip_whitening:
        canvas = whiten_background(canvas, bg, tolerance, fill_holes=allow_holes)
    dest.parent.mkdir(parents=True, exist_ok=True)
    canvas.save(dest, 'WEBP', quality=80, method=6)
    if dest.stat().st_size >= 90_000:
        canvas.save(dest, 'WEBP', quality=72, method=6)
    if dest.stat().st_size >= 90_000:
        canvas.save(dest, 'WEBP', quality=60, method=6)
    if dest.stat().st_size >= 90_000:
        canvas.save(dest, 'WEBP', quality=48, method=6)
    if dest.stat().st_size >= 90_000:
        canvas.save(dest, 'WEBP', quality=32, method=6)
    return {
        'name': dest.name,
        'bbox_fraction': bbox_area,
        'low_threshold': used_low_threshold,
        'full_fallback': used_full_fallback,
        'product_size': product.size,
        'canvas_fraction': max(product.size) / 900,
        'whitening_tolerance': tolerance,
        'sock_skip_whitening': sock_skip_whitening,
        'white_arte_sock': white_arte_sock,
    }


def main():
    items = json.loads(MANIFEST.read_text())
    outputs = []
    for entry in items:
        for n, photo in enumerate(entry['photos'], 1):
            dest = OUT / f"{entry['slug']}-v{entry['variant']}-{n}.webp"
            result = process(photo, dest)
            outputs.append(dest)
            if result and (result['low_threshold'] or result['full_fallback']):
                rule = 'b: threshold 6' if result['low_threshold'] else 'c: full image'
                print(f"{result['name']}: {rule}; bbox area {result['bbox_fraction']:.2%}")
            if result and result['whitening_tolerance'] == 5:
                print(f"{result['name']}: whitening tolerance 5")
            if result and result['white_arte_sock']:
                print(f"{result['name']}: {'kept original light grey background' if result['sock_skip_whitening'] else 'whitened'} (tolerance 3)")
    sizes = [p.stat().st_size for p in outputs]
    print(f'Wrote {len(outputs)} WebP files to {OUT}; max {max(sizes):,} B, average {sum(sizes)//len(sizes):,} B')


if __name__ == '__main__':
    main()
