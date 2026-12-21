#!/usr/bin/env python3
"""
extract-locations-page-data.py
Reads stoneford/locations.html and extracts each location card into
data/locations-page-data.json.

Usage (from the interactivemap/ directory):
    python scripts/extract-locations-page-data.py

Output: data/locations-page-data.json
  Top-level shape: { "generated": "<ISO timestamp>", "locations": [ ... ] }

Each entry:
  id:          article id= attribute (slug)
  name:        h3 text
  section:     parent section id= (e.g. "stoneford", "brackenford")
  href:        "../locations.html#<id>"
  image:       first img src rewritten relative to interactivemap/ (null if none)
  desc:        first <p> text (the description paragraph)
  chronicle:   href of the first chronicle <a> link (null if none)
  aliases:     [ name ] — pre-populated; extend manually as needed

Re-run after any upstream update to locations.html.  Idempotent: manually
added fields (aliases, etc.) are preserved across re-runs.
"""

import json
import re
import sys
from datetime import datetime, timezone
from pathlib import Path

LOCATIONS_HTML = Path(__file__).parent.parent.parent / 'locations.html'
OUT_JSON       = Path(__file__).parent.parent / 'data' / 'locations-page-data.json'


def strip_tags(html):
    return re.sub(r'<[^>]+>', '', html).strip()


def decode_entities(s):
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
    html = LOCATIONS_HTML.read_text(encoding='utf-8')

    # Load existing JSON to preserve manually added fields
    existing_map = {}
    if OUT_JSON.exists():
        try:
            data = json.loads(OUT_JSON.read_text(encoding='utf-8'))
            for entry in data.get('locations', []):
                existing_map[entry['id']] = entry
        except json.JSONDecodeError:
            pass

    section_re = re.compile(
        r'<section[^>]+id="([^"]+)"[^>]*>(.*?)</section>',
        re.DOTALL
    )
    article_re = re.compile(
        r'<article[^>]+id="([^"]+)"[^>]*>(.*?)</article>',
        re.DOTALL
    )

    generated = datetime.now(timezone.utc).strftime('%Y-%m-%dT%H:%M:%SZ')
    locations = []

    for sec_m in section_re.finditer(html):
        section_id      = sec_m.group(1)
        section_content = sec_m.group(2)

        for art_m in article_re.finditer(section_content):
            loc_id      = art_m.group(1)
            art_content = art_m.group(2)

            # h3 → name
            h3_m = re.search(r'<h3>(.*?)</h3>', art_content, re.DOTALL)
            name = decode_entities(strip_tags(h3_m.group(1))) if h3_m else loc_id

            # first img src → image path relative to interactivemap/
            img_m = re.search(r'<img[^>]+src="([^"]+)"', art_content)
            image = f'../{img_m.group(1)}' if img_m else None

            # first <p> in .body → desc (skip if it's a chronicle link paragraph)
            body_m = re.search(r'<div class="body">(.*?)$', art_content, re.DOTALL)
            desc = ''
            if body_m:
                p_matches = re.findall(r'<p(?![^>]*class)[^>]*>(.*?)</p>', body_m.group(1), re.DOTALL)
                for p in p_matches:
                    text = decode_entities(strip_tags(p)).strip()
                    if text and not text.startswith('Read in'):
                        desc = text
                        break

            # chronicle link href
            chron_m = re.search(r'<a href="(chronicle-\d+\.html[^"]*)"', art_content)
            chronicle = f'../{chron_m.group(1)}' if chron_m else None

            href = f'../locations.html#{loc_id}'

            # Start from existing entry to preserve manual fields
            entry = dict(existing_map.get(loc_id, {}))

            # Script-owned fields — always overwrite from HTML source
            entry['id']        = loc_id
            entry['name']      = name
            entry['section']   = section_id
            entry['href']      = href
            entry['image']     = image
            entry['desc']      = desc
            entry['chronicle'] = chronicle

            # Aliases: pre-populate with name if not already present manually
            if 'aliases' not in entry:
                entry['aliases'] = [name]
            elif name not in entry['aliases']:
                entry['aliases'] = [name] + [a for a in entry['aliases'] if a != name]

            locations.append(entry)

    if not locations:
        print('ERROR: no location articles found — check that locations.html has id= attributes.',
              file=sys.stderr)
        sys.exit(1)

    out = {'generated': generated, 'locations': locations}
    OUT_JSON.parent.mkdir(parents=True, exist_ok=True)
    OUT_JSON.write_text(
        json.dumps(out, indent=2, ensure_ascii=False) + '\n',
        encoding='utf-8'
    )
    print(f'Wrote {len(locations)} locations to {OUT_JSON}  [{generated}]')
    for entry in locations:
        print(f'  [{entry["section"]}] {entry["id"]}: {entry["name"]}')


if __name__ == '__main__':
    extract()
