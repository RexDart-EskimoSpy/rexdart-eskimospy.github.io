#!/usr/bin/env python3
"""
extract-party-data.py
Reads stoneford/party.html and extracts each party member card into
data/party-data.json.

Usage (from the interactivemap/ directory):
    python scripts/extract-party-data.py

Output: data/party-data.json
  Top-level shape: { "generated": "<ISO timestamp>", "party": [ ... ] }

Jasper Tygurai is NOT in party.html — he lives in npcs.html and is scraped
from data/npcs-data.json (which must exist; run extract-npcs-data.py first).
His entry is added to the party list with "source": "npc".

Re-run after any upstream update to party.html or npcs.html (run
extract-npcs-data.py first so Jasper's data is current).

The script is idempotent: manually added fields (aliases, etc.) are preserved
across re-runs.
"""

import json
import re
import sys
from datetime import datetime, timezone
from pathlib import Path

PARTY_HTML  = Path(__file__).parent.parent.parent / 'party.html'
NPCS_JSON   = Path(__file__).parent.parent / 'data' / 'npcs-data.json'
OUT_JSON    = Path(__file__).parent.parent / 'data' / 'party-data.json'

# Map article id → [[Key]] token override.
# Default key is auto-derived: title prefix stripped, then first word taken.
# Add entries here only when auto-derivation produces the wrong result.
KEY_OVERRIDES = {
    # e.g. 'some-id': 'CorrectKey',
}

# NPC id of the party-adjacent member scraped from npcs.html rather than party.html.
# Key = [[Key]] token to use; value = article id in npcs.html.
NPC_PARTY_MEMBERS = {
    'Jasper': 'jasper',
}

from npc_utils import TITLE_PREFIXES, DND_CLASS_NAMES, npc_aliases  # noqa: F401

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

def npc_entry_to_party(npc, key):
    """Convert a scraped NPC entry to a party-data entry shape."""
    return {
        'key':     key,
        'aliases': list(dict.fromkeys([key, npc['name']])),  # key first, then full name
        'label':   npc['name'],
        'source':  'npc',
        'img':     npc.get('portrait') or '',
        'kind':    npc.get('kind') or '',   # subheading if NPC card has p.kind (e.g. Jasper if added upstream)
        'meta':    '',                      # NPCs have no meta line; left blank for schema consistency
        'href':    npc.get('href') or '',
    }

def extract():
    html = PARTY_HTML.read_text(encoding='utf-8')

    # Load npcs-data.json to source NPC party members (e.g. Jasper)
    npc_lookup = {}   # article id → npc entry
    if NPCS_JSON.exists():
        try:
            npc_data = json.loads(NPCS_JSON.read_text(encoding='utf-8'))
            for npc in npc_data.get('npcs', []):
                npc_lookup[npc['id']] = npc
        except json.JSONDecodeError:
            pass
    else:
        print(f'WARNING: {NPCS_JSON} not found — run extract-npcs-data.py first.',
              file=sys.stderr)

    # Load existing JSON to preserve manually added fields
    existing_map = {}   # keyed by article id (== href fragment)
    existing_npc_party = {}  # keyed by NPC_PARTY_MEMBERS key, for manual field preservation
    if OUT_JSON.exists():
        try:
            data = json.loads(OUT_JSON.read_text(encoding='utf-8'))
            for entry in data.get('party', []):
                if entry.get('source') == 'npc':
                    existing_npc_party[entry.get('key', '')] = entry
                else:
                    frag = entry.get('href', '').split('#')[-1]
                    if frag:
                        existing_map[frag] = entry
        except json.JSONDecodeError:
            pass

    article_re = re.compile(
        r'<article[^>]+id="([^"]+)"[^>]*>(.*?)</article>',
        re.DOTALL
    )

    generated = datetime.now(timezone.utc).strftime('%Y-%m-%dT%H:%M:%SZ')
    party = []

    for art_m in article_re.finditer(html):
        art_id      = art_m.group(1)
        art_content = art_m.group(2)

        # h3 → label (full display name)
        h3_m  = re.search(r'<h3>(.*?)</h3>', art_content, re.DOTALL)
        label = decode_entities(strip_tags(h3_m.group(1))) if h3_m else art_id

        # Key = first word after stripping title prefix, unless overridden.
        # e.g. "Brother Jacques IV" → aliases gives ["Brother Jacques", "Jacques"] → key "Jacques"
        # e.g. "Dell Avi'Oso"       → no aliases → key "Dell"
        if art_id in KEY_OVERRIDES:
            key = KEY_OVERRIDES[art_id]
        else:
            derived = npc_aliases(label)
            # Use the last alias (most-stripped form): "Jacques" from ["Brother Jacques","Jacques"]
            # Fall back to first word of label if no aliases derived
            bare = derived[-1] if derived else None
            key  = bare.split()[0] if bare else label.split()[0]

        # img src → portrait path (rewrite relative to interactivemap/)
        img_m = re.search(r'<img[^>]+src="([^"]+)"', art_content)
        img   = f'../{img_m.group(1)}' if img_m else ''

        # p.kind → subheading (race + class + subclass, e.g. "Goliath Warlock · Archfey Patron")
        kind_m = re.search(r'<p class="kind">(.*?)</p>', art_content, re.DOTALL)
        kind   = decode_entities(strip_tags(kind_m.group(1))) if kind_m else ''

        # p.meta → meta line (background + level, e.g. "Background: Acolyte · Level 5")
        meta_m = re.search(r'<p class="meta">(.*?)</p>', art_content, re.DOTALL)
        meta   = decode_entities(strip_tags(meta_m.group(1))) if meta_m else ''

        href = f'../party.html#{art_id}'

        # Start from existing entry to preserve manual fields
        entry = dict(existing_map.get(art_id, {}))

        # Script-owned fields — always overwrite from HTML source
        entry['key']    = key
        entry['label']  = label
        entry['source'] = 'party'
        entry['img']    = img
        entry['kind']   = kind   # subheading: race · class · subclass
        entry['meta']   = meta   # secondary: background · level
        entry['href']   = href

        # Aliases: always include both the key (short name) and the full label
        # so drawer resolution via n.name (full label) works as well as [[Key]] tokens.
        base_aliases = list(dict.fromkeys([key, label]))  # key first, label second, deduped
        if 'aliases' not in entry:
            entry['aliases'] = base_aliases
        else:
            existing = entry['aliases']
            seen = set(base_aliases)
            merged = list(base_aliases)
            for a in existing:
                if a not in seen:
                    merged.append(a)
                    seen.add(a)
            entry['aliases'] = merged

        party.append(entry)

    if not party:
        print('ERROR: no party articles found — check that party.html has id= attributes.',
              file=sys.stderr)
        sys.exit(1)

    # Append NPC party members (e.g. Jasper) sourced from npcs-data.json
    for key, npc_id in NPC_PARTY_MEMBERS.items():
        npc = npc_lookup.get(npc_id)
        if npc:
            # Build fresh entry from NPC data
            fresh = npc_entry_to_party(npc, key)
            # Merge: preserve manually added aliases from existing entry
            prev = existing_npc_party.get(key, {})
            prev_aliases = prev.get('aliases', [])
            seen = set(fresh['aliases'])
            for a in prev_aliases:
                if a not in seen:
                    fresh['aliases'].append(a)
                    seen.add(a)
            party.append(fresh)
        else:
            print(f'WARNING: NPC id "{npc_id}" not found in npcs-data.json — skipping {key}.',
                  file=sys.stderr)

    out = {'generated': generated, 'party': party}
    OUT_JSON.parent.mkdir(parents=True, exist_ok=True)
    OUT_JSON.write_text(
        json.dumps(out, indent=2, ensure_ascii=False) + '\n',
        encoding='utf-8'
    )
    print(f'Wrote {len(party)} party members to {OUT_JSON}  [{generated}]')
    for entry in party:
        src = f'[{entry.get("source", "?")}]'
        print(f'  {src} {entry["key"]}: {entry["label"]}')

if __name__ == '__main__':
    extract()
