/* v13.1 도트 전투 무대: 자산 불러오기, 배경, 스프라이트, 효과, 관리자 띠, 숫자, 컷인을 그린다.
   설계: docs/design/v13-1-true-pixel-art-ux-voice.md 2~5장. 부르는 곳은 ui.js 의 v13 블록뿐이다 (스위치 hunter-art 가 v13 일 때만).
   지키는 것 (tools/v13_guard.cjs 가 본다): 게임의 상태를 모른다. 받은 값(o)만 읽고 쓰지 않는다. 엔진의 난수를 쓰지 않는다.
   그림판에서 화소를 읽지 않는다 (file:// 로 열면 막힌다). 색 입히기와 실루엣은 모두 합성 연산으로 만든다.
   세 층: ① 점 무대(작은 그림판, 정수 배) → ② 빛(본 그림판에 더해 얹는다) → ③ 띠와 숫자와 글씨(본 그림판, 흔들리지 않는다).
   자리의 단위는 무대의 점이다. 논리 좌표 × KS = 점. */
(function () {
  'use strict';
  var A = window.PXATLAS; if (!A) { window.PXE = null; return; }
  var KS = 0.7, VW = 482, VH = 234, FLOOR = 203;   // 무대 482 × 234점. 발이 닿는 줄은 위에서 203점 (승인 시안의 87%)
  var HXD = 105, BXD = 350;                         // 헌터와 관리자의 가로 자리 (무대가 482점일 때)
  var INK = '#07060b', IVORY = '#f2ead8';
  var TAU = Math.PI * 2, rd = Math.round, fl = Math.floor, mn = Math.min, mx = Math.max, sin = Math.sin, cos = Math.cos;
  function cl(v, a, b) { return v < a ? a : v > b ? b : v; }
  function rnd(n) { var q = sin(n * 127.1 + 11.7) * 43758.5453; return q - fl(q); }   // 그림만의 씨앗 난수 (엔진의 난수가 아니다)
  function ease(u) { u = cl(u, 0, 1); return 1 - (1 - u) * (1 - u) * (1 - u); }
  function mk(w, h) { var c = document.createElement('canvas'); c.width = mx(1, w); c.height = mx(1, h); return { cv: c, x: c.getContext('2d') }; }

  // ---------- 불러오기 ----------
  var IM = {}, CACHE = {};
  function img(src) {
    var q = IM[src]; if (q) return q; q = IM[src] = { im: new Image(), ok: false, bad: false };
    q.im.src = src; var done = function () { q.ok = q.im.naturalWidth > 0; q.bad = !q.ok; };
    if (q.im.decode) q.im.decode().then(done, function () { q.bad = true; }); else { q.im.onload = done; q.im.onerror = function () { q.bad = true; }; }
    return q;
  }
  function sprSrc(n) { return 'assets/sprites/' + A.sprites[n].src; } function sprEm(n) { return 'assets/sprites/' + A.sprites[n].em; }
  function bgSrc(l) { return 'assets/bg/' + l; }
  var FXSRC = 'assets/sprites/' + A.fx.src, HUDSRC = 'assets/ui/hud.webp';
  // 있는 것만 안다 (atlas.js 가 적은 것): 그림이 늘면 tools/px_batch.py 가 표를 고치고, 여기는 고칠 것이 없다
  var MOBS = {}, CUTS = {}; Object.keys(A.sprites).sort().forEach(function (n) { Object.keys(A.sprites[n].poses).forEach(function (p) { var i = p.indexOf('.'), k = p.slice(0, i); if (i > 0) { (MOBS[k] || (MOBS[k] = {}))[n] = 1; } }); }); (A.cutins || []).forEach(function (n) { CUTS[n] = 1; });
  function hero(cls, tier) {   // 헌터의 벌: 급수 0·1 은 a, 2·3 은 b, 4·5 는 c. 그 벌이 아직 없으면 가까운 벌로
    var i, q = [['a', 'b', 'c'], ['b', 'a', 'c'], ['c', 'b', 'a']][mn(2, fl((tier || 0) / 2))]; for (i = 0; i < 3; i++) if (A.sprites['h_' + cls + '_' + q[i]]) return 'h_' + cls + '_' + q[i]; return '';
  }
  function mob(kind, zone) { var m = MOBS[kind]; return !m ? '' : m['m_z' + zone] ? 'm_z' + zone : Object.keys(m)[0]; }   // 그 괴물이 든 시트 (그 구역의 것을 먼저)
  function cutSrc(kind, cls) { var i, q = ['cutin-' + kind + '-' + cls, 'cutin-' + cls, 'cutin-' + kind, 'cutin-transcend']; for (i = 0; i < 4; i++) if (CUTS[q[i]]) return 'assets/v13/' + q[i] + '.webp'; return ''; }
  function names(o) { var r = [o.hero]; if (o.boss) r.push(o.boss); if (o.rival) r.push(o.rival); (o.mobs || []).forEach(function (k) { var n = mob(k, o.zone); if (r.indexOf(n) < 0) r.push(n); }); return r; }
  var PROPS = ['p_banner', 'p_wisp', 'p_lord', 'p_pet', 'p_orb', 'p_eye', 'p_sigil'].filter(function (n) { return !!A.sprites[n]; });   // 싸움의 소품: 작아서 어느 장면에나 함께 부른다
  function files(o) {
    var r = [FXSRC, HUDSRC], z = A.bg['z' + o.zone]; PROPS.forEach(function (n) { r.push(sprSrc(n), sprEm(n)); });
    names(o).forEach(function (n) { if (n && A.sprites[n]) r.push(sprSrc(n), sprEm(n)); });
    if (z) Object.keys(z).forEach(function (k) { r.push(bgSrc(z[k].src)); if (z[k].em) r.push(bgSrc(z[k].em)); });
    return r;
  }
  // 한 장면에 두 화풍을 섞지 않는다: 배경, 헌터, 그 장면의 적(관리자 하나 또는 괴물 둘)이 모두 있을 때만
  function has(o) { return !!A.bg['z' + o.zone] && !!(o.boss || (o.mobs && o.mobs.length)) && names(o).every(function (n) { return !!A.sprites[n]; }); }
  function need(o) { if (has(o)) files(o).forEach(img); }
  function ready(o) { return has(o) && files(o).every(function (f) { return img(f).ok; }); }

  // ---------- 색 입힌 판 (불러온 뒤 처음 쓸 때 한 번 만든다) ----------
  function sil(n, col) {   // 한 색의 실루엣
    var k = 's:' + n + col, q = CACHE[k], s; if (q) return q; s = img(sprSrc(n)).im; q = mk(s.naturalWidth || s.width, s.naturalHeight || s.height);
    q.x.drawImage(s, 0, 0); q.x.globalCompositeOperation = 'source-in'; q.x.fillStyle = col; q.x.fillRect(0, 0, q.cv.width, q.cv.height); return (CACHE[k] = q.cv);
  }
  function rim(n, col, dx, dy) {   // 빛이 오는 쪽(dx, dy)의 가장자리 1점
    var k = 'r:' + n + col + dx + dy, q = CACHE[k], s; if (q) return q; s = img(sprSrc(n)).im; q = mk(s.naturalWidth || s.width, s.naturalHeight || s.height);
    q.x.drawImage(s, 0, 0); q.x.globalCompositeOperation = 'destination-out'; q.x.drawImage(s, -dx, -dy); q.x.globalCompositeOperation = 'source-in'; q.x.fillStyle = col; q.x.fillRect(0, 0, q.cv.width, q.cv.height); return (CACHE[k] = q.cv);
  }
  function fxStrip(name, col) {   // 회색 단계로 구운 효과에 색을 입힌다
    var k = 'f:' + name + col, q = CACHE[k], f = A.fx.items[name], s = img(FXSRC).im, w = f.w * f.n; if (q) return q; q = mk(w, f.h);
    q.x.fillStyle = col; q.x.fillRect(0, 0, w, f.h); q.x.globalCompositeOperation = 'hard-light'; q.x.drawImage(s, f.x, f.y, w, f.h, 0, 0, w, f.h);
    q.x.globalCompositeOperation = 'destination-in'; q.x.drawImage(s, f.x, f.y, w, f.h, 0, 0, w, f.h); return (CACHE[k] = q.cv);
  }
  function hudRow(y, h, col) {   // hud.webp 의 흰 줄에 색을 입힌다 (숫자의 속, 아이콘의 몸)
    var k = 'h:' + y + col, q = CACHE[k], s = img(HUDSRC).im; if (q) return q; q = mk(s.naturalWidth, h);
    q.x.drawImage(s, 0, y, s.naturalWidth, h, 0, 0, s.naturalWidth, h); q.x.globalCompositeOperation = 'source-in'; q.x.fillStyle = col; q.x.fillRect(0, 0, q.cv.width, h); return (CACHE[k] = q.cv);
  }

  // ---------- 무대의 크기 ----------
  var P = { w: VW, h: VH, ox: 3, oy: 17, k: 2, n: 2, exact: true, dw: 964, dh: 468, sx: 0, sy: 0 }, ST = null, UP = null, LT = null, DF = 'serif', SF = 'sans-serif';
  function begin(cv, W, HH) {
    var dpr = window.devicePixelRatio || 1, dw = mx(300, rd(cv.clientWidth * dpr)), dh = rd(dw * HH / W), ideal = dw / VW, s = mx(1, rd(ideal)), vw = Math.ceil(dw / s), cs;
    if (cv.width !== dw || cv.height !== dh) { cv.width = dw; cv.height = dh; }
    P.exact = vw >= 420 && vw <= 580; P.dw = dw; P.dh = dh; P.dpr = dpr;
    if (P.exact) { P.w = vw; P.h = Math.ceil(dh / s); P.k = s; } else { P.w = VW; P.h = VH; P.k = ideal; }
    P.ox = rd((P.w - 476) / 2); P.oy = P.h - (VH - FLOOR) - 186;    // 논리 좌표의 바닥(GY + 2 = 186점)을 FLOOR 줄에 맞춘다
    P.n = mx(1, rd(P.k), Math.ceil(11 * dpr / 9 - 0.01));           // 띠와 숫자의 정수 배율
    if (!ST) { ST = mk(P.w, P.h); LT = mk(1, 1); cs = getComputedStyle(document.documentElement); DF = cs.getPropertyValue('--disp') || DF; SF = cs.getPropertyValue('--serif') || SF; }
    if (ST.cv.width !== P.w || ST.cv.height !== P.h) { ST.cv.width = P.w; ST.cv.height = P.h; }
    return P;
  }
  function lx(d) { return (d - P.ox) / KS; } function dx(l) { return rd(l * KS) + P.ox; } function dy(l) { return rd(l * KS) + P.oy; }

  // ---------- ① 배경 ----------
  function tile(x, im, off, y, w, h) { var o = -(((rd(off) % w) + w) % w); for (; o < P.w; o += w) x.drawImage(im, o, y, w, h); }
  var LOFF = null;   // 걷지 않는 장면(제목, 쪽지의 그림): 모든 겹을 같은 자리에서 자른다
  function layer(x, L, scroll, em) { var f = img(bgSrc(em ? L.em : L.src)); if (em && !L.em) return; if (f.ok) tile(x, f.im, (LOFF || 0) + scroll * L.speed, P.h - L.h, L.w, L.h); }
  function bg(x, z, o) {
    var Z = A.bg['z' + z], t = o.t, sc = o.scroll || 0, pulse = 0.5 + 0.5 * sin(t * 1.7);
    x.imageSmoothingEnabled = false; x.fillStyle = INK; x.fillRect(0, 0, P.w, P.h);
    layer(x, Z.sky, sc); layer(x, Z.far, sc); layer(x, Z.mid, sc);
    if (o.dim) { x.fillStyle = 'rgba(7,6,11,' + o.dim + ')'; x.fillRect(0, 0, P.w, P.h - Z.floor.h); }                   // 관리자전: 먼 겹과 중간 겹을 먹색으로 눌러 인물을 띄운다
    x.globalCompositeOperation = 'lighter'; x.globalAlpha = 0.16 + 0.2 * pulse; layer(x, Z.mid, sc, true); x.globalAlpha = 1; x.globalCompositeOperation = 'source-over';
    ambient(x, o, 0);
    layer(x, Z.near, sc); layer(x, Z.floor, sc);
    x.globalCompositeOperation = 'lighter'; x.globalAlpha = 0.14 + 0.2 * (1 - pulse); layer(x, Z.near, sc, true); layer(x, Z.floor, sc, true); x.globalAlpha = 1; x.globalCompositeOperation = 'source-over';
    if (o.rage > 0.004) { x.globalCompositeOperation = 'color'; x.globalAlpha = o.rage; x.fillStyle = '#b8322a'; x.fillRect(0, 0, P.w, P.h); x.globalCompositeOperation = 'source-over'; x.globalAlpha = o.rage * 0.6; x.fillStyle = '#100406'; x.fillRect(0, 0, P.w, P.h); x.globalAlpha = 1; }
  }
  // 불티: 용암에서 떠올라 흔들리며 식는다. 자리는 시각에서 바로 셈한다 (상태가 없다)
  function embers(x, o, from, n) {
    var i, u, ex, ey, s, sp; if (o.low) n = fl(n / 3);
    for (i = from; i < from + n; i++) {
      sp = 0.1 + rnd(i + 3) * 0.16; u = (o.t * sp + rnd(i + 40)) % 1; s = rnd(i + 90 + fl(o.t * sp + rnd(i + 40)) * 7);
      ex = rd(s * P.w + sin(o.t * (0.8 + rnd(i) * 1.4) + i) * 7 + u * 16); ey = rd(P.h - 66 - u * (70 + 110 * rnd(i + 7)) + (from ? 40 : 0));
      x.globalAlpha = u < 0.75 ? 1 : (1 - u) * 4; x.fillStyle = u < 0.25 ? '#ffe9a8' : u < 0.6 ? '#ff7a1a' : '#c8342a'; x.fillRect(ex, ey, from && i % 3 === 0 ? 2 : 1, from && i % 3 === 0 ? 2 : 1);
    }
    x.globalAlpha = 1;
  }

  // 구역마다 떠다니는 것: 반딧불, 물방울, 불티, 눈, 떠오르는 마력, 금빛 먼지. lay 0 은 가까운 기둥 뒤, 1 은 인물 앞. 자리는 시각에서 바로 셈한다
  var AMB = { firefly: [22, 8, ['#5fae7c', '#b4e6c0', '#e8ffe0']], drop: [18, 6, ['#1d6f8f', '#8fe6f6', '#e6fbff']], ember: [22, 10], snow: [44, 16, ['#5d86b0', '#a8d2ea', '#eef8ff']], void: [26, 10, ['#6a45a8', '#a88be0', '#e2d6ff']], dust: [30, 10, ['#9a7c44', '#dcc078', '#fff3cc']] };
  function fog(x, o, y, a, sp) { var q = A.fx.items.fog, s = img(FXSRC), i; if (!q || !s.ok) return; x.globalAlpha = a; for (i = -(fl(o.t * sp + (o.scroll || 0) * 0.4) % q.w + q.w) % q.w; i < P.w; i += q.w) x.drawImage(s.im, q.x, q.y, q.w, q.h, i, y, q.w, q.h); x.globalAlpha = 1; }
  function ambient(x, o, lay) {
    var k = (A.zones[o.zone] || {}).amb || 'ember', q = AMB[k] || AMB.ember, n = q[lay], c = q[2], i, j, u, ex, ey, t = o.t, sc = (o.scroll || 0) * (lay ? 1.2 : 0.4), b = lay && 1, w = P.w + 20, sp;
    if (k === 'ember') { embers(x, o, lay ? 60 : 0, n); return; }
    if (!lay && !o.low && (k === 'firefly' || k === 'dust' || k === 'void')) fog(x, o, P.h - 92, k === 'dust' ? 0.3 : 0.42, 5);
    if (o.low) n = fl(n / 3);
    for (i = 0; i < n; i++) {
      j = i + lay * 200; sp = rnd(j + 3); ex = rnd(j + 90) * w - sc; x.globalAlpha = 1;
      if (k === 'firefly') { u = 0.5 + 0.5 * sin(t * (0.9 + sp * 1.6) + j * 2.1); ex += sin(t * (0.3 + sp * 0.4) + j) * 16; ey = P.h - 50 - rnd(j + 7) * 120 + sin(t * (0.5 + sp * 0.5) + j * 1.7) * 9; if (u < 0.3) continue; x.globalAlpha = u; x.fillStyle = c[u > 0.85 ? 2 : u > 0.55 ? 1 : 0]; ex = rd(((ex % w) + w) % w) - 10; x.fillRect(ex, rd(ey), 1 + b, 1 + b); if (u > 0.85) { x.globalAlpha = 0.35; x.fillRect(ex - 1, rd(ey), 3 + b, 1); x.fillRect(ex, rd(ey) - 1, 1, 3 + b); } }
      else if (k === 'drop') { u = (t * (0.5 + sp * 0.5) + rnd(j + 40)) % 1; ex = rd(((ex % w) + w) % w) - 10; ey = 16 + u * u * (P.h - 60 - 16 + rnd(j) * 20); if (u > 0.93) { x.fillStyle = c[1]; x.globalAlpha = 0.7; ey = rd(P.h - 60 + rnd(j) * 20); x.fillRect(ex - 2, ey, 2, 1); x.fillRect(ex + 2, ey, 2, 1); x.fillRect(ex, ey - 1, 1, 1); } else { x.globalAlpha = 0.65; x.fillStyle = c[u > 0.6 ? 1 : 0]; x.fillRect(ex, rd(ey), 1, 2 + fl(u * 4) + b); } }
      else if (k === 'snow') { u = (t * (0.07 + sp * 0.09) + rnd(j + 40)) % 1; ex += sin(t * (0.6 + sp) + j) * 8 - t * (10 + sp * 12); ey = u * (P.h + 8) - 4; x.fillStyle = c[sp > 0.66 ? 2 : sp > 0.33 ? 1 : 0]; x.fillRect(rd(((ex % w) + w) % w) - 10, rd(ey), 1 + (sp > 0.8 || b ? 1 : 0), 1 + (sp > 0.8 || b ? 1 : 0)); }
      else if (k === 'void') { u = (t * (0.06 + sp * 0.1) + rnd(j + 40)) % 1; ex += sin(t * (0.4 + sp) + j) * 6; ey = P.h - 24 - u * 170; x.globalAlpha = mn(1, u * 6, (1 - u) * 3); x.fillStyle = c[u < 0.3 ? 2 : u < 0.65 ? 1 : 0]; x.fillRect(rd(((ex % w) + w) % w) - 10, rd(ey), 1 + b, 2 + b); }
      else { u = (t * (0.035 + sp * 0.05) + rnd(j + 40)) % 1; ex += t * (3 + sp * 5) + sin(t * 0.5 + j) * 10; ey = 24 + rnd(j + 7) * (P.h - 80) + sin(t * (0.3 + sp * 0.4) + j) * 12; x.globalAlpha = 0.35 + 0.65 * Math.abs(sin(t * (0.6 + sp) + j)); x.fillStyle = c[sp > 0.7 ? 2 : sp > 0.35 ? 1 : 0]; x.fillRect(rd(((ex % w) + w) % w) - 10, rd(ey), 1 + b, 1 + b); }
    }
    x.globalAlpha = 1;
  }

  // ---------- ① 스프라이트 ----------
  function any(n) { var q = A.sprites[n].poses, i; for (i = 1; i < arguments.length; i++) if (q[arguments[i]] != null) return arguments[i]; return 'idle'; }   // 그 자세가 없으면 다음 것으로
  function tall(n, pose) { var s = A.sprites[n], h = s.heights && s.heights[pose]; return h || s.h; }
  function cell(x, src, s, pose, y0, y1, yo) { var sl = s.poses[pose] || 0; x.drawImage(src, sl % s.gw * s.cw, fl(sl / s.gw) * s.ch + y0, s.cw, y1 - y0, -s.ax, y0 - s.ay + (yo || 0), s.cw, y1 - y0); }
  function put(x, n, src, p) {   // p: { pose, x, y, sx, sy, rot, br(숨: 위쪽이 1점 내려앉는다) }. 변형의 중심은 발바닥
    var s = A.sprites[n], cut = p.br ? s.ay - rd(tall(n, p.pose) * 0.45) : 0;
    x.save(); x.translate(rd(p.x), rd(p.y)); if (p.rot) x.rotate(p.rot); if ((p.sx && p.sx !== 1) || (p.sy && p.sy !== 1)) x.scale(p.sx || 1, p.sy || 1); x.imageSmoothingEnabled = false;
    if (p.br) { cell(x, src, s, p.pose, cut, s.ch, 0); cell(x, src, s, p.pose, 0, cut, 1); } else cell(x, src, s, p.pose, 0, s.ch, 0);
    x.restore();
  }
  function actor(x, n, p, e) {   // e: { alpha, em, rim[col,dx,dy,a], flash[col,a], out[col,a], ink }
    if (e.out) { x.globalAlpha = e.out[1]; [[-1, 0], [1, 0], [0, -1], [0, 1]].forEach(function (q) { put(x, n, sil(n, e.out[0]), { pose: p.pose, x: rd(p.x) + q[0], y: rd(p.y) + q[1], sx: p.sx, sy: p.sy, rot: p.rot, br: p.br }); }); }
    x.globalAlpha = e.alpha == null ? 1 : e.alpha; put(x, n, img(sprSrc(n)).im, p);
    if (e.rim) { x.globalCompositeOperation = 'lighter'; x.globalAlpha = e.rim[3] * x.globalAlpha; put(x, n, rim(n, e.rim[0], e.rim[1], e.rim[2]), p); x.globalCompositeOperation = 'source-over'; }
    if (e.em > 0) { x.globalCompositeOperation = 'lighter'; x.globalAlpha = e.em; put(x, n, img(sprEm(n)).im, p); x.globalCompositeOperation = 'source-over'; }
    if (e.ink > 0) { x.globalAlpha = e.ink; put(x, n, sil(n, INK), p); }
    if (e.flash) { x.globalAlpha = e.flash[1]; put(x, n, sil(n, e.flash[0]), p); }
    x.globalAlpha = 1;
  }
  function shadow(x, cx, y, w, a) {   // 접지 그림자: 먹색 타원, 가장자리는 한 칸 건너
    var h = 3, i, j, r; x.fillStyle = INK;
    for (j = -h; j <= h; j++) { r = w / 2 * Math.sqrt(1 - (j / (h + 0.6)) * (j / (h + 0.6))); x.globalAlpha = a; x.fillRect(rd(cx - r + 4), y + j, rd(r * 2 - 8), 1); for (i = 0; i < 4; i++) if ((i + j) & 1) { x.fillRect(rd(cx - r + i), y + j, 1, 1); x.fillRect(rd(cx + r - i), y + j, 1, 1); } }
    x.globalAlpha = 1;
  }

  // ---------- 자세: 사건의 시각에서 셈한다 ----------
  var H = { cast: -9, dur: 0.5, strike: -9, tier: 0, hurt: -9, thr: 0, rx: null }, B = { strike: -9, big: false, hit: -9, brk: -9, dead: -9 }, FX = [], NUM = [], LAG = { v: 1, at: -9, f: 1 }, LAB = null, LOW = null, SEQ = 0;
  var FAR = { elementalist: 1, summoner: 1, artificer: 1 }, HUNT = false;   // FAR: 달려들지 않고 제자리에서 쏘고 부리는 계열
  function reach() { return H.rx != null ? H.rx : H.tier >= 2 ? 82 : H.tier === 1 ? 58 : 32; }
  function heroPose(o) {
    var t = o.t, s = t - H.strike, w = t - H.cast, h = t - H.hurt, low = o.low, p = { pose: 'idle', x: HXD + (P.w - VW) / 2 + (P.ox - rd((P.w - 476) / 2)), y: FLOOR + P.h - VH, sx: 1, sy: 1, rot: 0, st: 0 }, u;
    var n = o.hero.name, far = FAR[o.cls]; p.n = n;
    if (o.special && o.t >= o.special.at && o.t - o.special.at < .46 && h >= .18) {
      p.pose = any(n, o.special.pose, 'windup');
      return p;
    }
    if (s >= 0 && s < (o.hero.wind > 0 ? 0.2 : 0.3)) { p.pose = far && H.tier >= 1 ? any(n, 'cast', 'strike') : 'strike'; p.st = 1; p.x += reach() - 4 * ease((s - 0.1) / 0.2); if (!low && s < 0.09) { p.sx = 1.1; p.sy = 0.93; p.rot = 0.06; } }
    else if (o.hero.wind > 0.7 && !far && A.sprites[n].poses.dash != null) { p.pose = 'dash'; p.x += rd(reach() * 0.55 * (o.hero.wind - 0.7) / 0.3); }
    else if (o.hero.wind > 0) { p.pose = 'windup'; p.x -= 3; p.w = o.hero.wind; if (!low && p.w < 0.5) { p.sx = 0.95; p.sy = 1.05; } else if (!low) p.rot = -0.08; }
    else if (s >= 0.3 && s < 0.46) { u = ease((s - 0.3) / 0.16); p.x += (reach() - 4) * (1 - u); p.pose = 'idle'; }
    else if (h >= 0 && h < 0.18) { p.pose = 'hit'; p.x -= h < 0.07 ? 4 : rd(4 * (1 - (h - 0.07) / 0.11)); if (!low && h < 0.07) p.rot = -0.1; }
    else if (w >= 0 && w < H.dur) { p.pose = any(n, 'cast', 'windup'); p.x -= 3; if (!low && w < 0.1) { p.sx = 0.95; p.sy = 1.05; } else if (!low && w > H.dur - 0.08) p.rot = -0.08; p.w = w / H.dur; }
    else if (o.run) { p.pose = any(n, 'dash', 'idle'); p.y -= p.pose === 'idle' ? fl(t * 7) % 2 : fl(t * 9) % 2 * 2; if (!low && p.pose === 'idle') p.rot = 0.05; return p; }   // 다음 무리로 달리는 동안
    if (p.pose === 'idle' && s >= 0.46) { u = (t * 1.2) % 1 < 0.5; if (A.sprites[n].poses.idle_b != null) p.pose = u ? 'idle_b' : 'idle'; else p.br = u ? 1 : 0; }
    return p;
  }
  function bossPose(o) {
    var t = o.t, s = t - B.strike, h = t - B.hit, k = t - B.brk, b = o.boss, low = o.low, p = { pose: 'idle', x: BXD + (P.w - VW) / 2, y: FLOOR + P.h - VH, sx: 1, sy: 1, rot: 0 }, u, r;
    if (s >= 0 && s < 0.3) { p.pose = 'strike'; r = B.big ? 34 : 16; p.x -= s < 0.2 ? r : rd(r * (1 - (s - 0.2) / 0.1)); if (!low && s < 0.08) { p.sx = 1.08; p.sy = 0.94; } }
    else if (k >= 0 && k < 0.4) { p.pose = 'hit'; p.x += 5; if (!low && k < 0.1) p.rot = 0.05; }
    else if (b.tele > 0) { p.pose = 'windup'; u = 1 - cl(b.tele / b.teleDur, 0, 1); if (!low) { p.rot = 0.07 * u; p.sx = p.sy = 1 + 0.03 * u; } p.w = u; }
    else if (h >= 0 && h < 0.1) { p.pose = 'hit'; p.x += 3; if (!low) p.rot = 0.04; }
    else if (b.pre > 0.35) { p.pose = 'windup'; p.w = b.pre; }
    else p.br = (t * 0.6) % 1 < 0.5 ? 1 : 0;
    if (b.appear > 0) p.x += rd(26 * b.appear * b.appear);
    if (b.fly) p.y -= rd(b.fly);
    return p;
  }
  // 괴물: m { kind, x, a, hurt 0~1, atk 0~1, lead, gold, named, rose, u(쓰러지는 몫) }
  var FLOAT = { wraith: 1, seraph: 1 };
  function mobPose(o, m, k) {
    var p = { n: mob(m.kind, o.zone), x: m.x, y: FLOOR + P.h - VH - (k % 2 ? 5 : 0), sx: 1, sy: 1, rot: 0 }, u;
    p.pose = m.kind + (m.u != null || (m.hurt > 0.25 && !(m.atk > 0)) ? '.hit' : m.atk > 0 ? '.attack' : '.idle');
    if (m.u != null) { p.x += 14 * m.u; if (!o.low) p.rot = 0.12 * m.u; }
    else if (m.atk > 0) { u = 1 - m.atk; p.x -= rd(12 * sin(mn(1, u * 1.4) * Math.PI)); if (!o.low && u < 0.25) { p.sx = 1.06; p.sy = 0.96; } }
    else if (m.hurt > 0.25) { p.x += rd(5 * m.hurt); if (!o.low && m.hurt > 0.8) p.rot = 0.06; }
    else p.br = (o.t * 0.9 + k * 0.37) % 1 < 0.5 ? 1 : 0;
    if (FLOAT[m.kind]) { p.y -= 3 + rd(2 * sin(o.t * 2.2 + k)); p.br = 0; }
    return p;
  }

  // ---------- 효과 ----------
  function fxAdd(k, d, q) { q.k = k; q.d = d; q.id = ++SEQ; if (FX.length > 150) FX.shift(); FX.push(q); }
  function fam(o) { var f = A.family_fx[o.cls] || A.family_fx.enhancer; return [f.outer, f.inner]; }
  // 헌터가 관리자를 한 번 친다. tier 0~4. 돌려주는 값은 접점 (무대의 점)
  var ELEM = { fire: ['#ff7a1a', '#ffe9a8', 'flame'], ice: ['#a8d2ea', '#eef8ff', 'ice'], zap: ['#a88be0', '#f6e2a0', 'zig'] };
  function elem(o) { return ELEM[o.kd === 'fire' ? 'fire' : o.kd === 'ice' ? 'ice' : o.kd === 'spark' ? (SEQ % 3 ? 'fire' : 'zap') : 'zap']; }
  // o.tx, o.ty: 맞은 대상의 가운데와 키 (사냥, 구슬과 눈). 없으면 관리자의 자리
  function hit(o) {
    var t = o.t, z, ix, iy, c = fam(o), r = rnd(++SEQ), r2 = rnd(SEQ + 51), i, a, v, side = P.w / 2 - VW / 2, ft = FLOOR + P.h - VH, far = FAR[o.cls], j = o.hero && A.sprites[o.hero] ? A.sprites[o.hero] : null, tj = j && (j.joints.strike || {}).tip, tip = o.cls === 'enhancer' || !tj ? 82 : cl(tj[0] - j.ax, 30, 96), at = o.tx != null, el = o.cls === 'elementalist' ? elem(o) : null, bc = '#f6c65c', hx0, hy0;
    if (!o.ally && (o.tier >= H.tier || t - H.strike > 0.16)) {
      H.strike = t; H.tier = o.tier; H.cast = -9;
      H.rx = far ? (o.tier >= 2 ? 10 : 5) : at ? cl(o.tx - 16 - tip - HXD - side, 8, 104) : o.cls === 'enhancer' ? null : (o.tier >= 2 ? 82 : o.tier === 1 ? 58 : 32) + 82 - tip;
    }
    ix = at ? rd(o.tx - 12 + (r - 0.5) * 12) : rd(HXD + side + (o.ally ? 46 : o.tier >= 2 ? 82 : o.tier === 1 ? 58 : 32) + 82 + (r - 0.5) * 8 + (o.tier >= 2 ? 6 : 0) + (far ? 14 : 0)); iy = at ? rd(ft - (o.ty || 60) * 0.55 + (r2 - 0.5) * 16) : rd(ft - 64 + (r2 - 0.5) * (o.tier >= 2 ? 10 : 30));
    if (o.ay != null) iy = rd(o.ay + (r2 - 0.5) * 8);
    if (o.tier >= 2) B.hit = t;
    z = (o.tier >= 2 ? 0.98 : o.tier === 1 ? 0.8 : 0.56) * (o.crit ? 1.14 : 1);
    if (!o.rep || o.tier < 1) {
      hx0 = HXD + side + (H.rx || 0) + (tj ? tj[0] - j.ax : 30); hy0 = ft - (tj ? j.ay - tj[1] : 50);
      if (far && !o.ally) {
        if (el) {   // 원소계: 지팡이 끝에서 뻗는 줄기, 맞은 자리에서 불꽃·얼음·번개
          bc = el[1]; c = el; if (el[2] === 'zig' && o.tier >= 1) fxAdd('zig', 0.2, { t: t, x: ix, y: iy, y0: 18, z: o.tier, c: el, s: SEQ }); else fxAdd('shot', 0.15, { t: t, x: ix, y: iy, x0: hx0, y0: hy0, z: mn(3, 1 + o.tier), c: el });
          if (el[2] !== 'zig') fxAdd(el[2], el[2] === 'ice' ? 0.24 : 0.36, { t: t, x: ix, y: iy, z: 0.7 + 0.25 * o.tier, c: el, s: SEQ });
        } else {   // 소환계: 부린 넋들이 휘어 날아와 문다
          bc = '#b4e6c0'; for (i = 0; i < 2 + mn(3, o.tier); i++) fxAdd('wisp', 0.24, { t: t - 0.04 * i, x: ix + (rnd(SEQ + i) - 0.5) * 14, y: iy + (rnd(SEQ + i + 9) - 0.5) * 22, x0: hx0, y0: hy0 - 6, h: 16 + 26 * rnd(SEQ + i * 3), c: c }); }
      } else if (o.cls === 'shadow' && !o.ally) {   // 암영계: 엇갈린 두 줄의 짧은 베기
        bc = '#c7a6ff'; fxAdd('slash', 0.16, { t: t, x: rd(ix + 8 - 72 * z * 0.82), y: iy - 2, z: z * 0.82, a: -0.62 + (r - 0.5) * 0.3, c: c }); if (o.tier >= 1 || SEQ % 2) fxAdd('slash', 0.16, { t: t + 0.035, x: rd(ix + 8 - 72 * z * 0.82), y: iy + 2, z: z * 0.82, a: 0.62 + (r2 - 0.5) * 0.3, c: [c[1], c[0]], fy: true });
      } else if (o.tier < 1 && SEQ % 2) fxAdd('thrust', 0.17, { t: t, x: ix - 66, y: iy, z: 1, c: c[0] });
      else fxAdd('slash', 0.2, { t: t, x: rd(ix + 10 - 72 * z), y: iy - 2, z: z, a: o.tier >= 2 ? -0.16 + r * 0.3 : (r - 0.5) * 0.7, c: c, fy: o.tier < 2 && r2 > 0.5 });
      if (o.tier >= 1) fxAdd('burst', 0.18, { t: t, x: ix, y: iy, z: [0, 0.62, 0.86, 1.06, 1.2][o.tier] * (o.crit ? 1.1 : 1), c: bc });
      if (o.tier >= 2) {
        fxAdd('ring', 0.2, { t: t, x: ix, y: iy, z: o.tier >= 3 ? 1.3 : 0.95, c: o.cls === 'enhancer' || o.ally ? '#8fe6f6' : c[0] });
        fxAdd('dust', 0.22, { t: t, x: at ? o.tx : BXD + side - 34, y: ft + 3 }); if (!far) fxAdd('dust', 0.22, { t: t, x: HXD + side + reach() - 22, y: ft + 3 });
        if (!o.low) for (i = 0; i < 5 + o.tier; i++) { a = -2.5 + rnd(SEQ + i * 3) * 1.9; v = 120 + rnd(SEQ + i * 5) * 140; fxAdd('debris', 0.62, { t: t, x: ix + 6, y: iy + 6, vx: cos(a) * v * 0.6, vy: sin(a) * v, n: fl(rnd(SEQ + i) * 8), gy: ft + 2 + rnd(i) * 7 }); }
      }
      for (i = 0; i < (o.low ? 4 : o.tier >= 2 ? 16 : o.tier === 1 ? 10 : 5); i++) { a = -1.9 + rnd(SEQ + i * 7) * 3.2; v = 90 + rnd(SEQ + i * 11) * 190; fxAdd('spark', 0.2 + 0.16 * rnd(i + SEQ), { t: t, x: ix, y: iy, vx: cos(a) * v, vy: sin(a) * v, c: i % 3 === 0 ? c[0] : i % 3 === 1 ? '#ffe9a8' : c[1] }); }
    }
    return [ix, iy];
  }
  function strip(x, name, col, f, cx, cy, z, a, fy) { var q = A.fx.items[name], s = fxStrip(name, col); x.save(); x.translate(rd(cx), rd(cy)); if (a) x.rotate(a); x.scale(z, fy ? -z : z); x.imageSmoothingEnabled = false; x.drawImage(s, f * q.w, 0, q.w, q.h, -q.cx, -q.cy, q.w, q.h); x.restore(); }
  function line(x, x0, y0, x1, y1, col, w) { var n = mx(1, rd(mx(Math.abs(x1 - x0), Math.abs(y1 - y0)))), i, h = w >> 1; x.fillStyle = col; for (i = 0; i <= n; i++) x.fillRect(rd(x0 + (x1 - x0) * i / n) - h, rd(y0 + (y1 - y0) * i / n) - h, w, w); }
  function frameOf(q, u) { return mn(A.fx.items[q].n - 1, fl(u * A.fx.items[q].n)); }
  function drawFx(x, t, lay) {   // lay 0: 관리자 뒤(먼지), 1: 앞
    var i, f, u, s = img(FXSRC).im, q, e, px, py, n, w, ex, ey;
    for (i = FX.length - 1; i >= 0; i--) { u = (t - FX[i].t) / FX[i].d; if (u >= 1 || u < -5) FX.splice(i, 1); }
    ['dust', 'pillar', 'sweep', 'shot', 'zig', 'wisp', 'slash', 'thrust', 'ring', 'burst', 'ice', 'flame', 'debris', 'spark', 'wave', 'coin'].forEach(function (k) {
      if ((k === 'dust') !== (lay === 0)) return;
      for (i = 0; i < FX.length; i++) {
        f = FX[i]; if (f.k !== k) continue; e = t - f.t; u = e / f.d; if (u < 0) continue;
        if (k === 'slash') { strip(x, 'slash_outer', f.c[0], frameOf('slash_outer', u), f.x, f.y, f.z, f.a, f.fy); strip(x, 'slash_inner', f.c[1], frameOf('slash_inner', u), f.x, f.y, f.z, f.a, f.fy); }
        else if (k === 'thrust') strip(x, 'thrust', f.c, frameOf('thrust', u), f.x, f.y, f.z, 0);
        else if (k === 'burst' || k === 'ring') strip(x, k, f.c, frameOf(k, u), f.x, f.y, f.z, 0);
        else if (k === 'pillar') { w = mx(1, rd(f.z * (u < 0.15 ? u / 0.15 : 1 - (u - 0.15) * 0.9))); [[1, 0.28, f.c], [0.62, 0.42, f.c], [0.26, 0.8, '#ffffff']].forEach(function (g) { x.fillStyle = g[2]; for (q = 0; q < f.y; q += 7) { n = mx(1, rd(w * g[0]) + rd(rnd(f.id + q + rd(u * 9)) * 2.4 - 1.2)); x.globalAlpha = g[1] * (1 - u * u) * (0.3 + 0.7 * q / f.y); x.fillRect(rd(f.x) - n, q, n * 2, mn(7, rd(f.y) - q)); } }); x.globalAlpha = 1 - u; for (q = 0; q < 14; q++) { x.fillStyle = q % 3 ? f.c : '#ffffff'; x.fillRect(rd(f.x - f.z * 1.4 + rnd(f.id + q) * f.z * 2.8), rd(f.y - ((rnd(f.id + q * 3) + u * 1.4) % 1) * f.y), 1, 3 + q % 4); } x.globalAlpha = 1; }
        else if (k === 'sweep') { ex = f.x + (P.w + 40 - f.x) * ease(u * 2.2); for (q = rd(f.x); q < mn(P.w, ex); q++) { px = (q - f.x) / (ex - f.x); w = f.z * sin(px * Math.PI * 0.92) * (1 - u * u); if (w < 0.6 || (u > 0.55 && (q + fl(e * 60)) % 3 === 0)) continue; py = f.y + (q - f.x) * (f.a || 0) - sin(px * Math.PI) * 10; x.fillStyle = f.c; x.fillRect(q, rd(py - w), 1, rd(w * 1.7) + 1); x.fillStyle = '#ffffff'; if (w > 1.6) x.fillRect(q, rd(py - w * 0.45), 1, mx(1, rd(w * 0.7))); } }
        else if (k === 'dust') { q = A.fx.items.dust; x.globalAlpha = 0.45 * (1 - u * 0.5); x.drawImage(s, q.x + frameOf('dust', u) * q.w, q.y, q.w, q.h, rd(f.x - q.cx), rd(f.y - q.cy), q.w, q.h); }
        else if (k === 'debris') { q = A.fx.items.debris; px = f.x + f.vx * e; py = f.y + f.vy * e + 250 * e * e; if (py > f.gy) py = f.gy; x.save(); x.translate(rd(px), rd(py)); if (py < f.gy) x.rotate(fl(e * 14 + f.n) % 4 * Math.PI / 2); x.globalAlpha = u > 0.8 ? 0.5 : 1; x.drawImage(s, q.x + f.n * q.w, q.y, q.w, q.h, -6, -6, 12, 12); x.restore(); }
        else if (k === 'spark') { px = f.x + f.vx * e; py = f.y + f.vy * e + 160 * e * e; x.fillStyle = u < 0.3 ? '#ffffff' : f.c; x.fillRect(rd(px), rd(py), u < 0.5 ? 2 : 1, 1); x.fillStyle = f.c; x.fillRect(rd(px - f.vx * 0.014), rd(py - f.vy * 0.014), 1, 1); }
        else if (k === 'shot') { n = mx(8, rd(Math.abs(f.x - f.x0) / 2)); for (q = 0; q <= n; q++) { px = q / n; if (px < u * 1.3 - 0.3 || rnd(q + f.id) < u * 0.7) continue; w = mx(1, rd(f.z * (0.4 + px) * (1 - u))); ex = rd(f.x0 + (f.x - f.x0) * px); ey = rd(f.y0 + (f.y - f.y0) * px + sin(q * 0.9 + f.id) * 1.4); x.fillStyle = f.c[0]; x.fillRect(ex, ey - w, 2, w * 2 + 1); x.fillStyle = f.c[1]; x.fillRect(ex, ey, 2, 1); } }
        else if (k === 'zig') { if (u > 0.75 && fl(e * 60) % 2) continue; q = f.s + fl(e * 30) * 7; px = f.x + (rnd(q) - 0.5) * 40; for (n = 0; n < 9; n++) { ex = n === 8 ? f.x : f.x + (rnd(q + n + 1) - 0.5) * 30 * (1 - n / 9); ey = f.y0 + (f.y - f.y0) * n / 9; line(x, px, ey, ex, f.y0 + (f.y - f.y0) * (n + 1) / 9, f.c[0], u < 0.4 ? 3 : 2); line(x, px, ey, ex, f.y0 + (f.y - f.y0) * (n + 1) / 9, u < 0.5 ? '#ffffff' : f.c[1], 1); px = ex; } }
        else if (k === 'wisp') { w = mn(1, 0.35 + u * 1.3); for (q = 0; q < 6; q++) { px = w - q * 0.05; if (px < 0) break; ex = rd(f.x0 + (f.x - f.x0) * px); ey = rd(f.y0 + (f.y - f.y0) * px - sin(px * Math.PI) * f.h); x.globalAlpha = (1 - q / 6) * (u > 0.7 ? (1 - u) / 0.3 : 1); x.fillStyle = q ? f.c[0] : '#f1f8f4'; x.fillRect(ex, ey, q < 2 ? 3 : 2, q < 2 ? 3 : 2); } x.globalAlpha = 1; }
        else if (k === 'ice') { for (q = 0; q < 7; q++) { w = -2.7 + q * 0.42 + rnd(f.s + q) * 0.2; n = (10 + 16 * rnd(f.s + q * 3)) * f.z * ease(u * 2.2); px = n * mx(0, u * 1.6 - 0.6); line(x, f.x + cos(w) * px, f.y + sin(w) * px + 6, f.x + cos(w) * n, f.y + sin(w) * n + 6, f.c[0], 3); line(x, f.x + cos(w) * px, f.y + sin(w) * px + 6, f.x + cos(w) * n, f.y + sin(w) * n + 6, f.c[1], 1); } }
        else if (k === 'flame') { for (q = 0; q < 12; q++) { w = u + rnd(f.s + q) * 0.35; if (w > 1) continue; ex = rd(f.x + (rnd(f.s + q * 5) - 0.5) * 30 * f.z + sin(e * 20 + q) * 2); ey = rd(f.y + 14 - w * (26 + 22 * rnd(f.s + q * 7)) * f.z); n = w < 0.35 ? 3 : w < 0.7 ? 2 : 1; x.fillStyle = w < 0.3 ? '#ffe9a8' : w < 0.6 ? '#ff7a1a' : '#8f2410'; x.fillRect(ex, ey, n, n + 1); } }
        else if (k === 'coin') { px = f.x + f.vx * e; py = f.y + f.vy * e + 210 * e * e; if (py > f.gy) { w = mn(1, (u - 0.5) * 2); py = f.gy; if (w > 0) px += (f.hx - px) * w * w; } x.fillStyle = '#5a3d1c'; x.fillRect(rd(px) - 1, rd(py) - 1, 4, 4); x.fillStyle = fl(e * 16 + f.id) % 2 ? '#f6e2a0' : '#d3a84e'; x.fillRect(rd(px), rd(py), 2, 2); }
        else if (k === 'wave') { px = 20 + 90 * ease(u); x.fillStyle = u < 0.4 ? '#ffe9a8' : f.c; for (q = 0; q < 60; q++) if (u < 0.5 || q % 2) x.fillRect(rd(f.x + cos(q / 60 * TAU) * px), rd(f.y + sin(q / 60 * TAU) * px * 0.13), 2, 1); }
      }
    });
    x.globalAlpha = 1;
  }

  // ---------- 비트맵 글자와 아이콘 (③층. n: 정수 배율) ----------
  function glyphW(x, F, ch, n, h) { var g = F.glyphs[ch]; if (g) return (g[1] - 1) * n; x.font = '900 ' + rd(h * n * 0.92) + 'px ' + SF; return x.measureText(ch).width + n; }
  function numW(x, set, s, n) { var F = A.hud.fonts[set], w = 0, i; for (i = 0; i < s.length; i++) w += glyphW(x, F, s.charAt(i), n, F.h); return w; }
  function numDraw(x, set, s, X, Y, n, col) {   // X, Y: 왼쪽 위. set: s 보통, l 큰 것, crit 미리 칠한 금빛
    var F = A.hud.fonts[set], im = img(HUDSRC).im, i, ch, g, pre = set === 'crit', w, fs, gr, row = pre ? null : hudRow(F.fill_y, F.h, col || IVORY);
    x.imageSmoothingEnabled = false;
    for (i = 0; i < s.length; i++) {
      ch = s.charAt(i); g = F.glyphs[ch]; w = glyphW(x, F, ch, n, F.h);
      if (g && pre) x.drawImage(im, g[0], F.y, g[1], F.h, rd(X), rd(Y), g[1] * n, F.h * n);
      else if (g) { x.drawImage(im, g[0], F.edge_y, g[1], F.h, rd(X), rd(Y), g[1] * n, F.h * n); x.drawImage(row, g[0], 0, g[1], F.h, rd(X), rd(Y), g[1] * n, F.h * n); }
      else {   // 한국어 단위(만, 억 …)는 시스템 글꼴로, 같은 색과 외곽으로
        fs = rd(F.h * n * 0.92); x.font = '900 ' + fs + 'px ' + SF; x.textAlign = 'left'; x.textBaseline = 'alphabetic'; x.lineJoin = 'round'; x.lineWidth = mx(3, n * 2.4); x.strokeStyle = pre ? '#3a0c0e' : '#0b0a10'; x.strokeText(ch, X + n, Y + fs * 0.9);
        if (pre) { gr = x.createLinearGradient(0, Y, 0, Y + F.h * n); gr.addColorStop(0.15, '#fff3c4'); gr.addColorStop(0.85, '#e0a030'); x.fillStyle = gr; } else x.fillStyle = col || IVORY; x.fillText(ch, X + n, Y + fs * 0.9);
      }
      X += w;
    }
  }
  function icon(x, name, X, Y, n, col, big) {   // 원인 아이콘 9×9 (big: 16×16). 그림판에 유니코드 기호를 쓰지 않는다
    var I = big ? A.hud.icons.i16 : A.hud.icons.i9, i = A.hud.icons.names.indexOf(name), im = img(HUDSRC).im, z = I.size; if (i < 0) return;
    x.imageSmoothingEnabled = false; x.drawImage(im, i * I.step, I.rows.edge, z, z, rd(X), rd(Y), z * n, z * n);
    x.drawImage(hudRow(I.rows.body, z, col || A.hud.icons.color[name]), i * I.step, 0, z, z, rd(X), rd(Y), z * n, z * n); x.drawImage(im, i * I.step, I.rows.hi, z, z, rd(X), rd(Y), z * n, z * n);
  }
  function part(x, name, X, Y, W, H0) { var p = A.hud.parts[name]; x.imageSmoothingEnabled = false; x.drawImage(img(HUDSRC).im, p[0], p[1], p[2], p[3], rd(X), rd(Y), rd(W), rd(H0)); }

  // ---------- 피해 숫자 ----------
  var TAGI = { chain: ['chain', '#8fe6f6'], weak: ['weak', '#f6e2a0'], res: ['res', '#8b9aa3'], block: ['block', '#c9d3d6'], hurt: ['', '#ee6a55'], burn: ['burn', '#ff7a1a'] };
  function num(x, o) {   // o: { t, s, crit, tag, big, x, y (접점, 무대의 점), side, sub }
    var i, q, f, best = null, bc = 1e9, a, b, hw, hh, c, cost, ov, top = HUNT ? 26 : 52, L, R;
    for (i = NUM.length - 1; i >= 0; i--) { q = NUM[i]; if (q.key === o.s + (o.tag || '') && o.t - q.t < 0.3) { q.m++; measure(x, q); hw = q.w / 2 * 1.3 + 3; q.x = cl(q.x, 6 + hw, mx(6 + hw, P.w - 6 - hw)); return; } }
    if (NUM.length > 14) NUM.shift();
    f = { key: o.s + (o.tag || ''), s: o.s, crit: o.crit, tag: o.tag, t: o.t, d: o.crit ? 0.95 : 0.7, m: 1, sub: o.sub || '', big: o.big, hx: o.x, hy: o.y }; measure(x, f);
    hw = f.w / 2 * 1.3 + 3;   // 튀어나올 때의 1.3배까지 자리로 친다
    hh = f.h + (f.sub ? 9 : 0); L = 6 + hw; R = P.w - 6 - hw;
    // 후보 자리를 먼저 무대의 경계 안으로 맞춘 다음, 떠 있는 숫자와 겹치는 정도를 세어 고른다 (고른 뒤에 밀면 다른 숫자와 겹친다)
    for (a = 0; a < 7; a++) for (b = -4; b <= 4; b++) {
      c = { x: cl(o.x + (o.side || 0) + b * 17, L, R), y: cl(o.y - (o.crit ? 46 : 30) - a * 13, top + (o.crit ? 18 : 12), P.h - 40) };
      cost = a * 9 + Math.abs(b) * 7 + (!HUNT && c.x > BXD - 34 && c.x < BXD + 34 && c.y < 100 ? 46 : 0);   // 관리자의 얼굴은 비켜 간다
      ov = 0; NUM.forEach(function (n) { if (Math.abs(n.x - c.x) < n.w / 2 + hw && Math.abs(n.y - (n.crit ? 7 : 18) * cl((o.t - n.t) / n.d, 0, 1) - c.y) < (n.h + hh) / 2 + 5) ov += 60; }); cost += ov;
      if (cost < bc) { bc = cost; best = c; }
    }
    if (!f.crit && bc >= 60) return; f.x = best.x; f.y = best.y; NUM.push(f);
  }
  function measure(x, f) { var set = f.crit ? 'crit' : 's', n = P.n; f.txt = f.s + (f.crit ? '!' : '') + (f.m > 1 ? '×' + f.m : ''); f.iw = f.tag && TAGI[f.tag][0] ? 10 : 0; f.w = (numW(x, set, f.txt, n) + f.iw * n) / P.k; f.h = A.hud.fonts[set].h * n / P.k; }
  function drawNums(x, t, boss) {
    var i, f, e, u, n, X, Y, z, k = P.k, jx, j, q, hw, hh, sub, ceiling, placed = [];
    if (boss && P.barBox) ceiling = (P.barBottom + 3) * k + (boss.tele > 0 ? 13 * P.n + 2 * k : 0);
    for (i = NUM.length - 1; i >= 0; i--) {
      f = NUM[i]; e = t - f.t; u = e / f.d; if (u >= 1 || u < 0) { NUM.splice(i, 1); continue; }
      z = f.crit ? (e < 0.06 ? 1.6 : e < 0.1 ? 1.25 : 1) : e < 0.05 ? 1.3 : 1; n = P.n * z; jx = f.crit && e < 0.14 ? (fl(e * 60) % 2 ? 1 : -1) * k : 0;
      X = f.x * k + jx; Y = (f.y - (f.crit ? 7 * ease(u) : 18 * u)) * k;
      if (ceiling) {
        // 튀어오른 숫자와 묶음 횟수까지 실측한다. 관리자의 체력과 처형 예고 아래에서 새 타격부터 자리를 잡는다.
        hw = f.w * k * z / 2 + 2; hh = f.h * k * z / 2 + 2; sub = f.sub ? 10 * n : 0;
        X = cl(X, hw, P.dw - hw); Y = mx(Y, ceiling + hh);
        for (j = 0; j < placed.length; j++) {
          q = placed[j];
          if (Math.abs(q.x - X) < hw + q.hw && Y + hh + sub > q.top && Y - hh < q.bottom) {
            Y = q.bottom + hh + 1; j = -1;
          }
        }
        if (Y + hh + sub > P.h * k) { NUM.splice(i, 1); continue; }
        placed.push({ x: X, hw: hw, top: Y - hh, bottom: Y + hh + sub });
      }
      x.save(); x.globalAlpha = u > 0.78 ? (1 - u) / 0.22 : 1; x.translate(X, Y); x.scale(z, z); n = P.n;
      if (f.iw) icon(x, TAGI[f.tag][0], -f.w * k / 2, -f.h * k / 2 + n * 0.5, n, TAGI[f.tag][1]);
      numDraw(x, f.crit ? 'crit' : 's', f.txt, -f.w * k / 2 + f.iw * n, -f.h * k / 2, n, f.tag ? TAGI[f.tag][1] : IVORY);
      if (f.sub) { x.font = '700 ' + rd(7.4 * n) + 'px ' + SF; x.textAlign = 'center'; x.textBaseline = 'top'; x.lineJoin = 'round'; x.lineWidth = n * 1.8; x.strokeStyle = '#2a0c08'; x.strokeText(f.sub, 0, f.h * k / 2 + n); x.fillStyle = '#e8b04a'; x.fillText(f.sub, 0, f.h * k / 2 + n); }
      x.restore();
    }
  }

  // ---------- ③ 관리자 띠 ----------
  function text(x, s, X, Y, font, col, al, lw) { x.font = font; x.textAlign = al || 'left'; x.textBaseline = 'alphabetic'; x.lineJoin = 'round'; if (lw) { x.lineWidth = lw; x.strokeStyle = 'rgba(7,6,11,.92)'; x.strokeText(s, X, Y); } x.fillStyle = col; x.fillText(s, X, Y); return x.measureText(s).width; }
  function bossBar(x, o) {
    var b = o.boss, n = P.n, dpr = P.dpr, W = rd(mx(P.dw * 0.56, 220 * dpr) / n) * n, X = rd((P.dw - W) / 2), H0 = 16 * n, tight = P.dw < 520 * dpr, cx = P.dw / 2, ny = rd(mx(17 * P.k, (tight ? 25 : 19) * dpr)), Y = ny + rd(3 * P.k), r = o.rage > 0.05 ? 'rage_' : '', wx, ww, wy, f = cl(b.frac, 0, 1), fs, nw, g, i, tw, ty, tm, q, A0 = 1;
    x.save(); x.imageSmoothingEnabled = false; if (b.appear > 0) x.globalAlpha = A0 = cl(1.4 * (1 - b.appear), 0, 1);
    part(x, r + 'bar_l', X, Y, 24 * n, H0); part(x, r + 'bar_m', X + 24 * n, Y, W - 48 * n, H0); part(x, r + 'bar_r', X + W - 24 * n, Y, 24 * n, H0);
    wx = X + 17 * n; ww = W - 34 * n; wy = Y + 5 * n; x.fillStyle = '#1a0a0c'; x.fillRect(wx, wy, ww, 6 * n);
    if (LAG.f == null || f > LAG.f || b.appear > 0) { LAG.f = LAG.v = f; } if (f < LAG.f - 1e-6) { LAG.f = f; LAG.at = o.tt; } if (o.tt - LAG.at > 0.35) LAG.v = mx(f, LAG.v - 1.2 * mn(0.05, o.dt)); LAG.v = mx(LAG.v, f);
    part(x, 'hp_late', wx, wy, ww * LAG.v, 6 * n); if (f > 0) part(x, 'hp_fill', wx, wy, ww * f, 6 * n);
    if (f > 0) { g = x.createLinearGradient(wx, 0, wx + ww, 0); g.addColorStop(0, 'rgba(255,140,60,0)'); g.addColorStop(1, 'rgba(255,190,96,.75)'); x.fillStyle = g; x.fillRect(wx, wy + n, rd(ww * f), 4 * n); }
    q = cl(b.pend || 0, 0, f); if (q > 0.004) { x.globalAlpha = 0.4 * A0; x.fillStyle = IVORY; x.fillRect(rd(wx + ww * (f - q)), wy, rd(ww * q), 6 * n); x.globalAlpha = A0; }
    x.fillStyle = 'rgba(7,6,11,.5)'; for (i = 1; i < 10; i++) x.fillRect(rd(wx + ww * i / 10), wy, n, 6 * n);
    fs = rd((tight ? 13 : mx(14, 16 * mn(1.2, o.nk))) * dpr); if (tight) cx = rd((88 * dpr + P.dw - 58 * dpr) / 2);   // 좁은 무대(휴대전화, 작은 창): 이름은 층 이름표와 시간 사이에
    // 긴 이름(영문)은 시간 표시에 닿지 않을 때까지 글자를 줄이고, 그래도 닿으면 왼쪽으로 비킨다
    tm = b.left == null ? '' : String(b.left); g = tight ? P.dw - 146 * dpr : 2 * (X + W - 34 * n - numW(x, 's', tm || '00', n) - cx - 12 * n); i = rd(fs * 0.1);
    x.font = '700 ' + fs + 'px ' + DF; if ((tw = x.measureText(b.name).width + i * b.name.length) > g) { i = 0; tw = x.measureText(b.name).width; if (tw > g) { fs = mx(rd(11 * dpr), Math.floor(fs * g / tw)); x.font = '700 ' + fs + 'px ' + DF; tw = x.measureText(b.name).width; if (!tight && tw > g) cx -= rd((tw - g) / 2); } }
    if ('letterSpacing' in x) x.letterSpacing = i + 'px';
    nw = text(x, b.name, cx, ny, '700 ' + fs + 'px ' + DF, '#f2e2c5', 'center', 4 * dpr); if ('letterSpacing' in x) x.letterSpacing = '0px';
    if (!tight) part(x, r + 'diamond', cx - nw / 2 - 12 * n, ny - fs * 0.36 - 3.5 * n, 7 * n, 7 * n); if (!tight) part(x, r + 'diamond', cx + nw / 2 + 5 * n, ny - fs * 0.36 - 3.5 * n, 7 * n, 7 * n);
    if (tm) { tw = numW(x, 's', tm, n); q = tight ? P.dw - rd(14 * dpr) - tw : X + W - 17 * n - tw; ty = ny - 10 * n + (b.left < 5 && o.tt % 1 < 0.1 ? -n : 0); icon(x, 'hour', q - 11 * n, ty + 0.5 * n, n); numDraw(x, 's', tm, q, ty, n, b.left < 5 ? '#ee6a55' : IVORY); }
    if (b.tele > 0) telePlate(x, o, X, W, Y + H0 + 2 * P.k);
    x.restore();
    P.barBox = [X / dpr, Y / dpr, (X + W) / dpr, (Y + H0) / dpr]; P.nameBox = [(cx - nw / 2) / dpr, (ny - fs) / dpr, (cx + nw / 2) / dpr, (ny + 3) / dpr]; P.barBottom = (Y + H0) / P.k;
  }
  function telePlate(x, o, X, W, Y) {   // 해골 + 처형 + 줄어드는 띠 + 초
    var b = o.boss, n = P.n, dpr = P.dpr, fs = rd(13 * dpr), lab = b.teleName, s = b.tele.toFixed(1), h = 13 * n, bw = 72 * n * 0.8, lw, w, x0, u = cl(b.tele / b.teleDur, 0, 1);
    x.font = '700 ' + fs + 'px ' + SF; lw = x.measureText(lab).width; w = 12 * n + lw + 5 * n + bw + 4 * n + numW(x, 's', s, n) + 5 * n; x0 = rd(X + 17 * n);
    x.fillStyle = 'rgba(11,6,8,.86)'; x.beginPath(); x.moveTo(x0 + 4 * n, Y); x.lineTo(x0 + w, Y); x.lineTo(x0 + w - 4 * n, Y + h); x.lineTo(x0, Y + h); x.closePath(); x.fill(); x.fillStyle = '#7a1512'; x.fillRect(x0 + 4 * n, Y, w - 4 * n, mx(1, n >> 1)); x.fillRect(x0, Y + h - mx(1, n >> 1), w - 4 * n, mx(1, n >> 1));
    icon(x, 'skull', x0 + 4 * n, Y + 2 * n, n, '#ff8a6a'); text(x, lab, x0 + 15 * n, Y + h / 2 + fs * 0.36, '700 ' + fs + 'px ' + SF, '#ffd0c4');
    w = x0 + 15 * n + lw + 5 * n; x.fillStyle = '#3a0c0e'; x.fillRect(w, Y + h / 2 - n, bw, 2 * n); x.fillStyle = u < 0.4 ? '#ffe9a8' : '#ee6a55'; x.fillRect(w, Y + h / 2 - n, rd(bw * u), 2 * n); numDraw(x, 's', s, w + bw + 4 * n, Y + 1.5 * n, n, '#ff8a6a');
  }

  // ---------- ① 예고 띠, 헌터의 체력 띠, 두른 것 ----------
  function teleBand(x, o, hx, y) {
    var b = o.boss, r = b.tele, fr = 1 - cl(r / b.teleDur, 0, 1), w = 124, h = 7, x0 = rd(hx - w / 2), i, j, hot = r < b.teleDur * 0.4, ph = fl(o.t * (hot ? 28 : 14)), wh = r < 0.15 && r > 0.07;
    x0 = cl(x0, 4, P.w - w - 4);
    for (j = 0; j < h; j++) for (i = 0; i < w; i++) { x.fillStyle = wh ? '#ffffff' : j === 0 || j === h - 1 || i === 0 || i === w - 1 ? '#c8342a' : (i + j + 4 - ph % 4) % 4 < 2 ? (i < w * fr ? '#ee6a55' : '#3a0c0e') : (i < w * fr ? '#7a1512' : '#1a0a0c'); x.fillRect(x0 + i, y + j, 1, 1); }
    x.fillStyle = '#ee6a55'; for (i = 0; i < 4; i++) { x.fillRect(x0 - 5 + i, y + i, 1, h - i * 2); x.fillRect(x0 + w + 4 - i, y + i, 1, h - i * 2); }
  }
  function heroBar(x, o, hx, y) {
    var h = o.hero, w = 44, x0 = rd(hx - w / 2), f = cl(h.frac, 0, 1); h.lag = 0;
    x.fillStyle = INK; x.fillRect(x0 - 1, y - 1, w + 2, 5); x.fillStyle = '#1c2a22'; x.fillRect(x0, y, w, 3); x.fillStyle = f > 0.35 ? '#5fae7c' : '#c8342a'; x.fillRect(x0, y, rd(w * f), 3); x.fillStyle = f > 0.35 ? '#a6e0b6' : '#ff8a6a'; x.fillRect(x0, y, rd(w * f), 1);
    if (h.shield > 0) { x.fillStyle = '#c9d3d6'; x.fillRect(x0, y - 3, rd(w * cl(h.shield, 0, 1)), 2); }
  }
  function ring(x, cx, cy, rx, ry, col, t, gap) { var i, n = rd(rx * 4); x.fillStyle = col; for (i = 0; i < n; i++) if ((i + fl(t * 10)) % gap) x.fillRect(rd(cx + cos(i / n * TAU) * rx), rd(cy + sin(i / n * TAU) * ry), 1, 1); }

  // ---------- 한 프레임 ----------
  // o: { t 그림의 시계, tt 벽시계, dt, W, HH, zone, low, scroll, rage, od, cls, col, nk, shx, shy, frozen,
  //      hero { name, frac, shield, ghost, clones, dome, aura, buff, mark, flash }, boss { name, spr, frac, pend, left, tele, teleDur, teleName, pre, appear, flash, open, dead }, label, note }
  //      사냥이면 boss 대신 mobs [{ kind, x, a, hurt, atk, frac, lead, gold, named { s, u }, rose, star, br }], dying [{ kind, x, u }], rival { name, x, a, hurt, atk, frac, s, u, col }. ghosts: 뒤에 선 넋과 옛 관리자
  function frame(C, o) {
    var x = ST.x, hp = heroPose(o), bp = o.boss ? bossPose(o) : null, i, ft = hp.y, bn = o.boss ? o.boss.spr : ''; HUNT = !o.boss;
    x.setTransform(1, 0, 0, 1, 0, 0); x.globalAlpha = 1; x.globalCompositeOperation = 'source-over'; x.filter = 'none'; x.fillStyle = INK; x.fillRect(0, 0, P.w, P.h);
    B.zone = o.zone; P.sx = o.shx | 0; P.sy = o.shy | 0; x.translate(P.sx, P.sy); o.dim = o.boss ? 0.22 : 0.12; bg(x, o.zone, o);
    ghosts(x, o, ft);
    // 발밑: 반사광의 웅덩이는 ②층. 그림자와 예고 띠
    if (bp && !o.boss.twins && o.boss.dead < 1) shadow(x, bp.x - 6, ft + 1, o.boss.fly ? 70 : 118, o.boss.fly ? 0.35 : 0.62); shadow(x, hp.x + 2, ft + 1, 58, 0.66);
    if (o.boss && o.boss.tele > 0) teleBand(x, o, HXD + (P.w - VW) / 2 + 6, ft + 8);
    if (!o.frozen) drawFx(x, o.t, 0);
    o.look = bp ? bossDraw(x, o, bp, bn, ft) : mobsDraw(x, o, ft);
    heroDraw(x, o, hp, ft);
    if (bp && o.boss.tele > 0 && o.look > 0.75) glint(x, bn, bp, bp.w || 0, (A.zones[o.zone] || {}).glow || '#ff7a1a');
    if (o.boss) addsDraw(x, o, ft);
    if (!o.frozen) { drawFx(x, o.t, 1); spellDraw(x,o,hp,bp,ft); }
    ambient(x, o, 1);
    if (A.bg['z' + o.zone].fg) layer(x, A.bg['z' + o.zone].fg, o.scroll);
    if (!o.frozen) heroBar(x, o, HXD + (P.w - VW) / 2 + 2, ft + 19);
    compose(C, o, hp, bp && !o.boss.twins ? bp : null);
    if (!o.frozen) { if (o.boss && !o.boss.nobar) { bossBar(C, o); bossMarks(C, o); } else { P.barBottom = 26; P.barBox = null; tags(C, o); } drawNums(C, o.t, o.boss); label(C, o, hp); }
    return { hx: hp.x, bx: bp ? bp.x : 0 };
  }
  function rimOf(o) { return (A.zones[o.zone] || {}).rim || { color: '#f2ead8', dx: 0, dy: -1 }; }
  function bossDraw(x, o, bp, bn, ft) {   // 관리자: 균열의 빛이 숨 쉬고, 예고 때 달아오른다
    var b = o.boss, R = rimOf(o), e = b.flash, i, u, w, hot = b.tele > 0 ? 0.55 + 0.45 * (bp.w || 0) : 0.42 + 0.2 * sin(o.t * 2.6);
    if (b.twins) {
      o.mp = [];
      b.twins.forEach(function (a) {
        var col = a.side ? '#8fe6f6' : '#ee6a55', p = { n: bn, x: a.x, y: ft, sx: 0.55, sy: 0.55, pose: a.down ? 'hit' : bp.pose, br: bp.br };
        shadow(x, a.x, ft + 1, 60, 0.55);
        actor(x, bn, p, { alpha: a.down ? 0.24 : 1, em: a.down ? 0 : hot, flash: a.down ? null : a.flash || [col, 0.16] });
        if (!a.down) o.mp.push(p);
      });
      return 0;
    }
    if (b.tint && !e) e = [b.tint, 0.16];
    if (b.banner != null) {   // 군기: 등 뒤에 선 깃발 (꺾이면 눕는다). 깃발을 쥔 관리자(70층의 b_warden7)는 제 그림에 이미 깃발이 있어 겹쳐 그리지 않는다. 회복의 빛은 서 있는 동안 오른다
      if (bn !== 'b_warden7') banner(x, o, rd(bp.x + 56), ft + 1, b.banner);
      if (b.banner) { for (i = 0; i < 6; i++) { u = (o.t * 0.8 + i / 6) % 1; x.globalAlpha = 1 - u; x.fillStyle = '#8fd6a2'; x.fillRect(rd(bp.x - 34 + rnd(i + 31) * 68), rd(ft - 8 - u * 130), 2, 3); } x.globalAlpha = 1; }
    }
    actor(x, bn, bp, { alpha: 1 - b.dead, em: hot * (1 - b.dead), rim: [R.color, R.dx, R.dy, 0.6], ink: b.appear > 0 ? cl(b.appear * 1.4, 0, 1) : 0, flash: b.dead > 0 && b.nobar ? ['#ffffff', 0.75 * (1 - b.dead)] : e || (b.tele > 0 && b.tele < 0.05 ? ['#ffffff', 0.9] : b.star ? ['#a88be0', 0.14] : null), out: b.open ? ['#f6e2a0', fl(o.tt * 8) % 2 ? 0.9 : 0.35] : b.ice > 0 ? ['#a8d2ea', 0.55 + 0.25 * sin(o.t * 5)] : b.landed ? ['#f6e2a0', 0.5 + 0.3 * sin(o.t * 12)] : b.aura ? [b.aura, (0.5 + 0.25 * sin(o.t * 4)) * (1 - b.dead)] : null });
    if (b.aura && !b.dead) for (i = 0; i < 14; i++) { u = (o.t * (0.35 + rnd(i) * 0.3) + rnd(i + 8)) % 1; x.globalAlpha = 1 - u; x.fillStyle = i % 3 ? b.aura : '#ffffff'; x.fillRect(rd(bp.x - 60 + rnd(i + 51) * 120), rd(ft - u * 172), i % 2 + 1, 3); } x.globalAlpha = 1;   // 재앙과 최초의 성좌, 초월한 관리자: 제 색의 기운
    if (b.ice > 0) for (i = 0; i < 10; i++) { u = rnd(i + 3); w = 6 + rd(u * 7); line(x, bp.x - 46 + rnd(i + 17) * 92, ft - 14 - rnd(i + 29) * 140, bp.x - 46 + rnd(i + 17) * 92 + (u - 0.5) * 8, ft - 14 - rnd(i + 29) * 140 - w, i % 3 ? '#a8d2ea' : '#eef8ff', i % 2 + 1); }
    if (b.thorns) for (i = 0; i < 16; i++) { u = i / 16 * TAU + o.t * 0.25; line(x, bp.x + cos(u) * 46, ft - 1 + sin(u) * 6, bp.x + cos(u) * 60, ft - 9 + sin(u) * 8, i % 2 ? '#5fae7c' : '#2a6a4c', 1); }
    if (b.scale) { w = 2 + rd(1.5 + 1.5 * sin(o.t * 6)); x.fillStyle = '#ff7a1a'; x.fillRect(rd(bp.x - 24) - w, rd(ft - 82), w * 2 + 1, 1); x.fillRect(rd(bp.x - 24), rd(ft - 82) - w, 1, w * 2 + 1); x.fillStyle = '#ffe9a8'; x.fillRect(rd(bp.x - 25), rd(ft - 83), 3, 3); }
    if (b.fire) for (i = 0; i < 60; i++) { u = (o.t * 2 + rnd(i)) % 1; x.fillStyle = u < 0.4 ? '#ffb23c' : u < 0.7 ? '#d8481a' : '#8f2410'; x.fillRect(rd(rnd(i + 70) * P.w), rd(ft + 4 - u * 16), 2, 3); }
    if (o.hero.mark) { ring(x, bp.x, ft - 84, 24, 24, '#c7b0ee', o.t, 4); ring(x, bp.x, ft - 84, 17, 17, '#8f6fd0', -o.t, 3); }
    return hot;
  }
  function prop(x, n, X, Y, e) { actor(x, n, { pose: 'idle', x: X, y: Y, sx: e.flip ? -1 : 1, sy: 1 }, e); }
  function banner(x, o, X, Y, up) {   // 군기 (p_banner): 천만 물결친다. 꺾이면 바위 받침은 남고 깃대와 천이 왼쪽으로 눕는다
    var n = 'p_banner', s = A.sprites[n], im = img(sprSrc(n)).im, i, l = rd(X) - s.ax, t = rd(Y) - s.ay, a = 30, b = 98, c0 = 40, k = 128;   // a~b: 천이 있는 줄, c0: 천이 시작하는 칸, k: 받침이 시작하는 줄
    x.imageSmoothingEnabled = false;
    if (!up) {
      x.drawImage(im, 0, k, s.cw, s.ch - k, l, t + k, s.cw, s.ch - k);
      x.save(); x.translate(l + s.ax, t + k + 6); x.rotate(-Math.PI / 2); x.scale(1, 1); x.beginPath(); x.rect(-6, -140, 44, 146); x.clip(); x.drawImage(im, 0, 0, s.cw, k, -s.ax, -k, s.cw, k); x.globalAlpha = 0.4; x.drawImage(sil(n, INK), 0, 0, s.cw, k, -s.ax, -k, s.cw, k); x.restore(); x.globalAlpha = 1; return;
    }
    x.drawImage(im, 0, 0, s.cw, a, l, t, s.cw, a); x.drawImage(im, 0, b, s.cw, s.ch - b, l, t + b, s.cw, s.ch - b); x.drawImage(im, 0, a, c0, b - a, l, t + a, c0, b - a);
    for (i = c0; i < s.cw; i += 2) x.drawImage(im, i, a, 2, b - a, l + i, t + a + rd(sin(o.t * 4 - i * 0.11) * 3 * mx(0, i - c0 - 8) / 80), 2, b - a);
  }
  function addsDraw(x, o, ft) {   // 떠 있는 것: 물 구슬(터지기까지의 고리)과 저주의 눈
    (o.boss.adds || []).forEach(function (a, k) {
      var X = rd(a.x), Y = rd(a.y), orb = a.kind === 'orb', i, n = 40, hot = orb && a.u != null && a.u < 0.35;
      prop(x, orb ? 'p_orb' : 'p_eye', X, Y + 16, { em: 0.5 + 0.4 * sin(o.t * 5 + k), flash: orb ? (hot ? ['#ff7a1a', 0.25 + 0.2 * sin(o.t * 20)] : ['#3fb0d8', 0.4]) : null, out: orb ? [hot ? '#ff7a1a' : '#8fe6f6', 0.7] : ['#a88be0', 0.45 + 0.25 * sin(o.t * 3 + k)] });
      if (a.u != null) for (i = 0; i < n * cl(a.u, 0, 1); i++) { x.fillStyle = hot ? '#ff7a1a' : '#e6fbff'; x.fillRect(rd(X + cos(i / n * TAU - 1.57) * 23), rd(Y + sin(i / n * TAU - 1.57) * 19), 1, 1); }
      x.fillStyle = INK; x.fillRect(X - 12, Y + 19, 24, 4); x.fillStyle = '#ee6a55'; x.fillRect(X - 11, Y + 20, rd(22 * cl(a.frac, 0, 1)), 2);
    });
  }
  function bossMarks(C, o) {   // 띠 아래의 표시: 바뀌는 문양(통하는 갈래와 남은 시간), 숨의 수
    if (o.boss.twins) o.boss.twins.forEach(function (a) {
      var k = P.k, y = (FLOOR + P.h - VH - 103) * k, x = a.x * k, fs = rd(13 * P.dpr);
      C.fillStyle = INK; C.fillRect(x - 26 * k, y, 52 * k, 5 * k);
      C.fillStyle = a.down ? '#f6e2a0' : a.side ? '#8fe6f6' : '#ee6a55';
      C.fillRect(x - 25 * k, y + k, rd(50 * k * cl(a.frac, 0, 1)), 3 * k);
      if (a.text) {
        C.font = '700 ' + fs + 'px ' + SF;
        var half = C.measureText(a.text).width / 2 + 4 * P.dpr;
        text(C, a.text, cl(x, half, P.dw - half), y - 4 * P.dpr, C.font, '#f6e2a0', 'center', 3 * P.dpr);
      }
    });
    var b = o.boss, n = P.n, X, Y = (P.barBottom + 4) * P.k, i; if (b.sigil) {   // 문양은 띠의 왼쪽 아래, 예고 판이 뜨는 줄 바로 밑에 둔다 (관리자의 얼굴은 오른쪽 절반에 있다)
      var S = A.sprites.p_sigil, z = P.k, col = b.sigil.ic === 'chain' ? '#8fe6f6' : '#ee6a55'; X = rd(P.barBox[0] * P.dpr + 17 * n + 24 * z); Y += 13 * n + 2 * z; C.save(); C.translate(X, Y + 48 * z); C.scale(z, z); C.imageSmoothingEnabled = false; cell(C, sil('p_sigil', col), S, 'idle', 0, S.ch, 1); cell(C, img(sprSrc('p_sigil')).im, S, 'idle', 0, S.ch, 0); C.restore();
      P.sigilBox = [(X - 23 * z) / P.dpr, Y / P.dpr, (X + 23 * z) / P.dpr, (Y + 54 * z) / P.dpr]; C.fillStyle = 'rgba(7,6,11,.82)'; C.beginPath(); C.arc(X, Y + 25 * z, 11 * n, 0, TAU); C.fill(); icon(C, b.sigil.ic, X - 8 * n, Y + 25 * z - 8 * n, n, null, true); C.fillStyle = INK; C.fillRect(X - 17 * z, Y + 50 * z, 34 * z, 4 * z); C.fillStyle = col; C.fillRect(X - 16 * z, Y + 51 * z, rd(32 * z * cl(b.sigil.u, 0, 1)), 2 * z); Y = (P.barBottom + 4) * P.k;
    } else P.sigilBox = null;
    if (b.pips) for (i = 0; i < b.pips[1]; i++) { X = P.dw / 2 + (i - (b.pips[1] - 1) / 2) * 9 * n; C.fillStyle = INK; C.fillRect(rd(X - 3 * n), rd(Y), 6 * n, 6 * n); C.fillStyle = i < b.pips[0] ? '#d3a84e' : '#3a3340'; C.fillRect(rd(X - 2 * n), rd(Y + n), 4 * n, 4 * n); }
  }
  function mobsDraw(x, o, ft) {   // 사냥: 뒤의 것부터, 맨 앞의 적이 가장 위에
    var R = rimOf(o), k, m, p, q, i, u, a; o.mp = [];
    (o.dying || []).forEach(function (d) { q = mobPose(o, d, 0); a = 1 - d.u; actor(x, q.n, q, { alpha: a, em: 0, flash: ['#ffffff', a * 0.7] }); });
    for (k = o.mobs.length - 1; k >= 0; k--) {
      m = o.mobs[k]; if (m.x > P.w + 90) continue; p = mobPose(o, m, k); if (m.back) p.y = ft - 14; o.mp[k] = p; shadow(x, m.x, ft + 1 - (m.back ? 14 : k % 2 ? 5 : 0), 50, 0.5 * m.a);
      if (m.gold || m.named) for (i = 0; i < 8; i++) { u = (o.t * 0.9 + i / 8) % 1; x.globalAlpha = (1 - u) * m.a; x.fillStyle = m.gold ? (i % 2 ? '#fff3cc' : '#d3a84e') : i % 2 ? '#ee6a55' : '#6a1512'; x.fillRect(rd(m.x - 30 + rnd(i + 11) * 60), rd(ft - 4 - u * 92), 2, 2); } x.globalAlpha = 1;
      actor(x, p.n, p, { alpha: m.a, em: 0.55, rim: [R.color, R.dx, R.dy, 0.45], ink: m.back ? 0.4 : k && !m.front ? 0.16 : 0, flash: m.flash || (m.gold ? ['#f6c65c', 0.36] : m.star ? ['#a88be0', 0.2] : m.rose ? ['#8b9aa3', 0.3] : null), out: m.gold ? ['#f6e2a0', 0.6 + 0.3 * sin(o.t * 7)] : m.named ? ['#ee6a55', 0.6 + 0.3 * sin(o.t * 5)] : m.rose ? ['#b8322a', 0.5] : null });
      if (m.lead && !(o.rival)) lifeBar(x, m.x, p.y - tall(p.n, m.kind + '.idle') - 9, 40, m.frac, o.zc || '#ee6a55');
      if (m.br != null) { u = m.br; for (i = 0; i < 24 * u; i++) { x.fillStyle = '#ffb23c'; x.fillRect(rd(m.x - 30 + cos(i / 24 * TAU) * 9), rd(ft - 50 + sin(i / 24 * TAU) * 9), 2, 2); } }
      if (o.hero.mark && k === 0) { ring(x, m.x, ft - 40, 20, 20, '#c7b0ee', o.t, 4); ring(x, m.x, ft - 40, 14, 14, '#8f6fd0', -o.t, 3); }
    }
    if (o.rival) {   // 숙적: 다른 계열의 헌터가 이쪽을 본다
      m = o.rival; p = { pose: m.atk > 0 ? 'strike' : m.hurt > 0 ? 'hit' : 'idle', x: m.x - (m.atk > 0 ? 14 : 0) + rd(m.hurt * 6), y: ft, sx: -1, sy: 1, rot: 0, br: (o.t * 1.1) % 1 < 0.5 ? 1 : 0 }; shadow(x, m.x, ft + 1, 56, 0.6 * m.a);
      actor(x, m.name, p, { alpha: m.a, em: 0.4, ink: 0.3, flash: m.flash, out: [m.col, 0.6 + 0.25 * sin(o.t * 5)] }); lifeBar(x, m.x, ft - 96, 46, m.frac, '#ee6a55'); if (m.u != null) lifeBar(x, m.x, ft - 101, 46, m.u, m.col, 1);
    }
    return 0;
  }
  function lifeBar(x, cx, y, w, f, col, h) { h = h || 3; cx = rd(cl(cx, w / 2 + 3, P.w - w / 2 - 3) - w / 2); y = rd(y); x.fillStyle = INK; x.fillRect(cx - 1, y - 1, w + 2, h + 2); x.fillStyle = '#2a1a1c'; x.fillRect(cx, y, w, h); x.fillStyle = col; x.fillRect(cx, y, rd(w * cl(f, 0, 1)), h); if (h > 2) { x.fillStyle = 'rgba(255,255,255,.4)'; x.fillRect(cx, y, rd(w * cl(f, 0, 1)), 1); } }
  function tags(C, o) {   // 네임드와 숙적의 이름, 곁에 선 이의 이름 (③층의 글씨)
    var fs = rd(13 * P.dpr); (o.tags || []).forEach(function (g) { var w; C.font = '700 ' + fs + 'px ' + DF; w = C.measureText(g.s).width / 2 + 6 * P.dpr; text(C, g.s, cl(g.x * P.k, w, P.dw - w), mx(fs * 2.2, g.y * P.k), C.font, g.col, 'center', 3.6 * P.dpr); });
    (o.mobs || []).forEach(function (m, k) { if (m.named && m.named.u != null && o.mp && o.mp[k]) { var y = (o.mp[k].y - tall(o.mp[k].n, m.kind + '.idle') - 15) * P.k, w = 46 * P.k; C.fillStyle = INK; C.fillRect(rd(m.x * P.k - w / 2 - P.k), rd(y - P.k), rd(w + 2 * P.k), rd(3 * P.k)); C.fillStyle = '#ee6a55'; C.fillRect(rd(m.x * P.k - w / 2), rd(y), rd(w * cl(m.named.u, 0, 1)), rd(P.k)); } });
  }
  function ghosts(x, o, ft) {   // 뒤에 서는 것: 선대의 잔영, 쉼터의 옛 관리자, 부리는 그림자. 그림이 아직 없으면 넋의 불빛만
    var q = o.portal, i;
    if (q) { ring(x, q.x, q.y, 20, 30, '#a88be0', o.t, 5); ring(x, q.x, q.y, 16, 25, '#8fe6f6', -o.t * 1.3, 4); ring(x, q.x, q.y, 10, 17, '#6a45a8', o.t * 2, 3); }
    (o.ghosts || []).forEach(function (g) {
      var on = g.spr && A.sprites[g.spr], u; if (on && !img(sprSrc(g.spr)).ok) { img(sprEm(g.spr)); on = false; }
      if (on) { put(x, g.spr, (x.globalAlpha = g.a, sil(g.spr, g.col)), { pose: 'idle', x: g.x, y: ft - 2 - rd(1.5 * sin(o.t * 1.3)), sx: g.flip ? -1 : 1, sy: 1 }); x.globalAlpha = g.a * 0.5; put(x, g.spr, img(sprSrc(g.spr)).im, { pose: 'idle', x: g.x, y: ft - 2 - rd(1.5 * sin(o.t * 1.3)), sx: g.flip ? -1 : 1, sy: 1 }); }
      for (i = 0; i < 6; i++) { u = (o.t * 0.35 + i / 6) % 1; x.globalAlpha = 0.7 * (1 - u) * g.a; x.fillStyle = g.col; x.fillRect(rd(g.x - 18 + rnd(i + 21) * 36), rd(ft - 8 - u * 84), 2, 2); } x.globalAlpha = 1;
    });
  }
  // 전투 기록에서 넘긴 시전 시각만 사용한다. 연출 때문에 전투 난수가 바뀌지 않는다.
  var sigils = {
    thrust:'dart f9d48e 1', slam:'quake ffb54c 5', pierce:'beam ffaa55 1', guard:'guard e6b46a 3',
    sweep:'cut ff863c 2', roar:'aura ff6738 6', javelin:'dart fca846 2', fault:'quake f56d29 9', standard:'flag f24c29 3',
    aw_spear:'sky ffc05a 3', aw_shield:'guard ffd450 6', aw_fist:'quake ff5e26 14',
    bolt:'dart a5beff 1', pillar:'spike ab88fa 3', judgment:'arc ffc968 3', frost:'spike 75dfff 6',
    chain:'arc 81bafa 2', focus:'aura 8cc6ff 4', transmute:'coin ffd262 4', meteor:'rock ff6334 9', prism:'guard 78e2ff 4',
    aw_fire:'rock ff390d 15', aw_frost:'spike 5eafff 12', aw_thunder:'arc bc89ff 6',
    slash:'cut c5a2ee 1', moonfall:'cut c27fff 3', shadowstep:'shade 9264ff 2', mark:'seal ef588b 4',
    flurry:'cut af4eff 6', vanish:'shade 895fff 1', plunder:'coin e297fc 5', echoCut:'shade c8a4ff 3', snare:'seal 9a70e6 7',
    aw_shade:'shade ae69ff 6', aw_night:'aura 7f63ff 9', aw_dagger:'dart d4a0ff 12',
    strike:'dart 6dfbd0 1', earthborn:'spike 53d5a6 4', pact:'seal 98f5c6 5', ward:'guard 54ddaf 5',
    charge:'dart 66ffc4 4', harvest:'coin 93edd1 6', rest:'aura 77c0c2 3', wolf:'shade 61efce 2', briar:'spike 6ac568 8',
    aw_lord:'flag 36f9ae 6', aw_binder:'seal 36ffaa 8', aw_legion:'shade 5bebb9 5',
    ray:'dart fff195 1', halo:'halo ffd241 2', verdict:'sky ffc226 1', aegis:'guard ffd541 4',
    sanctum:'field ffd775 8', lumen:'beam ffea84 3', tithe:'coin ffdf58 7', bell:'halo fbea97 4', cross:'cut ffd55b 4',
    burst:'bloom ffe395 6', vent:'spark 68eaff 3',
    aw_dawn:'blades ffe39a 5', aw_bastion:'rampart ffefaa 5', aw_sun:'halo ffa724 7',
    rivet:'dart 6cdcff 1', drone:'bot 36e3ff 2', rail:'beam 44f4ff 2', turret:'gun 4ee4ff 1',
    magnet:'guard 6bc2ff 7', overload:'quake ff7237 12', scrap:'coin fca24b 3', jam:'arc 4af0fe 4', slug:'dart ff9146 3',
    aw_sat:'beam 48e2ff 5', aw_factory:'gun ffad48 3', aw_storm:'bot 73dfff 6'
  };
  Object.keys(sigils).forEach(function (k) { var a = sigils[k].split(' '); sigils[k] = [a[0], '#' + a[1], +a[2]]; });
  function spellDraw(x, o, hp, bp, ft) {
    var targets = bp ? [bp] : (o.mp || []).filter(Boolean), hx = hp.x + 11, hy = ft - 45,
      bx = targets.length ? targets[0].x : hx + 122, by = ft - (bp ? 58 : 32), pet = o.pet;
    function line(c, w, X, Y, a, b) {
      x.beginPath(); x.moveTo(X,Y); x.lineTo(a,b); x.lineWidth = w; x.strokeStyle = c; x.stroke();
    }
    function ring(c, w, X, Y, r, ratio) {
      x.beginPath(); x.ellipse(X,Y,r,r*ratio,0,0,TAU); x.lineWidth = w; x.strokeStyle = c; x.stroke();
    }
    function ray(c, w, X, Y, a, b) {
      x.save(); x.globalAlpha *= .27; line(c,w*2.5,X,Y,a,b); x.restore();
      line(c,w,X,Y,a,b); line('#fffbdc',mx(1,w*.28),X,Y,a,b);
    }
    function arc(c, X, Y, a, b, seed) {
      var i, h, v, m, n;
      for (i=1; i<=8; i++) {
        h = i/8; v = i===8 ? 0 : sin(seed*7 + i*13.9 + fl(o.t*19))*12;
        m = X + (a-X)*h + v*.76; n = Y + (b-Y)*h + v;
        ray(c,2.4,i===1 ? X : sx,i===1 ? Y : sy,m,n);
        var sx=m, sy=n;
      }
    }
    function diamond(c, X, Y, r, h) {
      x.fillStyle=c; x.beginPath(); x.moveTo(X,Y-h); x.lineTo(X+r,Y); x.lineTo(X,Y+h); x.lineTo(X-r,Y); x.fill();
    }
    x.save(); x.globalCompositeOperation='lighter';
    (o.spells || []).forEach(function (p) {
      var v=sigils[p.id], age=o.t-p.at, u=age/p.dur;
      if (!v || u<0 || u>=1) return;
      var k=v[0], c=v[1], n=v[2], i, a, b, y, z, r, t, j, m, q, d=mx(0,sin(u*3.14159));
      x.save(); x.globalAlpha=mn(1,age*23,(p.dur-age)*4)*(o.low ? .36 : .85);
      if (k==='bloom' || k==='blades') {
        // 영창은 아래에서 솟은 검이 교차한다. 심판은 붙인 표식 여섯 개가 안으로 접혔다 펼쳐진다.
        for (i=0;i<n;i++) {
          a = k==='blades' ? (i-2)*.32 : i*TAU/6 + u;
          r = k==='blades' ? 65 + 25*d : 12 + 37*d;
          b = k==='blades' ? bx + (i-2)*15 : bx; y = k==='blades' ? ft + 8 - 28*d : by;
          m = b + sin(a)*r; q = y - cos(a)*r;
          ray(c, 3*d + .5, b,y,m,q);
          line(c,2,b-8*cos(a),y-8*sin(a),b+8*cos(a),y+8*sin(a));
          diamond('#fff9cd',m,q,2,5);
        }
        ring(c,1.5,bx,ft-3,10+58*u,.22);
      } else if (k==='rampart') {
        for (i=-2;i<=2;i++) {
          b=hx+i*18; y=ft-(50-6*Math.abs(i))*d;
          ray(c,2,b-8,ft,b-8,y); line(c,3,b-8,y,b+6,y);
          diamond(c,b,y+12,3,7);
        }
      } else if (k==='spark') {
        for (i=0;i<3;i++) {
          t=targets[i]; b=t ? t.x : bx + 16*i;
          arc(c,hx+12,hy-26,b,by+7*i,i);
          ring(c,1.5,b,by,4+21*u,1);
        }
      } else if (k==='beam' || k==='sky') {
        for (i=0;i<n;i++) {
          b=bx+(i-(n-1)/2)*21; y=k==='sky' ? -5 : hy;
          a=k==='sky' ? b : p.id==='rail' || p.id==='aw_sat' ? b+58 : hx;
          ray(c, (k==='sky' ? 14 : 6)*d+.25,a,a>bx && k==='beam' ? -5 : y,b, k==='sky' ? ft : by);
        }
        if (k==='sky') { ray(c,4*d+1,bx-29,by-36,bx+29,by-36); ring(c,2,bx,by-36,25*d,1); }
        ring(c,2,bx,ft,14+42*u,.23);
      } else if (k==='arc' || k==='bot' || k==='gun') {
        for (i=0;i<n;i++) {
          t=targets[i%targets.length]; b=t ? t.x : bx; a=hx+i*22; y=hy;
          if (k==='arc') {
            if (p.id!=='chain') { a=b+(i-(n-1)/2)*38; y=-3; }
            else if (i) { a=bx; y=by; b=targets[i] ? targets[i].x : bx+24; }
            arc(c,a,y,b,by+i*3,i);
          } else {
            y=k==='bot' ? hy-38+sin(age*11+i)*11 : ft-17; a+=k==='bot' ? 26+u*48 : 25;
            x.save(); x.globalCompositeOperation='source-over'; x.fillStyle='#16273a'; x.fillRect(a-9,y-6,19,13);
            x.fillStyle='#b1c5ce'; x.fillRect(a-7,y-5,15,3); x.fillRect(a+7,y-3,10,4); x.fillStyle=c; x.fillRect(a-4,y,9,3);
            if (k==='gun') { line('#909caa',4,a,y+5,a-10,ft); line('#909caa',4,a,y+5,a+9,ft); }
            else line(c,2,a-15,y-7,a+14,y-7);
            x.restore();
            if (k==='bot') arc(c,a+8,y,b,by,i);
            else for (j=0;j<3;j++) { q=(age*2+i*.31+j*.23)%1; m=a+14+(b-a-14)*q; z=y+(by-y)*q; ray(c,2,m-8,z+2,m,z); }
          }
        }
      } else if (k==='spike' || k==='quake' || k==='rock') {
        if (k==='rock') {
          t=mn(1,u*3); a=bx+(1-t)*92; y=ft-12-(1-t)*165;
          if (t<1) { ray(c,16,a,y,a+30,y-62); diamond('#fff5b3',a,y,13,18); }
          else { x.save(); x.globalCompositeOperation='source-over'; x.fillStyle='#2e1720'; x.beginPath(); x.ellipse(bx,ft,48,9,0,0,TAU); x.fill(); x.restore(); }
        }
        if (k!=='rock' || u>=.31) {
          ring(c,3,bx,ft,20+59*u,.2);
          for (i=0;i<n;i++) {
            a=(i-(n-1)/2)*mn(16,124/n); r=(24+19*sin(i*11)+n*2)*d;
            if (k==='spike') { diamond(c,bx+a,ft-r*.62,6,r*.78); line('#edffff',1,bx+a,ft-r*1.3,bx+a-4,ft-6); }
            else { ray(c,2,bx+a,ft-5-r,bx+a*1.35,ft-r*1.5-6); line(c,1.5,bx,ft,bx+a,ft+sin(i)*8); }
          }
        }
      } else if (k==='cut' || k==='shade') {
        for (i=0;i<n;i++) {
          a=i*2.4+u*2; b=bx+cos(a)*23; y=by+sin(a)*19;
          if (k==='shade') { x.save(); x.globalAlpha*=.45; x.translate((b-hp.x)*mn(1,u*2+i*.1)-13,sin(a)*9); put(x,o.hero.name,sil(o.hero.name,c),hp); x.restore(); }
          x.beginPath(); x.arc(b,y,38*d,a,a+1.96); x.strokeStyle=c; x.lineWidth=3; x.stroke();
          if (p.id==='cross') ray(c,2,bx,by,bx+cos(i*TAU/4+.8)*54,by+sin(i*TAU/4+.8)*54);
        }
      } else if (k==='dart' || k==='coin') {
        for (i=0;i<n;i++) {
          t=cl(u*1.7-i*.04,0,1); a=hx+(bx-hx)*t; y=hy+(by-hy)*t+sin(i*4)*18;
          if (k==='coin') { a=bx+(hx-bx)*u; y=by-50*d+i*6; diamond(c,a,y,4,6); }
          else { ray(c,2,a-16,y+2,a,y); diamond(c,a,y,7,3); }
        }
      } else {
        b=k==='seal'||k==='halo' ? bx : hp.x; y=k==='field' ? ft : k==='seal'||k==='halo' ? by : hy;
        r=k==='field' ? 74+4*sin(age*5) : k==='guard' ? 42 : 23+27*u;
        if (k==='flag') { line('#ffe2aa',2,b-24,ft,b-24,ft-104); x.fillStyle=c; x.fillRect(b-23,ft-103,26+sin(u*8)*6,15); }
        z=k==='field' ? .22 : 1;
        ring(c,2,b,y,r,z); ring(c,1,b,y,r*.85,z);
        for (i=0;i<n;i++) {
          a=age*2+i*TAU/n; m=b+cos(a)*r; q=y+sin(a)*r*z;
          if (k==='field') line(c,1,m,q,m,q-18-14*sin(a));
          if (k==='guard' || k==='seal') line(c,1.6,m,q,b+cos(a+TAU/n)*r,y+sin(a+TAU/n)*r);
          if (k==='halo') ring(c,1,b,y,9+i*9+u*18,.45);
          diamond(c,m,q,3,6);
        }
      }
      x.restore();
    });
    if (o.locks) {
      x.save(); x.globalAlpha=o.low ? .32 : .76;
      for (var li=0;li<4;li++) {
        var ang=li*TAU/4+(o.low ? 0 : o.t*.7), rad=29-o.locks*2;
        line('#83edff',2,bx+cos(ang)*rad,by+sin(ang)*rad,bx+cos(ang)*(rad-7),by+sin(ang)*(rad-7));
      }
      ring('#6be9ff',1,bx,by,rad-2,1); x.restore();
    }
    if (pet && pet.pulse>=0 && pet.pulse<.75) {
      var u=pet.pulse/.75, col=pet.col, cx=hp.x-45, cy=ft-42, i,
        family=['dragon','wolf','falcon','tiger','fox','lynx','tortoise','whale','stag','phoenix','bee','hare'].indexOf(pet.kind);
      x.globalAlpha=(o.low ? .3 : .85)*sin(u*Math.PI);
      for (i=0;i<1+family%3;i++) {
        if (family<3) ray(col,2,cx,cy,bx,by+9*i);
        else if (family<6) arc(col,cx,cy,bx,by+7*i,i);
        else if (family<9) ring(col,2,hp.x,hy,24+14*u+i*6,1.12);
        else diamond(col,cx+u*48+i*8,cy-34*sin(u*3.14)+i*7,4,8);
      }
    }
    x.restore();
  }
  function heroDraw(x, o, hp, ft) {   // 헌터: 잔상(뛰어드는 동안) → 몸 → 두른 것
    var hn = o.hero.name, i, u, q, s = o.t - H.strike, far = FAR[o.cls], R = rimOf(o); if (s >= 0 && s < 0.12 && !far) { q = reach(); [[0.62, 0.22], [0.36, 0.4]].forEach(function (g) { x.globalAlpha = g[1] * (1 - s / 0.12); put(x, hn, sil(hn, fam(o)[0]), { pose: any(hn, 'dash', 'windup'), x: hp.x - q * g[0], y: hp.y }); }); x.globalAlpha = 1; }
    if (o.od) for (i = 2; i >= 1; i--) { x.globalAlpha = 0.24 / i; put(x, hn, sil(hn, '#ff9a3a'), { pose: hp.pose, x: hp.x - i * 5, y: hp.y, br: hp.br }); }
    if (o.hero.clones) for (i = -1; i <= 1; i += 2) { x.globalAlpha = 0.42; put(x, hn, sil(hn, '#4a5a8a'), { pose: hp.pose, x: hp.x + i * 24, y: hp.y - 3 }); }
    x.globalAlpha = 1; if (o.hero.sum) summit(x, o, hp, ft);
    actor(x, hn, hp, { alpha: o.hero.ghost ? 0.4 : 1, em: far ? 0.75 : 0.5, rim: [R.color, 1, 1, 0.62], flash: o.hero.flash, out: o.od ? ['#ff9a3a', 0.55 + 0.3 * sin(o.tt * 9)] : null });
    if (o.hero.aura) ring(x, hp.x + 2, ft - 42, 34, 48, '#e8f0ff', o.t, 4);
    if (o.hero.dome) { ring(x, hp.x + 2, ft - 38, 44, 50, '#f6e2a0', o.t, 5); ring(x, hp.x + 2, ft - 38, 42, 48, '#d3a84e', -o.t, 3); }
    if (o.hero.buff || o.od) for (i = 0; i < 9; i++) { u = (o.t * 1.3 + i / 9) % 1; x.globalAlpha = 1 - u; x.fillStyle = o.od ? (i % 2 ? '#ffe9a8' : '#ff7a1a') : i % 2 ? '#ffffff' : o.col; x.fillRect(rd(hp.x - 22 + rnd(i + 9) * 46), rd(ft - u * 82), 1, 4); } x.globalAlpha = 1;
    if (hp.pose === 'windup') glint(x, hn, hp, hp.w || 0, fam(o)[0]);
    // 소환한 넋과 곁의 짐승: 제자리에서 오르내리고, 칠 때 앞으로 튄다
    (o.summons || []).forEach(function (g, k) { prop(x, g.lord ? 'p_lord' : 'p_wisp', HXD + (P.w - VW) / 2 + (g.lord ? -52 : 50 + k * 26) + (g.atk ? 9 : 0), ft - (g.lord ? 8 : 6 + k % 2 * 7) + 2 * sin(o.t * 3 + k), { alpha: 0.92 * g.a, em: 0.5 + 0.35 * sin(o.t * 4 + k), rim: [R.color, R.dx, R.dy, 0.4] }); });
    if (o.pet) window.ART.familiar(x, o.pet.kind, hp.x - 45, ft - 42 + 3*sin(o.t*2.1), 1.42, o.t, o.low ? -1 : o.pet.pulse);
    if (o.legion > 0) for (i = 0; i < 9; i++) { u = (o.t * 0.9 + i / 9) % 1; prop(x, 'p_pet', HXD + 20 + u * 300, ft - 12 - sin(u * 3.14) * (28 + rnd(i) * 46) - rnd(i + 5) * 20, { alpha: 0.85 * mn(1, o.legion, u * 6, (1 - u) * 5), em: 0.8 }); }
  }
  // 정상에 선 헌터의 기운 (미래의 나): 하늘로 솟는 빛기둥, 등 뒤의 빛 날개, 머리 위의 관, 도는 고리, 발밑의 원
  function summit(x, o, hp, ft) {
    var X = hp.x + 2, cy = ft - 42, pulse = 0.5 + 0.5 * sin(o.t * 7), i, j, q, sd, sp, len, u, ax, ay, bx, by, col;
    x.globalCompositeOperation = 'lighter'; [[26, 0.1], [17, 0.12], [8, 0.2]].forEach(function (g) { x.globalAlpha = g[1] + 0.05 * pulse; x.fillStyle = '#d3a84e'; x.fillRect(X - g[0], 0, g[0] * 2, ft + 4); }); x.globalAlpha = 1; x.globalCompositeOperation = 'source-over';
    for (i = 0; i < 6; i++) {
      sd = i < 3 ? -1 : 1; q = i % 3; sp = 0.5 + 0.5 * sin(o.t * 3 + q * 1.3 + (sd > 0 ? 0.8 : 0)); len = 50 + q * 17 + sp * 7; col = q === 1 ? '#fff3cc' : q ? o.col : '#f6c65c'; ax = X + sd * 7; ay = cy + 5;
      for (j = 1; j <= 12; j++) { u = j / 12; bx = X + sd * 7 * (1 - u) * (1 - u) + 2 * u * (1 - u) * sd * len * 0.5 + u * u * sd * len; by = (1 - u) * (1 - u) * (cy + 5) + 2 * u * (1 - u) * (cy - 24 - q * 15 - sp * 4) + u * u * (cy - 49 + q * 25); x.globalAlpha = (0.9 - q * 0.15) * (1 - u * 0.5); line(x, ax, ay, bx, by, col, u < 0.5 ? 3 : 2); if (q < 2 && u < 0.7) line(x, ax, ay, bx, by, '#ffffff', 1); if (j % 3 === 0) line(x, bx, by, bx + sd * 4, by + 9 - q * 2, col, 1); ax = bx; ay = by; }
    }
    x.globalAlpha = 1; ring(x, X, ft - 100, 18, 5, '#f6e2a0', 0, 99); ring(x, X, ft - 101, 18, 5, '#ffffff', o.t, 3);
    ring(x, X, cy, 42, 57, '#f6c65c', o.t * 2, 3); ring(x, X, cy, 50, 64, o.col, -o.t * 1.6, 4); ring(x, X, ft + 4, 52, 10, '#f6e2a0', 0, 99); ring(x, X, ft + 4, 40, 7, '#d3a84e', o.t, 4);
    for (i = 0; i < 16; i++) { u = (o.t * (0.5 + rnd(i) * 0.5) + rnd(i + 60)) % 1; x.globalAlpha = 1 - u; x.fillStyle = i % 3 ? '#f6c65c' : '#ffffff'; x.fillRect(rd(X - 34 + rnd(i + 9) * 68), rd(ft - u * 120), 1 + i % 2, 3); } x.globalAlpha = 1;
  }
  function glint(x, n, p, u, col) { var j = A.sprites[n].joints[p.pose], s = A.sprites[n], X, Y, l = 2 + rd(u * 4); if (!j || !j.tip) return; X = rd(p.x + j.tip[0] - s.ax); Y = rd(p.y + j.tip[1] - s.ay); x.fillStyle = col; x.fillRect(X - l, Y, l * 2 + 1, 1); x.fillRect(X, Y - l, 1, l * 2 + 1); x.fillStyle = '#ffffff'; x.fillRect(X - 1, Y, 3, 1); x.fillRect(X, Y - 1, 1, 3); }

  // ---------- ② 무대를 얹고 빛을 더한다 ----------
  function glow(C, X, Y, r, col, a) {   // 무대의 점 좌표
    var k = 'g:' + col, q = CACHE[k], g; if (a <= 0.01) return; if (!q) { q = CACHE[k] = mk(64, 64); g = q.x.createRadialGradient(32, 32, 0, 32, 32, 32); g.addColorStop(0, col); g.addColorStop(1, 'rgba(0,0,0,0)'); q.x.fillStyle = g; q.x.fillRect(0, 0, 64, 64); }
    C.globalAlpha = mn(1, a); C.drawImage(q.cv, (X - r) * P.k, (Y - r) * P.k, r * 2 * P.k, r * 2 * P.k);
  }
  function compose(C, o, hp, bp) {
    var k = P.k, w = P.w, h = P.h, p, i, f, u, g, D = 5, lx0, Z = A.bg['z' + o.zone], pulse = 0.5 + 0.5 * sin(o.t * 1.7), ft = hp.y, gc = (A.zones[o.zone] || {}).glow || '#ff7a1a', ga = gc === '#ff7a1a' ? 1 : 0.8;
    C.setTransform(1, 0, 0, 1, 0, 0); C.globalAlpha = 1; C.globalCompositeOperation = 'source-over'; C.filter = 'none'; C.shadowBlur = 0;
    if (P.exact) { C.imageSmoothingEnabled = false; C.drawImage(ST.cv, 0, 0, w * k, h * k); }
    else { p = Math.ceil(k); if (!UP) UP = mk(w * p, h * p); if (UP.cv.width !== w * p || UP.cv.height !== h * p) { UP.cv.width = w * p; UP.cv.height = h * p; } UP.x.imageSmoothingEnabled = false; UP.x.drawImage(ST.cv, 0, 0, w * p, h * p); C.imageSmoothingEnabled = true; C.imageSmoothingQuality = 'high'; C.drawImage(UP.cv, 0, 0, P.dw, P.dh); }
    if (!o.low) {   // 빛나는 곳만 작게 줄여 그렸다가 부드럽게 키워 더한다. 인물은 검은 실루엣으로 빛을 가린다
      lx0 = LT.x; if (LT.cv.width !== Math.ceil(w / D) || LT.cv.height !== Math.ceil(h / D)) { LT.cv.width = Math.ceil(w / D); LT.cv.height = Math.ceil(h / D); }
      lx0.setTransform(1, 0, 0, 1, 0, 0); lx0.globalAlpha = 1; lx0.globalCompositeOperation = 'source-over'; lx0.fillStyle = '#000000'; lx0.fillRect(0, 0, LT.cv.width, LT.cv.height); lx0.setTransform(1 / D, 0, 0, 1 / D, P.sx / D, P.sy / D); lx0.imageSmoothingEnabled = true;
      lx0.globalAlpha = 0.6 + 0.25 * pulse; layer(lx0, Z.mid, o.scroll, true); layer(lx0, Z.near, o.scroll, true); layer(lx0, Z.floor, o.scroll, true); lx0.globalAlpha = 1;
      if (bp) put(lx0, o.boss.spr, sil(o.boss.spr, '#000000'), bp); (o.mp || []).forEach(function (q) { put(lx0, q.n, sil(q.n, '#000000'), q); }); put(lx0, o.hero.name, sil(o.hero.name, '#000000'), hp);
      if (bp) { lx0.globalAlpha = (o.boss.tele > 0 ? 1 : 0.7) * (1 - o.boss.dead); put(lx0, o.boss.spr, img(sprEm(o.boss.spr)).im, bp); } lx0.globalAlpha = 0.7; (o.mp || []).forEach(function (q) { put(lx0, q.n, img(sprEm(q.n)).im, q); }); put(lx0, o.hero.name, img(sprEm(o.hero.name)).im, hp); lx0.globalAlpha = 1; if (!o.frozen) { lx0.globalAlpha = 0.75; drawGlowFx(lx0, o.t); }
      C.globalCompositeOperation = 'lighter'; C.globalAlpha = 0.5; C.imageSmoothingEnabled = true; C.imageSmoothingQuality = 'high'; C.drawImage(LT.cv, 0, 0, LT.cv.width * D * k, LT.cv.height * D * k);
      glow(C, hp.x + 10, ft + 2, 46, gc, (0.16 + 0.06 * pulse) * ga); if (bp) glow(C, bp.x - 20, ft + 2, 80, gc, (0.2 + 0.08 * pulse) * ga); if (bp && o.boss.ramp) glow(C, bp.x, ft - 80, 110, '#ee6a55', mn(0.45, 0.08 + 0.05 * o.boss.ramp)); (o.mobs || []).forEach(function (m) { if (m.gold) glow(C, m.x, ft - 36, 56, '#f6c65c', 0.3); else if (m.named) glow(C, m.x, ft - 40, 62, '#ee6a55', 0.26); }); if (o.legion > 0 || (o.summons || []).length) glow(C, hp.x + 40, ft - 24, 54, '#8fe6f6', 0.16); if (o.hero.sum) { glow(C, hp.x, ft - 46, 110, '#d3a84e', 0.42 + 0.06 * sin(o.t * 9)); glow(C, hp.x, ft, 60, '#fff3cc', 0.3); } if (o.od) glow(C, hp.x, ft - 40, 74, '#ff9a3a', 0.26 + 0.08 * sin(o.tt * 9));
      if (!o.frozen) for (i = 0; i < FX.length; i++) { f = FX[i]; u = (o.t - f.t) / f.d; if (u < 0 || u >= 1) continue; if (f.k === 'burst') { glow(C, f.x, f.y, 40 * f.z, '#fff3cc', 0.75 * (1 - u)); glow(C, f.x, f.y, 84 * f.z, f.c === '#f6c65c' ? '#ff9a3a' : f.c, 0.34 * (1 - u)); } else if (f.k === 'pillar') glow(C, f.x, f.y - 20, 60, f.c, 0.6 * (1 - u)); else if (f.k === 'zig') glow(C, f.x, f.y, 74, f.c[0], 0.6 * (1 - u)); else if (f.k === 'shot' || f.k === 'wisp') glow(C, f.x, f.y, 34, f.c[0], 0.3 * (1 - u)); else if (f.k === 'slash') glow(C, f.x + 40 * f.z, f.y, 70 * f.z, f.c[0], 0.3 * (1 - u)); }
      C.globalCompositeOperation = 'source-over'; C.globalAlpha = 1;
    }
    g = C.createRadialGradient(P.dw / 2, P.dh * 0.55, P.dh * 0.5, P.dw / 2, P.dh * 0.5, P.dw * 0.62); g.addColorStop(0, 'rgba(5,4,8,0)'); g.addColorStop(1, 'rgba(5,4,8,.62)'); C.fillStyle = g; C.fillRect(0, 0, P.dw, P.dh);
    g = C.createLinearGradient(0, 0, 0, P.dh * 0.24); g.addColorStop(0, o.boss ? 'rgba(5,4,8,.6)' : 'rgba(5,4,8,.32)'); g.addColorStop(1, 'rgba(5,4,8,0)'); C.fillStyle = g; C.fillRect(0, 0, P.dw, P.dh * 0.24);   // 관리자 띠 뒤를 눌러 글씨가 읽히게
    if (o.pulse > 0) { g = C.createRadialGradient(P.dw / 2, P.dh / 2, P.dh * 0.35, P.dw / 2, P.dh / 2, P.dw * 0.62); g.addColorStop(0, 'rgba(150,20,16,0)'); g.addColorStop(1, 'rgba(150,20,16,' + (o.pulse * 1.1).toFixed(3) + ')'); C.fillStyle = g; C.fillRect(0, 0, P.dw, P.dh); }
  }
  function drawGlowFx(x, t) { var i, f, u; for (i = 0; i < FX.length; i++) { f = FX[i]; u = (t - f.t) / f.d; if (u < 0 || u >= 1) continue; if (f.k === 'slash') { strip(x, 'slash_outer', f.c[0], frameOf('slash_outer', u), f.x, f.y, f.z, f.a, f.fy); strip(x, 'slash_inner', f.c[1], frameOf('slash_inner', u), f.x, f.y, f.z, f.a, f.fy); } else if (f.k === 'burst') strip(x, 'burst', f.c, frameOf('burst', u), f.x, f.y, f.z, 0); } }

  // ---------- ③ 스킬 리본과 큰 한 마디 ----------
  function setLabel(o) { var L = { s: o.s, big: o.big, aw: o.aw, ic: o.ic, col: o.col, t: o.tt, d: o.big ? 1.1 : o.aw ? 1.3 : 0.93 }; if (o.low) LOW = L; else LAB = L; }   // low: 고유 능력의 이름 (v14.1). 스킬 이름 띠의 바로 아랫줄이라 서로를 지우지 않고, 좁은 창에서도 왼쪽 위의 층 이름표에 가리지 않는다
  function label(x, o, hp) { if (LAB && o.tt - LAB.t > LAB.d) LAB = null; if (LOW && o.tt - LOW.t > LOW.d) LOW = null; if (LAB) ribbon(x, o, hp, LAB, 0); if (LOW) ribbon(x, o, hp, LOW, 1); }
  function ribbon(x, o, hp, L, row) {
    var e = o.tt - L.t, u, fs, w, h, X, Y, n = P.n, dpr = P.dpr, k = P.k, iw;
    u = mn(1, e / 0.08, (L.d - e) / 0.15); x.save(); x.globalAlpha = mx(0, u);
    if (L.big) {
      fs = rd(mx(22, 24 * mn(1.2, o.nk)) * dpr); x.font = '900 ' + fs + 'px ' + DF; if ('letterSpacing' in x) x.letterSpacing = rd(fs * 0.3) + 'px'; w = x.measureText(L.s).width; X = P.dw / 2; Y = P.barBottom * k + fs * 1.9;
      x.globalAlpha *= 0.85; part(x, 'brush_long', X - w * 0.95, Y - fs * 1.15, w * 1.9, fs * 1.7); x.globalAlpha = mx(0, u); text(x, L.s, X + fs * 0.15, Y, x.font, '#f2e2c5', 'center', fs * 0.24); if ('letterSpacing' in x) x.letterSpacing = '0px';
    } else {
      fs = rd(14 * mn(1.4, o.nk) * dpr); x.font = '700 ' + fs + 'px ' + SF; iw = L.ic ? 11 * n : 0; w = x.measureText(L.s).width + iw + 22 * dpr; h = rd(24 * mn(1.4, o.nk) * dpr); X = cl((HXD + (P.w - VW) / 2) * k - w / 2, 8 * dpr, P.dw - w - 8 * dpr); Y = (hp.y - 104) * k - h + row * (h + 3 * dpr) + (1 - mn(1, e / 0.08)) * 6 * dpr;
      if (P.dw / dpr < 520) {
        fs = rd(12*dpr); h = rd(20*dpr); x.font = '700 ' + fs + 'px ' + SF;
        w = x.measureText(L.s).width + iw + 22*dpr; X = 8*dpr;
        Y = mx(52*dpr, P.barBottom*k + 3*dpr) + row*(h + 2*dpr);
      }
      x.fillStyle = 'rgba(11,10,16,.86)'; x.beginPath(); x.moveTo(X, Y); x.lineTo(X + w, Y); x.lineTo(X + w - 7 * dpr, Y + h); x.lineTo(X + 0, Y + h); x.closePath(); x.fill(); x.fillStyle = L.col; x.fillRect(X, Y, 3 * dpr, h); x.fillStyle = L.aw ? '#d3a84e' : 'rgba(255,236,190,.28)'; x.fillRect(X + 3 * dpr, Y, w - 3 * dpr, dpr); if (L.aw) x.fillRect(X, Y + h - dpr, w - 7 * dpr, dpr);
      if (L.ic) icon(x, L.ic, X + 8 * dpr, Y + h / 2 - 4.5 * n, n); text(x, L.s, X + 9 * dpr + iw, Y + h / 2 + fs * 0.36, '700 ' + fs + 'px ' + SF, L.aw ? '#f6e2a0' : IVORY);
    }
    x.restore();
  }
  function sub(x, s, u) {   // 관리자의 대사 자막: 띠 아래 가운데
    var fs = rd(15 * P.dpr); x.save(); x.globalAlpha = cl(mn(u / 0.08, (1 - u) / 0.12), 0, 1); text(x, '\u201c' + s + '\u201d', P.dw / 2, (P.barBottom + 22) * P.k, '600 ' + fs + 'px ' + DF, '#f2d9c0', 'center', 4 * P.dpr); x.restore();
  }
  function note(x, s, y, col) { var fs = rd(13 * P.dpr); text(x, s, (HXD + (P.w - VW) / 2) * P.k, y * P.k, '700 ' + fs + 'px ' + SF, col || '#edd8b2', 'center', 3.4 * P.dpr); }

  // ---------- 초월 컷인 (Style B, 설계서 5.7절) ----------
  // 덮개가 화면 전체를 0.92 로 덮고(뒤에 무엇이 남아 있어도 샐 수 없다), 그림은 높이 72% 의 띠를 cover 로 채운다
  var CT = null;
  function cut(C, dw, dh, q, im) {   // q: { k 흐른 시간, T 길이, a, b, low }
    var k = q.k, T = q.T, dpr = window.devicePixelRatio || 1, out = 0.45, bh = rd(dh * 0.72), yc, ow = 1, j, xw, iw, ih, z, sw, sh, sx, sy, pk, fs, tx, ty, g, w, u, i, bx, by, ls = 'letterSpacing' in C, h1, s = mx(1, rd(dw / VW));
    if (!DF || DF === 'serif') { g = getComputedStyle(document.documentElement); DF = g.getPropertyValue('--disp') || 'serif'; SF = g.getPropertyValue('--serif') || 'sans-serif'; }
    C.save(); C.setTransform(1, 0, 0, 1, 0, 0); C.globalCompositeOperation = 'source-over'; C.globalAlpha = 1; C.shadowBlur = 0; C.filter = 'none';
    if (q.low) ow = cl(mn(k / 0.2, (T - k) / 0.2), 0, 1);
    else if (k > T - out) {   // 나갈 때: 먹 번짐이 왼쪽에서 닦아 간다. 덮개와 띠와 글자가 같은 경계로 걷힌다
      xw = dw * 1.16 * (k - (T - out)) / out - dw * 0.06; C.beginPath(); C.moveTo(xw, -4); for (j = 0; j <= 14; j++) C.lineTo(xw + sin(j * 2.3 + 1) * dw * 0.035 + sin(j * 5.1) * dw * 0.012, -4 + (dh + 8) * j / 14); C.lineTo(dw + 4, dh + 4); C.lineTo(dw + 4, -4); C.closePath(); C.clip();
    }
    C.globalAlpha = 0.92 * (q.low ? ow : cl(k / 0.1, 0, 1)); C.fillStyle = INK; C.fillRect(0, 0, dw, dh);
    h1 = q.low ? bh : mx(2, rd(bh * ease(k / 0.14))); yc = rd((dh - h1) / 2); C.globalAlpha = ow;
    C.save(); C.beginPath(); C.rect(0, yc, dw, h1); C.clip(); C.fillStyle = '#0b0a10'; C.fillRect(0, yc, dw, h1); yc = rd((dh - bh) / 2);
    if (im) {
      iw = im.naturalWidth; ih = im.naturalHeight; u = q.low ? 1 : ease(k / (T - out)); z = mx(dw / iw, bh / ih) * (q.low ? 1 : 1.06 - 0.06 * u); sw = mn(iw, dw / z); sh = mn(ih, bh / z); sx = cl(iw * (0.68 + (q.low ? 0 : 0.015 * u)) - sw * 0.62, 0, iw - sw); sy = cl(ih * 0.45 - sh * 0.45, 0, ih - sh);
      pk = q.low ? 1 : k < 0.09 ? 8 : k < 0.14 ? 4 : k < 0.2 ? 2 : 1;
      if (pk > 1) { if (!CT) CT = mk(1, 1); w = Math.ceil(dw / (pk * s)); j = Math.ceil(bh / (pk * s)); if (CT.cv.width !== w || CT.cv.height !== j) { CT.cv.width = w; CT.cv.height = j; } CT.x.imageSmoothingEnabled = true; CT.x.drawImage(im, sx, sy, sw, sh, 0, 0, w, j); C.imageSmoothingEnabled = false; C.drawImage(CT.cv, 0, 0, w, j, 0, yc, dw, bh); }
      else { C.imageSmoothingEnabled = true; C.imageSmoothingQuality = 'high'; C.drawImage(im, sx, sy, sw, sh, 0, yc, dw, bh); }
      g = C.createLinearGradient(0, 0, dw * 0.56, 0); g.addColorStop(0, 'rgba(7,6,11,.78)'); g.addColorStop(0.5, 'rgba(7,6,11,.5)'); g.addColorStop(1, 'rgba(7,6,11,0)'); C.fillStyle = g; C.fillRect(0, yc, dw * 0.56, bh);
    }
    if (!q.low && k < 0.32) for (i = 0; i < 6; i++) {   // 먹 붓자국 여섯: 왼쪽 아래에서 오른쪽 위로
      u = cl((k - i * 0.022) / 0.2, 0, 1); if (u <= 0 || u >= 1) continue; bx = dw * (-0.35 + 1.7 * u + (i - 3) * 0.09); by = yc + bh * (1.12 - 1.25 * u + (i % 3) * 0.12); C.save(); C.translate(bx, by); C.rotate(-0.5); C.fillStyle = INK; C.beginPath(); C.moveTo(-dw * 0.3, 0); C.lineTo(dw * 0.1, -bh * (0.05 + 0.02 * (i % 3))); C.lineTo(dw * 0.2, 0); C.lineTo(dw * 0.08, bh * 0.045); C.closePath(); C.fill(); C.restore();
    }
    if (!q.low) for (i = 0; i < 12; i++) { u = (k * (0.24 + 0.2 * rnd(i + 5)) + rnd(i + 70)) % 1; w = mx(2, s * (1 + i % 2)); C.globalAlpha = ow * cl(k / 0.4, 0, 1) * (1 - u) * 0.9; C.fillStyle = i % 3 ? '#d3a84e' : '#f6e2a0'; C.fillRect(rd((rnd(i + 31) * dw + sin(k * 2 + i) * 14) / s) * s, rd((yc + bh * (1 - u)) / s) * s, w, w); }
    C.globalAlpha = ow;
    if (h1 > bh * 0.6) {   // 글자: 왼쪽 45% 안에 반드시 들어오게 크기를 맞춘다
      fs = rd(bh * 0.24); tx = rd(dw * 0.055); ty = rd(yc + bh * 0.53); C.textAlign = 'left'; C.textBaseline = 'alphabetic'; C.lineJoin = 'round'; q.a = String(q.a).replace(/\s+/g, ' ');
      for (j = 0; j < 8; j++) { C.font = '900 ' + fs + 'px ' + DF; if (ls) C.letterSpacing = rd(fs * 0.16) + 'px'; w = C.measureText(q.a).width; if (w <= dw * 0.42) break; fs = rd(fs * 0.9); }
      u = q.low ? 1 : ease((k - 0.12) / 0.2); C.globalAlpha = ow * u;
      if (IM[HUDSRC] && IM[HUDSRC].ok) { C.globalAlpha = ow * u * 0.8; part(C, 'brush_wedge', tx - fs * 0.45, ty - fs * 0.98, w + fs * 0.9, fs * 1.3); C.globalAlpha = ow * u; }
      C.lineWidth = mx(4, fs * 0.13); C.strokeStyle = 'rgba(7,6,11,.95)'; C.strokeText(q.a, tx, ty); g = C.createLinearGradient(0, ty - fs * 0.86, 0, ty + fs * 0.1); g.addColorStop(0, '#fff8e6'); g.addColorStop(0.45, '#f2e2c5'); g.addColorStop(1, '#d3a84e'); C.fillStyle = g; C.fillText(q.a, tx, ty); if (ls) C.letterSpacing = '0px';
      C.fillStyle = '#d3a84e'; C.fillRect(tx, ty + fs * 0.24, rd(w * (q.low ? 1 : ease((k - 0.2) / 0.4))), mx(2, dpr * 2)); C.fillStyle = 'rgba(255,243,204,.6)'; C.fillRect(tx, ty + fs * 0.24, rd(w * (q.low ? 1 : ease((k - 0.2) / 0.4))), 1);
      if (q.b) { i = mx(13 * dpr, rd(fs * 0.3)); do { C.font = '600 ' + i + 'px ' + SF; i -= 1; } while (C.measureText(q.b).width > dw * 0.5 && i > 11); C.lineWidth = 4 * dpr; C.strokeText(q.b, tx + 2, ty + fs * 0.24 + i * 1.7); C.fillStyle = '#e8c878'; C.fillText(q.b, tx + 2, ty + fs * 0.24 + i * 1.7); }
    }
    C.restore(); yc = rd((dh - h1) / 2); C.globalAlpha = ow; w = mx(2, s); C.fillStyle = '#c6aa76'; C.fillRect(0, yc, dw, w); C.fillRect(0, yc + h1 - w, dw, w); C.fillStyle = 'rgba(242,226,197,.45)'; C.fillRect(0, yc + w + s, dw, 1); C.fillRect(0, yc + h1 - w - s - 1, dw, 1);
    C.restore();
  }

  // ---------- 해외 긴급 요청: 게이트 안 ----------
  // o: { t, tt, dt, zone, low, shx, shy, cls, scroll, master { name, pose, a, flash }, lanes [{ x, on, warn 0~1|null }], weak [{ x, y, u }], hero { name, pose, x, flip, a, from(미끄러져 온 쪽), flash }, life [남은 수, 모두] }
  function beam(h) {   // 떨어질 자리의 붉은 기둥: 아래로 갈수록 촘촘한 점무늬 (한 번 만들어 다시 쓴다)
    var k = 'beam' + h, q = CACHE[k], i, j, B4 = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5]; if (q) return q; q = mk(120, h);
    for (j = 0; j < h; j++) for (i = 0; i < 120; i++) if (B4[(j & 3) * 4 + (i & 3)] < 15 * mn(1, j / h * 0.95) - (i < 6 || i > 113 ? 5 : 0)) { q.x.fillStyle = j / h > 0.72 ? '#ee6a55' : '#c8342a'; q.x.fillRect(i, j, 1, 1); }
    return (CACHE[k] = q.cv);
  }
  function disc(x, cx, cy, rx, ry, col) { var j, w; x.fillStyle = col; for (j = -rd(ry); j <= ry; j++) { w = rd(rx * Math.sqrt(mx(0, 1 - j * j / (ry * ry)))); x.fillRect(rd(cx) - w, rd(cy) + j, w * 2 + 1, 1); } }
  function gate(C, o) {
    var x = ST.x, ft = FLOOR + P.h - VH, m = o.master, h = o.hero, mid = rd(P.w / 2), i, u, k, hp, mp, R = { color: '#c7b0ee', dx: 0, dy: -1 };
    x.setTransform(1, 0, 0, 1, 0, 0); x.globalAlpha = 1; x.globalCompositeOperation = 'source-over'; x.filter = 'none'; HUNT = true; B.zone = o.zone; P.sx = o.shx | 0; P.sy = o.shy | 0; x.fillStyle = INK; x.fillRect(0, 0, P.w, P.h); x.translate(P.sx, P.sy);
    o.dim = 0.3; bg(x, o.zone, o); x.fillStyle = 'rgba(30,20,56,.42)'; x.fillRect(0, 0, P.w, P.h);
    for (i = 0; i < 5; i++) disc(x, mid, ft - 78, 104 - i * 15, 84 - i * 12, ['#1a0f33', '#24154a', '#1d1140', '#150b2e', '#0b0618'][i]);   // 게이트의 입
    for (i = 0; i < 6; i++) ring(x, mid, ft - 78, 106 - i * 13, 86 - i * 11, ['#c7b0ee', '#8f6fd0', '#6a45a8', '#8fe6f6', '#6a45a8', '#3b2668'][i], (i % 2 ? -1 : 1) * o.t * (1 + i * 0.4), 3 + i % 3);
    for (i = 0; i < 26; i++) { u = (o.t * (0.15 + rnd(i) * 0.2) + rnd(i + 40)) % 1; k = rnd(i + 7) * TAU + u * 3; x.globalAlpha = u; x.fillStyle = i % 3 ? '#a88be0' : '#e2d6ff'; x.fillRect(rd(mid + cos(k) * 104 * (1 - u)), rd(ft - 78 + sin(k) * 84 * (1 - u)), 1 + i % 2, 1 + i % 2); } x.globalAlpha = 1;
    mp = { n: m.name, pose: m.pose, x: mid - (m.pose === 'attack' ? 6 : 0), y: ft - 12, sx: 1, sy: 1, rot: 0, br: m.pose === 'idle' && (o.t * 0.7) % 1 < 0.5 ? 1 : 0 };
    if (m.a > 0) { shadow(x, mid, ft - 11, 130, 0.55 * m.a); actor(x, m.name, mp, { alpha: m.a, em: 0.7 + 0.25 * sin(o.t * 3), rim: [R.color, R.dx, R.dy, 0.6], flash: m.flash || ['#7a55c8', 0.18], out: ['#a88be0', (0.55 + 0.25 * sin(o.t * 4)) * m.a] }); }
    o.lanes.forEach(function (l) {
      ring(x, l.x, ft + 5, 43, 8, l.on ? '#f2e2c5' : '#6d667c', 0, 99); if (l.on) ring(x, l.x, ft + 5, 40, 7, '#d3a84e', o.t, 4);
      if (l.warn == null) return; u = l.warn; x.globalAlpha = 0.34 + 0.4 * u + 0.12 * sin(o.t * 26); x.drawImage(beam(ft - 40), rd(l.x) - 60, 46); x.globalAlpha = 0.45 + 0.35 * u; disc(x, l.x, ft + 5, 52, 10, '#c8342a'); x.globalAlpha = 1; ring(x, l.x, ft + 5, 52, 10, '#ee6a55', 0, 99); k = 52 * (1 - u) + 4; ring(x, l.x, ft + 5, k, k * 0.19 + 1, '#ffffff', 0, 99);
    });
    if (!o.frozen) drawFx(x, o.t, 0);
    hp = { n: h.name, pose: h.pose, x: h.x, y: ft, sx: h.flip ? -1 : 1, sy: 1, rot: 0, br: h.pose === 'idle' && (o.t * 1.2) % 1 < 0.5 ? 1 : 0 }; shadow(x, h.x, ft + 1, 54, 0.6);
    if (h.from) [[30, 0.18], [16, 0.36]].forEach(function (g) { x.globalAlpha = g[1]; put(x, h.name, sil(h.name, fam(o)[0]), { pose: h.pose, x: h.x + h.from * g[0], y: ft, sx: hp.sx }); }); x.globalAlpha = 1;
    actor(x, h.name, hp, { alpha: h.a, em: 0.6, rim: [R.color, 1, 1, 0.6], flash: h.flash });
    for (i = 0; i < o.life[1]; i++) { k = rd(h.x) + (i - (o.life[1] - 1) / 2) * 14; for (u = -4; u <= 4; u++) { x.fillStyle = INK; x.fillRect(k - 5 + Math.abs(u), ft + 19 + u, 11 - 2 * Math.abs(u), 1); } for (u = -3; u <= 3; u++) { x.fillStyle = i < o.life[0] ? (u < 0 ? '#ff8a6a' : '#c8342a') : '#3a3340'; x.fillRect(k - 3 + Math.abs(u), ft + 19 + u, 7 - 2 * Math.abs(u), 1); } }
    o.weak.forEach(function (w) {   // 약점: 빛나는 과녁과 남은 시간의 테
      var X = rd(w.x), Y = rd(w.y), n = 56, r0 = 8 + rd(1.2 + 1.2 * sin(o.t * 12)); disc(x, X, Y, r0 + 3, r0 + 3, INK); disc(x, X, Y, r0 + 1, r0 + 1, '#d3a84e'); disc(x, X, Y, r0 - 1, r0 - 1, '#fff3cc'); disc(x, X, Y, 3, 3, '#ffffff');
      [[-1, 0], [1, 0], [0, -1], [0, 1]].forEach(function (g) { line(x, X + g[0] * 14, Y + g[1] * 14, X + g[0] * 25, Y + g[1] * 25, INK, 4); line(x, X + g[0] * 14, Y + g[1] * 14, X + g[0] * 25, Y + g[1] * 25, '#f6c65c', 2); });
      for (i = 0; i < n; i++) { x.fillStyle = INK; x.fillRect(rd(X + cos(i / n * TAU - 1.57) * 20) - 1, rd(Y + sin(i / n * TAU - 1.57) * 20) - 1, 4, 4); } for (i = 0; i < n * cl(w.u, 0, 1); i++) { x.fillStyle = w.u < 0.35 ? '#ee6a55' : '#ffffff'; x.fillRect(rd(X + cos(i / n * TAU - 1.57) * 20), rd(Y + sin(i / n * TAU - 1.57) * 20), 2, 2); }
    });
    drawFx(x, o.t, 1); ambient(x, o, 1); if (A.bg['z' + o.zone].fg) layer(x, A.bg['z' + o.zone].fg, o.scroll);
    o.mp = m.a > 0.5 ? [mp] : []; compose(C, o, hp, null);
    if (!o.low) { C.globalCompositeOperation = 'lighter'; o.weak.forEach(function (w) { glow(C, w.x, w.y, 40, '#f6c65c', 0.55); }); C.globalCompositeOperation = 'source-over'; C.globalAlpha = 1; }
    o.lanes.forEach(function (l) { if (l.warn != null) numDraw(C, 'crit', '!', (l.x - 5) * P.k, (ft - 116) * P.k, P.n * 2); });
  }

  // ---------- 제목 화면 ----------
  // o: { t, dt, zone, low, heroes [{ name, x(가운데에서 몇 점), flip, cls }] }. 그림판을 창의 크기에 맞추고, 점은 정수 배로만 키운다
  function title(cv, C, o) {
    var dpr = window.devicePixelRatio || 1, dw = mx(200, rd((cv.clientWidth || cv.width) * dpr)), dh = mx(200, rd((cv.clientHeight || cv.height) * dpr)), k = mx(1, Math.ceil(dh / 240 - 0.02)), w = Math.ceil(dw / k), h = Math.ceil(dh / k), x, ft = h - 20, sk = w < 330 ? w / 330 : 1, ps, sway = o.low ? 0 : sin(o.t * 0.1) * 26;
    if (cv.width !== dw || cv.height !== dh) { cv.width = dw; cv.height = dh; } if (!ST) { ST = mk(w, h); LT = mk(1, 1); } if (ST.cv.width !== w || ST.cv.height !== h) { ST.cv.width = w; ST.cv.height = h; }
    P.w = w; P.h = h; P.k = k; P.exact = true; P.dw = dw; P.dh = dh; P.dpr = dpr; P.sx = P.sy = 0; x = ST.x; x.setTransform(1, 0, 0, 1, 0, 0); x.globalAlpha = 1; x.globalCompositeOperation = 'source-over'; x.filter = 'none'; LOFF = 242 - w / 2; o.scroll = sway; o.dim = 0;
    bg(x, o.zone, o);
    ps = o.heroes.map(function (q, i) { return { n: q.name, pose: 'idle', x: rd(w / 2 + q.x * sk), y: ft - (i % 3 ? 5 : 0), sx: q.flip ? -1 : 1, sy: 1, rot: 0, br: (o.t * 0.9 + i * 0.27) % 1 < 0.5 ? 1 : 0, cls: q.cls }; });
    ps.slice().sort(function (a, b) { return a.y - b.y; }).forEach(function (p) { shadow(x, p.x + 2, p.y + 1, 58, 0.66); actor(x, p.n, p, { em: 0.7 + 0.25 * sin(o.t * 2 + p.x), rim: [(A.zones[o.zone] || {}).light || '#f6e2a0', p.sx > 0 ? 1 : -1, -1, 0.7] }); });
    ambient(x, o, 1); if (A.bg['z' + o.zone].fg) layer(x, A.bg['z' + o.zone].fg, o.scroll);
    o.hero = { name: ps[0].n }; o.mp = ps.slice(1); compose(C, o, ps[0], null);
    if (!o.low) { C.globalCompositeOperation = 'lighter'; ps.forEach(function (p) { glow(C, p.x, p.y - 40, 62, fam({ cls: p.cls })[0], 0.16 + 0.04 * sin(o.t * 2 + p.x)); }); C.globalCompositeOperation = 'source-over'; C.globalAlpha = 1; }
    LOFF = null;
  }
  // 구역의 풍경 한 장 (쪽지와 교신의 그림): w × h 점의 그림판을 돌려준다. 아직 못 읽었으면 null
  function scenery(z, w, h, off) {
    var Z = A.bg['z' + z], q, sw = P.w, sh = P.h, ok; if (!Z) return null; ok = Object.keys(Z).map(function (l) { return img(bgSrc(Z[l].src)).ok && (!Z[l].em || img(bgSrc(Z[l].em)).ok); }).every(Boolean) && img(FXSRC).ok; if (!ok) return null;
    q = mk(w, h); P.w = w; P.h = 240; LOFF = off; q.x.save(); q.x.translate(0, h - 240 + 14); bg(q.x, z, { t: 3, zone: z, scroll: 0, low: true }); q.x.restore(); LOFF = null; P.w = sw; P.h = sh; return q.cv;
  }
  // 창 안의 작은 그림 한 장. e: { z 배율, flip, dark(아직 못 만남), tint [색, 짙기], em, br }. 그림을 아직 못 읽었으면 불러 두고 false
  function paint(x, n, pose, X, Y, e) {
    var s = A.sprites[n], a, b, z = e.z || 1, src, cut; if (!s) return false; a = img(sprSrc(n)); b = img(sprEm(n)); if (!a.ok || !b.ok) return false;
    if (s.poses[pose] == null) pose = 'idle'; src = e.dark ? sil(n, INK) : a.im; cut = e.br ? s.ay - rd(tall(n, pose) * 0.45) : 0; x.save(); x.translate(X, Y); if (e.rot) x.rotate(e.rot); x.scale(e.flip ? -z : z, z); x.imageSmoothingEnabled = z < 1; x.imageSmoothingQuality = 'high'; x.globalAlpha = e.dark ? 0.55 : 1;
    if (e.br) { cell(x, src, s, pose, cut, s.ch, 0); cell(x, src, s, pose, 0, cut, 1); } else cell(x, src, s, pose, 0, s.ch, 0);
    if (!e.dark) { if (e.tint) { x.globalAlpha = e.tint[1]; cell(x, sil(n, e.tint[0]), s, pose, 0, s.ch, 0); } x.globalCompositeOperation = 'lighter'; x.globalAlpha = 0.5; cell(x, b.im, s, pose, 0, s.ch, 0); } x.restore(); return true;
  }
  // 예전 그림의 효과 줄(V.fx, 논리 좌표)을 점 효과로 옮긴다: 미래의 나와 긴급 요청의 연출은 같은 사건표를 쓴다
  function relay(t, list, parts, o) {
    var c = fam(o), n = 0, m = 0; list.forEach(function (f) {
      var X = dx(f.x), Y = dy(f.y), z = f.z || 1, T0 = t + (f.dl || 0), k = f.k, col = f.c || c[0]; if (++n > 34) return;
      if (k === 'ring') fxAdd('ring', mn(0.5, f.T), { t: T0, x: X, y: Y, z: mn(3, 0.7 * z), c: col }); else if (k === 'wave' || k === 'circle') fxAdd('wave', f.T, { t: T0, x: X, y: Y, c: col });
      else if (k === 'pillar' || k === 'beam') fxAdd('pillar', f.T, { t: T0, x: X, y: Y, z: k === 'beam' ? 20 : 12, c: col }); else if (k === 'sweep') fxAdd('sweep', f.T, { t: T0, x: X, y: Y, z: 9 * z, a: Math.tan(f.r || 0) * 0.5, c: col });
      else if (k === 'ice') fxAdd('ice', f.T, { t: T0, x: X, y: Y - 10, z: 1.5, c: ELEM.ice, s: n }); else if (k === 'fire') fxAdd('flame', f.T, { t: T0, x: X, y: Y - 8, z: 1.6, c: ELEM.fire, s: n }); else if (k === 'bolt') fxAdd('zig', f.T, { t: T0, x: X, y: Y, y0: 18, z: 2, c: ELEM.zap, s: n * 13 });
      else if (k === 'slash' || k === 'heavy' || k === 'flurry' || k === 'cut') fxAdd('slash', mn(0.26, f.T), { t: T0, x: rd(X - 50 * mn(1.4, 0.6 * z)), y: Y, z: mn(1.4, 0.6 * z), a: cl(f.r || 0, -0.7, 0.7), c: c, fy: n % 2 > 0 });
      else fxAdd('burst', 0.2, { t: T0, x: X, y: Y, z: cl(0.6 * z, 0.5, 1.6), c: k === 'star' ? '#f6e2a0' : col });
    });
    parts.forEach(function (p) { if (++m > 46 || (o.low && m % 3)) return; fxAdd('spark', mn(0.7, p.T), { t: t, x: dx(p.x), y: dy(p.y), vx: p.vx * KS, vy: p.vy * KS, c: p.c }); });
  }

  window.PXE = {
    gate: gate, title: title, scenery: scenery, paint: paint, relay: relay, sprite: function (n) { var s = A.sprites[n]; return s ? { h: s.h, face: s.face } : null; }, titleReady: function (z, hs) { return ready({ zone: z, hero: hs[0], mobs: [], boss: hs[1] }) && hs.every(function (n) { return img(sprSrc(n)).ok && img(sprEm(n)).ok; }); },
    KS: KS, P: P, FLOOR: function () { return FLOOR + P.h - VH; }, need: need, ready: ready, has: has, hero: hero, mob: mob, tall: function (kind, zone) { var n = mob(kind, zone); return n ? tall(n, kind + '.idle') : 60; }, cutSrc: cutSrc, skills: A.skills || [], begin: begin, frame: frame, hit: hit, num: num, label: setLabel, note: note, sub: sub, cut: cut, dx: dx, dy: dy, lx: lx,
    cast: function (t, dur) { H.cast = t; H.dur = dur; }, hurt: function (t) { if (t - H.strike > 0.2) H.hurt = t; }, bossHit: function (t, big) { B.strike = t; B.big = !!big; if (big) { fxAdd('wave', 0.4, { t: t, x: HXD + 40, y: FLOOR + P.h - VH + 4, c: (A.zones[B.zone] || {}).glow || '#ff7a1a' }); fxAdd('dust', 0.25, { t: t, x: HXD + 60, y: FLOOR + P.h - VH + 3 }); } },
    brk: function (t) { var i, a, v; B.brk = t; for (i = 0; i < 12; i++) { a = -1.4 + rnd(i + SEQ) * 1.6; v = 140 + rnd(i * 3 + SEQ) * 160; fxAdd('debris', 0.7, { t: t, x: BXD - 26, y: FLOOR - 90, vx: cos(a) * v * 0.7, vy: sin(a) * v, n: i % 8, gy: FLOOR + P.h - VH + 2 + i % 7 }); } fxAdd('ring', 0.24, { t: t, x: BXD - 24, y: FLOOR + P.h - VH - 88, z: 1.5, c: '#f6e2a0' }); fxAdd('burst', 0.2, { t: t, x: BXD - 24, y: FLOOR + P.h - VH - 88, z: 1.3, c: '#f6e2a0' }); },
    boom: function (t) { var i; for (i = 0; i < 5; i++) { fxAdd('burst', 0.22, { t: t + i * 0.12, x: BXD - 30 + rnd(i + SEQ) * 60, y: FLOOR + P.h - VH - 30 - rnd(i + SEQ + 9) * 110, z: 1 + 0.2 * (i % 2), c: '#ffb04a' }); fxAdd('ring', 0.26, { t: t + i * 0.12, x: BXD, y: FLOOR + P.h - VH - 80, z: 1.2 + i * 0.12, c: i % 2 ? '#8fe6f6' : '#f6e2a0' }); } for (i = 0; i < 20; i++) fxAdd('debris', 0.8, { t: t + 0.05, x: BXD, y: FLOOR + P.h - VH - 80, vx: (rnd(i + 3) - 0.5) * 260, vy: -60 - rnd(i + 23) * 200, n: i % 8, gy: FLOOR + P.h - VH + 2 + i % 9 }); },
    kill: function (t, X, gold) { var i, y = FLOOR + P.h - VH; fxAdd('burst', 0.18, { t: t, x: X, y: y - 34, z: 0.8, c: '#f6e2a0' }); fxAdd('dust', 0.24, { t: t, x: X, y: y + 3 }); for (i = 0; i < (gold ? 14 : 4); i++) fxAdd('coin', 0.75 + 0.2 * rnd(i + SEQ), { t: t, x: X, y: y - 34, vx: (rnd(SEQ + i * 3) - 0.5) * 120, vy: -60 - rnd(SEQ + i * 5) * 70, gy: y + 2 + i % 4, hx: HXD + (P.w - VW) / 2 }); },
    clean: function () { FX.length = 0; NUM.length = 0; LAB = LOW = null; }, reset: function () { FX.length = 0; NUM.length = 0; LAB = LOW = null; H.cast = H.strike = H.hurt = -9; H.rx = null; B.strike = B.hit = B.brk = -9; LAG.f = null; },
    failed: function (o) { return files(o).some(function (f) { return img(f).bad; }); },
    state: function () { return { strike: H.strike, tier: H.tier, fx: FX.map(function (f) { return f.k; }), nums: NUM.length, bstrike: B.strike, hunt: HUNT }; }
  };
})();
