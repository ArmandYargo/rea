# Seamshot

Seamshot is a single-player mining toy in this folder. REA is a reverse-engineering
tool and does not ship a game runtime, so this prototype stays isolated from the
CLI, MCP server, and analysis providers.

The grid is 10,010 by 10,010. **100,000,000** of those cells are destructible.
The other 200,100 are fixed silhouette art. They never move and never break.
Balls bounce off them, except Tram, which is blocked and stays on its row or column.

You start in a dug chamber at the center of the grid, which the camera places
at the center of the screen. Click any destroyed pixel to move the launcher
there, aim with the pointer, and hold Space or the right button to shoot.

## Play

From this directory:

```bash
python3 -m http.server 8765
```

Open `http://127.0.0.1:8765/`. Aim with the pointer and hold to fire. Keys `1`
through `0` select balls, `U` unlocks the next one, and WASD pans the camera.

Tram's aim line is only horizontal or vertical. Every other ball's line follows
the pointer through a full circle. Mined pixels are dust. Spend dust to shoot
and to raise tracks. Each ball has three tracks, and each track has a free base
plus ten purchased levels. One golden pixel in the opening is the win.

Placeholder art is drawn on the canvas. Sound is synthesized in the browser.
Nothing here is taken from another game's install, assets, or levels.

## Checks

From the repository root:

```bash
node --test experiments/seamshot/test/slice.test.mjs
```

See [PLAN.md](PLAN.md) for the rest of the mining loop.
