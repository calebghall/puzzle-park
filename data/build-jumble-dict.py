#!/usr/bin/env python3
"""Builds js/jumble-dict.js, Jumble Gym's lexicon, in two tiers.
  JG_DICT   common tier: 3-8 letter words that are in BOTH SCOWL size 60 (US) and ENABLE. Only these are used to generate starting boards.
  JG_DICT_X the rest of ENABLE's 3-8 letter words. Together the two strings are the full lexicon used to validate boards and by both solvers.
The 2-letter words live in js/jumble-core.js. Run from the project root: python3 data/build-jumble-dict.py
Sources: data/ENABLE-enable1.txt (ENABLE2K, public domain) and data/SCOWL-60-US.txt (SCOWL, Kevin Atkinson, see http://wordlist.aspell.net/)."""
import re
SLURS = set("wog wop yid fag fags gyp gyps coon coons kike kikes dago dagos spic spick spics chink chinks gook gooks kaffir dyke dykes tranny retard".split())
ok = lambda w: re.fullmatch(r'[a-z]{3,8}', w) and w not in SLURS  # ENABLE keeps vowelless words (cwm, brr, tsk, nth...)
enable = {w.strip() for w in open('data/ENABLE-enable1.txt', encoding='utf-8') if ok(w.strip())}
scowl = {w.strip() for w in open('data/SCOWL-60-US.txt', encoding='utf-8', errors='replace') if ok(w.strip())}
common = sorted((w for w in enable & scowl if re.search(r'[aeiouy]', w)), key=lambda w: (len(w), w))
extra = sorted(enable - set(common), key=lambda w: (len(w), w))
src = ("/* Jumble Gym lexicon (built by data/build-jumble-dict.py). JG_DICT: common 3-8 letter words, the only ones used to generate boards. JG_DICT_X: the other ENABLE words.\n"
       "   Full lexicon = the 2-letter list in js/jumble-core.js + both strings. ENABLE2K is public domain; SCOWL is by Kevin Atkinson and contributors, http://wordlist.aspell.net/ .\n"
       "   Frozen data: editing it changes every Jumble Gym code, daily and medal target. */\n"
       "window.JG_DICT='" + ' '.join(common) + "';\nwindow.JG_DICT_X='" + ' '.join(extra) + "';\n")
open('js/jumble-dict.js', 'w').write(src)
print(len(common), len(extra), len(src))
