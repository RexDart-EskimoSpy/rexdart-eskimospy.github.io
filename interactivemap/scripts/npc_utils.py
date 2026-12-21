"""
npc_utils.py
Shared utilities for extract-npcs-data.py and extract-party-data.py.

Provides:
  TITLE_PREFIXES   — honorific/title prefixes that may be omitted in references
  DND_CLASS_NAMES  — D&D 5e class names (for future use)
  ROMAN_SUFFIX     — compiled regex matching trailing roman numeral suffixes
  npc_aliases()    — derive short-form alias strings from a display name
"""

import re

# Honorific/title prefixes that may be omitted when referencing an NPC or PC.
# Order matters: longer phrases must come before shorter ones
# (e.g. "Huntmaster" before "Hunt").
# Note: "Reeve" could be a real surname in the future (e.g. Christopher Reeve)
# but is treated as a title for now.
TITLE_PREFIXES = [
    'Huntmaster', 'Huntress',
    'Brother', 'Sister',
    'Father', 'Mother',
    'Baron', 'Baroness', 'King', 'Queen', 'Prince', 'Princess', 'Duke', 'Duchess',
    'Sir', 'Ser',
    'Elder', 'Widow', 'Widower',
    'Bailiff', 'Reeve', 'Captain',
    "Ma'am", 'Miss', 'Ms', 'Mr', 'Mister', 'Mistress',
    'Witch', 'Hag',
]

# D&D 5e class names — reserved for future alias/key derivation use.
DND_CLASS_NAMES = [
    'Barbarian', 'Bard', 'Cleric', 'Druid', 'Fighter', 'Monk',
    'Paladin', 'Ranger', 'Rogue', 'Sorcerer', 'Warlock', 'Wizard',
    'Artificer',
]

# Roman numeral suffixes to strip when generating a bare-name alias.
ROMAN_SUFFIX = re.compile(
    r'\s+(I{1,3}|IV|VI{0,3}|IX|XI{0,2}|XIV|XV|XVI{0,3}|XIX|XX)$',
    re.IGNORECASE
)


def npc_aliases(name):
    """
    Derive additional alias strings from a display name.
    Returns a list of aliases (not including the full name itself).

    Handles:
      - Title prefix removal:   "Brother Aldred"              → ["Aldred"]
      - Comma epithet:          "Ser Caldus, the Black Rider"  → ["the Black Rider", "Black Rider", "Ser Caldus the Black Rider", "Caldus", "Ser Caldus"]
      - Quoted nickname:        'Maud "Three-Penny" Kress'     → ["Maud Kress", "Three-Penny Kress", "Three-Penny"]
      - Roman numeral suffix:   "Brother Jacques IV"           → ["Brother Jacques", "Jacques"]
      - 'The' prefix:           "The Frankl Family"            → ["Frankl Family"]  (no title strip)
      - 'X the Y' epithet:      "Skarn the Red Jawed"          → ["Skarn"]
      - Multi-person:           "Sally and Robert Currin"      → ["Sally Currin", "Robert Currin"]
        (heuristic: '<word> and <word> <surname>' pattern)
    Does NOT strip titles from group/family names (detected by trailing
    "Family", "Household", "Group", "Clan", "Company", "Band").
    Duplicates are removed (order-preserving) before returning.
    """
    aliases = []

    # Strip comma epithet first: "Ser Caldus, the Black Rider" → base "Ser Caldus"
    comma_base = name.split(',')[0].strip() if ',' in name else None
    working = comma_base or name

    # Emit epithet aliases from the comma part: ", the Black Rider" → "the Black Rider", "Black Rider"
    # Also emit the no-comma form: "Ser Caldus the Black Rider"
    if comma_base:
        epithet = name[name.index(',') + 1:].strip()
        if epithet:
            aliases.append(epithet)
            # Also emit without a leading "the"/"The"
            if epithet.lower().startswith('the '):
                aliases.append(epithet[4:].strip())
            # No-comma concatenation: "Ser Caldus the Black Rider"
            aliases.append(f'{comma_base} {epithet}')

    # Quoted nickname: 'Maud "Three-Penny" Kress' → ["Maud Kress", "Three-Penny Kress", "Three-Penny"]
    nick_m = re.match(r'^(.+?)\s+"([^"]+)"\s+(.+)$', working)
    if nick_m:
        first_part, nickname, last_part = nick_m.group(1), nick_m.group(2), nick_m.group(3)
        aliases.append(f'{first_part} {last_part}')   # Maud Kress
        aliases.append(f'{nickname} {last_part}')     # Three-Penny Kress
        aliases.append(nickname)                       # Three-Penny
        seen = dict.fromkeys(aliases)
        return list(seen)

    # Strip roman numeral suffix: "Brother Jacques IV" → "Brother Jacques"
    roman_stripped = ROMAN_SUFFIX.sub('', working).strip()
    if roman_stripped != working:
        aliases.append(roman_stripped)
        working = roman_stripped  # further stripping operates on the de-numbered name

    # Strip leading "The ": "The Frankl Family" → "Frankl Family"
    if working.lower().startswith('the '):
        aliases.append(working[4:].strip())
        if comma_base:
            aliases.append(comma_base)
        return aliases  # no further stripping for "The X" names

    # Multi-person: "Sally and Robert Currin" → ["Sally Currin", "Robert Currin"]
    and_m = re.match(r'^(\w+)\s+and\s+(\w+)\s+(\S+.*)$', working)
    if and_m:
        first1, first2, surname = and_m.group(1), and_m.group(2), and_m.group(3)
        aliases.append(f'{first1} {surname}')
        aliases.append(f'{first2} {surname}')
        return aliases  # no further stripping for multi-person entries

    # 'X the Y' epithet: "Skarn the Red Jawed" → "Skarn"
    the_epi = re.match(r'^(\S+)\s+the\s+.+$', working, re.IGNORECASE)
    if the_epi:
        aliases.append(the_epi.group(1))
        return aliases

    # Group/family names — do not strip titles from these
    GROUP_SUFFIXES = ('family', 'household', 'group', 'clan', 'company', 'band')
    if any(working.lower().endswith(s) for s in GROUP_SUFFIXES):
        if comma_base:
            aliases.append(comma_base)
        # Deduplicate (order-preserving)
        seen = dict.fromkeys(aliases)
        return list(seen)

    # Title prefix stripping — strip the first matching prefix only
    for title in TITLE_PREFIXES:
        m = re.match(r'^' + re.escape(title) + r'\s+', working, re.IGNORECASE)
        if m:
            bare = working[m.end():].strip()
            if bare:
                aliases.append(bare)
            # Add comma_base too if it differs from both full name and bare name
            if comma_base and comma_base != name and comma_base not in aliases:
                aliases.append(comma_base)
            break

    return aliases
