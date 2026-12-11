# Seamshot plan

## What this slice plays

- A 10,010 by 10,010 grid. 100,000,000 cells are destructible. The other
  200,100 are fixed art: a ring and posts around the start, columns, a bell,
  a wheel, an anvil, and a field of chevron marks. No ball can mine, poison,
  chain, drill, or delete them.
- The launcher starts in a dug chamber at the grid center, drawn at the center
  of the screen. It can be placed on any pixel that is already destroyed.
- Tram stays on the pixel row or column it was fired along. Fixed pixels and
  destructible shells block that shot. They do not turn it onto the other axis.
- Maul, Mildew, Skip, Cleave, Auger, Flare, Lodestar, Lacquer, and Lance aim
  through 360 degrees. Fixed pixels bounce them at that angle.
- Breakable pixels are deleted in place. They never slide.
- Ten balls unlock in the order below. Each has three tracks. Level 0 is the
  base that arrives with the ball. Levels 1 through 10 cost dust.

| Ball     | Role     | Tracks                                      |
| -------- | -------- | ------------------------------------------- |
| Tram     | Straight | Shot speed, extra balls, pierce             |
| Maul     | Smash    | Patch radius, impact damage, shock count    |
| Mildew   | Poison   | Spread range, tick speed, linger            |
| Skip     | Chain    | Jump count, jump range, chains              |
| Cleave   | Splitter | Piece count, child lifetime, generations    |
| Auger    | Drill    | Tunnel length, tunnel width, drill speed    |
| Flare    | Nova     | Circle radius, nova count, cooldown         |
| Lodestar | Seeker   | Sense range, turn rate, lock time           |
| Lacquer  | Glaze    | Mark duration, mark radius, bonus neighbors |
| Lance    | Beam     | Ray duration, ray width, extra rays         |

Flare's cooldown level shortens the wait between detonations. The other track
values rise with the level. Auger still bores destructible ground and the
hand-authored shells in `solids.js`. It bounces off fixed silhouettes.

The golden pixel is randomized inside the opening band so a session can win.
Buried upgrade pixels for the early balls sit in that same window.

## Still to build

- Spread the golden pixel over the whole 10,000 by 10,000 field, with a search
  aid that does not reveal the cell.
- Retune dust costs so a full clear takes a few hours. Late Cleave, Flare, and
  Lance shots have to do almost all of that work. The slice costs are low so
  the first three balls and one track purchase show up quickly.
- Keep a run going: save the seed, dust, unlocks, and track levels.
- Raise the ball cap with a spatial hash once generations and extra rays are
  common. The slice stops at 180 live balls.
- Replace the synthesized blips and flat pixel colors with original art and
  audio passes. Keep the silhouettes as authored shapes, not imported sprites.
- Teach the camera to stream chunks around many distant balls without waking
  the rest of the field.
