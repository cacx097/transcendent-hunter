// v14 변환점의 먹빛 장면 (설계: docs/design/v14-milestone-drama-comic-choices.md)
// 창 전체를 덮는 제 덮개(#saga)에 만화 한 쪽을 그린다. 탑은 멈추지 않는다: modal() 을 부르지 않고 paused, vis, sos 를 건드리지 않는다.
// 엔진의 난수와 update 를 부르지 않는다. 선택 판의 카드는 지금 있는 data-act 를 그대로 달고, 누르면 ui.js 의 act() 로 넘긴다.
(function () {
  'use strict';
  var PW = 1280, PH = 720, GUARD = 0.6, AWAY = 60, ADV = 0.35, MAXP = 60;
  var ART = 'assets/v13/saga-';
  // 눈 띠: 계열마다 컷인 그림에서 눈이 있는 자리 (그림의 가로, 세로 비율)
  var EYE = [[0.73, 0.27], [0.71, 0.41], [0.59, 0.37], [0.67, 0.28]];
  // 분할: 컷마다 네 점 (1280 x 720 의 좌표)
  var LAY = {
    L1: [[0, 0, 1280, 0, 1280, 720, 0, 720]],
    L2: [[0, 0, 1280, 0, 1280, 318, 0, 392], [0, 404, 1280, 330, 1280, 720, 0, 720]],
    L3: [[0, 0, 1280, 0, 1280, 250, 0, 300], [0, 312, 706, 286, 646, 720, 0, 720], [718, 285, 1280, 262, 1280, 720, 658, 720]]
  };
  // 그림의 자리: w 그림의 폭, f 그림 안의 초점, p 그 초점이 놓일 쪽의 자리, r 초점 상자의 반지름 (풍선이 가리면 안 되는 곳)
  var AT = {
    towerTop: { im: 'tower', w: 1280, f: [0.8, 0.86], p: [1024, 284], r: [60, 66] },
    tower: { im: 'tower', w: 1300, f: [0.8, 0.86], p: [1036, 622], r: [60, 74] },
    rewind: { im: 'rewind', w: 1472, f: [0.67, 0.43], p: [870, 530], r: [70, 70] },
    axe: { im: 'executioner', w: 1400, f: [0.69, 0.22], p: [950, 150], r: [120, 100] },
    gate: { im: 'gate', w: 1300, f: [0.55, 0.88], p: [712, 640], r: [60, 60] },
    master: { im: 'master', w: 1400, f: [0.3, 0.4], p: [420, 130], r: [150, 100] },
    summit: { im: 'summit', w: 900, f: [0.54, 0.63], p: [386, 565], r: [44, 60] },
    fork: { im: 'fork', w: 900, f: [0.5, 0.56], p: [965, 500], r: [150, 60] },
    badge: { im: 'badge', w: 1320, f: [0.34, 0.6], p: [430, 432], r: [90, 100] },
    eyeTop: { eye: 1, w: 1900, p: [900, 185], r: [120, 96] },
    eyeLow: { eye: 1, w: 1900, p: [900, 500], r: [120, 110] },
    eyeAll: { eye: 1, w: 1900, p: [880, 330], r: [140, 130] },
    self: { eye: 1, w: 1300, p: [0, 0], r: [96, 90], fit: 1 }
  };

  // 글과 장면 표. T 는 만들 때 받는다 (지문만. 음성이 있는 대사는 voice.js 의 글을 그대로 쓴다)
  function table(T) {
    return {
      op: { name: T('탑의 입구'), when: T('새 헌터로 처음 탑에 들어선다'), lay: 'L1', pans: [{ at: 'tower', hold: 2.5, says: [{ who: 'narr', s: T('끝이 보이지 않는다. 그래도, 1층부터.'), x: 70, y: 548, w: 440 }] }] },
      g1: { name: T('계급장'), when: T('10층 관리자를 넘고 전직을 고른다'), lay: 'L2', hit: 1, fx: 'gold', pans: [
        { at: 'towerTop', hold: 2.8, says: [{ v: 'saga_g1_sora', x: 70, y: 92, w: 470 }] },
        { at: 'eyeLow', hold: 2.4, says: [{ v: 'saga_g1_hero', x: 120, y: 500, w: 420 }] }],
        ans: { at: 'badge', side: 'r', hold: 1.8, says: [{ who: 'narr', s: T('새 계급장 뒷면에, 내 이름이 닳아 있다.') }] } },
      g2: { name: T('되감기'), when: T('12층을 넘고 처음 회귀한다'), lay: 'L2', fx: 'vio', pans: [
        { at: 'eyeTop', wash: 1, hold: 2.4, says: [{ v: 'saga_g2_sora', x: 80, y: 120, w: 440 }] },
        { at: 'rewind', up: 1, snd: 'back', hold: 2.8, says: [{ v: 'saga_g2_hero', x: 90, y: 500, w: 420 }] }],
        ans: { at: 'badge', side: 'r', wash: 1, hold: 1.8, says: [{ who: 'narr', s: T('다시 1층. 계급장 뒷면의 이름은 그대로다.') }] } },
      g3: { name: T('말리는 도끼'), when: T('30층 관리자를 넘고 2차 전직을 고른다'), lay: 'L2', hit: 0, shake: 4, fx: 'lava', pans: [
        { at: 'axe', hold: 2.8, says: [{ v: 'saga_g3_kang', x: 90, y: 110, w: 440 }] },
        { at: 'eyeLow', hold: 2.2, says: [{ v: 'saga_g3_hero', x: 150, y: 510, w: 420 }] }],
        ans: { at: 'self', side: 'l', hold: 1.8, says: [{ v: 'saga_g3_sora' }] } },
      g4: { name: T('세 갈래'), when: T('40층 관리자를 넘고 2차 각성을 고른다'), lay: 'L1', hit: 0, fx: 'cls', pans: [
        { at: 'self', hold: 3.0, says: [{ v: 'saga_g4_sora', x: 70, y: 96, w: 440 }, { who: 'narr', s: T('세 번째 등이 꺼지기 전에, 내가 먼저 손을 뻗었다.'), x: 70, y: 560, w: 440, lamp: 1 }] }],
        ans: { at: 'self', side: 'l', hold: 1.6, says: [] } },
      p1: { name: T('천공의 문'), when: T('60층 관리자를 넘는다'), lay: 'L1', fx: 'gold', pans: [
        { at: 'gate', hold: 4.5, says: [{ v: 'saga_p1_sora', x: 64, y: 60, w: 460 }, { who: 'narr', s: T('[충분합니다. 이제 문 너머로 오르십시오.]'), x: 850, y: 84, w: 380, late: 1.6 }] }] },
      c1: seal(T, 1, 70), c2: seal(T, 2, 80), c3: seal(T, 3, 90),
      g5: { name: T('탑의 주인'), when: T('정상({0}층)에 선다').replace('{0}', 100), lay: 'L3', hit: 0, shake: 6, flash: 1, fx: 'star', pans: [
        { at: 'master', hold: 3.2, says: [{ v: 'saga_g5_kang', x: 760, y: 76, w: 420 }] },
        { at: 'summit', hold: 3.0, snd: 'top', says: [{ who: 'narr', s: T('3층에서 본 그 힘. 이제 내 손에 있다.'), x: 40, y: 334, w: 400 }] },
        { at: 'fork', hold: 2.8, says: [{ v: 'saga_g5_sora', x: 760, y: 574, w: 460 }] }] }
    };
  }
  function seal(T, n, f) { return { name: T('정점의 인장 ') + ['', 'I', 'II', 'III'][n], when: T('{0}층 관리자를 넘는다').replace('{0}', f), lay: 'L1', fx: 'gold', pans: [{ at: 'self', hold: 2.1, says: [{ v: 'saga_c' + n + '_sora', x: 70, y: 540, w: 460 }] }] }; }
  var ORDER = ['op', 'g1', 'g2', 'g3', 'g4', 'p1', 'c1', 'c2', 'c3', 'g5'];
  var FXC = { gold: ['#d3a84e', '#f6e2a0'], vio: ['#b7a2e9', '#ddd0ff'], lava: ['#ff7a1a', '#ffd08a'], star: ['#cbe4ff', '#ffffff', '#f6e2a0'] };

  // 계정에 적는 것: { v, seen: 본 횟수, cls: 계열별로 본 것, pend: 배지에서 기다리는 지난 장면 (많아야 셋), nw: 화첩의 새 장면, pick: 그때 고른 것, hold: 첫 회귀에서 버티기로 한 헌터, ar: 알아서 회귀를 잠깐 멈춰 둔 표시 }
  function obj(x) { return x && typeof x === 'object' && !Array.isArray(x) ? x : {}; }
  function norm(acct) {
    var s = acct.saga; if (!s || typeof s !== 'object' || Array.isArray(s)) s = acct.saga = {};
    s.v = 1; s.seen = obj(s.seen); s.cls = obj(s.cls); s.nw = obj(s.nw); s.pick = obj(s.pick);
    s.pend = Array.isArray(s.pend) ? s.pend.filter(function (q) { return q && ORDER.indexOf(q.id) >= 0; }).slice(-3) : [];
    return s;
  }
  // 어느 판을 트는가: full 전체, short 계열 눈 띠 하나, board 선택 판만
  function mode(st, id, cls, set) { return set === 1 ? 'board' : !st.seen[id] ? 'full' : !st.cls[id + ':' + cls] ? 'short' : 'board'; }
  function addPend(st, id, cls, no) {
    var o; if (st.pend.some(function (q) { return q.id === id; })) return;
    st.pend.push({ id: id, cls: cls, no: no }); while (st.pend.length > 3) { o = st.pend.shift(); st.nw[o.id] = 1; }
  }

  function create(env) {
    var T = env.T, DEF = table(T), root = env.root, page = root.querySelector('.saga-page'), pansEl = root.querySelector('.saga-pans'), saysEl = root.querySelector('.saga-says'), board = root.querySelector('.saga-board'), cards = root.querySelector('.saga-cards'), note = root.querySelector('.saga-note'), title = root.querySelector('#sagaT'),
      ans = root.querySelector('.saga-ans'), stamp = root.querySelector('.saga-stamp'), fxc = root.querySelector('.saga-fx'), dots = root.querySelector('.saga-dots'), skip = root.querySelector('.saga-skip'), lines = root.querySelector('.saga-lines');
    var cur = null, clk = 0, IM = {}, pt = [], solo = false, down = null, bdKey = '', bkFoc = null, fxT = 0, g = null, voiceOn = '', stage = null;

    function st() { return norm(env.acct()); }
    function low() { return env.low(); }
    // ---- 그림 ----
    function src(at, cls) { return at.eye && cls >= 4 ? ART + (cls === 4 ? 'tower' : 'gate') + '.webp' : at.eye ? 'assets/v13/cutin-' + env.E.CLASSES[cls] + '.webp' : ART + at.im + '.webp'; }
    function img(u) { var q = IM[u]; if (!q) { q = IM[u] = new Image(); q.onload = function () { q.ok = 1; if (q.decode) q.decode().catch(function () { /* 그림을 미리 풀지 못해도 그대로 그린다 */ }); }; q.onerror = function () { q.bad = 1; }; q.src = u; } return q; }
    function pics(id, cls) { var d = DEF[id], L = d.pans.map(function (p) { return src(AT[p.at], cls); }); if (d.ans) L.push(src(AT[d.ans.at], cls)); return L; }
    function warm(id, cls) { return pics(id, cls).map(img); }
    function ready(L) { return L.every(function (q) { return q.ok; }); }
    function broken(L) { return L.some(function (q) { return q.bad; }); }

    // ---- 쪽 짓기 ----
    function fitPage() {
      var w = window.innerWidth, h = window.innerHeight, s = Math.min(w / PW, h / PH); solo = w < 1088 || h < 612;
      root.classList.toggle('solo', solo); root.classList.toggle('tall', !solo && h - PH * s >= 72);
      page.style.transform = solo ? '' : 'translate(' + (w - PW * s) / 2 + 'px,' + (h - PH * s) / 2 + 'px) scale(' + s + ')';
      if (cur && cur.phase === 'ans') fitStamp();
    }
    function place(at, cls, box) {   // 그림의 네모: 초점을 제자리에 놓되 컷을 다 덮는다
      var w = at.w, h = w * 9 / 16, f = at.eye ? EYE[cls] || [0.55, 0.45] : at.f, x, y, L = box[0], R = box[2], U = box[1], D = box[3];
      if (at.fit) { x = (PW - w) / 2; y = (PH - h) / 2; } else { x = at.p[0] - f[0] * w; y = at.p[1] - f[1] * h; }
      x = Math.min(L, Math.max(R - w, x)); y = Math.min(U, Math.max(D - h, y));
      return { x: x, y: y, w: w, h: h, fx: x + f[0] * w, fy: y + f[1] * h, f: f };
    }
    function bbox(c) { var X = [c[0], c[2], c[4], c[6]], Y = [c[1], c[3], c[5], c[7]]; return [Math.min.apply(0, X), Math.min.apply(0, Y), Math.max.apply(0, X), Math.max.apply(0, Y)]; }
    function panEl(p, i, clip, cls) {
      var at = AT[p.at], q = place(at, cls, bbox(clip)), el = document.createElement('figure'), im = document.createElement('i'), fo = document.createElement('i');
      el.className = 'saga-pan' + (p.wash ? ' wash' : '') + (p.up ? ' up' : ''); el.setAttribute('data-p', i + 1);
      el.style.setProperty('--cp', 'polygon(' + [0, 2, 4, 6].map(function (k) { return clip[k] + 'px ' + clip[k + 1] + 'px'; }).join(',') + ')');
      im.className = 'saga-img'; im.style.cssText = 'left:' + q.x + 'px;top:' + q.y + 'px;width:' + q.w + 'px;height:' + q.h + 'px;background-image:url("' + src(at, cls) + '");--fx:' + q.f[0] * 100 + '%;--fy:' + q.f[1] * 100 + '%;--hold:' + (p.hold + 1.5) + 's';
      fo.className = 'saga-foc'; fo.style.cssText = 'left:' + (q.fx - at.r[0]) + 'px;top:' + (q.fy - at.r[1]) + 'px;width:' + at.r[0] * 2 + 'px;height:' + at.r[1] * 2 + 'px';
      el.appendChild(im); el.appendChild(fo); return el;
    }
    function lineOf(s) { var L = s.v && window.VOICE && window.VOICE.lines[s.v]; return L ? L.t[env.LANG] || L.t.ko : s.s || ''; }
    function whoOf(s) { var L = s.v && window.VOICE && window.VOICE.lines[s.v]; return s.who || (L ? L.who === 'sora' ? 'radio' : L.who === 'kang' ? 'dark' : 'hero' : 'narr'); }
    function sayEl(s, k) {
      var p = document.createElement('p'), w = whoOf(s); p.className = 'saga-say'; p.setAttribute('data-who', w); p.setAttribute('data-n', k); if (env.LANG !== 'ko' || s.v) p.setAttribute('data-keep', '');
      if (s.x != null) p.style.cssText = 'left:' + s.x + 'px;top:' + s.y + 'px;max-width:' + s.w + 'px';
      if (w === 'radio') { var i = document.createElement('i'); i.className = 'saga-wave'; i.innerHTML = '<u></u><u></u><u></u>'; p.appendChild(i); }
      p.appendChild(document.createTextNode(lineOf(s))); return p;
    }
    // 두 줄로 접힌 풍선은 글의 폭만큼만 (영어에서 오른쪽이 비지 않게)
    function snug(p) {
      if (solo && p.parentNode === saysEl) return; var tn = p.lastChild, t = tn.data, m, best = -1, h = p.offsetHeight, g2 = document.createRange(), k = p.getBoundingClientRect().width / (p.offsetWidth || 1) || 1, L, a, b, c = getComputedStyle(p); g2.selectNodeContents(tn); L = g2.getClientRects(); if (L.length < 2) return;
      var re = /[.!?…] /g; while ((m = re.exec(t))) if (best < 0 || Math.abs(m.index - t.length / 2) < Math.abs(best - t.length / 2)) best = m.index + 1;   // 두 문장이면 문장 사이에서 줄을 나눈다 (그래도 두 줄일 때만)
      if (best > 0) { p.style.whiteSpace = 'pre-line'; tn.data = t.slice(0, best) + '\n' + t.slice(best + 1); if (p.offsetHeight > h + 2) { tn.data = t; p.style.whiteSpace = ''; } g2.selectNodeContents(tn); L = g2.getClientRects(); }
      a = Math.min.apply(0, Array.prototype.map.call(L, function (q) { return q.left; })); b = Math.max.apply(0, Array.prototype.map.call(L, function (q) { return q.right; })); p.style.width = Math.ceil((b - a) / k) + 2 + (c.boxSizing === 'border-box' ? parseFloat(c.paddingLeft) + parseFloat(c.paddingRight) + parseFloat(c.borderLeftWidth) + parseFloat(c.borderRightWidth) : 0) + 'px';
    }
    // ---- 소리 ----
    function snd(n, o) { if (!document.hidden) env.sfx(n, o); }
    function quiet() { if (voiceOn) { env.hush(voiceOn); voiceOn = ''; } }
    // 말하는 이가 헌터인데 암영계(여성)면 글만 보인다: 헌터의 대사는 남성 목소리로만 녹음했다
    function talk(id, cls) {
      var L = window.VOICE && window.VOICE.lines[id]; if (!L || L.who === 'hero' && cls === 2 && /^saga_/.test(id)) return 0;
      quiet(); if (document.hidden || !env.voice(id)) return 0; voiceOn = id; return L.d;
    }

    // ---- 열기 ----
    // o: { auto: 저절로, replay: 화첩과 배지에서 다시 보기 (선택 판 없이), then: 끝나면 부를 것, cls: 그때의 계열 }
    function open(id, o) {
      var d = DEF[id], s = st(), cls, L; o = o || {}; if (!d || cur || stage || !env.can()) return false;
      if (o.auto && !env.may()) return false;
      cls = o.cls != null ? o.cls : env.cls(); if (env.FXS.saga === 2 && !o.replay) { if (id !== 'op' && !s.seen[id]) s.nw[id] = 1; return false; }
      L = warm(id, cls); if (broken(L)) return false;   // 그림을 읽지 못하면 지금의 창으로 돌아간다
      cur = { id: id, d: d, cls: cls, o: o, m: o.replay ? 'full' : mode(s, id, cls, env.FXS.saga), t: 0, k: -1, phase: 'load', L: L, idle: 0 };
      if (id === 'op' || id === 'g5' || !hasBoard(id)) { if (cur.m !== 'full' && !o.replay && env.FXS.saga === 1) { cur = null; return false; } cur.m = 'full'; }
      if (id === 'g2' && !o.replay) env.pauseAuto(true);
      show(); if (ready(L)) start(); return true;
    }
    function hasBoard(id) { return id === 'g1' || id === 'g2' || id === 'g3' || id === 'g4'; }
    function show() {
      var ae = document.activeElement; bkFoc = ae && ae !== document.body ? ae : null; if (bkFoc && bkFoc.blur) bkFoc.blur();
      clk = 0; pt = []; down = null; bdKey = ''; pansEl.innerHTML = saysEl.innerHTML = lines.innerHTML = dots.innerHTML = ''; board.hidden = ans.hidden = true; page.classList.remove('hit', 'dim', 'flash'); root.classList.remove('out', 'brd');
      root.classList.toggle('low', low()); root.setAttribute('data-id', cur.id); root.hidden = false; env.inert(true); skip.hidden = false; skipText(T('건너뛰기')); env.duck(true); fitPage();
      try { root.focus({ preventScroll: true }); } catch (e) { /* 넘어간다 */ }
    }
    function skipText(s) { skip.innerHTML = ''; skip.appendChild(document.createTextNode(s)); var k = document.createElement('small'); k.textContent = 'Esc'; k.setAttribute('data-keep', ''); skip.appendChild(k); }
    function start() {
      var d = cur.d, m = cur.m, L = d.pans, lay = LAY[d.lay];
      if (m === 'short') { L = hasBoard(cur.id) && cur.id !== 'g4' ? [{ at: 'eyeAll', hold: 2.0, says: [mv(heroSay(d), 90, 470, 440)] }] : [d.pans[0]]; lay = LAY.L1; }
      if (m === 'board') { L = [{ at: cur.id === 'g4' ? 'self' : 'eyeAll', hold: 0, says: [] }]; lay = LAY.L1; }
      cur.pans = L; cur.lay = lay; page.setAttribute('data-lay', m === 'full' ? d.lay : 'L1');
      dots.innerHTML = m === 'board' || L.length < 2 ? '' : L.map(function () { return '<i></i>'; }).join('');
      if (m === 'board') { cur.k = 0; pansEl.appendChild(panEl(L[0], 0, lay[0], cur.cls)); pansEl.lastChild.classList.add('on'); toBoard(); return; }
      snd('boss', { rate: 0.7, gain: 0.5 }); pan(0);
    }
    function heroSay(d) { var q = null; d.pans.forEach(function (p) { p.says.forEach(function (s) { if (/_hero$/.test(s.v || '')) q = s; }); }); return q; }
    function mv(s, x, y, w) { return { v: s.v, s: s.s, x: x, y: y, w: w }; }
    function pan(i) {
      var p = cur.pans[i], el; cur.phase = 'pan'; cur.k = i; cur.t = 0; cur.said = 0; cur.hold = p.hold;
      el = panEl(p, i, cur.lay[i], cur.cls); pansEl.appendChild(el); void el.offsetWidth;
      cur.hit = cur.m === 'full' && cur.d.hit === i; el.classList.add('on'); if (cur.hit) el.classList.add('stamp'); if (solo) Array.prototype.forEach.call(pansEl.children, function (x) { x.classList.toggle('old', x !== el); }); if (solo) saysEl.innerHTML = '';
      lines.innerHTML += '<polygon points="' + cur.lay[i].join(' ') + '"/>';
      Array.prototype.forEach.call(dots.children, function (x, k) { x.className = k <= i ? 'on' : ''; });
      if (cur.hit) { snd('seal', { rate: 0.85, gain: 0.6 }); if (!low()) { page.style.setProperty('--shk', (cur.d.shake || 3) + 'px'); page.classList.remove('hit'); void page.offsetWidth; page.classList.add('hit'); if (cur.d.flash) flash(); } }
      else snd('gaze', { rate: 1.5, gain: 0.35 });
      if (p.snd === 'back') { snd('regress'); snd('visDrain'); } else if (p.snd === 'top') snd('top');
      spray(cur.hit ? 20 : 12, cur.lay[i]);
    }
    function flash() { if (low()) return; page.classList.remove('flash'); void page.offsetWidth; page.classList.add('flash'); }
    function says(p) {   // 풍선: 그림이 자리를 잡은 뒤 (0.18초). 늦게 뜨는 줄은 제 때에
      p.says.forEach(function (s, k) {
        if (cur.said & 1 << k || cur.t < (s.late || 0.18) || s.lamp && !cur.o.replay && !env.lamp()) return; cur.said |= 1 << k; snug(saysEl.appendChild(sayEl(s, k)));
        var d = s.v ? talk(s.v, cur.cls) : 0; if (d) cur.hold = Math.max(cur.hold, cur.t + d + 0.12);   // 목소리가 잘리지 않게 그만큼 머문다
      });
    }
    function next() { if (cur.k + 1 < cur.pans.length) pan(cur.k + 1); else endPans(); }
    function mark(id, cls) { var s = st(); s.seen[id] = (s.seen[id] || 0) + 1; s.cls[id + ':' + cls] = 1; delete s.nw[id]; s.pend = s.pend.filter(function (q) { return q.id !== id; }); env.save(); }
    function endPans() {
      quiet(); mark(cur.id, cur.cls);
      if (cur.o.replay) { if (cur.d.ans) { var pk = st().pick[cur.id]; showAns(stampOf(cur.id, pk && pk[0])); } else close(); return; }
      if (hasBoard(cur.id) && env.due(cur.id)) toBoard(); else close();
    }

    // ---- 선택 판 ----
    function toBoard(msg) {
      quiet(); cur.phase = 'board'; cur.t = 0; saysEl.innerHTML = ''; page.classList.add('dim'); root.classList.add('brd'); board.hidden = false; draw(msg); board.classList.remove('up'); void board.offsetWidth; board.classList.add('up');
      skip.hidden = cur.id === 'g2'; skipText(T('나중에 고르기')); dots.innerHTML = ''; snd('gaze'); try { title.focus({ preventScroll: true }); } catch (e) { /* 넘어간다 */ }
    }
    function draw(msg) {
      var b = env.board(cur.id); bdKey = b.key; title.textContent = b.title; board.setAttribute('data-n', b.cards.length); board.setAttribute('data-id', cur.id); cards.innerHTML = '';
      b.cards.forEach(function (c) {
        var el = document.createElement('button'); el.className = 'saga-card' + (c.gold ? ' gold' : ''); el.type = 'button'; el.style.setProperty('--r', c.col); el.setAttribute('data-act', c.act); if (c.v != null) el.setAttribute('data-v', c.v); if (c.go) el.setAttribute('data-go', '1');
        el.innerHTML = '<span class="saga-em">' + c.ico + '</span><i class="saga-kd">' + (c.kind || '') + '</i><b>' + c.name + '</b><span class="saga-tx">' + c.text + '</span>' + (c.sub ? '<span class="saga-sb">' + c.sub + '</span>' : '');
        cards.appendChild(el);
      });
      note.innerHTML = (msg ? '<b class="saga-msg">' + msg + '</b>' : '') + (b.note || ''); fitCards(); cur.bt = clk;
    }
    // 영어의 긴 이름: 카드 폭을 넘으면 그 카드만 한 단계 작게 (26 → 22px), 글이 세 줄을 넘으면 14 → 13px
    function fitCards() {
      if (solo) return;
      Array.prototype.forEach.call(cards.children, function (el) { var b = el.querySelector('b'), t = el.querySelector('.saga-tx'); if (b.scrollWidth > b.clientWidth + 1 || b.offsetHeight > 40) el.classList.add('nm'); if (t.offsetHeight > 21 * 3 + 2) el.classList.add('sm'); });
    }
    function focusCard(n) { var L = cards.children; if (L.length) { cur.fi = (n + L.length) % L.length; L[cur.fi].focus({ preventScroll: true }); } }
    function pick(el) {
      if (!cur || cur.phase !== 'board' || clk - cur.bt < GUARD || cur.done) return false;
      var id = cur.id, act = el.getAttribute('data-act'); env.unlock(); env.click(); cur.pressed = 1; cur.fk = act;
      if (act === 'sagaHold') { hold(); return true; }
      env.act(el); if (cur && cur.id === id && cur.phase === 'board') { if (env.due(id)) toBoard(T('열려 있던 길이 닫혔어요')); else close(); }   // 눌렀는데 정해지지 않았다: 판을 다시 그린다
      return true;
    }
    function hold() {   // 아직 버틴다: 알아서 회귀를 끈다 (지금 있는 단추와 같은 값)
      st().hold = env.no(); env.pauseAuto(false); env.holdAuto(); mark('g2', cur.cls); showAns({ s: T('아직 버틴다'), at: 'self', side: 'l', says: [{ who: 'narr', s: T('알아서 회귀를 꺼 두었어요. 회귀 칸에서 다시 켤 수 있어요.') }], hold: 2.4, soft: 1 });
    }

    // ---- 답 컷 ----
    function stampOf(id, v) {
      var d = DEF[id].ans, q = { at: d.at, side: d.side, wash: d.wash, hold: d.hold, says: d.says.slice(), s: '' };
      if (id === 'g1' || id === 'g3') q.s = v ? env.jobName(v) : DEF[id].name; else if (id === 'g4') q.s = v ? env.skillName(v) : DEF[id].name; else { q.s = T('{0}회차').replace('{0}', env.run()); q.soft = 1; if (!env.job()) q.says = [{ who: 'narr', s: T('다시 1층. 손에는 처음 보는 조각이 쥐여 있다.') }]; }
      return q;
    }
    function showAns(q) {
      var el, d = 0; quiet(); cur.phase = 'ans'; cur.t = 0; cur.hold = q.hold; board.hidden = true; root.classList.remove('brd'); page.classList.remove('dim', 'hit'); pansEl.innerHTML = saysEl.innerHTML = lines.innerHTML = '';
      page.setAttribute('data-lay', 'L1'); el = panEl({ at: q.at, wash: q.wash, hold: q.hold }, 0, LAY.L1[0], cur.cls); pansEl.appendChild(el); void el.offsetWidth; el.classList.add('on', 'stamp'); lines.innerHTML = '<polygon points="' + LAY.L1[0].join(' ') + '"/>';
      ans.className = 'saga-ans ' + (q.side || 'r') + (q.wash ? ' back' : ''); stamp.textContent = q.s; var cap = ans.querySelector('.saga-cap'); cap.innerHTML = ''; q.says.forEach(function (s, k) { cap.appendChild(sayEl(s, k)); if (s.v) d = talk(s.v, cur.cls); });
      if (cur.id === 'g4' && !q.soft && !cur.o.replay) d = Math.max(d, talk(env.ultVoice(), cur.cls)); if (d) cur.hold = Math.max(cur.hold, d + 0.2);
      ans.hidden = false; Array.prototype.forEach.call(cap.children, snug); fitStamp(); skip.hidden = false; skipText(T('닫기')); if (!q.soft) flash(); if (!q.wash) spray(24, LAY.L1[0]); env.save();
    }
    function fitStamp() { var px = 64, w = solo ? Math.min(window.innerWidth - 40, 520) : 520; stamp.style.fontSize = px + 'px'; while (stamp.scrollWidth > w && px > 26) stamp.style.fontSize = (px -= 2) + 'px'; }
    // 사건을 받는다. 답 컷을 냈으면 true (ui.js 는 같은 뜻의 기록 줄을 내지 않는다). k: job 직업, awaken 각성기, regress 회귀
    function answer(k, v) {
      var s = st(), id = k === 'job' ? cur && cur.id === 'g3' ? 'g3' : 'g1' : k === 'awaken' ? 'g4' : 'g2';
      if (cur && cur.id === id && cur.phase !== 'ans' && cur.phase !== 'out' && !cur.o.replay) {
        if (id === 'g2') env.pauseAuto(false); s.pick[id] = [v || '', cur.cls]; if (!s.seen[id] || cur.phase !== 'board') mark(id, cur.cls); showAns(stampOf(id, v)); return true;
      }
      return false;
    }
    // 판 없이 답 컷만 (버티기로 했다가 나중에 회귀 단추를 직접 누른 첫 회귀)
    function only(id, v) { var L, cls = env.cls(); if (cur || stage || !env.can() || env.FXS.saga) return false; L = warm(id, cls); if (!ready(L)) return false; cur = { id: id, d: DEF[id], cls: cls, o: {}, m: 'full', t: 0, k: 0, phase: 'ans', L: L }; show(); showAns(stampOf(id, v)); return true; }

    // ---- 닫기 ----
    function close(fast) {
      if (!cur || cur.phase === 'out') return; var then = cur.o.then, id = cur.id; quiet(); env.duck(false); if (id === 'g2' && !cur.o.replay) env.pauseAuto(false);
      cur.phase = 'out'; cur.t = 0; cur.o = {}; env.inert(false); if (then) { cur.then = 1; then(); } else if (bkFoc && bkFoc.isConnected && !bkFoc.disabled) { try { bkFoc.focus({ preventScroll: true }); } catch (e) { /* 넘어간다 */ } }
      bkFoc = null; if (fast) finish(); else root.classList.add('out');
    }
    function finish() { root.hidden = true; root.classList.remove('out'); pansEl.innerHTML = saysEl.innerHTML = lines.innerHTML = ''; cur = null; pt = []; env.done(); }
    // 접는다: 고를 것은 그대로 남아 있으므로 금빛 배지가 다시 받는다. 보다 만 지난 장면은 배지로 돌아간다
    function fold() {
      if (!cur) { return; } var id = cur.id, s = st(); if (cur.phase === 'out') { finish(); return; }
      if (cur.phase !== 'ans' && (cur.o.back || id === 'g5') && !s.seen[id]) addPend(s, id, cur.cls, env.no()); close(true);
    }
    function doSkip() {
      if (!cur) return; if (cur.phase === 'load') { close(true); return; }
      if (cur.phase === 'pan') endPans(); else if (cur.phase === 'board') { if (cur.id === 'g2') { if (clk - cur.bt >= GUARD) hold(); } else fold(); } else if (cur.phase === 'ans') close();
    }
    function forward(now) { if (!cur || !now && cur.t < ADV && cur.id !== 'op') return; if (cur.phase === 'pan') next(); else if (cur.phase === 'ans') close(); }

    // ---- 시계 ----
    function tick(d) {
      if (stage) stageTick(d);
      if (!cur) return; clk += d; cur.t += d; var p;
      if (cur.phase === 'load') { if (ready(cur.L)) start(); else if (broken(cur.L) || cur.t > 1.2) { var o = cur.o, id = cur.id; cur.o = {}; if (id === 'g2') env.pauseAuto(false); cur.phase = 'pan'; close(true); if (o.then) o.then(); else if (!o.replay) env.fallback(id); } }
      else if (cur.phase === 'pan') { p = cur.pans[cur.k]; says(p); if (cur.t >= cur.hold) next(); }
      else if (cur.phase === 'board') { if (cur.t < 1) fitCards(); /* 제목 글꼴이 늦게 오면 폭이 달라진다 */ p = env.board(cur.id, true); if (!env.due(cur.id)) close(); else if (p !== bdKey) toBoard(T('열려 있던 길이 닫혔어요')); else if (cur.t >= AWAY && env.idle() >= AWAY) fold(); }
      else if (cur.phase === 'ans') { if (cur.t < 0.6) fitStamp(); if (cur.t >= cur.hold) close(); }
      else if (cur.phase === 'out' && cur.t >= (low() ? 0.15 : 0.3)) finish();
      if (cur) parts(d);
    }
    // ---- 입자: 640 x 360, 초당 30장, 많아야 60개 ----
    function spray(n, clip) {
      if (low()) return; var b = bbox(clip), C = FXC[cur.d.fx] || [env.color(cur.cls), '#ffffff'], i, up = cur.d.fx !== 'lava';
      for (i = 0; i < n && pt.length < MAXP; i++) pt.push({ x: (b[0] + Math.random() * (b[2] - b[0])) / 2, y: (b[1] + (0.3 + 0.7 * Math.random()) * (b[3] - b[1])) / 2, vx: (Math.random() - 0.5) * 16, vy: -(up ? 14 : 26) - Math.random() * 26, t: 0, T: 1.2 + Math.random() * 1.6, c: C[i % C.length], r: 1 + Math.random() * 1.6 });
    }
    function parts(d) {
      fxT += d; if (fxT < 1 / 31 && pt.length) return; d = fxT; fxT = 0; if (!g) g = fxc.getContext('2d'); if (!pt.length) { if (g.dirty) { g.clearRect(0, 0, 640, 360); g.dirty = 0; } return; }
      g.clearRect(0, 0, 640, 360); g.dirty = 1; pt = pt.filter(function (q) { q.t += d; q.x += q.vx * d; q.y += q.vy * d; return q.t < q.T; });
      pt.forEach(function (q) { g.globalAlpha = Math.min(1, q.t * 5) * (1 - q.t / q.T); g.fillStyle = q.c; g.fillRect(q.x, q.y, q.r, q.r); }); g.globalAlpha = 1;
    }

    // ---- 전투 화면 안의 한 컷 (천공의 문, 4.5초). 누름을 막지 않는다 ----
    function stageCut(id) {
      var el = env.stage, d = DEF[id], L, cls = env.cls(), p, at, h; if (cur || stage || !el || !env.can() || !env.may() || env.FXS.saga) return false; L = warm(id, cls); if (!ready(L)) return false;
      p = d.pans[0]; at = AT[p.at]; el.innerHTML = '<i class="saga-img"></i><b class="saga-ttl"></b>'; h = el.firstChild; h.style.backgroundImage = 'url("' + src(at, cls) + '")'; h.style.setProperty('--hold', p.hold + 1 + 's'); el.lastChild.textContent = d.name; el.className = 'saga-cut' + (low() ? ' low' : '');
      el.hidden = false; stage = { id: id, p: p, t: 0, said: 0, hold: p.hold, cls: cls }; env.duck(true); snd('boss', { rate: 0.7, gain: 0.5 }); return true;
    }
    function stageTick(d) {
      var q = stage, el = env.stage; q.t += d;
      q.p.says.forEach(function (s, k) { if (q.said & 1 << k || q.t < (s.late || 0.3)) return; q.said |= 1 << k; var e = sayEl({ v: s.v, s: s.s, who: s.who }, k), v; el.appendChild(e); v = s.v ? talk(s.v, q.cls) : 0; if (v) q.hold = Math.max(q.hold, q.t + v + 0.2); });
      if (q.t >= q.hold - 0.3) el.classList.add('out'); if (q.t >= q.hold) { mark(q.id, q.cls); stageOff(); }
    }
    function stageOff() { if (!stage) return; quiet(); stage = null; env.stage.hidden = true; env.stage.innerHTML = ''; env.duck(false); env.done(); }

    // ---- 입력: 덮개가 먼저 받는다 (문서의 잡는 단계). 뒤의 단추와 단축키는 듣지 못한다 ----
    function live() { return !!cur && cur.phase !== 'out'; }
    function card(ev) { var t = ev.target; return t && t.closest ? t.closest('.saga-card') : null; }
    function onSkip(ev) { var t = ev.target; return !!(t && t.closest && t.closest('.saga-skip')); }
    document.addEventListener('pointerdown', function (ev) {
      if (!live()) return; ev.stopPropagation(); if (ev.button) return; env.unlock(); down = { el: card(ev), skip: onSkip(ev), ok: cur.phase === 'board' && clk - cur.bt >= GUARD, id: ev.pointerId, ph: cur.phase };
      if (!down.el && !down.skip && cur.phase !== 'board') forward(false);
    }, true);
    document.addEventListener('pointerup', function (ev) {
      if (!live() || !down || down.id !== ev.pointerId) return; ev.stopPropagation(); var q = down, el; down = null;
      el = document.elementFromPoint(ev.clientX, ev.clientY); el = el && el.closest ? el : null; if (!el) return;
      if (q.skip) { if (el.closest('.saga-skip')) doSkip(); } else if (q.el && q.ok && el.closest('.saga-card') === q.el) pick(q.el);   // 카드 안에서 시작해 카드 안에서 끝난 누름만
    }, true);
    document.addEventListener('pointercancel', function () { down = null; }, true);
    document.addEventListener('click', function (ev) {   // 마우스의 click 은 pointerup 에서 이미 다뤘다. 코드와 보조 기기가 낸 click(detail 0)만 받는다
      if (!live()) return; ev.stopPropagation(); if (ev.detail) return; var c = card(ev); if (c) pick(c); else if (onSkip(ev)) doSkip();
    }, true);
    document.addEventListener('keydown', function (ev) {
      if (!live() || ev.ctrlKey || ev.metaKey || ev.altKey) return; var c = ev.code, L = cards.children, f; if (/^F\d+$/.test(c)) return; ev.stopPropagation();
      if (c === 'Tab') { ev.preventDefault(); if (cur.phase === 'board' && L.length) { f = Array.prototype.indexOf.call(L, document.activeElement); if (!skip.hidden && f === (ev.shiftKey ? 0 : L.length - 1)) skip.focus(); else focusCard(f < 0 ? ev.shiftKey ? L.length - 1 : 0 : f + (ev.shiftKey ? -1 : 1)); } else skip.focus(); return; }
      ev.preventDefault(); if (ev.repeat) return; env.unlock();
      if (c === 'Escape') { doSkip(); return; }
      if (c === 'Enter' && document.activeElement === skip) { doSkip(); return; }
      if (cur.phase === 'board') {
        f = Array.prototype.indexOf.call(L, document.activeElement);
        if (c === 'ArrowLeft' || c === 'ArrowUp') focusCard(f < 0 ? L.length - 1 : f - 1); else if (c === 'ArrowRight' || c === 'ArrowDown') focusCard(f + 1);
        else if (/^Digit[1-9]$/.test(c)) { if (+c.slice(5) <= L.length) focusCard(+c.slice(5) - 1); } else if (c === 'Enter' && f >= 0) pick(L[f]);
      } else if (c === 'Space' || c === 'Enter') forward(false);
    }, true);
    document.addEventListener('keyup', function (ev) { if (live()) { ev.stopPropagation(); if (ev.code === 'Space' || ev.code === 'Enter') ev.preventDefault(); } }, true);
    window.addEventListener('resize', function () { if (cur) { fitPage(); if (cur.phase === 'board') fitCards(); } });
    document.addEventListener('visibilitychange', function () { if (document.hidden) { fold(); if (stage) { addPend(st(), stage.id, stage.cls, env.no()); stageOff(); } } });

    // ---- 배지와 화첩 ----
    function pend(id) { var s = st(); if (!env.can() && !env.keep() || s.seen[id]) return; if (env.FXS.saga === 2) s.nw[id] = 1; else addPend(s, id, env.cls(), env.no()); }
    function playPend() { var s = st(), q = s.pend[0]; if (!q) return false; return open(q.id, { replay: 1, back: 1, cls: q.cls }); }
    function toAlbum() { var s = st(); s.pend.forEach(function (q) { s.nw[q.id] = 1; }); s.pend = []; env.save(); }
    function album(cap) {   // 화첩의 글. cap: 체험판의 끝 (그 뒤의 장면은 한 줄로)
      var s = st(), h = '', hid = 0, at = { g3: 30, g4: 40, p1: 60, c1: 70, c2: 80, c3: 90, g5: 100 };
      ORDER.forEach(function (id) {
        var d = DEF[id], on = !!s.seen[id] || !!s.nw[id], p = id === 'g1' ? d.ans : d.pans[id === 'g2' ? 1 : 0], u = src(AT[p.at], env.cls()), pk = s.pick[id]; if (cap && at[id] > cap) { hid++; return; }
        h += on ? '<button class="saga-th" data-act="sagaPlay" data-v="' + id + '"><i style="background-image:url(&quot;' + u + '&quot;)"></i><b>' + d.name + '</b><small>' + (s.nw[id] ? '<em>' + T('새 장면') + '</em>' : pk && pk[0] && id !== 'g2' ? id === 'g4' ? env.skillName(pk[0]) : env.jobName(pk[0]) : T('다시 보기')) + '</small></button>'
          : '<div class="saga-th off"><i></i><b>???</b><small>' + T('떠오르는 때: ') + d.when + '</small></div>';
      });
      return '<div class="saga-album">' + h + '</div>' + (hid ? '<p class="bon">' + T('그 뒤의 장면은 정식판에서 이어져요.') + '</p>' : '');
    }
    function play(id, then) { var s = st(), pk = s.pick[id]; return open(id, { replay: 1, cls: pk ? pk[1] : null, then: then }); }
    // 다음에 올 장면의 그림을 미리 읽는다 (가까워졌을 때만)
    var wk = ''; function near(best, no) { var c = env.cls(), L = [['g1', 9, 19], ['g2', 11, 19], ['g3', 28, 39], ['g4', 38, 49], ['p1', 58, 60], ['c1', 69, 70], ['g5', 98, 100]], k = best + ':' + c + ':' + no; if (k === wk) return; wk = k; L.forEach(function (q) { if (best >= q[1] && best <= q[2]) warm(q[0], c); }); }

    return { open: open, answer: answer, only: only, pend: pend, playPend: playPend, toAlbum: toAlbum, album: album, play: play, tick: tick, near: near, fold: fold, stageCut: stageCut, warm: warm, mark: mark, st: st,
      on: function () { return !!cur || !!stage; }, live: live, busy: function () { return !!cur; }, id: function () { return cur ? cur.id : stage ? stage.id : ''; }, phase: function () { return cur ? cur.phase : ''; }, state: function () { return cur ? { id: cur.id, phase: cur.phase, k: cur.k, t: cur.t, m: cur.m, hold: cur.hold, solo: solo } : stage ? { id: stage.id, phase: 'stage', t: stage.t } : null; },
      news: function () { return Object.keys(st().nw).length; }, def: DEF, skip: doSkip, forward: function () { forward(true); } };
  }
  var api = { create: create, table: table, norm: norm, mode: mode, addPend: addPend, ORDER: ORDER, LAY: LAY, AT: AT };
  (typeof window !== 'undefined' ? window : globalThis).SAGA = api;
})();
