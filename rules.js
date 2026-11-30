(function (root) {
  'use strict';

  const WHO = ['bump', 'tug'];

  // Map rows are top first. State coordinates: x from the left, y from the bottom.
  function parseRoom(map) {
    const h = map.length;
    const w = h > 0 ? map[0].length : 0;
    if (h === 0 || w === 0) throw new Error('Room is empty');
    if (map.some(row => row.length !== w)) throw new Error('Room rows differ in length');

    const cells = new Array(w * h).fill('.');
    const exits = [];
    const crates = [];
    const drones = [];
    const robots = {};
    let bumps = 0, tugs = 0;

    for (let row = 0; row < h; row++) {
      const y = h - 1 - row;
      for (let x = 0; x < w; x++) {
        const ch = map[row][x];
        if (ch === '#' || ch === '^') cells[y * w + x] = ch;
        else if (ch === 'B') crates.push({ id: crates.length, x, y });
        else if (ch === '1') { bumps++; robots.bump = { x, y, alive: true }; }
        else if (ch === '2') { tugs++; robots.tug = { x, y, alive: true }; }
        else if (ch === 'O') exits.push({ x, y });
        else if (ch === 'G') drones.push({ id: drones.length, kind: 'guard', x, y, dir: 1, alive: true });
        else if (ch === 'P') drones.push({ id: drones.length, kind: 'patrol', x, y, dir: -1, alive: true });
        else if (ch !== '.') throw new Error('Unknown map symbol: ' + ch);
      }
    }
    if (bumps !== 1 || tugs !== 1) throw new Error('Room needs exactly one 1 and one 2');
    if (exits.length !== 2) throw new Error('Room needs exactly two exits');

    return { w, h, cells, exits, robots, crates, drones, status: 'playing' };
  }

  function inputFromChar(ch) {
    switch (ch) {
      case 'R': return { dir: 1, pull: false };
      case 'L': return { dir: -1, pull: false };
      case 'r': return { dir: 1, pull: true };
      case 'l': return { dir: -1, pull: true };
      case 'W': return { dir: 0, pull: false };
      default: throw new Error('Unknown input: ' + ch);
    }
  }

  const inBounds = (s, x, y) => x >= 0 && y >= 0 && x < s.w && y < s.h;
  const cellAt = (s, x, y) => s.cells[y * s.w + x];
  const crateAt = (s, x, y) => s.crates.find(c => c.x === x && c.y === y);
  const robotAt = (s, x, y) =>
    WHO.some(w => s.robots[w].alive && s.robots[w].x === x && s.robots[w].y === y);
  const droneAt = (s, x, y) => s.drones.some(d => d.alive && d.x === x && d.y === y);

  // Free for a robot to enter: in bounds, open terrain, no crate, no robot.
  function robotCanEnter(s, x, y) {
    return inBounds(s, x, y) && (cellAt(s, x, y) === '.' || cellAt(s, x, y) === '^') &&
      !crateAt(s, x, y) && !robotAt(s, x, y);
  }

  // A robot may never walk onto its partner's head, it can only fall there.
  const onPartnerHead = (s, who, x, y) => {
    const p = s.robots[who === 'bump' ? 'tug' : 'bump'];
    return p.alive && p.x === x && p.y === y - 1;
  };

  // Free for a crate or a climbing robot: also no alive drone.
  function isEmpty(s, x, y) {
    return robotCanEnter(s, x, y) && !droneAt(s, x, y);
  }

  const robotObj = (s, who) => ({ kind: 'robot', id: who, o: s.robots[who] });
  const crateObj = c => ({ kind: 'crate', id: c.id, o: c });

  // Puts an object in a cell and applies what that cell does to it.
  // Used for walking, climbing, pushing, pulling and falling alike.
  function enterCell(s, obj, x, y, events) {
    const o = obj.o;
    o.x = x; o.y = y;
    const at = { x, y };
    if (y < 0) {
      if (obj.kind === 'robot') { o.alive = false; events.push({ type: 'destroyed', who: obj.id, at, cause: 'void' }); }
      else s.crates.splice(s.crates.indexOf(o), 1);
      return;
    }
    if (cellAt(s, x, y) === '^') {
      if (obj.kind === 'robot') {
        o.alive = false;
        events.push({ type: 'destroyed', who: obj.id, at, cause: 'metal' });
      } else {
        s.cells[y * s.w + x] = '=';
        s.crates.splice(s.crates.indexOf(o), 1);
        events.push({ type: 'fill', crate: obj.id, at });
      }
      return;
    }
    const drone = s.drones.find(d => d.alive && d.x === x && d.y === y);
    if (!drone) return;
    drone.alive = false;
    if (obj.kind === 'robot') {
      o.alive = false;
      events.push({ type: 'destroyed', who: obj.id, at, cause: 'drone' });
    } else {
      // The drone dies and the crate stays. The next settle pass decides if it keeps falling.
      events.push({ type: 'crush', drone: drone.id, crate: obj.id, at });
    }
  }

  function tryClimb(s, who, input, events) {
    const r = s.robots[who];
    const tx = r.x + input.dir;
    if (isEmpty(s, tx, r.y + 1) && isEmpty(s, r.x, r.y + 1)) {
      const from = { x: r.x, y: r.y };
      r.x = tx; r.y = r.y + 1;
      events.push({ type: 'climb', who, from, to: { x: r.x, y: r.y } });
      enterCell(s, robotObj(s, who), r.x, r.y, events);
      return true;
    }
    return false;
  }

  function moveRobot(s, who, input, events) {
    const r = s.robots[who];
    const tx = r.x + input.dir, ty = r.y;
    const from = { x: r.x, y: r.y };

    if (!inBounds(s, tx, ty)) { events.push({ type: 'blocked', who }); return; }

    const crate = crateAt(s, tx, ty);
    if (crate) {
      if (who === 'bump' && isEmpty(s, tx + input.dir, ty) && !onPartnerHead(s, who, tx, ty)) {
        const cFrom = { x: crate.x, y: crate.y };
        crate.x += input.dir;
        events.push({ type: 'push', crate: crate.id, from: cFrom, to: { x: crate.x, y: crate.y } });
        r.x = tx;
        events.push({ type: 'move', who, from, to: { x: r.x, y: r.y } });
        enterCell(s, crateObj(crate), crate.x, crate.y, events);
        enterCell(s, robotObj(s, who), r.x, r.y, events);
        return;
      }
      if (!tryClimb(s, who, input, events)) events.push({ type: 'blocked', who });
      return;
    }

    if (robotCanEnter(s, tx, ty)) {
      if (onPartnerHead(s, who, tx, ty)) { events.push({ type: 'blocked', who }); return; }
      r.x = tx;
      events.push({ type: 'move', who, from, to: { x: r.x, y: r.y } });
      if (who === 'tug' && input.pull) {
        const behind = crateAt(s, from.x - input.dir, from.y);
        if (behind) {
          const cFrom = { x: behind.x, y: behind.y };
          behind.x = from.x;
          events.push({ type: 'pull', crate: behind.id, from: cFrom, to: { x: behind.x, y: behind.y } });
          enterCell(s, crateObj(behind), behind.x, behind.y, events);
        }
      }
      enterCell(s, robotObj(s, who), r.x, r.y, events);
      return;
    }

    // Wall or filled metal can be climbed. A robot never can.
    const climbable = inBounds(s, tx, ty) && !robotAt(s, tx, ty) && cellAt(s, tx, ty) !== '.' && cellAt(s, tx, ty) !== '^';
    if (climbable && tryClimb(s, who, input, events)) return;
    events.push({ type: 'blocked', who });
  }

  // Phase 1: both robots act, the one further ahead in the direction of travel first.
  function moveRobots(s, input, events) {
    if (input.dir === 0) return;
    const order = WHO.filter(w => s.robots[w].alive).sort((a, b) => {
      const ra = s.robots[a], rb = s.robots[b];
      const ahead = (rb.x - ra.x) * input.dir;
      return ahead !== 0 ? ahead : ra.y - rb.y;
    });
    for (const who of order) moveRobot(s, who, input, events);
  }

  const hasSupport = (s, x, y) =>
    y > 0 && (cellAt(s, x, y - 1) === '#' || cellAt(s, x, y - 1) === '=' ||
      !!crateAt(s, x, y - 1) || robotAt(s, x, y - 1));

  // Phase 2: everything unsupported drops one cell at a time, lowest first, until nothing moves.
  function settle(s, events) {
    const falls = new Map();
    let moving = true;
    while (moving) {
      moving = false;
      const objs = [
        ...WHO.filter(w => s.robots[w].alive).map(w => robotObj(s, w)),
        ...s.crates.map(crateObj),
      ].sort((a, b) => a.o.y - b.o.y);
      for (const obj of objs) {
        const o = obj.o;
        const gone = obj.kind === 'robot' ? !o.alive : !s.crates.includes(o);
        if (gone || hasSupport(s, o.x, o.y)) continue;
        const key = obj.kind + ':' + obj.id;
        if (!falls.has(key)) falls.set(key, { obj, from: { x: o.x, y: o.y }, fx: [] });
        const rec = falls.get(key);
        enterCell(s, obj, o.x, o.y - 1, rec.fx);
        rec.to = { x: o.x, y: o.y };
        moving = true;
      }
    }
    for (const rec of falls.values()) {
      events.push({ type: 'fall', kind: rec.obj.kind, id: rec.obj.id, from: rec.from, to: rec.to });
      events.push(...rec.fx);
    }
  }

  const patrolSupport = (s, x, y) =>
    y > 0 && (cellAt(s, x, y - 1) === '#' || cellAt(s, x, y - 1) === '=' || !!crateAt(s, x, y - 1));

  function patrolCanEnter(s, d, x) {
    return inBounds(s, x, d.y) && cellAt(s, x, d.y) === '.' && !crateAt(s, x, d.y) &&
      !s.drones.some(o => o !== d && o.alive && o.x === x && o.y === d.y) &&
      patrolSupport(s, x, d.y);
  }

  // Phase 3: each alive patrol walks one tile, or turns around when blocked.
  function moveDrones(s, events) {
    for (const d of s.drones) {
      if (!d.alive || d.kind !== 'patrol') continue;
      let tx = d.x + d.dir;
      if (!patrolCanEnter(s, d, tx)) {
        d.dir = -d.dir;
        tx = d.x + d.dir;
        if (!patrolCanEnter(s, d, tx)) continue;
      }
      const from = { x: d.x, y: d.y };
      d.x = tx;
      events.push({ type: 'droneMove', drone: d.id, from, to: { x: d.x, y: d.y } });
      for (const who of WHO) {
        const r = s.robots[who];
        if (r.alive && r.x === d.x && r.y === d.y) {
          r.alive = false;
          events.push({ type: 'destroyed', who, at: { x: d.x, y: d.y }, cause: 'drone' });
        }
      }
    }
  }

  // Phase 4: any dead robot loses the room, both robots on the two exits win it.
  function checkStatus(s, events) {
    if (WHO.some(w => !s.robots[w].alive)) { s.status = 'lost'; return; }
    const onExit = s.exits.every(e => WHO.some(w => s.robots[w].x === e.x && s.robots[w].y === e.y));
    if (onExit) { s.status = 'won'; events.push({ type: 'win' }); }
  }

  function step(state, input) {
    const next = structuredClone(state);
    const events = [];
    moveRobots(next, input, events);
    settle(next, events);
    moveDrones(next, events);
    checkStatus(next, events);
    const moved = JSON.stringify(next) !== JSON.stringify(state);
    return { state: next, events, moved };
  }

  const API = { parseRoom, step, inputFromChar, moveRobots, settle, moveDrones, checkStatus };
  if (typeof module === 'object' && module.exports) module.exports = API; else root.TwinRules = API;
})(typeof self !== 'undefined' ? self : this);
