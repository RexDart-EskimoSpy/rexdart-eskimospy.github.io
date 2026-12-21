#!/usr/bin/env python3
"""
extract-location-index.py
Reads all data/*-locations.json files, adds "slug" fields to any location
entries that are missing one, and writes data/location-index.json.

Usage (from the interactivemap/ directory):
    python scripts/extract-location-index.py

Output:
  data/location-index.json — cross-map slug/id index used by the JS renderer
  (also patches "slug" into each *-locations.json in-place if missing)

Slug convention:
  - Lowercase
  - Spaces → hyphens
  - Punctuation dropped (apostrophes, periods, quotes, commas)
  - Leading articles kept (the-goat-and-gallows, not goat-and-gallows)
  - Must be unique within each map file (suffix -2, -3 … added on collision)
  - Slugs are namespaced by map — "Church of St. Cuthbert" in stoneford and
    brackenford both become church-of-st-cuthbert; cross-map refs use
    {{stoneford:church-of-st-cuthbert}} to disambiguate.

Auto-generated slug_aliases (added to each location entry alongside slug):
  - No-article form: drop leading The/A/An (e.g. "the-old-mill" → "old-mill")
  - ASCII-flat form: transliterate diacritics (e.g. "château" → "chateau")

Manual slug_aliases: authors may extend slug_aliases[] in *-locations.json
after script generation for location-specific shorthands (e.g. adding
"st-cuthberts" to the Brackenford church entry). The script never overwrites
an existing slug_aliases field.

location-index.json shape:
  {
    "generated": "<ISO timestamp>",
    "<mapname>": {
      "<slug>":      { "id": <int>, "name": "<str>" },
      "<id-string>": { "slug": "<str>", "name": "<str>" }
    }
  }
Both slug and id-string are present as keys so either resolves in O(1).

Re-run after adding new locations or maps.  Idempotent: existing slug fields
in *-locations.json are never overwritten.
"""

import json
import re
import sys
from datetime import datetime, timezone
from pathlib import Path

DATA_DIR = Path(__file__).parent.parent / 'data'
OUT_JSON = DATA_DIR / 'location-index.json'


# Leading articles to strip when generating the no-article alias.
LEADING_ARTICLES = re.compile(r'^(the|a|an)\s+', re.IGNORECASE)

# Unicode → ASCII transliteration table for common diacritics.
DIACRITIC_MAP = str.maketrans(
    'àáâãäåæçèéêëìíîïðñòóôõöøùúûüýþßÀÁÂÃÄÅÆÇÈÉÊËÌÍÎÏÑÒÓÔÕÖØÙÚÛÜÝ',
    'aaaaaaaceeeeiiiidnoooooouuuuybsaaaaaaaceeeeiiiinoooooouuuuy'
)


def slugify(name):
    """Convert a location name to a URL-safe slug (primary form)."""
    s = name.lower()
    s = re.sub(r"[''',.]", '', s)      # drop apostrophes, quotes, commas, periods
    s = re.sub(r'[^a-z0-9]+', '-', s)  # non-alphanumeric runs → hyphens
    return s.strip('-')


def slug_aliases(name, primary_slug):
    """
    Return additional alias slugs for a location name:
      - No-article form: drop leading The/A/An (if present)
      - ASCII-flat form: transliterate diacritics (if name contains any)
    Returns a list of alias strings (may be empty); duplicates of
    primary_slug are excluded.
    """
    aliases = []
    # No-article alias
    stripped = LEADING_ARTICLES.sub('', name).strip()
    if stripped != name:
        alt = slugify(stripped)
        if alt != primary_slug:
            aliases.append(alt)
    # ASCII-flat alias (for names with diacritics)
    flat_name = name.translate(DIACRITIC_MAP)
    if flat_name != name:
        flat_slug = slugify(flat_name)
        if flat_slug != primary_slug and flat_slug not in aliases:
            aliases.append(flat_slug)
    return aliases


def map_name_from_path(path):
    """Extract map name from filename: 'stoneford-locations.json' → 'stoneford'."""
    return path.stem.replace('-locations', '')


def extract():
    location_files = sorted(DATA_DIR.glob('*-locations.json'))

    if not location_files:
        print('ERROR: no *-locations.json files found in data/', file=sys.stderr)
        sys.exit(1)

    generated = datetime.now(timezone.utc).strftime('%Y-%m-%dT%H:%M:%SZ')
    index = {'generated': generated}

    for loc_file in location_files:
        map_name = map_name_from_path(loc_file)
        raw = json.loads(loc_file.read_text(encoding='utf-8'))
        # Support bare array (stub files) and { locations: [...] } shape
        if isinstance(raw, list):
            locations = raw
        else:
            locations = raw.get('locations', [])

        if not locations:
            print(f'  {map_name}: empty — skipped')
            continue

        slugs_used = set()
        modified = False

        for loc in locations:
            if not loc.get('slug'):
                # Derive primary slug from name
                base_slug = slugify(loc.get('name', f'location-{loc["id"]}'))
                slug = base_slug
                # Ensure uniqueness within this file
                n = 2
                while slug in slugs_used:
                    slug = f'{base_slug}-{n}'
                    n += 1
                loc['slug'] = slug
                modified = True
            slugs_used.add(loc['slug'])
            # Add computed aliases if not already set
            if not loc.get('slug_aliases'):
                computed = slug_aliases(loc.get('name', ''), loc['slug'])
                if computed:
                    loc['slug_aliases'] = computed
                    modified = True

        # Write back if any slugs were added
        if modified:
            loc_file.write_text(
                json.dumps(raw, indent=2, ensure_ascii=False) + '\n',
                encoding='utf-8'
            )
            print(f'  Patched slugs into {loc_file.name}')

        # Build index for this map — slug, all aliases, and id-string all resolve
        map_index = {}
        for loc in locations:
            slug   = loc['slug']
            loc_id = loc['id']
            name   = loc.get('name', '')
            entry  = {'id': loc_id, 'name': name}
            map_index[slug]        = entry
            map_index[str(loc_id)] = {'slug': slug, 'name': name}
            for alias in loc.get('slug_aliases', []):
                if alias not in map_index:
                    map_index[alias] = entry

        index[map_name] = map_index
        print(f'  {map_name}: {len(locations)} locations indexed')

    OUT_JSON.write_text(
        json.dumps(index, indent=2, ensure_ascii=False) + '\n',
        encoding='utf-8'
    )
    total = sum(len(v) // 2 for k, v in index.items() if k != 'generated')
    print(f'Wrote location-index.json — {total} locations across {len(location_files)} maps  [{generated}]')


if __name__ == '__main__':
    extract()
