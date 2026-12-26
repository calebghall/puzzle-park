# Wildlife X-ing: design notes

As of 2026-12-26. This file describes the game as built. Ideas that are not built are in `wildlife-x-ing-improvements.md`. Code: `wildlife-x-ing.html` (page and art), `js/wildlife-x-ing-core.js` (rules, solver, generator), `tests/wildlife-x-ing-core.test.js`.

## Generators

Puzzles are built in the browser from a seed. No pre-made puzzle bank is used.

1. A random board is laid out under the mode's placement rules.
2. A breadth-first solver finds the fewest moves.
3. The board is kept if that count fits the requested difficulty and passes the mode's checks. Otherwise another is drawn.

The same seed always rebuilds the same puzzle, which is how XING codes work. Changing the generator changes what existing codes produce.

Rules every board follows: the fox can reach the exit, rocks are off the fox's route, and no other animal is placed where it would block the fox permanently. The solver stops after 25,000 positions on a board and moves to the next. The search packs each position into one number and visits positions in the same order as the plain search.

Burrows and Doves on Walk and Jog have their own layout rule (see Stump pairs). Doves is Burrows plus the doves. With no difficulty asked for, as in the daily, both first draw one of the three.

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
| Fox starting row (from top) | 3rd | 2nd to 5th | 2nd to 5th |
| Exit | Right edge | Via the mounds: top or bottom, or right edge on another row | Same as Burrows |
| Animals, including fox | Up to 12 | Up to 10 | Up to 8, plus 2 doves |
| Rush Hour convention | Fox on the third row, as standard | Fox row varies | Fox row varies |
| Rocks | 1–2 | 1–2 | 1–2 |
| Burrow pairs | None | 1 on Stroll, 2 on Walk and Jog | 1 on Stroll, 2 on Walk and Jog |

- **Classic:** standard Rush Hour with rocks.
- **Burrows:** an animal entering one mouth comes out of the paired burrow, turning if the mouths face different ways. It can be partly on each side and can be pushed or pulled by either part.
- **Doves:** two one-square birds move together or not at all, each relative to the way it faces. A board is kept only if the solution moves the doves and removing them would shorten the solution. On Stroll the solution must also send a dove through the burrow. The doves start facing the same way, in different rows and columns. A burrow turns a dove that goes through it.

The daily puzzle is Burrows.

## Stump pairs (the second burrow pair)

Doves is Burrows plus the doves. Every Walk and Jog board in both modes has a stump pair; Stroll has none.

- A mouth has one square in front of it, so all tracks through the stumps are the same line, and one animal starts on each end of it. The two cannot pass each other.
- No animal can go into a stump at the start. The fox's way out uses the mounds only.
- In Burrows, about 2 in 3 boards need the stumps: with animals kept out of them, the fox cannot get out in as few moves. On the other third an animal can go through after some moves but does not have to. Doves has its own shares (below).

## Doves and burrows (Walk and Jog)

A dove counts as another animal.

- About 2 in 3 boards need a dove to go through a burrow: with the doves kept out, the fox cannot get out in as few moves. An animal can also get through the stumps after some moves, and may or may not have to.
- On the other third an animal other than the fox has to go through the stumps. The burrows are a trap for the doves: the fewest moves can be matched without them, and somewhere along the solution a dove can go in at the cost of extra moves.

## Burrow types

- **Straight:** the two mouths face opposite ways, so whatever goes through keeps its heading. Marked with two chevrons.
- **Turning:** any other arrangement, a quarter turn or back the way it came. Marked with a curled arrow.
- Each pair, mounds or stumps, is either type at even odds, settled once per puzzle.
- With straight mounds the fox moves to another row and leaves by the right edge. With turning mounds it leaves by the top or bottom.
- Only a turning pair changes how the two doves move relative to each other. A straight pair moves a dove without turning it.

## Known limit

Stroll boards have one burrow pair, which only the fox (and, in Doves, the doves) can use.

## Generation time

Node on a test computer. Phones are untested.

| Mode and level | Boards timed | Mean | 95th percentile | Slowest |
|---|---|---|---|---|
| Burrows Walk | 90 | 0.04 s | 0.12 s | 0.17 s |
| Burrows Jog | 90 | 0.21 s | 0.67 s | 1.2 s |
| Doves Walk | 90 | 0.25 s | 0.96 s | 2.3 s |
| Doves Jog | 90 | 0.51 s | 2.3 s | 5.8 s |

## Visual style

- **View:** flat, straight top-down, built from blocky shapes on a 6×6 grid of dark green squares. A day theme uses lighter colors.
- **2-square animals:** rabbits, raccoons and badgers. The fox is also 2 squares, in orange with a white-tipped tail.
- **3-square animals:** bears only, in brown, dark brown and honey.
- **Doves:** traced from the supplied drawing.
- **Obstacles and burrows:** grey rocks at varied angles, earth mounds, and hollow stumps for the second pair. Burrow mouths have no colored marker lines.
- **Markers:** a yellow arrow for the exit and a yellow outline for the selected animal, dashed on the partner dove.
