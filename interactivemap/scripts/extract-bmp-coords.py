#!/usr/bin/env python3
"""
extract-bmp-coords.py
─────────────────────
Extract hotspot bounding boxes from a coordinate-overlay BMP file.

Usage:
    python3 extract-bmp-coords.py <path/to/overlay.bmp>

Background
──────────
When adding a new interactive map, the cartographer fills each location label
banner with a solid dark colour in an overlay BMP (same pixel dimensions as
the source map JPG).  This script reads that BMP, finds every region of near-
black pixels, runs a simple connected-component labelling pass, and prints the
bounding box of each significant region as a JSON coords array ready to paste
into the locations JSON file.

The BMP must be:
  • The same natural pixel dimensions as the map image (width × height).
  • 32-bit colour (no palette).  24-bit BMPs work too — see BPP note below.
  • Stored with a standard Windows BITMAPV4/V5 DIB header (offset 14).

Output
──────
Each line prints:
    <n>.  [x1, y1, x2, y2]  (WxH)  area=<pixel count>

Paste the coords array directly into the JSON entry:
    "coords": [x1, y1, x2, y2]

Fragments / merged boxes
────────────────────────
Some labels produce multiple small fragments (e.g. a banner split by a road).
The script merges any two regions whose bounding boxes overlap horizontally
AND are within MERGE_Y_GAP rows of each other.  Increase MERGE_Y_GAP if a
label still appears as multiple lines after the first pass.

Noise filter
────────────
Regions with fewer than MIN_AREA pixels are discarded.  Increase if real
labels are missing; decrease if you get spurious fragments.
"""

import struct
import sys
from collections import defaultdict

# ── Tuneable constants ────────────────────────────────────────────────────────
BLACK_THRESHOLD = 30    # R, G, B all below this → "black"
MIN_AREA        = 100   # discard regions smaller than this many pixels
MERGE_Y_GAP     = 10    # merge horizontally-overlapping boxes within this many rows
# ─────────────────────────────────────────────────────────────────────────────


def parse_bmp(path: str):
    with open(path, "rb") as f:
        data = f.read()

    sig = data[0:2]
    if sig != b"BM":
        raise ValueError(f"Not a BMP file: {path!r}")

    offset = struct.unpack_from("<I", data, 10)[0]
    width  = struct.unpack_from("<i", data, 18)[0]
    height = struct.unpack_from("<i", data, 22)[0]
    bpp    = struct.unpack_from("<H", data, 28)[0]

    if bpp not in (24, 32):
        raise ValueError(f"Unsupported BPP {bpp} — expected 24 or 32")

    abs_h          = abs(height)
    flip           = height > 0          # positive height → stored bottom-up
    bytes_per_pixel = bpp // 8

    # BMP rows are padded to 4-byte boundaries
    row_stride = (width * bytes_per_pixel + 3) & ~3

    px = data[offset:]

    def is_black(x: int, y: int) -> bool:
        row = (abs_h - 1 - y) if flip else y
        idx = row * row_stride + x * bytes_per_pixel
        b, g, r = px[idx], px[idx + 1], px[idx + 2]
        return r < BLACK_THRESHOLD and g < BLACK_THRESHOLD and b < BLACK_THRESHOLD

    return abs_h, width, is_black


def connected_components(abs_h, width, is_black):
    """Union-Find connected-component labelling (4-connectivity)."""
    parent: dict[int, int] = {}

    def find(a: int) -> int:
        while parent.get(a, a) != a:
            parent[a] = parent.get(parent.get(a, a), parent.get(a, a))
            a = parent.get(a, a)
        return a

    def union(a: int, b: int) -> None:
        a, b = find(a), find(b)
        if a != b:
            parent[b] = a

    label_grid = [[0] * width for _ in range(abs_h)]
    next_label = 1

    for y in range(abs_h):
        for x in range(width):
            if not is_black(x, y):
                continue
            above = label_grid[y - 1][x] if y > 0 else 0
            left  = label_grid[y][x - 1] if x > 0 else 0
            if above == 0 and left == 0:
                label_grid[y][x] = next_label
                next_label += 1
            elif above == 0:
                label_grid[y][x] = find(left)
            elif left == 0:
                label_grid[y][x] = find(above)
            else:
                union(above, left)
                label_grid[y][x] = find(above)

    # Collect bounding boxes keyed by canonical label
    boxes: dict[int, list[int]] = {}
    for y in range(abs_h):
        for x in range(width):
            lbl = label_grid[y][x]
            if lbl == 0:
                continue
            lbl = find(lbl)
            if lbl not in boxes:
                boxes[lbl] = [x, y, x, y, 0]
            b = boxes[lbl]
            if x < b[0]: b[0] = x
            if y < b[1]: b[1] = y
            if x > b[2]: b[2] = x
            if y > b[3]: b[3] = y
            b[4] += 1

    return [(v[0], v[1], v[2], v[3], v[4]) for v in boxes.values()]


def merge_nearby(rects, gap: int):
    """
    Merge boxes that overlap horizontally and are within `gap` rows vertically.
    Iterates until stable (handles chains of fragments).
    """
    changed = True
    while changed:
        changed = False
        merged: list[tuple] = []
        used = [False] * len(rects)
        for i, a in enumerate(rects):
            if used[i]:
                continue
            ax1, ay1, ax2, ay2, aa = a
            for j in range(i + 1, len(rects)):
                if used[j]:
                    continue
                bx1, by1, bx2, by2, ba = rects[j]
                # Horizontal overlap?
                h_overlap = ax1 <= bx2 and bx1 <= ax2
                # Vertical proximity?
                v_gap = max(ay1, by1) - min(ay2, by2)
                if h_overlap and v_gap <= gap:
                    ax1 = min(ax1, bx1)
                    ay1 = min(ay1, by1)
                    ax2 = max(ax2, bx2)
                    ay2 = max(ay2, by2)
                    aa += ba
                    used[j] = True
                    changed = True
            merged.append((ax1, ay1, ax2, ay2, aa))
            used[i] = True
        rects = merged
    return rects


def main():
    if len(sys.argv) < 2:
        print(__doc__)
        sys.exit(0)

    path = sys.argv[1]
    print(f"Reading: {path}")

    abs_h, width, is_black = parse_bmp(path)
    print(f"Dimensions: {width}×{abs_h}\n")

    rects = connected_components(abs_h, width, is_black)

    # Filter noise
    rects = [r for r in rects if r[4] >= MIN_AREA]

    # Merge fragments
    rects = merge_nearby(rects, MERGE_Y_GAP)

    # Sort top-to-bottom, left-to-right
    rects.sort(key=lambda r: (r[1], r[0]))

    print(f"Found {len(rects)} hotspot regions:\n")
    for i, (x1, y1, x2, y2, area) in enumerate(rects, 1):
        print(f"  {i:2d}.  [{x1:4d}, {y1:4d}, {x2:4d}, {y2:4d}]"
              f"  ({x2 - x1}×{y2 - y1})  area={area}")

    print()
    print("Paste each '[x1, y1, x2, y2]' as the \"coords\" field in your locations JSON.")


if __name__ == "__main__":
    main()
