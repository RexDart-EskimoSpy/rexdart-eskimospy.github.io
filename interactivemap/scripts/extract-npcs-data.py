#!/usr/bin/env python3
"""
extract-npcs-data.py
Reads stoneford/npcs.html and extracts each NPC card into data/npcs-data.json.

Usage (from the interactivemap/ directory):
    python scripts/extract-npcs-data.py

Output: data/npcs-data.json
  Top-level shape: { "generated": "<ISO timestamp>", "npcs": [ ... ] }

Portrait handling:
  Single portrait  → "portrait": "../npc/<slug>.jpg"  (string)
  Multiple portraits (<div class="portrait-pair">) →
      "portraits": [ { "src": "...", "caption": "..." }, ... ]
      "portrait": <first src>   (kept for backwards compat / primary reference)

Re-run after any upstream update to npcs.html.  The script is idempotent:
manually added fields (aliases, etc.) are preserved across re-runs — existing
entry fields survive unless the script explicitly overwrites them.
"""

import json
import re
import sys
from datetime import datetime, timezone
from pathlib import Path

NPCS_HTML = Path(__file__).parent.parent.parent / 'npcs.html'
OUT_JSON  = Path(__file__).parent.parent / 'data' / 'npcs-data.json'

# NPC portrait overrides: maps article id → explicit portrait path.
# Only needed when the auto-slug of the name doesn't match the actual filename
# AND the NPC has only a single portrait (not a portrait-pair).
# NPCs with portrait-pair divs are handled automatically.
PORTRAIT_OVERRIDES = {
    'bailiff-gisela-bigge': '../npc/gisela-bigge.jpg',
}

from npc_utils import TITLE_PREFIXES, DND_CLASS_NAMES, npc_aliases  # noqa: F401

def strip_tags(html):
    return re.sub(r'<[^>]+>', '', html).strip()

def decode_entities(s):
    """Decode common HTML entities."""
    return (s
        .replace('&amp;', '&')
        .replace('&lt;', '<')
        .replace('&gt;', '>')
        .replace('&quot;', '"')
        .replace('&#x27;', "'")
        .replace('&middot;', '·')
        .replace('&nbsp;', ' ')
    )

def extract():
    html = NPCS_HTML.read_text(encoding='utf-8')

    # Load existing JSON to preserve manually added fields (aliases, etc.)
    existing_map = {}
    if OUT_JSON.exists():
        try:
            data = json.loads(OUT_JSON.read_text(encoding='utf-8'))
            for entry in data.get('npcs', []):
                existing_map[entry['id']] = entry
        except json.JSONDecodeError:
            pass

    # Find all sections (to record which section each NPC belongs to)
    section_re = re.compile(
        r'<section[^>]+id="([^"]+)"[^>]*>(.*?)</section>',
        re.DOTALL
    )

    # Match each NPC article within a section
    article_re = re.compile(
        r'<article[^>]+id="([^"]+)"[^>]*>(.*?)</article>',
        re.DOTALL
    )

    generated = datetime.now(timezone.utc).strftime('%Y-%m-%dT%H:%M:%SZ')
    npcs = []

    for sec_m in section_re.finditer(html):
        section_id      = sec_m.group(1)
        section_content = sec_m.group(2)

        for art_m in article_re.finditer(section_content):
            npc_id      = art_m.group(1)
            art_content = art_m.group(2)

            # h3 → name
            h3_m = re.search(r'<h3>(.*?)</h3>', art_content, re.DOTALL)
            name = decode_entities(strip_tags(h3_m.group(1))) if h3_m else npc_id

            # Portrait extraction — two cases:
            #   <div class="portrait-pair"> → multiple portraits array
            #   single <img>               → single portrait string
            pair_m = re.search(
                r'<div class="portrait-pair">(.*?)</div>',
                art_content, re.DOTALL
            )
            if pair_m:
                # Multiple portraits — extract each img src + alt as caption
                img_re = re.compile(r'<img[^>]+src="([^"]+)"[^>]+alt="([^"]*)"')
                portraits = [
                    {'src': f'../{m.group(1)}', 'caption': m.group(2)}
                    for m in img_re.finditer(pair_m.group(1))
                ]
                portrait  = portraits[0]['src'] if portraits else None  # primary (backwards compat)
            else:
                portraits = None
                img_m = re.search(r'<img[^>]+src="([^"]+)"', art_content)
                portrait  = f'../{img_m.group(1)}' if img_m else None
                # Apply filename override for single-portrait mismatches
                portrait  = PORTRAIT_OVERRIDES.get(npc_id, portrait)

            # p.kind → subheading (race/role — most NPCs don't have this; Jasper-type entries may)
            kind_m = re.search(r'<p class="kind">(.*?)</p>', art_content, re.DOTALL)
            kind   = decode_entities(strip_tags(kind_m.group(1))) if kind_m else ''

            # p.bio → bio
            bio_m = re.search(r'<p class="bio">(.*?)</p>', art_content, re.DOTALL)
            bio = decode_entities(strip_tags(bio_m.group(1))) if bio_m else ''

            # p.last → last (strip "Last known:" label)
            last_m = re.search(r'<p class="last">(.*?)</p>', art_content, re.DOTALL)
            if last_m:
                last_raw = decode_entities(strip_tags(last_m.group(1)))
                last = re.sub(r'^Last known:\s*', '', last_raw, flags=re.IGNORECASE).strip()
            else:
                last = ''

            href = f'../npcs.html#{npc_id}'

            # Start from existing entry to preserve manual fields
            entry = dict(existing_map.get(npc_id, {}))

            # Script-owned fields — always overwrite from HTML source
            entry['id']       = npc_id
            entry['name']     = name
            entry['section']  = section_id
            entry['href']     = href
            entry['portrait'] = portrait   # primary image (first if multiple)
            if portraits is not None:
                entry['portraits'] = portraits  # full list with captions
            elif 'portraits' in entry:
                del entry['portraits']          # clean up if pair was removed upstream
            entry['kind']     = kind       # subheading: race/role (empty string if not present)
            entry['bio']      = bio
            entry['last']     = last

            # Aliases: full name first, then auto-derived, then preserve any
            # manually added extras from a previous run.
            script_aliases = [name] + [a for a in npc_aliases(name) if a != name]
            existing_aliases = existing_map.get(npc_id, {}).get('aliases', [])
            seen = set(script_aliases)
            merged = list(script_aliases)
            for a in existing_aliases:
                if a not in seen:
                    merged.append(a)
                    seen.add(a)
            entry['aliases'] = merged

            npcs.append(entry)

    if not npcs:
        print('ERROR: no NPC articles found — check that npcs.html has id= attributes.',
              file=sys.stderr)
        sys.exit(1)

    out = {'generated': generated, 'npcs': npcs}
    OUT_JSON.parent.mkdir(parents=True, exist_ok=True)
    OUT_JSON.write_text(
        json.dumps(out, indent=2, ensure_ascii=False) + '\n',
        encoding='utf-8'
    )
    print(f'Wrote {len(npcs)} NPCs to {OUT_JSON}  [{generated}]')
    for entry in npcs:
        print(f'  [{entry["section"]}] {entry["id"]}: {entry["name"]}')

if __name__ == '__main__':
    extract()
