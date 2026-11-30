(function (root) {
  const Rules = (typeof require === 'function' && typeof module === 'object' && module.exports)
    ? require('./rules.js')
    : root.TwinRules;

  function createSession(map) {
    const initial = Rules.parseRoom(map);
    const initialJson = JSON.stringify(initial);
    let current = initial;
    let steps = 0;
    let history = [];
    const stats = { undos: 0, restarts: 0, deaths: 0 };

    function apply(input) {
      if (current.status !== 'playing') return { state: current, events: [], counted: false };
      const result = Rules.step(current, input);
      if (!result.moved) return { state: current, events: result.events, counted: false };
      history.push({ state: current, steps });
      current = result.state;
      steps += 1;
      if (current.status === 'lost') stats.deaths += 1;
      return { state: current, events: result.events, counted: true };
    }

    function undo() {
      if (history.length === 0) return false;
      const entry = history.pop();
      current = entry.state;
      steps = entry.steps;
      stats.undos += 1;
      return true;
    }

    function restart() {
      if (current.status === 'lost') {
        current = Rules.parseRoom(map);
        steps = 0;
        return;
      }
      if (JSON.stringify(current) === initialJson) return;
      history.push({ state: current, steps });
      current = Rules.parseRoom(map);
      steps = 0;
      stats.restarts += 1;
    }

    return {
      state: () => current,
      steps: () => steps,
      stats: () => ({ undos: stats.undos, restarts: stats.restarts, deaths: stats.deaths }),
      apply,
      undo,
      restart,
    };
  }

  function unlockedKeys(levels, index) {
    const keys = { pull: false, wait: false };
    for (let i = 0; i <= index && i < levels.length; i++) {
      const k = levels[i].newKey;
      if (k === 'pull' || k === 'wait') keys[k] = true;
    }
    return keys;
  }

  const API = { createSession, unlockedKeys };
  if (typeof module === 'object' && module.exports) module.exports = API; else root.TwinSession = API;
})(typeof self !== 'undefined' ? self : this);
