# Wildlife X-ing: improvement notes

As of 2026-12-26. None of these are implemented. These are not decided upon.

Item 1 (make burrows matter to other animals) is built for Burrows and Doves on Walk and Jog; see Stump pairs in `wildlife-x-ing-notes.md`. The other item numbers are unchanged.

## Puzzle quality

2. **Check difficulty by playtest.** Keep move count as the main measure for now (see Difficulty research below).
3. **Build a checked bank for Jog.** Pre-made boards allow longer generation runs and manual rejection of weak ones. Before reusing Michael Fogleman's puzzle database, confirm its data license with him (the code is listed as MIT).

## Play experience

4. **Animate moves,** especially an animal sliding into one mouth and out of the other. The board currently redraws instantly.
5. **Show the path on selection.** Faintly highlight the squares the selected animal can reach, including through burrows.
6. **Preview dove moves.** Show where both doves will land. The relative-direction rule is probably the hardest one to learn.
7. **Add a short first board for Burrows and for Doves** that teaches each rule by play.

## Before release

8. **Test on a phone,** mainly dragging the halves of a split animal. Touch is untested.
9. **Review the rules wording,** which is still marked for review in the code.
10. **Add the game to the hub, daily set and print page** once it leaves Test puzzles.

Items 4 and 6 are predicted to have the most effect.

## Stump follow-ups

- The 2 in 3 shares (Burrows stumps needed, Doves dove burrow needed) are starting guesses.
- Doves Jog is the slowest to generate. If it is too slow on phones, build it in a Web Worker or from a pre-built bank.
- The stump track is always one straight line through the pair with one animal on each end. Playtest whether this becomes predictable.

## Proposed challenge rules (untested)

| Rule | Stroll | Walk | Jog |
|---|---|---|---|
| Pieces the solution moves, at least | 3 | 4 | 5 |
| Pieces moved twice or more, at least | 0 | 1 | 2 |
| Moves that lead the fox away from the exit, at least | 0 | 0 | 1 |

Add these only if playtesting shows move count is not enough.

## Difficulty research

[Jarusek and Pelanek](https://cdn.aaai.org/ocs/2518/2518-11200-1-PB.pdf) found shortest solution length ranked human difficulty well for Rush Hour (rank correlation 0.90), and a more complex model did no better. For Sokoban it was much weaker (0.47). Neither covers burrows or doves, where move count is predicted to be weaker, most of all in Doves.

Playtest: about 10 boards per mode, several players, recording time and hints against move count.

## Stored boards

[Fogleman's database](https://michaelfogleman.com/rush) holds 2,577,412 standard boards in a 23 MB (bzip2) download. Complete Burrows or Doves sets are guessed, not computed, at 0.1 to 10 GB and 1 to 100 GB or more. A selected set of 600 Burrows and 600 Doves boards is estimated at about 100 KB or less.
