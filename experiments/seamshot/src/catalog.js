/** Ten original balls. Three tracks each. Levels 0 through 10. */

export const MAX_LEVEL = 10;

export const BALLS = [
  {
    id: "tram",
    name: "Tram",
    role: "Straight",
    detail: "Stays on one pixel row or column. Unbreakable pixels block it.",
    tracks: [
      { id: "speed", name: "Shot speed", detail: "How fast the shot travels." },
      {
        id: "extra",
        name: "Extra balls",
        detail: "Additional straight balls fired with the shot.",
      },
      {
        id: "pierce",
        name: "Pierce",
        detail: "Pixels deleted along the line before the shot stops.",
      },
    ],
  },
  {
    id: "maul",
    name: "Maul",
    role: "Smash",
    detail: "Destroys a small patch on impact. Any angle.",
    tracks: [
      {
        id: "radius",
        name: "Patch radius",
        detail: "Size of the impact patch.",
      },
      {
        id: "damage",
        name: "Impact damage",
        detail: "Hit strength. Higher levels clear a pixel in fewer strikes.",
      },
      {
        id: "shocks",
        name: "Shock count",
        detail: "Extra patches offset from the impact.",
      },
    ],
  },
  {
    id: "mildew",
    name: "Mildew",
    role: "Poison",
    detail: "Erodes the hit pixel and spreads to neighbors. Any angle.",
    tracks: [
      {
        id: "spread",
        name: "Spread range",
        detail: "How far erosion can travel.",
      },
      {
        id: "tick",
        name: "Tick speed",
        detail: "How fast the erosion pulses.",
      },
      {
        id: "linger",
        name: "Linger",
        detail: "How long poison remains before it fades.",
      },
    ],
  },
  {
    id: "skip",
    name: "Skip",
    role: "Chain",
    detail: "Jumps to nearby intact pixels. Any angle.",
    tracks: [
      { id: "jumps", name: "Jump count", detail: "Jumps in one chain." },
      { id: "range", name: "Jump range", detail: "How far a jump can reach." },
      {
        id: "chains",
        name: "Chains",
        detail: "Separate chains started by one impact.",
      },
    ],
  },
  {
    id: "cleave",
    name: "Cleave",
    role: "Splitter",
    detail: "Becomes smaller balls on impact. Any angle.",
    tracks: [
      {
        id: "pieces",
        name: "Piece count",
        detail: "Balls created by a split.",
      },
      {
        id: "life",
        name: "Child lifetime",
        detail: "How long a child ball keeps moving.",
      },
      {
        id: "generations",
        name: "Generations",
        detail: "How many times children can split again.",
      },
    ],
  },
  {
    id: "auger",
    name: "Auger",
    role: "Drill",
    detail: "Bores a tunnel along its travel angle, including solid objects.",
    tracks: [
      {
        id: "length",
        name: "Tunnel length",
        detail: "Cells the bore travels.",
      },
      { id: "width", name: "Tunnel width", detail: "Thickness of the tunnel." },
      {
        id: "speed",
        name: "Drill speed",
        detail: "How fast the bore advances.",
      },
    ],
  },
  {
    id: "flare",
    name: "Flare",
    role: "Nova",
    detail: "Destroys a circle of pixels in place while it keeps bouncing.",
    tracks: [
      {
        id: "radius",
        name: "Circle radius",
        detail: "Radius cleared in place.",
      },
      {
        id: "count",
        name: "Nova count",
        detail: "Detonations during one shot.",
      },
      {
        id: "cooldown",
        name: "Cooldown",
        detail: "Frames between novas. Higher levels wait less.",
      },
    ],
  },
  {
    id: "lodestar",
    name: "Lodestar",
    role: "Seeker",
    detail: "Steers toward the densest nearby intact pixels. Any angle.",
    tracks: [
      {
        id: "sense",
        name: "Sense range",
        detail: "How far it looks for density.",
      },
      { id: "turn", name: "Turn rate", detail: "How sharply it can steer." },
      {
        id: "lock",
        name: "Lock time",
        detail: "How long it stays on one cluster.",
      },
    ],
  },
  {
    id: "lacquer",
    name: "Lacquer",
    role: "Glaze",
    detail: "Marks pixels. The next hit on a mark deletes extra neighbors.",
    tracks: [
      {
        id: "duration",
        name: "Mark duration",
        detail: "How long a mark lasts.",
      },
      {
        id: "radius",
        name: "Mark radius",
        detail: "How wide each mark spreads.",
      },
      {
        id: "bonus",
        name: "Bonus neighbors",
        detail: "Extra pixels deleted when a marked pixel is hit.",
      },
    ],
  },
  {
    id: "lance",
    name: "Lance",
    role: "Beam",
    detail: "Holds a ray along its facing until the shot ends. Any angle.",
    tracks: [
      {
        id: "duration",
        name: "Ray duration",
        detail: "How long the ray is held.",
      },
      { id: "width", name: "Ray width", detail: "Thickness of the ray." },
      {
        id: "rays",
        name: "Extra rays",
        detail: "Additional rays in the same shot.",
      },
    ],
  },
];

const FORMULAS = {
  tram: {
    speed: (level) => 1.7 + level * 0.28,
    extra: (level) => level,
    pierce: (level) => 3 + level,
  },
  maul: {
    radius: (level) => 2 + level,
    damage: (level) => 1 + level,
    shocks: (level) => level,
  },
  mildew: {
    spread: (level) => 1 + level,
    tick: (level) => 1 + level,
    linger: (level) => 36 + level * 12,
  },
  skip: {
    jumps: (level) => 1 + level,
    range: (level) => 5 + level * 2,
    chains: (level) => 1 + level,
  },
  cleave: {
    pieces: (level) => 2 + level,
    life: (level) => 40 + level * 16,
    generations: (level) => level,
  },
  auger: {
    length: (level) => 8 + level * 3,
    width: (level) => 1 + level,
    speed: (level) => 1.4 + level * 0.25,
  },
  flare: {
    radius: (level) => 2 + level,
    count: (level) => 1 + level,
    cooldown: (level) => 52 - level * 4,
  },
  lodestar: {
    sense: (level) => 8 + level * 2,
    turn: (level) => 0.05 + level * 0.035,
    lock: (level) => 12 + level * 6,
  },
  lacquer: {
    duration: (level) => 50 + level * 20,
    radius: (level) => 1 + level,
    bonus: (level) => 1 + level,
  },
  lance: {
    duration: (level) => 24 + level * 8,
    width: (level) => 1 + level,
    rays: (level) => level,
  },
};

const SHOT_COST = [1, 2, 3, 4, 5, 6, 8, 10, 12, 14];
const UNLOCK_COST = [0, 18, 40, 70, 110, 160, 220, 300, 400, 520];

export function ballIndex(id) {
  return BALLS.findIndex((ball) => ball.id === id);
}

export function ballById(id) {
  return BALLS[ballIndex(id)];
}

export function trackValue(ballId, trackId, level) {
  return FORMULAS[ballId][trackId](level);
}

export function shotCost(ballId) {
  return SHOT_COST[ballIndex(ballId)];
}

export function unlockCost(ballId) {
  return UNLOCK_COST[ballIndex(ballId)];
}

export function raiseCost(ballId, level) {
  return (level + 1) * (4 + ballIndex(ballId));
}

export function blankLevels() {
  const levels = {};
  for (const ball of BALLS) {
    levels[ball.id] = {};
    for (const track of ball.tracks) levels[ball.id][track.id] = 0;
  }
  return levels;
}

export function snapshot(ballId, levels) {
  const stats = {};
  const row = levels[ballId];
  for (const track of ballById(ballId).tracks) {
    stats[track.id] = trackValue(ballId, track.id, row[track.id]);
  }
  return stats;
}
