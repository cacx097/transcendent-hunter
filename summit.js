// The optional observatory stores three choices on this hunter. The engine (engine.js PATHR) turns each choice into a small lasting bonus.
(function (root) {
  'use strict';
  var floors = Object.freeze([81, 91, 99]);
  var outward = Object.freeze([1, 0, 2]);
  var inward = Object.freeze([0, 2, 1]);
  function status(s, demo) {
    if (demo || !s || !s.run) return null;
    var reached = Math.max(Number.isFinite(s.best) ? s.best + 1 : 0, Number.isFinite(s.run.floor) ? s.run.floor : 0);
    if (reached < floors[0]) return null;
    var path = Object.prototype.hasOwnProperty.call(s, 'beacon') && typeof s.beacon === 'string' &&
      s.beacon.length <= floors.length && !/[^01]/.test(s.beacon) ? s.beacon : '';
    var floor = floors[path.length] || 0;
    return { path: path, stage: path.length, floor: floor, ready: !!floor && floor <= reached };
  }
  function order(path, lens) {
    return ((path.charAt(0) === '1') !== (lens === 1)) ? outward : inward;
  }
  function choose(s, demo, stage, pick, entered) {
    var v = status(s, demo);
    if (!v || !v.ready || v.stage !== stage || (pick !== 0 && pick !== 1)) return false;
    if (stage === 1 && (!Array.isArray(entered) || entered.length !== 3 || !order(v.path, pick).every(function (n, i) { return entered[i] === n; }))) return false;
    s.beacon = v.path + pick;
    return true;
  }
  function keepsake(exp) {
    if (!exp || exp.stage !== 7) return 'empty';
    return (exp.path.charAt(5) === '1' ? 'tag' : 'glove') + (exp.path.charAt(6) === '1' ? 'Left' : '');
  }
  root.HunterSummit = { floors: floors, status: status, order: order, choose: choose, keepsake: keepsake };
})(typeof window === 'undefined' ? globalThis : window);
