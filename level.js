// ============================================================
//  TWIN SIGNAL rooms of World 1 (data, kept apart from the game code)
// ============================================================
//  Each string is one row of a room, top row first. All rows of a room
//  have the same length. A room is at most 16 columns by 9 rows.
//
//  #  wall or floor
//  .  air
//  B  crate (Bump pushes it, Tug pulls it, both can climb it)
//  ^  molten metal (a crate that falls in fills it and becomes floor)
//  1  Bump start
//  2  Tug start
//  G  guard drone (stays still)
//  P  patrol drone (walks one tile per step, starts walking left)
//  O  exit spot (one for each robot)
//
//  Solution letters: R right, L left, r right while pulling,
//  l left while pulling, W wait.
//  par is the length of the shortest solution. tests/levels.test.js
//  checks it with a solver, so a changed map must keep its par true.
// ============================================================

(function (root) {
  const LEVELS = [
    {
      // Walk over the step wall, then walk back: its tall side stops Bump
      // while Tug closes the gap to fit the two exit spots.
      name: 'One Signal',
      newKey: null,
      par: 10,
      solution: 'RRRRRRLLRR',
      map: [
        '.............',
        '.............',
        '......#......',
        '.1..2##..OO..',
        '#############',
      ],
    },
    {
      // Tug crosses the step wall first and climbs the crate too early.
      // One step back: the tall side stops Bump and the gap closes. Then
      // Tug climbs the crate just as Bump reaches it, and rides it into
      // the molten metal.
      name: 'Bump',
      newKey: null,
      par: 10,
      solution: 'RRRRRLRRRR',
      map: [
        '............',
        '.....#......',
        '.1.2##..B.OO',
        '^########^##',
      ],
    },
    {
      // Bump climbs the crate stuck in the corner. Tug pulls it with Bump
      // on top until Bump can step up. The tunnel end lines them up.
      name: 'Tug',
      newKey: 'pull',
      par: 8,
      solution: 'LrrrrRRR',
      map: [
        '..........',
        '........O.',
        '#.....####',
        '#B12....O#',
        '##########',
      ],
    },
    {
      // The crate crushes the guard and becomes the bridge. Bump drops into
      // the patrol tunnel and climbs out. Wait one step before Tug follows.
      name: 'Drones',
      newKey: 'wait',
      par: 10,
      solution: 'RRRRRRWRRR',
      map: [
        '............',
        '.2.1B.....OO',
        '.####G##..##',
        '.#####P..###',
        '^###########',
      ],
    },
    {
      // Drop the crate on the guard, Tug pulls it out of the corner, the
      // tall wall holds Bump for one step, Bump drops in behind the crate,
      // then Bump pushes Tug across the molten metal on top of it.
      name: 'Final Test',
      newKey: null,
      par: 10,
      solution: 'LrRLLRRRRR',
      map: [
        '........',
        '....#...',
        '..B1#...',
        '#.######',
        '#.......',
        '#G.2..OO',
        '#####^##',
      ],
    },
  ];

  if (typeof module === 'object' && module.exports) module.exports = LEVELS; else root.LEVELS = LEVELS;
})(typeof self !== 'undefined' ? self : this);
