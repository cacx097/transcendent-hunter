// 전투 화면의 배경을 그린다. 손으로 쓴 파일이다 (그림 파일도, 그림 생성 모델도 쓰지 않는다).
// 한 구역은 겹겹의 층으로 이뤄진다: 하늘 → 먼 능선 → 중간 건축 → 가까운 기둥 → 원근이 있는 돌바닥 → 앞을 스치는 그림자.
// 움직이지 않는 층은 처음 한 번만 그려 두고(가로로 이어지는 긴 띠) 화면이 흐르는 만큼 밀어서 얹는다. 층 사이에는 안개를 깔아 깊이를 준다.
// 살아 있는 것(등불의 일렁임, 빛줄기, 떠다니는 불티와 먼지, 바닥에 번지는 빛)만 프레임마다 그린다.
window.makeScene = function (c, V, W, HH, GY) {
  var PI = Math.PI, sin = Math.sin, cos = Math.cos, fl = Math.floor, max = Math.max, min = Math.min, abs = Math.abs;
  function ha(hex, a) { var n = parseInt(hex.slice(1), 16); return 'rgba(' + (n >> 16) + ',' + ((n >> 8) & 255) + ',' + (n & 255) + ',' + a + ')'; }
  function ez(x) { return x <= 0 ? 0 : x >= 1 ? 1 : x * x * (3 - 2 * x); }
  function rnd(i) { var x = Math.sin(i * 127.1 + 3.3) * 43758.5453; return x - Math.floor(x); }
  function mixc(a, c2, t) { var x = parseInt(a.slice(1), 16), y = parseInt(c2.slice(1), 16), r = Math.round((x >> 16) + ((y >> 16) - (x >> 16)) * t), g = Math.round((x >> 8 & 255) + ((y >> 8 & 255) - (x >> 8 & 255)) * t), bl = Math.round((x & 255) + ((y & 255) - (x & 255)) * t); return '#' + (16777216 + (r << 16) + (g << 8) + bl).toString(16).slice(1); }
  var SC = 2, FY = GY - 12, VPY = GY - 38, FS = (GY + 2 - VPY);   // SC: 그려 두는 띠의 배율. FY: 바닥이 시작하는 줄. VPY: 소실점의 높이. FS: 발 디디는 줄에서의 배율 1
  function mk(w, h) { var cv = document.createElement('canvas'); cv.width = Math.max(1, Math.round(w)); cv.height = Math.max(1, Math.round(h)); return cv; }
  function lgr(b, x0, y0, x1, y1, st) { var g = b.createLinearGradient(x0, y0, x1, y1), i; for (i = 0; i < st.length; i += 2) g.addColorStop(st[i], st[i + 1]); return g; }
  function rgr(b, x, y, r0, r1, st) { var g = b.createRadialGradient(x, y, r0, x, y, r1), i; for (i = 0; i < st.length; i += 2) g.addColorStop(st[i], st[i + 1]); return g; }

  // ---------- 빛: 색마다 한 번 그려 둔 둥근 빛을 더해 얹는다 ----------
  var GS = {};
  function gspr(col) { var s = GS[col], x; if (!s) { s = GS[col] = mk(96, 96); x = s.getContext('2d'); x.fillStyle = rgr(x, 48, 48, 0, 48, [0, ha(col, 0.95), 0.22, ha(col, 0.6), 0.5, ha(col, 0.24), 0.78, ha(col, 0.07), 1, ha(col, 0)]); x.fillRect(0, 0, 96, 96); } return s; }
  function glow(x, y, r, col, a) {
    if (a <= 0.004 || r <= 0) return; var o = c.globalCompositeOperation, ga = c.globalAlpha;
    if (r > 26) a *= col === '#ffffff' ? 0.42 : r > 60 ? 0.66 : 0.8;   // 큰 빛은 눌러서, 겹쳐도 적의 모습이 하얗게 묻히지 않게 한다
    c.globalCompositeOperation = 'lighter'; c.globalAlpha = min(1, a); c.drawImage(gspr(col), x - r, y - r, r * 2, r * 2); c.globalCompositeOperation = o; c.globalAlpha = ga;
  }
  // 바닥에 번지는 빛 (납작한 타원). 발 디디는 줄 가까이에 둔다
  function pool(x, r, col, a, y) { if (a <= 0.004) return; var o = c.globalCompositeOperation, ga = c.globalAlpha; c.globalCompositeOperation = 'lighter'; c.globalAlpha = min(1, a); c.drawImage(gspr(col), x - r, (y == null ? GY + 6 : y) - r * 0.26, r * 2, r * 0.52); c.globalCompositeOperation = o; c.globalAlpha = ga; }
  var SH = null;
  function shadow(x, ww, a) {
    if (!SH) { SH = mk(96, 32); var q = SH.getContext('2d'); q.fillStyle = rgr(q, 48, 48, 0, 48, [0, 'rgba(2,1,8,0.95)', 0.5, 'rgba(2,1,8,0.6)', 1, 'rgba(2,1,8,0)']); q.setTransform(1, 0, 0, 0.3333, 0, 0); q.fillRect(0, 0, 96, 96); }
    var ga = c.globalAlpha; c.globalAlpha = min(1, a * 1.5); c.drawImage(SH, x - ww * 1.25, GY - ww * 0.2 + 3, ww * 2.5, ww * 0.44); c.globalAlpha = ga;
  }
  // 세로로 선 부드러운 빛줄기 (가장자리가 흐리다)
  function beam(x, y0, y1, w, col, a) { if (a <= 0.004) return; var o = c.globalCompositeOperation, ga = c.globalAlpha; c.globalCompositeOperation = 'lighter'; c.globalAlpha = min(1, a); c.drawImage(gspr(col), 0, 30, 96, 36, x - w, y0, w * 2, y1 - y0); c.globalAlpha = min(1, a * 0.8); c.drawImage(gspr('#ffffff'), 0, 36, 96, 24, x - w * 0.34, y0, w * 0.68, y1 - y0); c.globalCompositeOperation = o; c.globalAlpha = ga; }
  function poly(p) { c.moveTo(p[0], p[1]); for (var i = 2; i < p.length; i += 2) c.lineTo(p[i], p[i + 1]); c.closePath(); }
  function portal(x, y, a) {   // 균열: 어두운 틈을 빛의 테가 감싸고, 가장자리에서 빛이 샌다
    var col = '#7fb6ff', i, an, u; glow(x, y, 96, col, 0.55 * a); glow(x, y, 46, '#dff0ff', 0.4 * a);
    c.save(); c.globalAlpha = a; c.translate(x, y);
    c.fillStyle = rgr(c, 0, 0, 2, 30, [0, '#02040c', 0.7, '#0a1430', 1, 'rgba(40,80,160,0)']); c.beginPath(); c.ellipse(0, 0, 13, 30, 0, 0, 6.3); c.fill();
    c.globalCompositeOperation = 'lighter'; c.lineCap = 'round';
    for (i = 0; i < 9; i++) { an = i / 9 * 6.2832 + V.t * (i % 2 ? -1.3 : 0.9); u = 0.5 + 0.5 * sin(V.t * 3 + i); c.strokeStyle = ha(i % 3 ? col : '#eaf4ff', 0.35 + 0.5 * u); c.lineWidth = 1 + u * 1.4; c.beginPath(); c.ellipse(0, 0, 13 + i % 3 * 3, 30 + i % 3 * 5, 0, an, an + 0.5 + u * 0.5); c.stroke(); }
    c.restore();
  }

  // ---------- 그려 두는 띠 ----------
  // paint(b, P): P 는 띠의 너비(논리 화소). 가로로 이어지도록 같은 그림을 왼쪽·가운데·오른쪽에 세 번 그린다.
  function strip(P, paint) { var cv = mk(P * SC, HH * SC), b = cv.getContext('2d'), k; for (k = -1; k <= 1; k++) { b.setTransform(SC, 0, 0, SC, k * P * SC, 0); paint(b, P); } return cv; }
  function lay(cv, P, par) { var s = ((V.scroll * par) % P + P) % P, x; if (PXM) { cv = pxb(cv, 0); s = Math.round(s / 2) * 2; } for (x = -s; x < W; x += P) c.drawImage(cv, x, 0, P, HH); }
  /* v13:begin 도트 무대의 띠: 그려 둔 띠를 점 하나 = 논리 2 로 줄이고 색을 고정한다. 하늘만 띠 사이에 점을 흩뿌린다(4x4 규칙 무늬). 띠마다 한 번만 만든다 */
  var PXM = false, BAY = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5];
  function pxb(cv, sky) {
    if (cv._px) return cv._px;
    var w = Math.max(1, Math.round(cv.width / (SC * 2))), h = Math.max(1, Math.round(cv.height / (SC * 2))), o = mk(w, h), b = o.getContext('2d'), im, d, i, x, y, st = sky ? 14 : 12, t, a;
    b.imageSmoothingEnabled = true; b.imageSmoothingQuality = 'high'; b.drawImage(cv, 0, 0, w, h); im = b.getImageData(0, 0, w, h); d = im.data;
    for (y = 0; y < h; y++) for (x = 0; x < w; x++) {
      i = (y * w + x) * 4; a = d[i + 3]; if (!sky && a < 110) { d[i + 3] = 0; continue; }
      t = sky ? (BAY[(y & 3) * 4 + (x & 3)] / 16 - 0.5) * st : 0;
      d[i] = Math.min(255, Math.max(0, Math.round((d[i] + t) / st) * st)); d[i + 1] = Math.min(255, Math.max(0, Math.round((d[i + 1] + t) / st) * st)); d[i + 2] = Math.min(255, Math.max(0, Math.round((d[i + 2] + t) / st) * st)); d[i + 3] = 255;
    }
    b.putImageData(im, 0, 0); return (cv._px = o);
  }
  function sn(v) { return PXM ? Math.round(v / 2) * 2 : v; }
  /* v13:end */
  // 들쭉날쭉한 능선 (띠의 너비에 맞게 이어진다)
  function ridge(b, P, base, amp, seed, step, top, bot, rim, bottom) {
    var n = Math.round(P / step), k, x, h, pts = [];
    for (k = 0; k <= n; k++) { h = amp * (0.3 + 0.7 * rnd(k % n + seed)) + amp * 0.3 * sin((k % n) / n * 6.2832 * 3 + seed); pts.push([k * step, base - h]); }
    b.beginPath(); b.moveTo(0, bottom); for (k = 0; k <= n; k++) { b.lineTo(pts[k][0], pts[k][1]); if (k < n) b.lineTo(pts[k][0] + step * (0.35 + 0.3 * rnd(k + seed * 3)), (pts[k][1] + pts[k + 1][1]) / 2 - amp * 0.12 * rnd(k + seed * 7)); } b.lineTo(P, bottom); b.closePath();
    b.fillStyle = lgr(b, 0, base - amp, 0, bottom, [0, top, 1, bot]); b.fill();
    if (rim) { b.strokeStyle = rim; b.lineWidth = 0.8; b.beginPath(); for (k = 0; k < n; k++) if (pts[k + 1][1] < pts[k][1]) { b.moveTo(pts[k][0] + step * 0.4, (pts[k][1] + pts[k + 1][1]) / 2); b.lineTo(pts[k + 1][0], pts[k + 1][1]); } b.stroke(); }
  }
  // 돌기둥: 왼쪽이 밝고 오른쪽이 어둡다. 세로 홈, 머리와 받침, 금, 부서진 머리
  function column(b, x, w, y0, y1, st, o) {
    o = o || {}; var i, k, n;
    b.fillStyle = lgr(b, x, 0, x + w, 0, [0, st[2], 0.16, st[1], 0.62, st[0], 1, st[3] || st[0]]);
    if (o.broken) { b.beginPath(); b.moveTo(x, y1); b.lineTo(x, y0 + 8 * rnd(o.broken)); b.lineTo(x + w * 0.3, y0); b.lineTo(x + w * 0.55, y0 + 10 * rnd(o.broken + 1)); b.lineTo(x + w * 0.8, y0 + 3); b.lineTo(x + w, y0 + 14 * rnd(o.broken + 2)); b.lineTo(x + w, y1); b.closePath(); b.fill(); }
    else b.fillRect(x, y0, w, y1 - y0);
    n = max(2, Math.round(w / 6)); b.strokeStyle = ha('#000000', 0.22); b.lineWidth = 0.7; b.beginPath(); for (i = 1; i < n; i++) { b.moveTo(x + w * i / n, y0 + (o.broken ? 14 : 5)); b.lineTo(x + w * i / n, y1 - 6); } b.stroke();
    b.strokeStyle = ha(st[2], 0.35); b.beginPath(); for (i = 1; i < n; i++) { b.moveTo(x + w * i / n + 0.8, y0 + (o.broken ? 14 : 5)); b.lineTo(x + w * i / n + 0.8, y1 - 6); } b.stroke();
    for (k = 0; k < 3; k++) { var by = y0 + (y1 - y0) * (0.22 + 0.27 * k + 0.1 * rnd(x + k)); b.fillStyle = ha('#000000', 0.2); b.fillRect(x, by, w, 1); b.fillStyle = ha(st[2], 0.16); b.fillRect(x, by + 1, w * 0.5, 0.8); }   // 돌 마디
    if (!o.broken && !o.nocap) { b.fillStyle = lgr(b, x - 4, 0, x + w + 4, 0, [0, st[2], 0.3, st[1], 1, st[0]]); b.fillRect(x - 4, y0, w + 8, 5); b.fillRect(x - 2, y0 + 5, w + 4, 3); b.fillStyle = ha('#000000', 0.3); b.fillRect(x - 2, y0 + 8, w + 4, 1.4); }
    b.fillStyle = lgr(b, x - 5, 0, x + w + 5, 0, [0, st[2], 0.3, st[1], 1, st[0]]); b.fillRect(x - 3, y1 - 9, w + 6, 4); b.fillRect(x - 5, y1 - 5, w + 10, 5);
    b.strokeStyle = ha('#000000', 0.5); b.lineWidth = 0.8; b.beginPath(); var cx = x + w * (0.3 + 0.4 * rnd(x)), cy = y0 + 26 + 60 * rnd(x + 5); b.moveTo(cx, cy); for (i = 0; i < 5; i++) { cx += (rnd(x + i * 3) - 0.5) * 7; cy += 5 + rnd(x + i) * 8; b.lineTo(cx, cy); } b.stroke();
    if (o.glow) { b.strokeStyle = o.glow; b.lineWidth = 1; b.shadowColor = o.glow; b.shadowBlur = 5; b.stroke(); b.shadowBlur = 0; }
    b.fillStyle = ha(st[2], 0.5); b.fillRect(x, y0 + (o.broken ? 14 : 8), 1, y1 - y0 - 18);
  }
  function arch(b, x0, x1, y, th, st) { var r = (x1 - x0) / 2, cx = (x0 + x1) / 2; b.fillStyle = lgr(b, 0, y - r - th, 0, y, [0, st[1], 1, st[0]]); b.beginPath(); b.arc(cx, y, r + th, PI, 0); b.arc(cx, y, r, 0, PI, true); b.closePath(); b.fill(); b.strokeStyle = ha(st[2], 0.45); b.lineWidth = 1; b.beginPath(); b.arc(cx, y, r + th, PI * 1.02, PI * 1.5); b.stroke(); }
  function stars(b, P, n, maxY, col, seed) { var i, r; for (i = 0; i < n; i++) { r = rnd(i + seed * 13); b.fillStyle = ha(r > 0.86 ? '#ffffff' : col, 0.35 + 0.65 * rnd(i * 3 + seed)); b.beginPath(); b.arc(rnd(i * 7 + seed) * P, rnd(i * 11 + seed + 50) * maxY, 0.35 + r * 0.9, 0, 6.3); b.fill(); } }
  function haze(b, P, y0, y1, col, a) { b.fillStyle = lgr(b, 0, y0, 0, y1, [0, ha(col, 0), 1, ha(col, a)]); b.fillRect(0, y0, P, y1 - y0); }

  // ---------- 열 구역 ----------
  // sky: 하늘 세 빛깔, fog: 안개의 색, st: 돌(어두움, 가운데, 밝음, 가장 어두움), fl: 바닥 돌(어두움, 가운데, 밝음), seam: 돌 틈의 색(빛나면 lit), mote: 떠다니는 것 [모양, 색들]
  var Z = [
    { sky: ['#05060f', '#0b1622', '#14302e'], fog: '#2c5a52', st: ['#101a22', '#1e3038', '#3d5c5c', '#080e14'], fl: ['#0d151a', '#17242a', '#2a3f44'], seam: '#05090c', mote: ['fly', ['#7dffb0', '#d8ffe6']],
      far: function (b, P) { stars(b, P, 70, 120, '#8fb0b8', 1); var mx = P * 0.72, my = 58; b.fillStyle = rgr(b, mx, my, 10, 110, [0, 'rgba(190,240,215,0.34)', 1, 'rgba(190,240,215,0)']); b.fillRect(mx - 110, my - 110, 220, 220); b.fillStyle = rgr(b, mx - 6, my - 6, 2, 26, [0, '#f4fff0', 0.7, '#cfe9d0', 1, '#9cc4b0']); b.beginPath(); b.arc(mx, my, 23, 0, 6.3); b.fill(); b.fillStyle = 'rgba(120,160,150,0.35)'; [[-8, -6, 5], [6, 4, 4], [-2, 9, 3], [9, -9, 2.5]].forEach(function (q) { b.beginPath(); b.arc(mx + q[0], my + q[1], q[2], 0, 6.3); b.fill(); }); ridge(b, P, 196, 70, 3, 34, '#12242c', '#0a141a', 'rgba(140,200,190,0.25)', FY + 4); },
      mid: function (b, P) { var k, x, h, i, j; for (k = 0; k < 9; k++) { x = k * P / 9 + rnd(k) * 20; h = 70 + rnd(k + 3) * 90; b.fillStyle = lgr(b, x, 0, x + 46, 0, [0, '#1a2c36', 0.25, '#122028', 1, '#0a1218']); b.beginPath(); b.moveTo(x, FY + 2); b.lineTo(x, FY - h + 12 * rnd(k + 9)); b.lineTo(x + 14, FY - h); b.lineTo(x + 26, FY - h + 16 * rnd(k + 5)); b.lineTo(x + 46, FY - h + 6); b.lineTo(x + 46, FY + 2); b.closePath(); b.fill(); for (j = 0; j < fl(h / 16) - 1; j++) for (i = 0; i < 3; i++) { var on = rnd(k * 31 + i * 7 + j) > 0.88; b.fillStyle = on ? '#9dffc8' : '#070d12'; if (on) { b.shadowColor = '#7dffb0'; b.shadowBlur = 6; } b.fillRect(x + 7 + i * 12, FY - h + 22 + j * 16, 5, 8); b.shadowBlur = 0; } } haze(b, P, 150, FY + 4, '#2c5a52', 0.5); },
      near: function (b, P, L) { var k, x, top, i; for (k = 0; k < 4; k++) { x = 40 + k * P / 4 + rnd(k + 2) * 30; top = rnd(k + 9) > 0.45 ? 60 + rnd(k) * 70 : -4; column(b, x, 30, top, FY + 3, this.st, { broken: top > 0 ? k + 1 : 0 }); for (i = 0; i < 3; i++) { var vx = x + 5 + i * 9, vy = max(top, 0) + 8 + rnd(k * 3 + i) * 20, ln = 50 + rnd(k + i) * 70; b.strokeStyle = '#2f6a4a'; b.lineWidth = 1.4; b.beginPath(); b.moveTo(vx, vy); b.bezierCurveTo(vx + 5, vy + ln * 0.3, vx - 5, vy + ln * 0.6, vx + 2, vy + ln); b.stroke(); b.fillStyle = '#4f9f6a'; for (var q = 0; q < 5; q++) { b.beginPath(); b.ellipse(vx + (q % 2 ? 3 : -3), vy + ln * (0.15 + q * 0.18), 2.6, 1.3, q, 0, 6.3); b.fill(); } } L.push([x + 15, top > 0 ? top + 30 : 96, 34, '#7dffb0', 0.5, k]); b.fillStyle = '#0a1216'; b.beginPath(); b.moveTo(x - 30, FY + 3); b.lineTo(x - 22, FY - 9); b.lineTo(x - 8, FY - 5); b.lineTo(x - 2, FY + 3); b.fill(); } } },
    { sky: ['#030a16', '#082036', '#0e3a50'], fog: '#1c6a80', st: ['#0a1c2a', '#16384a', '#3a7a8c', '#050e16'], fl: ['#081620', '#102a3a', '#1e4a5c'], seam: '#03090e', wet: 1, mote: ['bubble', ['#bfeaff', '#ffffff']], shaft: ['#7fe0ff', 0.1, 5],
      far: function (b, P) { var k, x, i; for (k = 0; k < 6; k++) { x = (k + 0.5) * P / 6; b.fillStyle = lgr(b, x - 30, 0, x + 30, 0, [0, 'rgba(120,220,255,0)', 0.5, 'rgba(120,220,255,0.1)', 1, 'rgba(120,220,255,0)']); b.beginPath(); b.moveTo(x - 10, 0); b.lineTo(x + 14, 0); b.lineTo(x + 60, FY); b.lineTo(x - 50, FY); b.fill(); } ridge(b, P, 210, 60, 8, 40, '#0c2c40', '#061624', 'rgba(120,220,255,0.2)', FY + 4); for (k = 0; k < 7; k++) { x = rnd(k + 4) * P; i = 30 + rnd(k) * 120; b.fillStyle = 'rgba(4,14,24,0.7)'; b.beginPath(); b.ellipse(x, i, 12 + rnd(k + 2) * 10, 3 + rnd(k) * 2, 0, 0, 6.3); b.fill(); b.beginPath(); b.moveTo(x - 14, i); b.lineTo(x - 24, i - 5); b.lineTo(x - 24, i + 5); b.fill(); } },
      mid: function (b, P) { var k, x; for (k = 0; k < 5; k++) { x = k * P / 5 + 20; arch(b, x, x + P / 5 - 26, FY - 70, 9, ['#081a28', '#123246', '#2a6a80']); b.fillStyle = lgr(b, x - 9, 0, x + 9, 0, [0, '#1a4458', 1, '#07141e']); b.fillRect(x - 9, FY - 70, 18, 74); } haze(b, P, 140, FY + 4, '#1c6a80', 0.5); },
      near: function (b, P, L) { var k, x; for (k = 0; k < 3; k++) { x = 80 + k * P / 3 + rnd(k) * 30; column(b, x, 34, -4, FY + 3, this.st); b.fillStyle = '#2a8a7a'; b.beginPath(); b.ellipse(x + 10, FY - 12, 9, 4, 0.3, 0, 6.3); b.ellipse(x + 26, FY - 30, 7, 3, -0.4, 0, 6.3); b.fill(); b.fillStyle = lgr(b, 0, 100, 0, 112, [0, 'rgba(95,208,255,0.5)', 1, 'rgba(95,208,255,0)']); b.fillRect(x, 100 + rnd(k) * 30, 34, 6); L.push([x + 17, 120, 40, '#5fd0ff', 0.45, k]); } } },
    { sky: ['#0a0406', '#2a0c0c', '#5a1e0e'], fog: '#a8401c', st: ['#150c10', '#2a171a', '#5a2c20', '#090506'], fl: ['#120a0c', '#22130f', '#3c2016'], seam: '#ff7a2a', lit: 1, mote: ['ember', ['#ffd27a', '#ff8a4a', '#ff5a2a']],
      far: function (b, P) { var vx = P * 0.42, i; b.fillStyle = rgr(b, vx, 96, 6, 150, [0, 'rgba(255,150,70,0.5)', 1, 'rgba(255,120,50,0)']); b.fillRect(vx - 150, -54, 300, 300); b.fillStyle = lgr(b, 0, 90, 0, FY, [0, '#2a1012', 1, '#150809']); b.beginPath(); b.moveTo(vx - 150, FY + 4); b.lineTo(vx - 26, 96); b.lineTo(vx - 12, 102); b.lineTo(vx + 4, 94); b.lineTo(vx + 22, 100); b.lineTo(vx + 140, FY + 4); b.fill(); b.strokeStyle = '#ffb04a'; b.lineWidth = 2.4; b.shadowColor = '#ff7a2a'; b.shadowBlur = 10; b.beginPath(); b.moveTo(vx - 6, 100); b.bezierCurveTo(vx - 14, 130, vx + 10, 150, vx - 4, 190); b.moveTo(vx + 10, 98); b.bezierCurveTo(vx + 30, 130, vx + 22, 160, vx + 44, 200); b.stroke(); b.shadowBlur = 0; ridge(b, P, 206, 52, 7, 30, '#241012', '#120708', 'rgba(255,140,70,0.35)', FY + 4); },
      mid: function (b, P) { var k, x, j, h; for (k = 0; k < 7; k++) { x = k * P / 7 + rnd(k) * 30; for (j = 0; j < 4; j++) { h = 50 + rnd(k * 5 + j) * 110; b.fillStyle = lgr(b, x + j * 15, 0, x + j * 15 + 14, 0, [0, '#3a1c1a', 0.3, '#1e1114', 1, '#0e0709']); b.beginPath(); b.moveTo(x + j * 15, FY + 3); b.lineTo(x + j * 15, FY - h + 5); b.lineTo(x + j * 15 + 7, FY - h); b.lineTo(x + j * 15 + 14, FY - h + 6); b.lineTo(x + j * 15 + 14, FY + 3); b.fill(); } } haze(b, P, 150, FY + 4, '#a8401c', 0.42); },
      near: function (b, P, L) { var k, x, ww, j; for (k = 0; k < 3; k++) { x = 60 + k * P / 3 + rnd(k) * 40; ww = 12 + rnd(k + 2) * 8; b.fillStyle = lgr(b, x - 4, 0, x + ww + 4, 0, [0, 'rgba(255,90,30,0)', 0.2, '#c8401a', 0.5, '#ffd27a', 0.8, '#ff7a2a', 1, 'rgba(255,90,30,0)']); b.fillRect(x - 4, 0, ww + 8, FY + 4); L.push([x + ww / 2, FY - 6, 60, '#ff8a3a', 0.6, k]); L.push([x + ww / 2, 110, 50, '#ff7a2a', 0.35, k + 5]); x += 120; column(b, x, 28, 40 + rnd(k) * 60, FY + 3, this.st, { broken: k + 4, glow: 'rgba(255,138,58,0.8)' }); } b.fillStyle = '#0c0607'; for (k = 0; k < 14; k++) { x = k * P / 14; j = 10 + rnd(k) * 26; b.beginPath(); b.moveTo(x, 0); b.lineTo(x + P / 28, j); b.lineTo(x + P / 14, 0); b.fill(); } } },
    { sky: ['#040816', '#0c1830', '#243e60'], fog: '#6a8cb8', st: ['#16223a', '#2c4266', '#b8d4f0', '#0a1220'], fl: ['#16243c', '#283e62', '#6f8fb8'], seam: '#0e1830', wet: 1, mote: ['snow', ['#ffffff', '#dff0ff']],
      far: function (b, P) { stars(b, P, 110, 130, '#b8cdee', 2); ridge(b, P, 190, 96, 5, 46, '#33507a', '#162540', 'rgba(235,246,255,0.75)', FY + 4); ridge(b, P, 214, 60, 11, 30, '#1e3252', '#0e1a30', 'rgba(190,220,255,0.45)', FY + 4); },
      live: function () { var k, x, y, g2, ac = ['#3fc98a', '#4fb8e8', '#9a72e8']; c.save(); c.globalCompositeOperation = 'lighter'; for (k = 0; k < 3; k++) { c.beginPath(); c.moveTo(0, 0); for (x = 0; x <= W; x += 20) { y = 34 + k * 16 + sin(x * 0.011 + V.t * 0.3 + k * 2) * 18 + sin(x * 0.03 - V.t * 0.17) * 6; c.lineTo(x, y); } c.lineTo(W, 0); c.closePath(); g2 = c.createLinearGradient(0, 0, 0, 90 + k * 16); g2.addColorStop(0, ha(ac[k], 0)); g2.addColorStop(0.75, ha(ac[k], 0.05)); g2.addColorStop(1, ha(ac[k], 0.2)); c.fillStyle = g2; c.fill(); } c.restore(); },
      mid: function (b, P) { var k, x; for (k = 0; k < 5; k++) { x = k * P / 5 + 10; arch(b, x, x + P / 5 - 22, FY - 84, 8, ['#16263e', '#2a4468', '#cfe4f8']); b.fillStyle = lgr(b, x - 8, 0, x + 8, 0, [0, '#bcd6f0', 0.2, '#3a5a84', 1, '#121e34']); b.fillRect(x - 8, FY - 84, 16, 88); } haze(b, P, 150, FY + 4, '#6a8cb8', 0.3); },
      near: function (b, P, L) { var k, x, i, ln; for (k = 0; k < 3; k++) { x = 70 + k * P / 3 + rnd(k) * 30; column(b, x, 32, -4, FY + 3, this.st); b.fillStyle = '#eaf6ff'; b.beginPath(); b.ellipse(x + 16, FY + 1, 28, 5, 0, PI, 0); b.fill(); L.push([x + 16, 150, 46, '#cfefff', 0.3, k]); } for (i = 0; i < 60; i++) { x = i * P / 60 + rnd(i) * 4; ln = 6 + rnd(i + 3) * 26; b.fillStyle = lgr(b, 0, 0, 0, ln, [0, '#cfe6f8', 1, 'rgba(235,246,255,0.5)']); b.beginPath(); b.moveTo(x, 0); b.lineTo(x + 5, 0); b.lineTo(x + 2.5, ln); b.fill(); } } },
    { sky: ['#020108', '#090620', '#1a1040'], fog: '#5a3ca8', st: ['#120e24', '#221a44', '#5a469a', '#070512'], fl: ['#0e0a20', '#1a1438', '#2e2460'], seam: '#b78cff', lit: 1, mote: ['void', ['#b78cff', '#ff7ad0', '#ffffff']],
      far: function (b, P) { stars(b, P, 80, HH, '#6a58a8', 4); var ex = P * 0.5, ey = 96, i; b.fillStyle = rgr(b, ex, ey, 30, 170, [0, 'rgba(183,140,255,0.45)', 0.35, 'rgba(140,90,240,0.16)', 1, 'rgba(120,80,220,0)']); b.fillRect(ex - 170, ey - 170, 340, 340); b.strokeStyle = 'rgba(233,220,255,0.9)'; b.lineWidth = 3; b.shadowColor = '#b78cff'; b.shadowBlur = 16; b.beginPath(); b.arc(ex, ey, 46, 0, 6.3); b.stroke(); b.shadowBlur = 0; b.fillStyle = '#020108'; b.beginPath(); b.arc(ex + 2, ey + 1, 45, 0, 6.3); b.fill(); for (i = 0; i < 16; i++) { var an = i * 0.3927; b.strokeStyle = 'rgba(183,140,255,' + (0.1 + 0.25 * rnd(i)) + ')'; b.lineWidth = 0.8; b.beginPath(); b.moveTo(ex + cos(an) * 54, ey + sin(an) * 54); b.lineTo(ex + cos(an) * (70 + rnd(i + 4) * 60), ey + sin(an) * (70 + rnd(i + 4) * 60)); b.stroke(); } },
      mid: function (b, P) { var k, x, y, s, j; for (k = 0; k < 8; k++) { x = k * P / 8 + rnd(k) * 30; y = 60 + rnd(k + 2) * 110; s = 14 + rnd(k + 3) * 20; b.strokeStyle = 'rgba(90,70,150,0.6)'; b.lineWidth = 1; b.setLineDash([3, 3]); b.beginPath(); b.moveTo(x, 0); b.lineTo(x, y - s * 0.4); b.stroke(); b.setLineDash([]); b.fillStyle = lgr(b, x - s, 0, x + s, 0, [0, '#3a2c6a', 0.35, '#1c1638', 1, '#0c0a1c']); b.beginPath(); b.moveTo(x - s, y - s * 0.3); b.lineTo(x - s * 0.5, y - s * 0.6); b.lineTo(x + s * 0.6, y - s * 0.55); b.lineTo(x + s, y - s * 0.2); b.lineTo(x + s * 0.5, y + s * 0.7); b.lineTo(x - s * 0.1, y + s); b.lineTo(x - s * 0.7, y + s * 0.4); b.closePath(); b.fill(); b.strokeStyle = 'rgba(183,140,255,0.55)'; b.beginPath(); b.moveTo(x - s, y - s * 0.3); b.lineTo(x - s * 0.5, y - s * 0.6); b.lineTo(x + s * 0.6, y - s * 0.55); b.stroke(); } haze(b, P, 160, FY + 4, '#5a3ca8', 0.42); },
      near: function (b, P, L) { var k, x; for (k = 0; k < 3; k++) { x = 90 + k * P / 3 + rnd(k) * 30; column(b, x, 30, 30 + rnd(k) * 70, FY + 3, this.st, { broken: k + 7, glow: 'rgba(183,140,255,0.8)' }); L.push([x + 15, 150, 46, '#b78cff', 0.42, k]); } } },
    { sky: ['#0a0c26', '#3a2452', '#b8703e'], fog: '#d8a868', st: ['#4a4258', '#8a8274', '#f4e6c0', '#2a2438'], fl: ['#2e2620', '#5a4c38', '#a08a5c'], seam: '#2a2018', wet: 1, mote: ['dust', ['#fff1c0', '#ffe08a']], shaft: ['#ffe9b0', 0.13, 6],
      far: function (b, P) { stars(b, P, 50, 80, '#cfc8e8', 6); var sx = P * 0.5, sy = FY - 22, i; b.fillStyle = rgr(b, sx, sy, 8, 230, [0, 'rgba(255,236,190,0.8)', 0.1, 'rgba(255,205,130,0.42)', 0.5, 'rgba(255,160,90,0.12)', 1, 'rgba(255,150,90,0)']); b.fillRect(sx - 230, sy - 230, 460, 460); for (i = 0; i < 3; i++) { var cy = FY - 70 + i * 26, col = ['#4a3a5e', '#8a6258', '#c89c74'][i], k; b.fillStyle = col; for (k = 0; k < 16; k++) { b.beginPath(); b.ellipse(k * P / 16 + rnd(k + i * 9) * 20, cy, 30 + rnd(k + i) * 26, 9 + rnd(k) * 6, 0, 0, 6.3); b.fill(); } b.fillRect(0, cy, P, FY - cy + 6); } },
      mid: function (b, P) { var x = P * 0.5, i; b.fillStyle = lgr(b, x - 70, 0, x + 70, 0, [0, '#6a5a8a', 0.5, '#2a1e4a', 1, '#1a1232']); b.fillRect(x - 70, FY - 150, 22, 154); b.fillRect(x + 48, FY - 150, 22, 154); arch(b, x - 70, x + 70, FY - 150, 16, ['#2a1e4a', '#4a3a7a', '#ffe08a']); b.fillStyle = rgr(b, x, FY - 90, 4, 80, [0, 'rgba(255,246,220,0.9)', 1, 'rgba(255,230,170,0)']); b.fillRect(x - 48, FY - 170, 96, 174); haze(b, P, 170, FY + 4, '#d8a868', 0.26); },
      near: function (b, P, L) { var k, x; for (k = 0; k < 3; k++) { x = 60 + k * P / 3 + rnd(k) * 30; column(b, x, 34, -4, FY + 3, this.st); b.fillStyle = '#e8b85a'; b.fillRect(x - 4, 22, 42, 3); b.fillRect(x - 4, FY - 26, 42, 3); L.push([x + 17, 60, 50, '#ffe08a', 0.3, k]); } } },
    { sky: ['#10050a', '#4a1416', '#c8601e'], fog: '#c8501e', st: ['#1a0a0c', '#34161a', '#8a3a24', '#0a0405'], fl: ['#1a0a0a', '#2e1410', '#54261a'], seam: '#080303', mote: ['ash', ['#b9a79c', '#ff9a5a']],
      far: function (b, P) { var sx = P * 0.68, sy = FY - 14, r; b.fillStyle = rgr(b, sx, sy, 10, 200, [0, 'rgba(255,220,170,0.95)', 0.14, 'rgba(255,170,100,0.6)', 0.55, 'rgba(220,90,40,0.18)', 1, 'rgba(200,60,30,0)']); b.fillRect(sx - 200, sy - 200, 400, 400); b.fillStyle = '#ffe2b8'; b.beginPath(); b.arc(sx, sy, 30, 0, 6.3); b.fill(); for (r = 0; r < 5; r++) { b.fillStyle = 'rgba(40,10,12,' + (0.5 - r * 0.07) + ')'; b.fillRect(0, FY - 60 + r * 13, P, 3 + r); } ridge(b, P, 232, 30, 3, 44, '#3a1014', '#1c080a', 'rgba(255,150,90,0.4)', FY + 4); },
      mid: function (b, P) { var k, x, hh, t, kind, i; for (k = 0; k < 22; k++) { x = k * P / 22 + rnd(k) * 20; kind = fl(rnd(k + 7) * 3); hh = 60 + rnd(k) * 90; t = (rnd(k + 2) - 0.5) * 30; b.strokeStyle = '#0c0405'; b.lineWidth = kind === 1 ? 3 : 2; b.beginPath(); b.moveTo(x, FY + 3); b.lineTo(x + t, FY - hh); b.stroke(); b.fillStyle = '#0c0405'; if (kind === 0) { b.beginPath(); b.moveTo(x + t - 3, FY - hh); b.lineTo(x + t, FY - hh - 16); b.lineTo(x + t + 3, FY - hh); b.fill(); } else if (kind === 1) { b.fillRect(x + t - 9, FY - hh + 16, 18, 3); } else { b.fillStyle = lgr(b, x + t, 0, x + t + 34, 0, [0, '#a81e24', 1, '#4a0c10']); b.beginPath(); b.moveTo(x + t, FY - hh); b.lineTo(x + t + 34, FY - hh + 6); b.lineTo(x + t + 24, FY - hh + 18); b.lineTo(x + t + 36, FY - hh + 30); b.lineTo(x + t + 12, FY - hh + 28); b.lineTo(x + t + 2, FY - hh + 36); b.closePath(); b.fill(); } } haze(b, P, 150, FY + 4, '#c8501e', 0.45); },
      near: function (b, P, L) { var k, x; for (k = 0; k < 3; k++) { x = 110 + k * P / 3 + rnd(k) * 40; column(b, x, 26, 70 + rnd(k) * 60, FY + 3, this.st, { broken: k + 11 }); b.fillStyle = '#0c0405'; b.beginPath(); b.moveTo(x - 60, FY + 3); b.lineTo(x - 46, FY - 12); b.lineTo(x - 30, FY - 4); b.lineTo(x - 20, FY + 3); b.fill(); L.push([x - 80, FY - 10, 40, '#ff7a3a', 0.4, k]); } } },
    { sky: ['#030604', '#0a180a', '#1e3414'], fog: '#5a8a3a', st: ['#0c160a', '#1c2c14', '#4a6a2a', '#060a05'], fl: ['#0c1408', '#1a2610', '#30441c'], seam: '#050805', mote: ['spore', ['#ffe2a0', '#ffc36b', '#ffb8d0']], shaft: ['#ffe2a0', 0.09, 5],
      far: function (b, P) { var k, x, j; b.fillStyle = rgr(b, P * 0.5, 0, 10, 240, [0, 'rgba(255,220,140,0.3)', 1, 'rgba(255,200,110,0)']); b.fillRect(0, 0, P, 240); for (k = 0; k < 5; k++) { x = k * P / 5 + rnd(k) * 40; b.strokeStyle = '#0c180a'; b.lineWidth = 26 + rnd(k) * 20; b.lineCap = 'round'; b.beginPath(); b.moveTo(x, FY + 10); b.bezierCurveTo(x + 30, 100, x + 120, 20, x + 220, -20); b.stroke(); b.strokeStyle = 'rgba(70,110,50,0.4)'; b.lineWidth = 1.2; b.beginPath(); b.moveTo(x - 10, FY); b.bezierCurveTo(x + 20, 100, x + 108, 22, x + 206, -18); b.stroke(); } },
      mid: function (b, P) { var k, x, j; for (k = 0; k < 6; k++) { x = k * P / 6 + rnd(k) * 30; var ww = 26 + rnd(k) * 16; b.fillStyle = lgr(b, x, 0, x + ww, 0, [0, '#22381a', 0.3, '#121e0e', 1, '#080d06']); b.beginPath(); b.moveTo(x - 10, FY + 3); b.bezierCurveTo(x, FY - 60, x - 6, 60, x + 4, 0); b.lineTo(x + ww - 4, 0); b.bezierCurveTo(x + ww + 6, 60, x + ww, FY - 60, x + ww + 12, FY + 3); b.fill(); b.strokeStyle = '#ffc36b'; b.lineWidth = 1.2; b.shadowColor = '#ffc36b'; b.shadowBlur = 6; b.beginPath(); b.moveTo(x + ww * 0.55, 0); b.bezierCurveTo(x + ww * 0.7, 80, x + ww * 0.4, 150, x + ww * 0.6, FY); b.stroke(); b.shadowBlur = 0; } haze(b, P, 150, FY + 4, '#5a8a3a', 0.4); },
      near: function (b, P, L) { var k, x, i; for (k = 0; k < 4; k++) { x = 50 + k * P / 4 + rnd(k) * 40; for (i = 0; i < 3; i++) { var mx = x + i * 16, mh = 10 + rnd(k + i) * 14; b.fillStyle = '#d9cdb0'; b.fillRect(mx - 1.5, FY - mh, 3, mh + 3); b.fillStyle = lgr(b, 0, FY - mh - 7, 0, FY - mh, [0, '#ffe2a0', 1, '#e8904a']); b.beginPath(); b.ellipse(mx, FY - mh, 8, 6, 0, PI, 0); b.fill(); } L.push([x + 16, FY - 22, 40, '#ffc36b', 0.5, k]); } for (i = 0; i < 40; i++) { x = i * P / 40 + rnd(i) * 8; var ln = 12 + rnd(i + 3) * 50; b.strokeStyle = '#12200e'; b.lineWidth = 1.4; b.beginPath(); b.moveTo(x, 0); b.quadraticCurveTo(x + 4, ln * 0.6, x + (i % 2 ? 3 : -3), ln); b.stroke(); } } },
    { sky: ['#05070f', '#101a30', '#263654'], fog: '#5a78b0', st: ['#10162a', '#222e4c', '#6a86c0', '#080b16'], fl: ['#0c1220', '#18233a', '#2e4268'], seam: '#05070d', wet: 1, mote: ['rain', ['#cfe0ff']],
      far: function (b, P) { var k, i; for (i = 0; i < 2; i++) { b.fillStyle = ['#2a3454', '#1a2238'][i]; for (k = 0; k < 14; k++) { b.beginPath(); b.ellipse(k * P / 14 + rnd(k + i * 9) * 30, 30 + i * 34, 44 + rnd(k + i) * 30, 16 + rnd(k) * 10, 0, 0, 6.3); b.fill(); } b.fillRect(0, 0, P, 30 + i * 34); } ridge(b, P, 196, 92, 3, 28, '#232f4e', '#0e1424', 'rgba(143,184,255,0.4)', FY + 4); },
      live: function () { var fla = max(0, sin(V.t * 0.9) * sin(V.t * 2.3) - 0.7) * 3.3, fx = 80 + 520 * rnd(fl(V.t * 0.45) + 3), j, y = 40, lx = fx, nx; if (fla <= 0.15) return; c.save(); c.globalCompositeOperation = 'lighter'; c.fillStyle = 'rgba(160,190,255,' + fla * 0.16 + ')'; c.fillRect(0, 0, W, FY); c.strokeStyle = 'rgba(235,244,255,' + min(1, fla) + ')'; c.lineWidth = 1.6; c.shadowColor = '#9fc0ff'; c.shadowBlur = 12; c.beginPath(); c.moveTo(lx, y); for (j = 0; j < 8; j++) { nx = lx + (rnd(j + fl(V.t * 0.45)) - 0.5) * 44; y += 20; c.lineTo(nx, y); lx = nx; } c.stroke(); c.restore(); },
      mid: function (b, P) { var k, x, q, n, xx; for (k = 0; k < 3; k++) { x = 80 + k * P / 3; for (q = 0; q < 5; q++) { b.strokeStyle = q % 2 ? '#5c5a66' : '#44434f'; b.lineWidth = 6 - q * 0.6; b.lineCap = 'round'; b.beginPath(); b.moveTo(x + q * 26, FY + 3); b.bezierCurveTo(x + q * 26 - 40, FY - 80, x + q * 26 - 10, FY - 160, x + q * 26 + 50, FY - 176 + q * 8); b.stroke(); } } haze(b, P, 150, FY + 4, '#5a78b0', 0.5); },
      near: function (b, P, L) { var k, x, j; for (k = 0; k < 2; k++) { x = 160 + k * P / 2; b.fillStyle = '#120d0a'; b.beginPath(); b.ellipse(x, FY + 2, 60, 10, 0, 0, 6.3); b.fill(); for (j = 0; j < 3; j++) { var ex = x - 24 + j * 24, ey = FY - 12 - (j === 1 ? 5 : 0); b.fillStyle = rgr(b, ex - 3, ey - 5, 1, 13, [0, '#fff6e0', 0.6, '#d8cfb8', 1, '#8a8068']); b.beginPath(); b.ellipse(ex, ey, 9, 12, 0, 0, 6.3); b.fill(); } L.push([x, FY - 14, 54, '#ff9a5a', 0.4, k]); column(b, x + 150, 30, 50 + rnd(k) * 50, FY + 3, this.st, { broken: k + 15 }); } } },
    { sky: ['#030210', '#0a0728', '#1c1250'], fog: '#8a70e8', st: ['#141040', '#2a2270', '#d9c8ff', '#090722'], fl: ['#100c30', '#1e1856', '#4a3e9a'], seam: '#d9c8ff', lit: 1, wet: 1, mote: ['star', ['#ffffff', '#d9c8ff', '#ffe08a']], shaft: ['#d9c8ff', 0.08, 5],
      far: function (b, P) { stars(b, P, 260, FY, '#a89aff', 9); b.fillStyle = rgr(b, P * 0.2, 80, 4, 150, [0, 'rgba(106,76,255,0.3)', 1, 'rgba(106,76,255,0)']); b.fillRect(0, 0, P, FY); b.fillStyle = rgr(b, P * 0.8, 110, 4, 170, [0, 'rgba(255,122,208,0.2)', 1, 'rgba(255,122,208,0)']); b.fillRect(0, 0, P, FY); var k, q, pts; for (k = 0; k < 5; k++) { pts = []; for (q = 0; q < 5; q++) pts.push([k * P / 5 + q * 26 + rnd(k * 5 + q) * 20, 24 + rnd(k * 7 + q) * 110]); b.strokeStyle = 'rgba(190,170,255,0.35)'; b.lineWidth = 0.7; b.beginPath(); pts.forEach(function (v, i) { if (i) b.lineTo(v[0], v[1]); else b.moveTo(v[0], v[1]); }); b.stroke(); pts.forEach(function (v) { b.fillStyle = '#ffffff'; b.shadowColor = '#d9c8ff'; b.shadowBlur = 8; b.beginPath(); b.arc(v[0], v[1], 1.5, 0, 6.3); b.fill(); b.shadowBlur = 0; }); } },
      mid: function (b, P) { var tx = P * 0.5, ty = FY + 2, st = [[52, 62], [34, 150], [18, 178], [7, 206]], n; b.fillStyle = rgr(b, tx, ty - 120, 10, 170, [0, 'rgba(217,200,255,0.4)', 1, 'rgba(217,200,255,0)']); b.fillRect(tx - 170, ty - 290, 340, 300); for (n = 0; n < st.length; n++) { var y0 = ty - st[n][1], y1 = n ? ty - st[n - 1][1] : ty; b.fillStyle = lgr(b, tx - st[n][0], 0, tx + st[n][0], 0, [0, '#b8a8ff', 0.18, '#3a2e8a', 0.6, '#1c1650', 1, '#0e0a30']); b.fillRect(tx - st[n][0], y0, st[n][0] * 2, y1 - y0 + 1); b.fillStyle = '#efe6ff'; b.fillRect(tx - st[n][0] - 2, y0, st[n][0] * 2 + 4, 2); } haze(b, P, 170, FY + 4, '#8a70e8', 0.34); },
      near: function (b, P, L) { var k, x, y, s; for (k = 0; k < 4; k++) { x = 60 + k * P / 4 + rnd(k) * 40; y = 50 + rnd(k + 3) * 120; s = 12 + rnd(k) * 14; b.fillStyle = lgr(b, 0, y - s * 0.4, 0, y + s, [0, '#ffffff', 0.2, '#cfc6ee', 1, '#4a4470']); b.beginPath(); b.moveTo(x - s, y - s * 0.3); b.lineTo(x + s, y - s * 0.4); b.lineTo(x + s * 0.6, y + s * 0.5); b.lineTo(x - s * 0.2, y + s * 0.9); b.closePath(); b.fill(); L.push([x, y, 30, '#d9c8ff', 0.4, k]); } } }
  ];
  // 구역의 색조 (v12): 열 구역이 저마다의 빛깔을 지키되, 같은 잿빛 바탕과 같은 채도로 묶는다. [그늘의 색, 빛의 색, 덧입히는 세기]
  var THEME = [['#26343c', '#9cc4c8', 0.34], ['#1c3a45', '#8fc9d6', 0.34], ['#3e2a24', '#e3a06a', 0.36], ['#2f3d52', '#c3d4e4', 0.3], ['#2b2644', '#a996dc', 0.34], ['#463b30', '#dcc08a', 0.36], ['#3c2826', '#d48a6a', 0.38], ['#29362a', '#c6c08a', 0.34], ['#26324a', '#94aed2', 0.32], ['#34304e', '#d6cfe4', 0.32]];
  function grade(hex, i, k) { var n = parseInt(hex.slice(1), 16), l = Math.round((n >> 16) * 0.3 + (n >> 8 & 255) * 0.59 + (n & 255) * 0.11), g = '#' + ((1 << 24) + (l << 16) + (l << 8) + l).toString(16).slice(1); return mixc(mixc(hex, g, 0.26 * k), THEME[i][l > 110 ? 1 : 0], (l > 110 ? 0.3 : 0.22) * k); }
  Z.forEach(function (z, i) {
    ['sky', 'st', 'fl'].forEach(function (k) { z[k] = z[k].map(function (h) { return grade(h, i, 1); }); });
    z.fog = grade(z.fog, i, 1); z.seam = grade(z.seam, i, z.lit ? 0.8 : 1); if (z.shaft) z.shaft = [grade(z.shaft[0], i, 1), z.shaft[1] * 0.8, z.shaft[2]]; z.mote = [z.mote[0], z.mote[1].map(function (h) { return grade(h, i, 0.6); })];
  });
  // 그려 둔 띠에 구역의 색조를 덧입힌다 (그림이 있는 곳에만)
  function wash(cv, i, k) { var b = cv.getContext('2d'); b.setTransform(1, 0, 0, 1, 0, 0); b.globalCompositeOperation = 'source-atop'; b.fillStyle = ha(THEME[i][0], THEME[i][2] * k); b.fillRect(0, 0, cv.width, cv.height); b.globalCompositeOperation = 'source-over'; return cv; }
  var VG = null;   // 가장자리의 어둠: 한 번 그려 두고 얹는다
  function vignette() { var b, g; if (!VG) { VG = mk(W / 2, HH / 2); b = VG.getContext('2d'); g = b.createRadialGradient(W * 0.22, HH * 0.3, HH * 0.16, W * 0.25, HH * 0.28, W * 0.31); g.addColorStop(0, 'rgba(6,8,13,0)'); g.addColorStop(0.6, 'rgba(6,8,13,0.16)'); g.addColorStop(1, 'rgba(6,8,13,0.62)'); b.fillStyle = g; b.fillRect(0, 0, VG.width, VG.height); } c.drawImage(VG, 0, 0, W, HH); }
  var LAYER = [];
  // 배경은 최근에 쓴 세 구역만 들고 있는다 (구역 하나가 34MB쯤이라, 모두 들고 있으면 휴대전화의 브라우저가 그림을 버린다)
  function trim() { var ks = Object.keys(LAYER), old; if (ks.length <= 3) return; old = ks.sort(function (a, b) { return LAYER[a].at - LAYER[b].at; })[0]; Object.keys(LAYER[old]).forEach(function (k) { var v = LAYER[old][k]; if (v && v.getContext) v.width = v.height = 0; }); delete LAYER[old]; }
  var LAT = 0;
  function prep(i) {
    if (LAYER[i]) { LAYER[i].at = ++LAT; return LAYER[i]; }
    var z = Z[i], L = [], o = { L: L, at: ++LAT };
    o.sky = strip(W, function (b, P) { b.fillStyle = lgr(b, 0, 0, 0, FY + 6, [0, z.sky[0], 0.55, z.sky[1], 1, z.sky[2]]); b.fillRect(0, 0, P, HH); });
    o.far = strip(W * 2, function (b, P) { z.far(b, P); }); wash(o.far, i, 1.25);
    o.mid = strip(W * 2, function (b, P) { z.mid(b, P); }); wash(o.mid, i, 1);
    o.near = strip(W * 2, function (b, P) { L.length = 0; z.near(b, P, L); }); wash(o.near, i, 0.7); L.forEach(function (q) { q[3] = grade(q[3], i, 0.7); });
    // 앞을 스치는 그림자: 화면 아래 가장자리의 흐릿한 돌무더기 (전투를 가리지 않게 낮게 깐다)
    o.fg = strip(W * 2, function (b, P) { var k, x, h; b.filter = 'blur(1.6px)'; b.fillStyle = 'rgba(3,2,8,0.9)'; for (k = 0; k < 9; k++) { x = k * P / 9 + rnd(k + i * 5) * 60; h = 7 + rnd(k + 2) * 12; b.beginPath(); b.moveTo(x - 30, HH + 4); b.lineTo(x - 18, HH - h * 0.6); b.lineTo(x - 2, HH - h); b.lineTo(x + 16, HH - h * 0.5); b.lineTo(x + 34, HH + 4); b.fill(); } b.filter = 'none'; });
    // 바닥의 결 (금과 얼룩): 원근 없이 옅게 덧입힌다
    o.grit = strip(256, function (b, P) { var k, x, y, j; for (k = 0; k < 70; k++) { b.fillStyle = 'rgba(0,0,0,' + (0.05 + 0.1 * rnd(k)) + ')'; b.beginPath(); b.ellipse(rnd(k + 3) * P, FY + rnd(k + 9) * (HH - FY), 3 + rnd(k) * 12, 1 + rnd(k + 1) * 2.2, 0, 0, 6.3); b.fill(); } b.strokeStyle = 'rgba(0,0,0,0.3)'; b.lineWidth = 0.6; for (k = 0; k < 12; k++) { x = rnd(k + 20) * P; y = FY + 6 + rnd(k + 30) * (HH - FY - 8); b.beginPath(); b.moveTo(x, y); for (j = 0; j < 4; j++) { x += 4 + rnd(k + j) * 9; y += (rnd(k * 3 + j) - 0.5) * 3; b.lineTo(x, y); } b.stroke(); } });
    LAYER[i] = o; trim(); return o;
  }
  // 원근이 있는 돌바닥: 줄마다 판돌의 너비가 소실점을 향해 좁아진다
  var ROWS = [0.65, 0.8, 1.0, 1.28, 1.66, 2.2, 2.9];
  function floor(z, zc) {
    var r, sa, sb, ya, yb, cam = V.scroll, k, k0, k1, xa, xb, wx, tone, SW = 52, i, off, lit = z.lit, cols = z._fc, g;
    if (!cols) { cols = z._fc = []; for (i = 0; i < 7; i++) cols.push(mixc(mixc(z.fl[0], z.fl[1], i / 6), z.fl[2], i > 4 ? 0.16 : 0)); }
    c.fillStyle = z.fl[0]; c.fillRect(0, FY, W, HH - FY);
    for (r = 0; r < ROWS.length - 1; r++) {
      sa = ROWS[r]; sb = ROWS[r + 1]; ya = VPY + sa * FS; yb = min(HH + 2, VPY + sb * FS); if (ya >= HH) break; if (yb < HH + 2) sb = (yb - VPY) / FS; else sb = (yb - VPY) / FS;
      off = (r % 2) * SW * 0.5 + rnd(r + 40) * 12; k0 = fl((cam - (W / 2) / sa - off) / SW) - 1; k1 = fl((cam + (W / 2) / sa - off) / SW) + 1;
      for (k = k0; k <= k1; k++) {
        wx = k * SW + off - cam; tone = fl(rnd(k * 7.31 + r * 3.7) * 5) + (r > 2 ? 1 : 0);
        c.fillStyle = cols[min(6, tone + (r === 0 ? 0 : 1))];
        c.beginPath(); c.moveTo(W / 2 + wx * sa, ya); c.lineTo(W / 2 + (wx + SW) * sa, ya); c.lineTo(W / 2 + (wx + SW) * sb, yb); c.lineTo(W / 2 + wx * sb, yb); c.closePath(); c.fill();
      }
      // 돌 틈: 가로줄과 세로줄
      c.strokeStyle = lit ? z.fl[0] : z.seam; c.lineWidth = 0.9 + r * 0.35; c.beginPath(); c.moveTo(0, ya); c.lineTo(W, ya);
      for (k = k0; k <= k1; k++) { wx = k * SW + off - cam; c.moveTo(W / 2 + wx * sa, ya); c.lineTo(W / 2 + wx * sb, yb); }
      c.stroke();
      if (lit) {   // 빛이 새는 틈: 몇 군데만, 숨 쉬듯 밝아졌다 어두워진다
        c.save(); c.globalCompositeOperation = 'lighter'; c.lineCap = 'round';
        for (k = k0; k <= k1; k++) { tone = rnd(k * 3.17 + r * 9.1); if (tone > 0.3) continue; wx = k * SW + off - cam; c.strokeStyle = ha(z.seam, (0.22 + 0.5 * tone / 0.3) * (0.6 + 0.4 * sin(V.t * 1.3 + k * 2.1 + r))); c.lineWidth = 0.8 + r * 0.4; c.beginPath(); c.moveTo(W / 2 + wx * sa, ya); c.lineTo(W / 2 + wx * sb, yb); if (tone < 0.14) { c.lineTo(W / 2 + (wx + SW * 0.6) * sb, yb); } c.stroke(); if (tone < 0.08) pool(W / 2 + wx * (sa + sb) / 2, 30 * sb, z.seam, 0.3, (ya + yb) / 2); }
        c.restore();
      }
      c.strokeStyle = ha(z.fl[2], 0.3); c.lineWidth = 0.7; c.beginPath(); c.moveTo(0, ya + 1.1 + r * 0.3); c.lineTo(W, ya + 1.1 + r * 0.3); c.stroke();   // 판돌 윗모서리의 빛
    }
    // 결을 덧입히고, 멀수록 안개에 잠기게, 가까울수록 어둡게
    var gr = LAYER[V._zi].grit; c.globalAlpha = 0.9; lay(gr, 256, 1); c.globalAlpha = 1;
    g = c.createLinearGradient(0, FY, 0, HH); g.addColorStop(0, ha(z.fog, 0.5)); g.addColorStop(0.22, ha(z.fog, 0.12)); g.addColorStop(0.6, 'rgba(0,0,0,0)'); g.addColorStop(1, 'rgba(0,0,0,0.5)'); c.fillStyle = g; c.fillRect(0, FY, W, HH - FY);
    if (z.wet) { g = c.createLinearGradient(0, FY, 0, FY + 34); g.addColorStop(0, ha(z.sky[2], 0.36)); g.addColorStop(1, ha(z.sky[2], 0)); c.fillStyle = g; c.fillRect(0, FY, W, 34); }   // 젖은 바닥: 하늘빛이 비친다
    pool(W * 0.5, 330, zc, 0.13, FY + 26);
  }
  // 떠다니는 것: 구역마다 모양이 다르다 (불티, 반딧불, 눈, 물방울, 비, 재, 포자, 별가루)
  function motes(z) {
    var k = z.mote[0], cs = z.mote[1], i, p, tw, col, o = c.globalCompositeOperation, D = V.dust;
    for (i = 0; i < D.length; i++) {
      p = D[i]; tw = abs(sin(V.t * 0.9 + p.p)); col = cs[i % cs.length];
      if (k === 'rain') { c.globalAlpha = 0.28; c.strokeStyle = col; c.lineWidth = 0.8; c.beginPath(); c.moveTo(p.x, p.y); c.lineTo(p.x - 3.5, p.y + 12 + p.r * 3); c.stroke(); }
      else if (k === 'snow') { c.globalAlpha = 0.55 + 0.35 * tw; c.fillStyle = col; c.beginPath(); c.arc(p.x + sin(V.t + p.p) * 3, p.y, 0.7 + p.r * 0.7, 0, 6.3); c.fill(); }
      else if (k === 'bubble') { if (i % 2) { c.globalAlpha = 0.4; c.strokeStyle = col; c.lineWidth = 0.7; c.beginPath(); c.arc(p.x, p.y, 1 + p.r, 0, 6.3); c.stroke(); } }
      else if (k === 'ash') { c.globalAlpha = 0.3 + 0.4 * tw; c.fillStyle = col; c.fillRect(p.x, p.y, 1 + p.r, 0.8 + p.r * 0.4); if (i % 3 === 0) glow(p.x, p.y, 4, '#ff9a5a', 0.5 * tw); }
      else { c.globalAlpha = 1; glow(p.x, p.y, (k === 'ember' ? 3.2 : k === 'fly' ? 5 : 3.6) + p.r * 1.6, col, (k === 'star' ? .6 : 1) * (k === 'fly' ? tw * tw : 0.25 + 0.6 * tw) * (i % 2 || k === 'ember' || k === 'star' ? 1 : 0.4)); if (k !== 'fly' || tw > 0.5) { c.globalCompositeOperation = 'lighter'; c.globalAlpha = 0.5 + 0.5 * tw; c.fillStyle = '#ffffff'; if (PXM) c.fillRect(sn(p.x), sn(p.y), 2, 2); else c.fillRect(p.x - 0.5, p.y - 0.5, 1, 1); c.globalCompositeOperation = o; } }
    }
    c.globalAlpha = 1;
  }
  // 하늘에서 비스듬히 내리는 빛줄기
  function shafts(z) {
    var s = z.shaft, i, x, g, a; if (!s) return; c.save(); c.globalCompositeOperation = 'lighter';
    for (i = 0; i < s[2]; i++) { x = (i + 0.5) * W / s[2] + sin(V.t * 0.21 + i * 1.7) * 26; a = s[1] * (0.55 + 0.45 * sin(V.t * 0.5 + i * 2.1)); g = c.createLinearGradient(x - 30, 0, x + 60, 0); g.addColorStop(0, ha(s[0], 0)); g.addColorStop(0.45, ha(s[0], a)); g.addColorStop(1, ha(s[0], 0)); c.fillStyle = g; c.beginPath(); c.moveTo(x - 8, 0); c.lineTo(x + 20, 0); c.lineTo(x - 50, GY + 20); c.lineTo(x - 120, GY + 20); c.closePath(); c.fill(); }
    c.restore();
  }
  function bg(i, zc) {
    var z = Z[i], o = prep(i), k, q, a; V._zi = i;
    c.drawImage(PXM ? pxb(o.sky, 1) : o.sky, 0, 0, W, HH); lay(o.far, W * 2, 0.05); if (z.live) z.live();
    lay(o.mid, W * 2, 0.18);
    c.fillStyle = lgr(c, 0, 90, 0, FY, [0, ha(z.fog, 0), 1, ha(z.fog, 0.2)]); c.fillRect(0, 90, W, FY - 90);
    lay(o.near, W * 2, 0.5);
    for (k = 0; k < o.L.length; k++) { q = o.L[k]; a = q[4] * (0.75 + 0.25 * sin(V.t * 2.3 + q[5] * 1.9)); var s = ((V.scroll * 0.5) % (W * 2) + W * 2) % (W * 2), x; for (x = q[0] - s; x < W + q[2]; x += W * 2) if (x > -q[2]) { glow(x, q[1], q[2], q[3], a); pool(x, q[2] * 1.5, q[3], a * 0.5, FY + 10); } }   // 등불의 일렁임
    shafts(z);
    floor(z, zc);
    c.fillStyle = lgr(c, 0, FY - 34, 0, FY + 8, [0, ha(z.fog, 0), 0.75, ha(z.fog, 0.34), 1, ha(z.fog, 0)]); c.fillRect(0, FY - 34, W, 42);   // 벽과 바닥이 만나는 곳의 안개
    vignette(); motes(z);
    c.fillStyle = lgr(c, 0, 0, 0, 64, [0, 'rgba(2,2,8,0.6)', 1, 'rgba(2,2,8,0)']); c.fillRect(0, 0, W, 64);   // 위쪽 글씨가 읽히게
  }
  function fg(i) { var o = LAYER[i]; if (o) lay(o.fg, W * 2, 1.5); }
  // 빛 번짐: 그려진 화면의 밝은 곳만 줄였다 키워 흐리게 만들고 더해 얹는다
  var B1 = null, B2 = null;
  // hole [x, y, rx, ry, 세기] (그림판의 점 단위): 그 타원 안에서는 번지는 빛을 그 세기만큼 덜어 낸다. 헌터의 몸이 둘레의 빛에 묻혀 흰 덩어리가 되지 않게 한다 (2026.12.12.1)
  function bloom(el, x, k, hole) {
    var w = el.width >> 2, h = el.height >> 2, q, g; if (!B1 || B1.width !== w || B1.height !== h) { B1 = mk(w, h); B2 = mk(max(1, w >> 2), max(1, h >> 2)); }
    q = B1.getContext('2d'); q.globalCompositeOperation = 'copy'; q.drawImage(el, 0, 0, w, h); q.globalCompositeOperation = 'multiply'; q.drawImage(B1, 0, 0);   // 제곱해서 어두운 곳을 누른다
    if (hole) hole.forEach(function (hole) { q.save(); q.globalCompositeOperation = 'destination-out'; q.translate(hole[0] / 4, hole[1] / 4); q.scale(hole[2] / 400, hole[3] / 400); g = q.createRadialGradient(0, 0, 0, 0, 0, 100); g.addColorStop(0, 'rgba(0,0,0,' + hole[4] + ')'); g.addColorStop(0.6, 'rgba(0,0,0,' + hole[4] * 0.8 + ')'); g.addColorStop(1, 'rgba(0,0,0,0)'); q.fillStyle = g; q.fillRect(-100, -100, 200, 200); q.restore(); });
    q = B2.getContext('2d'); q.globalCompositeOperation = 'copy'; q.drawImage(B1, 0, 0, B2.width, B2.height);
    x.save(); x.setTransform(1, 0, 0, 1, 0, 0); x.globalCompositeOperation = 'lighter'; x.imageSmoothingEnabled = true; x.imageSmoothingQuality = 'high'; x.globalAlpha = 0.34 * k; x.drawImage(B2, 0, 0, el.width, el.height); x.globalAlpha = 0.13 * k; x.drawImage(B1, 0, 0, el.width, el.height); x.restore();
  }
  var BG = Z.map(function (z, i) { return function (col) { bg(i, col); }; });
  return { BG: BG, FG: fg, glow: glow, pool: pool, beam: beam, poly: poly, shadow: shadow, portal: portal, bloom: bloom, ha: ha, ez: ez, rnd: rnd, mixc: mixc, FY: FY, setCtx: function (x) { c = x; }, pxMode: function (on) { PXM = !!on; }, sn: sn };
};
