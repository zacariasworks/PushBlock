// Breadth first search over the real rules. Used by the level tests to prove
// that a room is solvable, that its par is the shortest solution, and that
// a room cannot be solved without the rule it teaches.
const { parseRoom, step, inputFromChar } = require('../rules.js');

const stateKey = s => JSON.stringify([s.robots, s.crates, s.drones, s.cells]);

function solve(map, opts) {
  const { pull, wait, forbid = [], maxSteps = 40 } = opts;
  const keys = 'RL' + (pull ? 'rl' : '') + (wait ? 'W' : '');
  const start = parseRoom(map);
  const seen = new Set([stateKey(start)]);
  let frontier = [{ state: start, path: '' }];

  for (let depth = 1; depth <= maxSteps && frontier.length > 0; depth++) {
    const next = [];
    for (const node of frontier) {
      for (const ch of keys) {
        const r = step(node.state, inputFromChar(ch));
        if (!r.moved || r.state.status === 'lost') continue;
        if (r.events.some(e => forbid.includes(e.type))) continue;
        const path = node.path + ch;
        if (r.state.status === 'won') return { steps: depth, path };
        const key = stateKey(r.state);
        if (seen.has(key)) continue;
        seen.add(key);
        next.push({ state: r.state, path });
      }
    }
    frontier = next;
  }
  return null;
}

module.exports = { solve };
