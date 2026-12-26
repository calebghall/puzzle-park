# Wildlife X-ing: improvement notes

As of 2026-12-24. None of these are implemented. These are not decided upon.

**Largest gap:** with one burrow pair, the placement rules mean only the fox (and, in Doves, the doves) can use it. A check of 89 single-pair Burrows boards found none where another animal could go through. Burrows currently work mostly as a fixed bend in the fox's path.

## Puzzle quality

1. **Make burrows matter to other animals.** Require that another animal goes through one in the solution, at least on Walk and Jog. This needs a new layout rule, likely a second pair on most of those boards.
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

Items 1, 4 and 6 are predicted to have the most effect.

## Proposed stump rules for Burrows

| Rule | Stroll | Walk | Jog |
|---|---|---|---|
| Stump pair | None | Yes | Yes |
| Animals with a track through the stumps | - | 2 or more | 2 or more |
| Animals able to go into a stump at the start | - | None | None |
| Boards where the stumps are needed | - | 2 in 3 | 2 in 3 |
| Boards where the stumps are only tempting, but usable after some moves | - | 1 in 3 | 1 in 3 |

- Build the pair around a chosen animal: place one stump ahead of it, then the other so its track continues.
- Animals on opposite ends of a stump track share it and cannot pass each other.
- The 2 in 3 share is a starting guess.

Prototype results (throwaway code, test computer):

| Test | Walk | Jog |
|---|---|---|
| Built around an animal, solution uses stumps (40 boards), mean | 0.11 s | 1.28 s |
| With all of: two tracks, none enter at start, stumps needed (20 boards), mean | 3 s | 11 s |
| Same, 95th percentile | 10 s | 42 s |

The prototype's two-track check was too loose and needs tightening. Tempting boards were not tested. The stricter rules call for generating boards ahead of time.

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
