#!/usr/bin/env python3
"""Builds js/jumble-dict.js, Jumble Gym's lexicon, in two tiers.
  JG_DICT   common tier: 3-8 letter words that are in BOTH Re-Enable and SCOWL size 60 (US, without words SCOWL marks vulgar or offensive). Only these are used to generate starting boards.
  JG_DICT_X the rest of Re-Enable's 3-8 letter words, plus all its 9-letter words (the board is 9 wide, so a full row or column can be 9 long; never used to generate boards), plus the words in data/scowl-additions.txt. Together the two strings are the full lexicon used to validate boards and by both solvers.
The 2-letter words live in js/jumble-core.js. Run from the project root: python3 data/build-jumble-dict.py [--exclude local-list.txt]
No word lists are kept in the repo: both sources are fetched at pinned commits into data/.cache/ (gitignored). Needs git and network access on the first run, Python 3.7+ and SQLite 3.33+. No list of offensive words is kept here: the filtering comes from the sources.
Sources: Re-Enable (ENABLE with profanity removed, MIT, https://github.com/JakesMD/Re-Enable) and the English Speller Database, SCOWL v2 (Kevin Atkinson, https://github.com/en-wl/wordlist/tree/v2).
--exclude takes a local file, one word per line, and drops those words from both tiers. Do not commit that file."""
import argparse, os, re, shutil, subprocess, sys

REENABLE = ('JakesMD/Re-Enable', 'd2032b192eeaaf09100488c2a41a700af4dcfdaf')
SCOWL = ('en-wl/wordlist', '92f7c7b7943e0f51d29a267cb5f402d5ed78f28b')
CACHE = os.path.join('data', '.cache')
USAGE = 'vulgar-1,vulgar-2,vulgar-3,offensive-1,offensive-2,offensive-3'

ap = argparse.ArgumentParser(description='Build js/jumble-dict.js')
ap.add_argument('--exclude', metavar='FILE', help='local list of words to drop from both tiers')
args = ap.parse_args()

def fetch(repo, sha):
    """Fetches one commit, once. Returns its directory."""
    out = os.path.join(CACHE, repo.split('/')[1] + '-' + sha)
    if os.path.isdir(out):
        return out
    tmp = out + '.tmp'
    shutil.rmtree(tmp, ignore_errors=True)
    os.makedirs(tmp)
    for cmd in (['init', '-q'], ['fetch', '-q', '--depth', '1', 'https://github.com/%s.git' % repo, sha], ['-c', 'core.autocrlf=false', 'checkout', '-q', 'FETCH_HEAD']):
        subprocess.run(['git'] + cmd, cwd=tmp, check=True)
    os.rename(tmp, out)
    return out

def words(lines):
    return {w.strip() for w in lines if re.fullmatch(r'[a-z]{3,9}', w.strip())}  # keeps vowelless words (cwm, brr, tsk, nth...)

def read(path):
    with open(path, encoding='utf-8') as f:
        return words(f)

def scowl_words(root):
    db = os.path.join(root, 'scowl.db')
    if not os.path.exists(db):
        subprocess.run([sys.executable, 'combine.py', 'create-db', 'scowl.tmp.db'], cwd=root, check=True, stdout=subprocess.DEVNULL)
        os.replace(os.path.join(root, 'scowl.tmp.db'), db)
    # size 60, US spelling, variant level 0, no special categories
    cmd = [sys.executable, 'scowl', 'word-list', '60', 'A', '0', '--deaccent', '--categories=', '--wo-usage-notes', USAGE]
    out = subprocess.run(cmd, cwd=root, check=True, stdout=subprocess.PIPE, stderr=subprocess.DEVNULL, encoding='utf-8').stdout
    return words(out.splitlines())

enable = read(os.path.join(fetch(*REENABLE), 're-enable.txt'))
scowl = scowl_words(fetch(*SCOWL))
exclude = read(args.exclude) if args.exclude else set()
enable -= exclude
scowl -= exclude
assert len(enable) > 100000 and len(scowl) > 45000, 'a source list is much shorter than expected'
common = sorted((w for w in enable & scowl if len(w) <= 8 and re.search(r'[aeiouy]', w)), key=lambda w: (len(w), w))
# Reviewed SCOWL 60 words that ENABLE lacks (techs, blogs, emoji, selfie, online ...) are listed in data/scowl-additions.txt, one per line.
listed = read('data/scowl-additions.txt')
scowl_add = listed & (scowl - enable)
if listed - scowl_add:
    print('stale or excluded additions, skipped:', ' '.join(sorted(listed - scowl_add)))
extra = sorted((enable | scowl_add) - set(common), key=lambda w: (len(w), w))
src = ("/* Jumble Gym lexicon (built by data/build-jumble-dict.py). JG_DICT: common 3-8 letter words, the only ones used to generate boards. JG_DICT_X: the other Re-Enable words (including every 9-letter word) plus reviewed SCOWL 60 words ENABLE lacks.\n"
       "   Full lexicon = the 2-letter list in js/jumble-core.js + both strings. Sources and their notices:\n"
       "   Re-Enable, MIT License, Copyright (c) 2025 Jacob Drew. Permission is hereby granted, free of charge, to any person obtaining a copy of this software and associated documentation files (the \"Software\"), to deal in the Software without restriction, including without limitation the rights to use, copy, modify, merge, publish, distribute, sublicense, and/or sell copies of the Software, and to permit persons to whom the Software is furnished to do so, subject to the following conditions: The above copyright notice and this permission notice shall be included in all copies or substantial portions of the Software. THE SOFTWARE IS PROVIDED \"AS IS\", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY, FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM, OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE SOFTWARE.\n"
       "   SCOWL / English Speller Database, Copyright 2000-2026 by Kevin Atkinson. Permission to use, copy, modify, distribute, and sell any part of the English Speller Database, or word lists created from it, is hereby granted without fee, provided that the above copyright notice appears in all copies and that both the above copyright notice and this notice appear in supporting documentation. Kevin Atkinson makes no representations about the suitability of this database for any purpose. It is provided \"as is\" without express or implied warranty. http://wordlist.aspell.net/\n"
       "   Frozen data: editing it changes every Jumble Gym code, daily and medal target. */\n"
       "window.JG_DICT='" + ' '.join(common) + "';\nwindow.JG_DICT_X='" + ' '.join(extra) + "';\n")
with open('js/jumble-dict.js', 'w', encoding='utf-8', newline='\n') as f:
    f.write(src)
print(len(common), len(extra), len(scowl_add), len(src))
