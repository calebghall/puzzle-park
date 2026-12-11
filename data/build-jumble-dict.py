#!/usr/bin/env python3
"""Builds js/jumble-dict.js (Jumble Gym's single lexicon) from data/SCOWL-60-US.txt.
Keeps 3-8 letter lowercase words that contain a vowel, minus abbreviations and slurs that SCOWL lets through.
The 2-letter words are a fixed list inside js/jumble-core.js. Run from the project root: python3 data/build-jumble-dict.py"""
import re
ABBR = set("""adj adv amt ans arr avg cal cir cit com def deg dpi emf enc esp est etc exp ext fem fol fut fwy gov hoc hwy inc ind inf int isl jun
liq obj obs opp qty reg rel riv rte sci seq soc syn uhf ult usu vac val viz vol yer yrs doz
abbr acct advt assn asst attn avdp chge contd eccl encl hgwy incl inst mdse mtge pkwy suppl wkly pwned milfs""".split())
SLURS = set("wog wop yid fag fags gyp gyps coon coons kike kikes dago dagos spic spick spics chink chinks gook gooks kaffir dyke dykes tranny retard".split())
words = [l.strip() for l in open('data/SCOWL-60-US.txt', encoding='utf-8', errors='replace')]
ok = sorted({w for w in words if re.fullmatch(r'[a-z]{3,8}', w) and re.search(r'[aeiouy]', w)} - ABBR - SLURS, key=lambda w: (len(w), w))
src = ("/* Jumble Gym lexicon: SCOWL (Spell Checker Oriented Word Lists), size 60, US spelling, 3-8 letters, lowercase, abbreviations and slurs removed. One list for the generator, the solver and the live validator.\n"
       "   SCOWL is by Kevin Atkinson and contributors, http://wordlist.aspell.net/ . The 2-letter words live in js/jumble-core.js. Frozen data: editing it changes every Jumble Gym code and daily. */\n"
       "window.JG_DICT='" + ' '.join(ok) + "';\n")
open('js/jumble-dict.js', 'w').write(src)
print(len(ok), len(src))
