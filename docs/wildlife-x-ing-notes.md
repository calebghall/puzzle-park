# Wildlife X-ing: design notes

As of 2026-12-24. This file describes the game as built. Ideas that are not built are in `wildlife-x-ing-improvements.md`. Code: `wildlife-x-ing.html` (page and art), `js/wildlife-x-ing-core.js` (rules, solver, generator), `tests/wildlife-x-ing-core.test.js`.

## Generators

Puzzles are built in the browser from a seed. No pre-made puzzle bank is used.

1. A random board is laid out under the mode's placement rules.
2. A breadth-first solver finds the fewest moves.
3. The board is kept if that count fits the requested difficulty and passes the mode's checks. Otherwise another is drawn.

The same seed always rebuilds the same puzzle, which is how XING codes work. Changing the generator changes what existing codes produce.

Rules every board follows: the fox can reach the exit, rocks are off the fox's route, and no other animal is placed where it would block the fox permanently. The solver stops after 25,000 positions on a board and moves to the next.

## Difficulty levels

| Level | Fewest moves |
|---|---|
| Stroll | 5–7 |
| Walk | 8–11 |
| Jog | 12 or more (capped at 40) |

One move is one animal slid any distance in one direction. Difficulty depends only on this count, not on how hard the solution is to spot.

## Level types

| | Classic | Burrows | Doves |
|---|---|---|---|
| Fox row (from top) | 3rd | 2nd to 5th | 2nd to 5th |
| Exit | Right edge | Top or bottom, via a burrow | Top or bottom, via a burrow |
| Animals, including fox | Up to 12 | Up to 10 | Up to 8, plus 2 doves |
| Rush Hour convention | Fox on the third row, as standard | Fox row varies | Fox row varies |
| Rocks | 1–2 | 1–2 | 1–2 |
| Burrow pairs | None | 1, sometimes 2 on Jog | 1, or 2 on about a third of Walk and Jog |

- **Classic:** standard Rush Hour with rocks.
- **Burrows:** an animal entering one mouth comes out of the paired burrow, turning if the mouths face different ways. It can be partly on each side and can be pushed or pulled by either part.
- **Doves:** two one-square birds move together or not at all, each relative to the way it faces. A board is kept only if the solution moves the doves, a burrow turns one of them, and removing them would shorten the solution. The doves start facing the same way, in different rows and columns. A burrow turns a dove that goes through it.

The daily puzzle is Burrows.

## Stump pairs (the second burrow pair)

- **Burrows:** tried on half of Jog layouts and kept only if the squares in front of both stumps are on another animal's track. Few boards end up with one (5 of 40 sampled). Stroll and Walk have none.
- **Doves:** about one Walk or Jog board in three. It is kept only if a dove or an animal can go through after some moves. Stroll has none.
- **Use in Doves:** of 53 sampled stump boards, the solution used the stumps on 47, including 39 where a dove did. The rest offer a possible wrong turn.

## Known limit

With one burrow pair, only the fox (and, in Doves, the doves) can use it. A check of 89 single-pair Burrows boards found no other animal able to go through.

## Visual style

- **View:** flat, straight top-down, built from blocky shapes on a 6×6 grid of dark green squares. A day theme uses lighter colors.
- **2-square animals:** rabbits, raccoons and badgers. The fox is also 2 squares, in orange with a white-tipped tail.
- **3-square animals:** bears only, in brown, dark brown and honey.
- **Doves:** traced from the supplied drawing.
- **Obstacles and burrows:** grey rocks at varied angles, earth mounds, and hollow stumps for the second pair. Burrow mouths have no colored marker lines.
- **Markers:** a yellow arrow for the exit and a yellow outline for the selected animal, dashed on the partner dove.
