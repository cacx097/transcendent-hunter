// 게임의 모든 그림을 코드로 그린다 (그림 생성 모델을 쓰지 않는다). 방향: "심연의 등불" — 어두운 석조 전장 위의 또렷한 채색화.
//   규칙 1. 한 가지 빛: 왼쪽 위에서 오는 따뜻한 주광, 그리고 오른쪽 아래 가장자리에 걸리는 찬 역광. 모든 덩어리는 둥근 부피로 칠한다(가장자리에서 꺾이는 여러 단의 음영).
//   규칙 2. 한 가지 선: 바깥 윤곽은 같은 먹색 한 줄, 겹친 조각 사이에는 위 조각이 드리운 그늘.
//   규칙 3. 한 가지 색 규칙: 어느 색이든 그늘은 같은 남보라로, 밝은 면은 같은 상아빛으로 기운다. 스스로 빛나는 것(눈, 문양, 날, 불)은 먹선 대신 빛무리를 두른다.
// 모양은 '점' 단위로 적고(발바닥 가운데가 원점), 점 하나를 가로세로 K 화소로 칠한다. 화면(ui.js)은 그려 둔 프레임을 잘라 쓴다. 그림은 처음 쓰일 때 그려 두고 다시 쓴다.
(function (root) {
  'use strict';
  var PI = Math.PI, sin = Math.sin, cos = Math.cos, abs = Math.abs, max = Math.max, min = Math.min, round = Math.round, floor = Math.floor;
  var K = 4, SET = 0x1000000, EMI = 0x2000000;   // K: 점 하나의 화소 수. SET: 칠해진 화소, EMI: 스스로 빛나는 화소
  function rgb(h) { return typeof h === 'number' ? h : parseInt(h.slice(1), 16); }
  function mix(a, b, t) { var ar = a >> 16 & 255, ag = a >> 8 & 255, ab = a & 255; return (round(ar + ((b >> 16 & 255) - ar) * t) << 16) | (round(ag + ((b >> 8 & 255) - ag) * t) << 8) | round(ab + ((b & 255) - ab) * t); }
  var INK = rgb('#0a0c12'), SHADE = rgb('#10131f'), LIGHT = rgb('#f6e9cc'), WHITE = 0xffffff, COOL = rgb('#74aecb');
  var RC = {};
  function ramp(h) { var m = rgb(h), r = RC[m]; if (!r) r = RC[m] = { d2: mix(m, SHADE, 0.78), d: mix(m, SHADE, 0.46), m: m, l: mix(m, LIGHT, 0.36), l2: mix(m, LIGHT, 0.7) }; return r; }
  function darker(r) { return { d2: mix(r.d2, INK, 0.35), d: r.d2, m: r.d, l: r.m, l2: r.l }; }
  // 색 이름표 (모든 그림이 여기서만 색을 고른다)
  var C = { ivory: '#d8d1c0', bone: '#bdb5a0', steel: '#727b90', iron: '#3b4153', coal: '#232630', leather: '#55423a', wood: '#6d5140', gold: '#d0a860', amber: '#f7b85c', skin: '#e2a383', pale: '#b9c2c9',
    red: '#cf4f43', blue: '#4f8fcf', violet: '#8f78d0', green: '#4a9f7c', cyan: '#78d2de', rose: '#d06a82', fire: '#ff7a2a', ember: '#ffd27a', frost: '#bfeaff', moss: '#5f8f4a', rot: '#6f7f5a', stone: '#7b7f8c', basalt: '#575470', blood: '#9a2a34', night: '#2a2448', star: '#d9c8ff', bark: '#4a3a2c' };
  var SCR = null, HF = null, HG = null;
  function field(n) { if (!HF || HF.length < n) { HF = new Float32Array(n); HG = new Float32Array(n); } }
  function scratch(n) { if (!SCR || SCR.length < n) SCR = new Int16Array(n); return SCR; }
  function hash(x, y) { var h = (x * 374761393 + y * 668265263) | 0; h = Math.imul(h ^ (h >>> 13), 1274126177); return ((h ^ (h >>> 16)) & 0xffff) / 65535; }

  // ---------- 그림판: 발바닥 가운데가 원점, x는 앞(오른쪽), y는 위. 받는 값은 모두 '점' 단위다 ----------
  function G(cell, cx, foot) { var w = cell * K; this.cell = cell; this.w = w; this.cx = cx * K; this.fy = foot * K; this.px = new Int32Array(w * w); this.M = new Uint8Array(w * w); this.x0 = w; this.y0 = w; this.x1 = -1; this.y1 = -1; this.tx0 = w; this.ty0 = w; this.tx1 = -1; this.ty1 = -1; this.gl = []; }
  G.prototype = {
    box: function (X0, Y0, X1, Y1) { var w = this.w; X0 = max(0, floor(X0)); Y0 = max(0, floor(Y0)); X1 = min(w - 1, Math.ceil(X1)); Y1 = min(w - 1, Math.ceil(Y1)); if (X0 < this.x0) this.x0 = X0; if (Y0 < this.y0) this.y0 = Y0; if (X1 > this.x1) this.x1 = X1; if (Y1 > this.y1) this.y1 = Y1; return [X0, Y0, X1, Y1]; },
    // 두 점을 잇는 굵은 막대 (끝이 둥글고, 굵기가 달라질 수 있다)
    cap: function (ax, ay, bx, by, ra, rb) {
      if (rb == null) rb = ra; ra *= K; rb *= K;
      var X0 = this.cx + ax * K, Y0 = this.fy - ay * K, X1 = this.cx + bx * K, Y1 = this.fy - by * K, R = max(ra, rb) + 1, b = this.box(min(X0, X1) - R, min(Y0, Y1) - R, max(X0, X1) + R, max(Y0, Y1) + R), dx = X1 - X0, dy = Y1 - Y0, L = dx * dx + dy * dy || 1e-6, x, y, t, r, ex, ey, w = this.w, M = this.M, row;
      for (y = b[1]; y <= b[3]; y++) { row = y * w; for (x = b[0]; x <= b[2]; x++) { t = ((x + 0.5 - X0) * dx + (y + 0.5 - Y0) * dy) / L; t = t < 0 ? 0 : t > 1 ? 1 : t; ex = x + 0.5 - X0 - dx * t; ey = y + 0.5 - Y0 - dy * t; r = ra + (rb - ra) * t; if (ex * ex + ey * ey <= r * r) M[row + x] = 1; } }
      return this;
    },
    ell: function (x, y, rx, ry, cut) {   // cut(dx, dy): 참이면 그 점은 뺀다 (dx 앞, dy 위. 점 단위)
      if (ry == null) ry = rx; rx *= K; ry *= K; var X = this.cx + x * K, Y = this.fy - y * K, b = this.box(X - rx - 1, Y - ry - 1, X + rx + 1, Y + ry + 1), i, j, ex, ey, w = this.w;
      for (j = b[1]; j <= b[3]; j++) for (i = b[0]; i <= b[2]; i++) { ex = (i + 0.5 - X) / rx; ey = (j + 0.5 - Y) / ry; if (ex * ex + ey * ey <= 1 && !(cut && cut((i + 0.5 - X) / K, (Y - j - 0.5) / K))) this.M[j * w + i] = 1; }
      return this;
    },
    poly: function (p) {
      var n = p.length / 2, i, j, y, X = [], Y = [], mnx = 1e9, mny = 1e9, mxx = -1e9, mxy = -1e9, w = this.w;
      for (i = 0; i < n; i++) { X[i] = this.cx + p[i * 2] * K; Y[i] = this.fy - p[i * 2 + 1] * K; mnx = min(mnx, X[i]); mxx = max(mxx, X[i]); mny = min(mny, Y[i]); mxy = max(mxy, Y[i]); }
      var b = this.box(mnx, mny, mxx, mxy), hits, k, xa, xb, x;
      for (y = b[1]; y <= b[3]; y++) {
        hits = []; var my = y + 0.5;
        for (i = 0, j = n - 1; i < n; j = i++) if ((Y[i] <= my && Y[j] > my) || (Y[j] <= my && Y[i] > my)) hits.push(X[i] + (my - Y[i]) * (X[j] - X[i]) / (Y[j] - Y[i]));
        hits.sort(function (a, c) { return a - c; });
        for (k = 0; k + 1 < hits.length; k += 2) { xa = max(b[0], Math.ceil(hits[k] - 0.5)); xb = min(b[2], Math.ceil(hits[k + 1] - 0.5) - 1); for (x = xa; x <= xb; x++) this.M[y * w + x] = 1; }
      }
      return this;
    },
    rect: function (x, y, w2, h2) { return this.poly([x, y, x + w2, y, x + w2, y + h2, x, y + h2]); },
    // 모아 둔 모양을 색으로 칠한다. 가장자리에서 꺾이는 둥근 부피 + 덩어리 전체의 큰 명암 + 붓 자국 같은 잔결.
    //   o.flat: 음영 없이 한 색(밝은 색이면 스스로 빛나는 것으로 본다), o.vol: 0이면 큰 명암 없음, o.dark: 뒤쪽(한 단계 어둡게), o.keep: 이미 그려진 곳은 덮지 않는다(뒤에 깔기),
    //   o.R: 가장자리가 꺾이는 폭(점), o.emi: 1이면 음영을 주되 스스로 빛난다, o.noSh: 아래 조각에 그늘을 드리우지 않는다
    put: function (col, o) {
      o = o || {}; var w = this.w, M = this.M, px = this.px, x0 = this.x0, y0 = this.y0, x1 = this.x1, y1 = this.y1, x, y, i, k, v, a;
      if (x1 < x0) return this;
      var r = typeof col === 'object' ? col : ramp(col), bw = x1 - x0 + 1, bh = y1 - y0 + 1;
      if (o.dark) r = darker(r);
      if (x0 < this.tx0) this.tx0 = x0; if (y0 < this.ty0) this.ty0 = y0; if (x1 > this.tx1) this.tx1 = x1; if (y1 > this.ty1) this.ty1 = y1;
      if (o.flat) {
        v = r.m; a = max(v >> 16, v >> 8 & 255, v & 255) >= 205 && o.emi !== 0 ? EMI : 0; v |= SET | a;
        for (y = y0; y <= y1; y++) for (x = x0, i = y * w + x0; x <= x1; x++, i++) if (M[i]) { if (!(o.keep && px[i])) px[i] = v; M[i] = 0; }
        this.x0 = this.y0 = w; this.x1 = this.y1 = -1; return this;
      }
      // 위 조각이 아래 조각에 드리우는 그늘 (빛이 왼쪽 위에서 오므로 오른쪽 아래로 진다)
      if (!o.keep && !o.noSh) {
        var sh = K - 1, h2 = sh >> 1, X1s = min(w - 1, x1 + sh), Y1s = min(w - 1, y1 + sh);
        for (y = y0; y <= Y1s; y++) for (x = x0, i = y * w + x0; x <= X1s; x++, i++) {
          if (M[i] || !(v = px[i]) || (v & EMI)) continue;
          if (x - sh >= x0 && y - sh >= y0 && M[i - sh * w - sh]) px[i] = mix(v & 0xffffff, SHADE, 0.34) | SET;
          else if (x - h2 >= x0 && y - h2 >= y0 && M[i - h2 * w - h2]) px[i] = mix(v & 0xffffff, SHADE, 0.2) | SET;
        }
      }
      // 가장자리에서의 거리 (3-4 모따기 거리)
      var D = scratch(bw * bh), d, t, gx, gy, gz, lit, p, f, fb, ip, c0, c1, tg, md = 0, R = (o.R ? o.R * K : max(1.5 * K, min(min(bw, bh) * 0.42, 5.2 * K))) * 3, vol = o.vol != null ? o.vol : 1, emi = o.emi ? EMI : 0;
      for (y = 0; y < bh; y++) for (x = 0, i = (y0 + y) * w + x0, k = y * bw; x < bw; x++, i++, k++) {
        if (!M[i]) { D[k] = 0; continue; }
        v = (x > 0 ? D[k - 1] : 0) + 3;
        if (y > 0) { a = D[k - bw] + 3; if (a < v) v = a; a = (x > 0 ? D[k - bw - 1] : 0) + 4; if (a < v) v = a; a = (x < bw - 1 ? D[k - bw + 1] : 0) + 4; if (a < v) v = a; } else if (v > 3) v = 3;
        D[k] = v;
      }
      for (y = bh - 1; y >= 0; y--) for (x = bw - 1, k = y * bw + x; x >= 0; x--, k--) {
        v = D[k]; if (!v) continue;
        a = (x < bw - 1 ? D[k + 1] : 0) + 3; if (a < v) v = a;
        if (y < bh - 1) { a = D[k + bw] + 3; if (a < v) v = a; a = (x < bw - 1 ? D[k + bw + 1] : 0) + 4; if (a < v) v = a; a = (x > 0 ? D[k + bw - 1] : 0) + 4; if (a < v) v = a; } else if (v > 3) v = 3;
        D[k] = v; if (v > md) md = v;
      }
      // 높이: 가장자리에서 안쪽으로 둥글게 오른다. 얇은 조각은 제 두께만큼만 올라 가운데가 꺾이지 않는다. 한 번 흐려서 거리의 계단을 지운다
      R = max(3, min(R, md)); field(bw * bh); var H = HF, H2 = HG, rw = R / 3 * 0.62, q0, q1, q2, q3;
      for (k = 0, i = bw * bh; k < i; k++) { d = D[k]; H[k] = d ? d >= R ? rw : sin(d / R * 1.5708) * rw : 0; }
      for (var bl = min(bw, bh) > 5 * K ? 3 : 1; bl > 0; bl--) {
        for (y = 0; y < bh; y++) for (k = y * bw, x = 0, q0 = q1 = 0, q2 = H[k]; x < bw; x++, k++) { q3 = x < bw - 1 ? H[k + 1] : 0; H2[k] = (q0 + 2 * q1 + 3 * q2 + 2 * q3 + (x < bw - 2 ? H[k + 2] : 0)) / 9; q0 = q1; q1 = q2; q2 = q3; }
        for (x = 0; x < bw; x++) for (k = x, y = 0, q0 = q1 = 0, q2 = H2[k]; y < bh; y++, k += bw) { q3 = y < bh - 1 ? H2[k + bw] : 0; H[k] = (q0 + 2 * q1 + 3 * q2 + 2 * q3 + (y < bh - 2 ? H2[k + 2 * bw] : 0)) / 9; q0 = q1; q1 = q2; q2 = q3; }
      }
      var TR = [r.d2 >> 16, r.d >> 16, r.m >> 16, r.l >> 16, r.l2 >> 16], TG = [r.d2 >> 8 & 255, r.d >> 8 & 255, r.m >> 8 & 255, r.l >> 8 & 255, r.l2 >> 8 & 255], TB = [r.d2 & 255, r.d & 255, r.m & 255, r.l & 255, r.l2 & 255];
      for (y = 0; y < bh; y++) for (x = 0, i = (y0 + y) * w + x0, k = y * bw; x < bw; x++, i++, k++) {
        if (!M[i]) continue; M[i] = 0;
        if (o.keep && px[i]) continue;
        gx = (x < bw - 1 ? H[k + 1] : 0) - (x > 0 ? H[k - 1] : 0); gy = (y < bh - 1 ? H[k + bw] : 0) - (y > 0 ? H[k - bw] : 0); gz = 1 / Math.sqrt(1 + (gx * gx + gy * gy) * 0.36);
        lit = (gx * 0.5 + gy * 0.66) * 0.6 * gz + gz * 0.56;   // 바깥 법선은 -기울기. 빛은 왼쪽 위 앞에서
        tg = x / bw * 0.45 + y / bh * 0.75;
        p = 2 + (lit - 0.56) * 2.5 - (tg - 0.45) * 1.7 * vol + (hash((x0 + x) / 9 | 0, (y0 + y) / 7 | 0) - 0.5) * 0.07;
        if (p <= 0) v = r.d2; else if (p >= 4) v = r.l2;
        else { ip = p | 0; f = p - ip; fb = f < 0.2 ? 0 : f > 0.8 ? 1 : (f - 0.2) / 0.6; fb = fb * fb * (3 - 2 * fb); c0 = ip; c1 = ip + 1; v = ((TR[c0] + (TR[c1] - TR[c0]) * fb + 0.5) | 0) << 16 | ((TG[c0] + (TG[c1] - TG[c0]) * fb + 0.5) | 0) << 8 | ((TB[c0] + (TB[c1] - TB[c0]) * fb + 0.5) | 0); }
        px[i] = v | SET | emi;
      }
      this.x0 = this.y0 = w; this.x1 = this.y1 = -1; return this;
    },
    // 굵기 r(화소)의 선을 곧바로 칠한다 (모아 둔 모양과 상관없이)
    stroke: function (X0, Y0, X1, Y1, r, v) {
      var w = this.w, px = this.px, bx0 = max(0, floor(min(X0, X1) - r - 1)), by0 = max(0, floor(min(Y0, Y1) - r - 1)), bx1 = min(w - 1, Math.ceil(max(X0, X1) + r + 1)), by1 = min(w - 1, Math.ceil(max(Y0, Y1) + r + 1)), dx = X1 - X0, dy = Y1 - Y0, L = dx * dx + dy * dy || 1e-6, x, y, t, ex, ey;
      if (bx0 < this.tx0) this.tx0 = bx0; if (by0 < this.ty0) this.ty0 = by0; if (bx1 > this.tx1) this.tx1 = bx1; if (by1 > this.ty1) this.ty1 = by1;
      for (y = by0; y <= by1; y++) for (x = bx0; x <= bx1; x++) { t = ((x + 0.5 - X0) * dx + (y + 0.5 - Y0) * dy) / L; t = t < 0 ? 0 : t > 1 ? 1 : t; ex = x + 0.5 - X0 - dx * t; ey = y + 0.5 - Y0 - dy * t; if (ex * ex + ey * ey <= r * r) px[y * w + x] = v; }
      return this;
    },
    dot: function (x, y, col, w2, h2) { var c2 = rgb(col), X = this.cx + x * K, Y = this.fy - y * K, ww = (w2 || 1) * K, hh = (h2 || 1) * K, r = min(ww, hh) * 0.5; c2 |= SET | (max(c2 >> 16, c2 >> 8 & 255, c2 & 255) >= 250 ? EMI : 0); return this.stroke(X - K * 0.5 + r, Y - K * 0.5 + r, X - K * 0.5 + ww - r, Y - K * 0.5 + hh - r, r * 0.92, c2); },
    line: function (ax, ay, bx, by, col) { return this.stroke(this.cx + ax * K, this.fy - ay * K, this.cx + bx * K, this.fy - by * K, K * 0.36, (col = rgb(col)) | SET | (max(col >> 16, col >> 8 & 255, col & 255) >= 235 ? EMI : 0)); },
    glow: function (x, y, col, r) { this.gl.push([this.cx + x * K, this.fy - y * K, rgb(col), (r || 1.6) * K]); return this; },   // 스스로 빛나는 점: 다 그린 뒤에 얹는다
    top: function () { return this.ty1 < 0 ? this.fy / K : floor(this.ty0 / K); },   // 그림의 맨 윗줄 (점)
    // 그림이 차지한 자리 (빛무리와 윤곽의 여유를 더해서). 뒤집어 그릴 때는 뒤집은 뒤의 자리
    bounds: function (mir) {
      var w = this.w, x0 = this.tx0, y0 = this.ty0, x1 = this.tx1, y1 = this.ty1, i, e, r, mg = 3 * K;
      for (i = 0; i < this.gl.length; i++) { e = this.gl[i]; r = e[3] * 2.3; x0 = min(x0, e[0] - r + mg); y0 = min(y0, e[1] - r + mg); x1 = max(x1, e[0] + r - mg); y1 = max(y1, e[1] + r - mg); }
      if (x1 < x0) return null;
      x0 = max(0, floor(x0) - mg); y0 = max(0, floor(y0) - mg); x1 = min(w - 1, Math.ceil(x1) + mg); y1 = min(w - 1, Math.ceil(y1) + mg);
      return mir ? [w - 1 - x1, y0, w - 1 - x0, y1] : [x0, y0, x1, y1];
    },
    // 다 그린 뒤: 먹선과 빛무리, 가장자리 빛을 입혀 RGBA 로 옮긴다. crop [x0, y0, x1, y1] 만큼만 dst 의 slot 번째 칸에 적는다.
    //   fx.flash(0~1 맞는 순간: 가장자리만 희게 번쩍인다), fx.rise(0~1 아래에서부터 드러남), fx.tint([색, 세기]), fx.ghost(투명도), fx.rim(역광의 색), fx.mirror
    out: function (dst, slot, crop, fx) {
      fx = fx || {};
      var w = this.w, px = this.px, x, y, i, k, v, a, q, e, d, nb, fl = fx.flash || 0, tint = fx.tint, mir = fx.mirror, al = fx.ghost != null ? fx.ghost : 1, cutY = fx.rise != null ? this.fy - (this.fy - 2 * K) * fx.rise : -1, rimB = fx.rim != null ? fx.rim : COOL, duo = fx.duo,
        cw = crop[2] - crop[0] + 1, ch = crop[3] - crop[1] + 1, sx0 = mir ? w - 1 - crop[2] : crop[0], sy0 = crop[1], D = scratch(cw * ch), OW = round(0.62 * K * 3), GW = round(2.4 * K * 3), RM = max(2, round(0.7 * K)), RF = round(1.5 * K), dw = dst.width, dd = dst.data, big = 30000;
      var TY = min(this.ty0, this.fy - 8 * K), TH = max(1, this.fy - TY), SR = SHADE >> 16, SG = SHADE >> 8 & 255, SB = SHADE & 255, sh = 0, deep = fx.deep != null ? fx.deep : 0.5;
      function emp(xx, yy) { return xx < 0 || yy < 0 || xx >= w || yy >= w || !px[yy * w + xx]; }
      // 바깥쪽으로의 거리
      for (y = 0; y < ch; y++) for (x = 0, i = (sy0 + y) * w + sx0, k = y * cw; x < cw; x++, i++, k++) {
        if (px[i]) { D[k] = 0; continue; }
        v = big; if (x > 0) { a = D[k - 1] + 3; if (a < v) v = a; }
        if (y > 0) { a = D[k - cw] + 3; if (a < v) v = a; if (x > 0) { a = D[k - cw - 1] + 4; if (a < v) v = a; } if (x < cw - 1) { a = D[k - cw + 1] + 4; if (a < v) v = a; } }
        D[k] = v;
      }
      for (y = ch - 1; y >= 0; y--) for (x = cw - 1, k = y * cw + x; x >= 0; x--, k--) {
        v = D[k]; if (!v) continue;
        if (x < cw - 1) { a = D[k + 1] + 3; if (a < v) v = a; }
        if (y < ch - 1) { a = D[k + cw] + 3; if (a < v) v = a; if (x < cw - 1) { a = D[k + cw + 1] + 4; if (a < v) v = a; } if (x > 0) { a = D[k + cw - 1] + 4; if (a < v) v = a; } }
        D[k] = v;
      }
      var DX = [1, 0.7071, 0, -0.7071, -1, -0.7071, 0, 0.7071], DY = [0, 0.7071, 1, 0.7071, 0, -0.7071, -1, -0.7071], n, rr, sx, sy, A;
      for (y = 0; y < ch; y++) {
        sy = sy0 + y; if (sy < cutY) continue; q = (sy - TY) / TH; q = q < 0 ? 0 : q > 1 ? 1 : q; sh = deep * q * Math.sqrt(q);
        for (x = 0; x < cw; x++) {
          sx = sx0 + x; i = sy * w + sx; v = px[i]; A = 255;
          if (v) {
            a = v & EMI; v &= 0xffffff;
            if (duo) { d = ((v >> 16) * 0.3 + (v >> 8 & 255) * 0.59 + (v & 255) * 0.11) / 255; v = d < 0.5 ? mix(duo[0], duo[1], d * 2) : mix(duo[1], duo[2], (d - 0.5) * 2); }
            if (!a) {
              v = (((v >> 16) + (SR - (v >> 16)) * sh) | 0) << 16 | (((v >> 8 & 255) + (SG - (v >> 8 & 255)) * sh) | 0) << 8 | (((v & 255) + (SB - (v & 255)) * sh) | 0);
              if (emp(sx - RM, sy - RM)) v = mix(v, LIGHT, emp(sx - (RM >> 1), sy - (RM >> 1)) ? 0.46 : 0.26);   // 주광 쪽 가장자리
              else if (emp(sx + RM, sy + (RM >> 1))) v = mix(v, rimB, emp(sx + (RM >> 1), sy + (RM >> 2)) ? 0.5 : 0.3);   // 역광 쪽 가장자리
            }
            if (fl) v = mix(v, WHITE, emp(sx - RF, sy) || emp(sx + RF, sy) || emp(sx, sy - RF) || emp(sx, sy + RF) ? min(1, fl * 1.5) : fl * 0.16);
          } else {
            d = D[y * cw + x]; if (d > GW) continue;
            rr = d / 3 + 1.2; nb = 0;
            for (n = 0; n < 8 && !nb; n++) { q = round(sx + DX[n] * rr); e = round(sy + DY[n] * rr); if (q >= 0 && e >= 0 && q < w && e < w) nb = px[e * w + q]; }
            if (!nb) { rr += 1.6; for (n = 0; n < 8 && !nb; n++) { q = round(sx + DX[n] * rr); e = round(sy + DY[n] * rr); if (q >= 0 && e >= 0 && q < w && e < w) nb = px[e * w + q]; } }
            if (!nb) continue;
            if (nb & EMI) { a = 1 - d / GW; v = nb & 0xffffff; A = 255 * a * a * 0.62; }
            else { if (d > OW) continue; v = INK; A = d <= OW - 3 ? 255 : 255 * (OW - d + 1) / 4; if (fl) v = mix(v, WHITE, fl * 0.5); }
          }
          if (tint) v = mix(v, tint[0], tint[1]);
          if (cutY >= 0 && sy < cutY + 3 * K) v = mix(v, fx.riseC || 0xffe9b0, 0.8);
          q = (y * dw + slot * cw + (mir ? cw - 1 - x : x)) * 4; dd[q] = v >> 16; dd[q + 1] = v >> 8 & 255; dd[q + 2] = v & 255; dd[q + 3] = A * al;
        }
      }
      for (k = 0; k < this.gl.length; k++) {
        e = this.gl[k]; var Rg = e[3] * 2.3, rc = e[3] * 0.46, R2 = Math.ceil(Rg), gx, gy, dist, er = e[2] >> 16, eg = e[2] >> 8 & 255, eb = e[2] & 255, gxc = floor(e[0]), gyc = floor(e[1]);
        for (gy = -R2; gy <= R2; gy++) for (gx = -R2; gx <= R2; gx++) {
          sx = gxc + gx; sy = gyc + gy; x = sx - sx0; y = sy - sy0; if (x < 0 || y < 0 || x >= cw || y >= ch || sy < cutY) continue; dist = Math.sqrt(gx * gx + gy * gy); if (dist > Rg) continue;
          q = (y * dw + slot * cw + (mir ? cw - 1 - x : x)) * 4;
          if (dist < rc) { a = 1; d = 0.78; } else { a = 1 - (dist - rc) / (Rg - rc); a = a * a * 0.8; d = 0; }
          if (dd[q + 3] > 8) { dd[q] = min(255, dd[q] + (er + (255 - er) * d) * a); dd[q + 1] = min(255, dd[q + 1] + (eg + (255 - eg) * d) * a); dd[q + 2] = min(255, dd[q + 2] + (eb + (255 - eb) * d) * a); if (dd[q + 3] < 255 * a * al) dd[q + 3] = 255 * a * al; }
          else { dd[q] = er + (255 - er) * d; dd[q + 1] = eg + (255 - eg) * d; dd[q + 2] = eb + (255 - eb) * d; dd[q + 3] = 255 * a * al; }
        }
      }
      smooth(dst, slot * cw, cw, ch);
    }
  };

  // 계단진 선을 다듬는다: 이웃과 밝기나 투명도가 크게 다른 화소만 이웃 넷과 섞는다 (넓은 면은 그대로 또렷하다)
  var SM = null;
  function smooth(dst, x0, cw, ch) {
    var dd = dst.data, dw = dst.width * 4, n = cw * 4, x, y, q, k, i, a, w, m, s, up, dn, c0; if (!SM || SM.length < n * 2) SM = new Uint8ClampedArray(n * 2); up = SM.subarray(0, n); dn = SM.subarray(n, n * 2); up.fill(0);
    for (y = 0; y < ch; y++) {
      c0 = y * dw + x0 * 4; for (i = 0; i < n; i++) dn[i] = dd[c0 + i];
      for (x = 0; x < cw; x++) {
        i = x * 4; q = c0 + i; var l = x > 0 ? i - 4 : i, r = x < cw - 1 ? i + 4 : i, b = y < ch - 1 ? q + dw : q, A0 = dn[i + 3], AL = dn[l + 3], AR = dn[r + 3], AU = up[i + 3], AD = dd[b + 3]; if (!(A0 | AL | AR | AU | AD)) continue;
        m = 0; for (k = 0; k < 4; k++) { a = dn[i + k]; m = max(m, abs(a - dn[l + k]) + abs(a - dn[r + k]), abs(a - up[i + k]) + abs(a - dd[b + k])); } if (m < 34) continue;
        w = m > 120 ? 0.16 : 0.16 * (m - 34) / 86; s = 1 - 4 * w; a = A0 * s + (AL + AR + AU + AD) * w; if (a < 1) continue;
        for (k = 0; k < 3; k++) dd[q + k] = (dn[i + k] * A0 * s + (dn[l + k] * AL + dn[r + k] * AR + up[i + k] * AU + dd[b + k] * AD) * w) / a; dd[q + 3] = a;
      }
      up.set(dn);
    }
  }

  // ---------- 자세 ----------
  function L(a, b, t) { return a + (b - a) * t; }
  function ease(t) { return t <= 0 ? 0 : t >= 1 ? 1 : t * t * (3 - 2 * t); }
  var KEYS = ['lean', 'dx', 'dy', 'tilt', 'wa', 'cape', 'open', 'sq', 'f0', 'f1', 'b0', 'b1', 'a0', 'a1', 'c0', 'c1', 'wx', 'spin'];
  // 자세: lean 몸 기울기(앞+), dx/dy 몸의 자리, tilt 고개, wa 무기 각도(0 앞, +위), cape 자락 날림, open 입·책·날개, sq 웅크림
  //       f0 f1 앞다리(허벅지 각, 무릎 굽힘), b0 b1 뒷다리, a0 a1 앞팔(어깨 각: 0 아래, +앞, 팔꿈치 굽힘), c0 c1 뒷팔, wx 무기 내밀기, spin 무기 돌림
  function pose(base, d) { var o = {}, k, i; for (i = 0; i < KEYS.length; i++) { k = KEYS[i]; o[k] = (base[k] || 0); } if (d) for (k in d) o[k] = d[k]; return o; }
  function tween(a, b, t) { var o = {}, k, i; for (i = 0; i < KEYS.length; i++) { k = KEYS[i]; o[k] = L(a[k], b[k], t); } return o; }
  function track(keys, u) {   // keys: [[시각, 자세], ...]
    var i; if (u <= keys[0][0]) return keys[0][1]; for (i = 1; i < keys.length; i++) if (u <= keys[i][0]) return tween(keys[i - 1][1], keys[i][1], ease((u - keys[i - 1][0]) / (keys[i][0] - keys[i - 1][0]))); return keys[keys.length - 1][1];
  }
  // 움직임의 틀: 선 자세(st)에서 벗어나는 만큼만 적는다. [시각, 바뀌는 값] 의 줄
  var MOVES = {
    thrust: [[0, {}], [0.3, { lean: -0.12, dx: -3, a0: -0.5, a1: 1.9, f0: 0.05, b0: -0.15, cape: -0.3 }], [0.5, { lean: 0.34, dx: 6, a0: 1.45, a1: 0.12, f0: 0.75, f1: 0.5, b0: -0.75, b1: 0.05, wx: 5, cape: 1 }], [0.72, { lean: 0.3, dx: 5, a0: 1.4, a1: 0.15, f0: 0.7, f1: 0.45, b0: -0.7, wx: 4, cape: 0.6 }], [1, {}]],
    high: [[0, {}], [0.3, { lean: -0.1, sq: 2, a0: 0.2, a1: 2.2, wa: -0.3, f1: 0.5, b1: 0.6 }], [0.52, { lean: 0.12, dy: 5, a0: 2.5, a1: 0.25, wa: 1.15, f0: 0.3, b0: -0.5, cape: 0.8 }], [0.75, { lean: 0.1, dy: 2, a0: 2.4, a1: 0.3, wa: 1.1, cape: 0.5 }], [1, {}]],
    chop: [[0, {}], [0.32, { lean: -0.2, a0: 2.9, a1: 0.5, wa: 2.2, dx: -2, cape: -0.4 }], [0.5, { lean: 0.4, dx: 5, a0: 1.0, a1: 0.25, wa: -0.55, f0: 0.7, f1: 0.5, b0: -0.6, cape: 1 }], [0.74, { lean: 0.38, dx: 4, a0: 0.9, a1: 0.3, wa: -0.6, f0: 0.65, f1: 0.45, b0: -0.55, cape: 0.5 }], [1, {}]],
    sweep: [[0, {}], [0.28, { lean: -0.15, dx: -3, a0: -0.9, a1: 1.2, wa: 2.6, cape: -0.6 }], [0.5, { lean: 0.25, dx: 4, a0: 1.3, a1: 0.3, wa: 0.2, spin: 1, f0: 0.6, f1: 0.4, b0: -0.6, cape: 1 }], [0.7, { lean: 0.3, dx: 5, a0: 1.9, a1: 0.5, wa: -0.9, f0: 0.6, f1: 0.4, b0: -0.6, cape: 0.8 }], [1, {}]],
    guard: [[0, {}], [0.25, { lean: -0.05, sq: 3, a0: 1.1, a1: 1.3, wa: 1.5, c0: 0.9, c1: 1.2, f0: 0.5, f1: 0.7, b0: -0.4, b1: 0.6 }], [0.75, { lean: -0.08, sq: 3.5, a0: 1.15, a1: 1.35, wa: 1.55, c0: 1.0, c1: 1.2, f0: 0.5, f1: 0.75, b0: -0.4, b1: 0.65 }], [1, {}]],
    roar: [[0, {}], [0.25, { lean: 0.15, sq: 2, a0: 0.2, a1: 0.6, c0: -0.1, c1: 0.5 }], [0.5, { lean: -0.25, tilt: -0.4, a0: -0.7, a1: 0.5, c0: -1.1, c1: 0.4, wa: 1.3, open: 1, cape: 1, f0: 0.4, b0: -0.5 }], [0.8, { lean: -0.22, tilt: -0.35, a0: -0.6, a1: 0.5, c0: -1.0, c1: 0.4, wa: 1.25, open: 1, cape: 0.7, f0: 0.4, b0: -0.5 }], [1, {}]],
    toss: [[0, {}], [0.3, { lean: -0.3, dx: -3, a0: -1.6, a1: 0.8, wa: 0.35, f0: 0.3, b0: -0.4, cape: -0.5 }], [0.5, { lean: 0.4, dx: 5, a0: 1.7, a1: 0.1, wa: -0.2, wx: 9, f0: 0.8, f1: 0.5, b0: -0.7, cape: 1 }], [0.6, { lean: 0.42, dx: 5, a0: 1.5, a1: 0.2, wa: -0.3, wx: 60, f0: 0.8, f1: 0.5, b0: -0.7, cape: 0.8 }], [0.9, { lean: 0.2, dx: 2, a0: 1.0, a1: 0.4, wx: 60 }], [1, {}]],
    leap: [[0, {}], [0.25, { sq: 4, lean: 0.2, f1: 0.9, b1: 0.9, a0: -0.4, a1: 1.6, cape: -0.5 }], [0.5, { dy: 11, dx: 4, lean: 0.35, a0: 2.3, a1: 0.3, wa: -0.9, f0: 0.9, f1: 1.3, b0: -0.3, b1: 1.0, cape: 1 }], [0.68, { dy: 2, dx: 8, lean: 0.5, a0: 1.2, a1: 0.1, wa: -0.7, wx: 5, f0: 0.9, f1: 0.6, b0: -0.8, cape: 1 }], [0.82, { dx: 7, lean: 0.45, sq: 2, a0: 1.1, a1: 0.2, wa: -0.6, wx: 4, f0: 0.8, f1: 0.6, b0: -0.7, cape: 0.4 }], [1, {}]],
    punch: [[0, {}], [0.3, { lean: -0.1, dx: -2, c0: -0.6, c1: 2.0, a0: 0.2 }], [0.5, { lean: 0.35, dx: 6, c0: 1.5, c1: 0.1, a0: -0.5, a1: 1.2, f0: 0.7, f1: 0.5, b0: -0.7, cape: 1 }], [0.72, { lean: 0.3, dx: 5, c0: 1.45, c1: 0.15, a0: -0.4, a1: 1.2, f0: 0.65, f1: 0.45, b0: -0.65, cape: 0.5 }], [1, {}]],
    cast: [[0, {}], [0.3, { lean: -0.1, a0: 0.3, a1: 2.0, wa: 1.9, c0: 0.4, c1: 1.2 }], [0.5, { lean: 0.2, dx: 2, a0: 1.5, a1: 0.25, wa: 0.35, c0: -0.4, c1: 0.4, f0: 0.45, b0: -0.45, cape: 0.8, open: 1 }], [0.78, { lean: 0.18, dx: 2, a0: 1.45, a1: 0.3, wa: 0.4, c0: -0.35, c1: 0.4, f0: 0.45, b0: -0.45, cape: 0.5, open: 1 }], [1, {}]],
    raise: [[0, {}], [0.3, { sq: 2, lean: 0.1, a0: 0.5, a1: 1.5, c0: 0.3, c1: 1.3 }], [0.52, { lean: -0.12, dy: 2, tilt: -0.25, a0: 2.75, a1: 0.2, wa: 1.6, c0: 2.3, c1: 0.5, cape: 1, open: 1 }], [0.8, { lean: -0.1, dy: 1, tilt: -0.2, a0: 2.7, a1: 0.25, wa: 1.6, c0: 2.2, c1: 0.5, cape: 0.6, open: 1 }], [1, {}]],
    channel: [[0, {}], [0.25, { sq: 1.5, a0: 1.2, a1: 1.4, wa: 1.57, c0: 1.0, c1: 1.5, open: 0.5 }], [0.5, { dy: 3, a0: 1.3, a1: 1.5, wa: 1.57, c0: 1.1, c1: 1.6, cape: 1, open: 1, tilt: -0.15 }], [0.8, { dy: 4, a0: 1.3, a1: 1.5, wa: 1.57, c0: 1.1, c1: 1.6, cape: 0.8, open: 1, tilt: -0.15 }], [1, {}]],
    palm: [[0, {}], [0.3, { lean: -0.08, c0: 0.2, c1: 1.9 }], [0.5, { lean: 0.22, dx: 3, c0: 1.55, c1: 0.1, f0: 0.5, b0: -0.5, cape: 0.8, open: 1 }], [0.78, { lean: 0.2, dx: 3, c0: 1.5, c1: 0.15, f0: 0.5, b0: -0.5, cape: 0.4, open: 1 }], [1, {}]],
    slash: [[0, {}], [0.28, { lean: -0.1, dx: -2, a0: 2.4, a1: 0.9, wa: 2.4, cape: -0.4 }], [0.48, { lean: 0.38, dx: 6, a0: 0.8, a1: 0.2, wa: -0.7, f0: 0.8, f1: 0.5, b0: -0.8, cape: 1 }], [0.7, { lean: 0.35, dx: 6, a0: 0.5, a1: 0.3, wa: -1.0, f0: 0.75, f1: 0.5, b0: -0.75, cape: 0.6 }], [1, {}]],
    back: [[0, {}], [0.28, { lean: 0.1, dx: -1, c0: -0.8, c1: 1.6, a0: 0.2, a1: 1.6, cape: -0.3 }], [0.48, { lean: 0.36, dx: 6, c0: 1.7, c1: 0.2, a0: -0.7, a1: 0.8, wa: 0.6, f0: 0.8, f1: 0.5, b0: -0.8, cape: 1 }], [0.7, { lean: 0.33, dx: 6, c0: 1.9, c1: 0.4, a0: -0.6, a1: 0.8, f0: 0.75, f1: 0.5, b0: -0.75, cape: 0.6 }], [1, {}]],
    twin: [[0, {}], [0.25, { sq: 3, lean: 0.25, a0: -0.6, a1: 1.6, c0: -0.8, c1: 1.5, f1: 0.8, b1: 0.8, cape: -0.5 }], [0.48, { lean: 0.45, dx: 8, a0: 1.5, a1: 0.1, c0: 1.3, c1: 0.2, wa: 0.05, f0: 0.9, f1: 0.5, b0: -0.9, cape: 1 }], [0.72, { lean: 0.42, dx: 8, a0: 1.45, a1: 0.15, c0: 1.25, c1: 0.2, wa: 0.05, f0: 0.85, f1: 0.5, b0: -0.85, cape: 0.6 }], [1, {}]],
    flurry: [[0, {}], [0.14, { lean: 0.3, dx: 4, a0: 1.5, a1: 0.1, c0: -0.5, c1: 1.5, wa: 0.1, f0: 0.6, b0: -0.6, cape: 0.7 }], [0.3, { lean: 0.32, dx: 5, a0: -0.3, a1: 1.6, c0: 1.5, c1: 0.1, f0: 0.65, b0: -0.65, cape: 1 }], [0.46, { lean: 0.34, dx: 6, a0: 1.7, a1: 0.2, c0: -0.4, c1: 1.5, wa: 0.5, f0: 0.7, b0: -0.7, cape: 0.8 }], [0.62, { lean: 0.36, dx: 7, a0: -0.2, a1: 1.5, c0: 1.3, c1: 0.2, f0: 0.7, b0: -0.7, cape: 1 }], [0.8, { lean: 0.36, dx: 7, a0: 1.3, a1: 0.1, c0: 1.1, c1: 0.2, wa: -0.3, f0: 0.75, b0: -0.75, cape: 0.8 }], [1, {}]],
    dash: [[0, {}], [0.25, { sq: 4, lean: 0.5, f1: 1.0, b1: 0.9, a0: -0.9, a1: 0.8, c0: -1.0, c1: 0.7, cape: -0.6 }], [0.5, { lean: 0.75, dx: 10, sq: 2, f0: 1.0, f1: 0.4, b0: -1.0, b1: 0.3, a0: -1.2, a1: 0.5, c0: -1.3, c1: 0.4, cape: 1 }], [0.75, { lean: 0.6, dx: 8, sq: 2, f0: 0.9, f1: 0.5, b0: -0.9, a0: -1.0, a1: 0.6, c0: -1.1, c1: 0.5, cape: 0.8 }], [1, {}]],
    kneel: [[0, {}], [0.3, { sq: 5, lean: 0.12, f0: 0.9, f1: 1.5, b0: -0.2, b1: 1.5, a0: 0.4, a1: 1.2, c0: 0.3, c1: 1.2, tilt: 0.2 }], [0.8, { sq: 5.5, lean: 0.14, f0: 0.9, f1: 1.5, b0: -0.2, b1: 1.5, a0: 0.45, a1: 1.2, c0: 0.35, c1: 1.2, tilt: 0.22, open: 0.6 }], [1, {}]],
    hurt: [[0, {}], [0.25, { lean: -0.4, dx: -5, tilt: -0.3, a0: -0.4, a1: 0.6, c0: -0.9, c1: 0.5, f0: 0.5, b0: -0.2, b1: 0.5, cape: 1 }], [0.6, { lean: -0.28, dx: -4, tilt: -0.2, a0: -0.2, a1: 0.7, c0: -0.7, c1: 0.5, f0: 0.4, b0: -0.2, b1: 0.4, cape: 0.5 }], [1, {}]],
    smash: [[0, {}], [0.35, { lean: -0.25, dy: 2, a0: 2.9, a1: 0.4, c0: 2.6, c1: 0.5, wa: 2.0, cape: -0.5 }], [0.52, { lean: 0.5, dx: 4, sq: 3, a0: 0.9, a1: 0.2, c0: 0.8, c1: 0.3, wa: -0.8, f0: 0.7, f1: 0.8, b0: -0.6, b1: 0.4, cape: 1 }], [0.78, { lean: 0.46, dx: 4, sq: 3, a0: 0.85, a1: 0.25, c0: 0.75, c1: 0.3, wa: -0.85, f0: 0.7, f1: 0.8, b0: -0.6, b1: 0.4, cape: 0.4 }], [1, {}]]
  };
  function move(st, name, u) { var m = MOVES[name], keys = [], i; for (i = 0; i < m.length; i++) keys.push([m[i][0], pose(st, m[i][1])]); return track(keys, u); }
  function idle(st, u, amp) { var a = sin(u * 2 * PI) * (amp || 1); return pose(st, { dy: (st.dy || 0) + a * 0.5, a1: (st.a1 || 0) + a * 0.04, cape: a * 0.25, tilt: (st.tilt || 0) + a * 0.02 }); }
  function run(st, u) { var a = u * 2 * PI, s1 = sin(a), c1 = cos(a); return pose(st, { lean: 0.32, dy: abs(c1) * 1.5, f0: s1 * 0.95, f1: max(0, -c1) * 1.1 + 0.15, b0: -s1 * 0.95, b1: max(0, c1) * 1.1 + 0.15, a0: (st.a0 || 0) - s1 * 0.2, c0: s1 * 0.8, c1: 0.9, cape: 0.8 + 0.2 * s1 }); }

  // ---------- 사람 꼴 ----------
  // o: s 크기, build 몸통 굵기, leg/torso/arm/headR 비율, 색(skin cloth legs trim metal cape hair), head 머리 모양, body 몸 모양, weapon/off 손에 든 것, float 떠 있음, extra 덧그림
  function human(g, o, p, t) {
    var s = o.s || 1, B = o.build || 1, TH = 9.5 * s * (o.leg || 1), SH = 9.5 * s * (o.leg || 1), TL = 14 * s * (o.torso || 1), UA = 7.5 * s * (o.arm || 1), FA = 7.5 * s * (o.arm || 1), HR = 6 * s * (o.headR || 1),
      aw = (o.armW || 1) * s, lw = (o.legW || 1) * s, cl = ramp(o.cloth || C.iron), lg = ramp(o.legs || o.cloth || C.coal), sk = ramp(o.skin || C.skin), tr = ramp(o.trim || C.gold), mt = ramp(o.metal || C.steel), J = {};
    function leg(a, b) { var kx = sin(a) * TH, ky = -cos(a) * TH; return [kx, ky, kx + sin(a - b) * SH, ky - cos(a - b) * SH]; }
    var L1 = leg(p.f0, p.f1), L2 = leg(p.b0, p.b1), hip = o.float ? TH + SH + 3 * s : max(-L1[3], -L2[3]), hx = p.dx, hy = hip + p.dy, ln = p.lean + (o.hunch || 0);
    // 발목을 고정하고 정강이와 허벅지 두 원의 교점으로 무릎을 옮긴다.
    if (p.sq && !o.float) {
      hy -= p.sq * s;
      [L1, L2].forEach(function (leg) {
        var x = leg[2], y = leg[3] += p.sq * s, d2 = x*x + y*y;
        var bend = Math.sqrt(max(0, TH*TH / max(1, d2) - 0.25));
        leg[0] = x/2 - y*bend; leg[1] = y/2 + x*bend;
      });
    }
    var cx = hx + sin(ln) * TL, cy = hy + cos(ln) * TL, sx = cx - sin(ln) * 2.5 * s, sy = cy - cos(ln) * 2.5 * s, hdx = cx + sin(ln + p.tilt) * (HR + 1.2 * s) + 1.2 * s, hdy = cy + cos(ln + p.tilt) * (HR + 1.2 * s);
    function arm(a, b) { var ex = sx + sin(a) * UA, ey = sy - cos(a) * UA; return [ex, ey, ex + sin(a + b) * FA, ey - cos(a + b) * FA]; }
    var A1 = arm(p.a0 + ln * 0.5, p.a1), A2 = arm(p.c0 + ln * 0.5, p.c1);
    J = { hx: hx, hy: hy, cx: cx, cy: cy, sx: sx, sy: sy, hdx: hdx, hdy: hdy, hand: [A1[2], A1[3]], off: [A2[2], A2[3]], s: s, HR: HR, ln: ln, f1: [hx + L1[2], hy + L1[3]], f2: [hx + L2[2], hy + L2[3]], t: t, p: p };
    var sway = p.cape, robe = o.body === 'robe', coat = o.body === 'coat';
    if (o.back) o.back(g, J, o);
    // 망토
    if (o.cape) { var cw = (o.capeL || 1) * s; g.poly([sx - 2 * s, sy + 3 * s, sx + 2 * s, sy + 2.5 * s, hx + 1 * s, hy - 2 * s * cw, hx - (4 + sway * 3) * s, hy - (12 + sway * 1.5) * s * cw, hx - (9 + sway * 5) * s, hy - (10 + sway) * s * cw, hx - (13 + sway * 8) * s, hy - (14 - abs(sway) * 5) * s * cw, hx - (11 + sway * 6) * s, hy - (4 - sway) * s * cw, hx - (7 + sway * 3) * s, cy - 5 * s]).put(o.cape, { dark: o.capeDark }); if (o.capeTrim) g.cap(hx - (4 + sway * 3) * s, hy - (12 + sway * 1.5) * s * cw, hx - (9 + sway * 5) * s, hy - (10 + sway) * s * cw, 0.55 * s).cap(hx - (9 + sway * 5) * s, hy - (10 + sway) * s * cw, hx - (13 + sway * 8) * s, hy - (14 - abs(sway) * 5) * s * cw, 0.55 * s).put(o.capeTrim, { flat: 1 }); }
    if (o.wings) wings(g, J, o, p);
    if (o.tail) { var tw = sin(t * 2 * PI) * 2 * s; g.cap(hx - 2 * s, hy + 1 * s, hx - 9 * s, hy - 6 * s + tw, 2.6 * s, 1.8 * s).cap(hx - 9 * s, hy - 6 * s + tw, hx - 16 * s, hy - 9 * s - tw, 1.8 * s, 0.8 * s).put(o.tailC || o.skin, { dark: 1 }); }
    // 뒷팔과 그 손에 든 것
    if (!o.noArms) {
      if (o.off && !o.offFront) held(g, o.off, A2[2], A2[3], p, J, 1);
      g.cap(sx - 1 * s, sy, A2[0] - 1 * s, A2[1], 2.3 * aw, 2.1 * aw).cap(A2[0] - 1 * s, A2[1], A2[2] - 1 * s, A2[3], 2.1 * aw, 1.9 * aw).put(o.sleeve || o.cloth || C.iron, { dark: 1 });
      g.ell(A2[2] - 1 * s, A2[3], 1.9 * aw).put(o.glove || o.skin || C.skin, { dark: 1 });
    }
    // 다리 (긴 옷이면 발만)
    if (!o.float) {
      if (robe) { g.cap(hx + L2[2] - 1, 1.2 * s, hx + L2[2] + 3 * s, 1.2 * s, 1.5 * s).put(o.boot || C.coal, { dark: 1 }); g.cap(hx + L1[2], 1.2 * s, hx + L1[2] + 3.5 * s, 1.2 * s, 1.6 * s).put(o.boot || C.coal); }
      else {
        g.cap(hx - 1 * s, hy, hx + L2[0] - 1 * s, hy + L2[1], 3.1 * lw, 2.7 * lw).cap(hx + L2[0] - 1 * s, hy + L2[1], hx + L2[2] - 1 * s, hy + L2[3] + 1.5 * s, 2.6 * lw, 2.1 * lw).put(lg, { dark: 1 });
        g.cap(hx + L2[2] - 1 * s, hy + L2[3] + 1.4 * s, hx + L2[2] + 3 * s, hy + L2[3] + 1.2 * s, 1.7 * lw).put(o.boot || C.coal, { dark: 1 });
        if (coat) { var ct = (o.coatL || 1); g.poly([hx - 4 * s * B, hy + 3 * s, hx + 3 * s * B, hy + 3 * s, hx + (2 + sway) * s, hy - 9 * s * ct, hx - (5 + sway * 3) * s, hy - 11 * s * ct, hx - (7 + sway * 4) * s, hy - 8 * s * ct]).put(o.coat || C.ivory, { dark: 1 }); if (o.trim) g.cap(hx + (2 + sway) * s, hy - 9 * s * ct + 0.6 * s, hx - (5 + sway * 3) * s, hy - 11 * s * ct + 0.6 * s, 0.7 * s).cap(hx - (5 + sway * 3) * s, hy - 11 * s * ct + 0.6 * s, hx - (7 + sway * 4) * s, hy - 8 * s * ct, 0.7 * s).put(o.trim, { dark: 1, flat: 1 }); }
        g.cap(hx + 1 * s, hy, hx + L1[0] + 1 * s, hy + L1[1], 3.2 * lw, 2.8 * lw).cap(hx + L1[0] + 1 * s, hy + L1[1], hx + L1[2] + 1 * s, hy + L1[3] + 1.5 * s, 2.7 * lw, 2.2 * lw).put(lg);
        g.cap(hx + L1[2] + 1 * s, hy + L1[3] + 1.4 * s, hx + L1[2] + 5 * s, hy + L1[3] + 1.2 * s, 1.8 * lw).put(o.boot || C.coal);
        if (s >= 1.7 || o.tier == null) { g.ell(hx + L1[0] + 1.5 * s, hy + L1[1], 3 * lw, 2.6 * lw).put(o.knee || mt); g.cap(hx + L1[0] + 1 * s + (L1[2] - L1[0]) * 0.45, hy + L1[1] + (L1[3] - L1[1]) * 0.45, hx + L1[2] + 1 * s, hy + L1[3] + 2.5 * s, 2.9 * lw, 2.5 * lw).put(o.boot || C.coal); g.cap(hx + L1[2] + 1 * s, hy + L1[3] + 1.6 * s, hx + L1[2] + 5.5 * s, hy + L1[3] + 1.3 * s, 2 * lw).put(o.boot || C.coal); }
      }
    }
    // 몸통
    if (o.float) {   // 떠 있는 몸: 아래로 갈수록 해진 자락
      var fl = [cx - 5 * s * B, cy - 2 * s, cx + 5 * s * B, cy - 2 * s, hx + 6 * s * B, hy - 2 * s], n, k2;
      for (n = 0; n < 5; n++) { k2 = sin(t * 2 * PI + n * 1.7) * 1.5 * s; fl.push(hx + (5 - n * 2.6) * s * B + k2 * 0.4, hy - (n % 2 ? 9 : 15) * s + k2 - (o.trail || 0) * s * (n % 2 ? 0 : 1)); }
      fl.push(hx - 6.5 * s * B, hy - 3 * s); g.poly(fl).put(cl);
    }
    g.cap(hx, hy + 1 * s, cx, cy - 2 * s, 3.9 * s * B, 4.9 * s * B).put(cl);
    // 괴물의 몸통: 흉곽과 배를 가르는 판의 이음, 어깨에서 허리로 내려오는 끈
    if (o.tier == null && !robe && !coat && o.body !== 'armor') { var ux = cx - hx, uy = cy - hy, pl = darker(cl); g.poly([hx + ux * 0.5 - 4.3 * s * B, hy + uy * 0.5, hx + ux * 0.46 + 4.4 * s * B, hy + uy * 0.46, hx + ux * 0.16 + 3.9 * s * B, hy + uy * 0.16, hx + ux * 0.16 - 3.8 * s * B, hy + uy * 0.2]).put(pl, { noSh: 1 }); g.line(hx + ux * 0.34 - 3.6 * s * B, hy + uy * 0.34, hx + ux * 0.3 + 3.8 * s * B, hy + uy * 0.3, cl.d2); g.line(cx + 1.2 * s * B, cy - 2.2 * s, hx + ux * 0.5 + 1.6 * s * B, hy + uy * 0.5, cl.d); }
    if (robe) { var fx0 = min(L1[2], L2[2]) + hx, fx1 = max(L1[2], L2[2]) + hx; g.poly([hx - 4.2 * s * B, hy + 3 * s, hx + 4.2 * s * B, hy + 3 * s, fx1 + (5 + sway) * s, 2 * s, fx0 - (4 + sway * 3) * s, 2 * s + abs(sway) * 2 * s, hx - (6 + sway * 2) * s * B, hy - 6 * s]).put(o.robe || cl); if (o.trimHem) g.cap(fx0 - (3 + sway * 3) * s, 2.6 * s + abs(sway) * 2 * s, fx1 + (4 + sway) * s, 2.6 * s, 0.9 * s).put(tr); }
    if (coat) { g.poly([cx - 5.4 * s * B, cy, cx + 3.2 * s * B, cy + 0.5 * s, hx + 3.6 * s * B, hy + 1 * s, hx + (2.5 + sway * 0.5) * s, hy - 8 * s * (o.coatL || 1), hx - 1 * s, hy - 4 * s, hx - 5 * s * B, hy + 1 * s]).put(o.coat || C.ivory); g.line(cx + 1.5 * s, cy - 1 * s, hx + 1.5 * s, hy - 3 * s, ramp(o.coat || C.ivory).d); if (o.trim) { g.poly([cx - 3.5 * s, cy + 1.5 * s, cx + 3.6 * s, cy + 1.8 * s, cx + 2.2 * s, cy - 1.5 * s, cx - 2 * s, cy - 0.5 * s]).put(o.collar || o.trim); } }
    if (o.body === 'armor') { g.ell(cx + 0.5 * s, cy - 3.5 * s, 4.6 * s * B, 4.4 * s).put(mt); g.cap(hx - 3 * s * B, hy + 2.5 * s, hx + 3.2 * s * B, hy + 2.5 * s, 1.3 * s).put(tr); if (o.tabard) g.poly([hx - 2.5 * s, hy + 2 * s, hx + 3.5 * s, hy + 2 * s, hx + (3.5 + sway) * s, hy - 8 * s, hx - (1 + sway) * s, hy - 9 * s]).put(o.tabard); }
    else if (o.belt !== 0) g.cap(hx - 3.2 * s * B, hy + 2.5 * s, hx + 3.4 * s * B, hy + 2.5 * s, 1 * s).put(o.belt || o.trim || C.leather);
    if (o.chest) o.chest(g, J, o);
    // 머리
    head(g, o, J, p);
    // 앞팔과 무기
    if (!o.noArms) {
      if (o.off && o.offFront) held(g, o.off, A2[2], A2[3], p, J, 0);
      if (o.weapon) held(g, o.weapon, A1[2] + cos(p.wa) * p.wx * s, A1[3] + sin(p.wa) * p.wx * s, p, J, 0);
      if (o.tier != null) g.cap(sx, sy - s, A1[0], A1[1] - s, 2.9 * aw, 2.3 * aw).cap(A1[0], A1[1], A1[2], A1[3], 2.35 * aw).put(C.night, { dark: 1 });
      g.cap(sx + 1 * s, sy, A1[0] + 1 * s, A1[1], 2.5 * aw, 2.2 * aw).cap(A1[0] + 1 * s, A1[1], A1[2] + 1 * s, A1[3], 2.2 * aw, 2 * aw).put(o.sleeve || o.cloth || C.iron);
      if (s >= 1.7 || o.tier == null) g.cap(A1[0] + 1 * s + (A1[2] - A1[0]) * 0.35, A1[1] + (A1[3] - A1[1]) * 0.35, A1[2] + 1 * s - (A1[2] - A1[0]) * 0.1, A1[3] - (A1[3] - A1[1]) * 0.1, 2.6 * aw, 2.4 * aw).put(o.bracer || o.glove || mt);
      g.ell(A1[2] + 1 * s, A1[3], (s >= 1.7 ? 2.4 : 2) * aw).put(o.glove || o.skin || C.skin);
      if (o.tier != null) g.cap(A1[2], A1[3] - s, A1[2] + 2*s, A1[3] - 0.55*s, 0.48*s).put(C.coal, { flat: 1 });
      if (o.pauldron) { var ps = o.pauldronS || 1; g.ell(sx + 0.2 * s, sy + (1.2 - (ps - 1) * 2.6) * s, 3.9 * s * ps, 2.9 * s * ps).put(o.pauldron); g.ell(sx + 0.6 * s, sy + (2.6 - (ps - 1) * 2.6) * s, 2.7 * s * ps, 1.9 * s * ps).put(o.pauldron, { noSh: 1 }); }
    }
    if (o.extra) o.extra(g, J, o);
    return J;
  }
  function head(g, o, J, p) {
    var s = J.s, R = J.HR, x = J.hdx, y = J.hdy, k = o.head || 'hair', sk = o.skin || C.skin, hc = o.hair || C.coal, ey = o.eye, t = J.t;
    if (k === 'hair' || k === 'long' || k === 'hat' || k === 'band') {
      if (k === 'long') { var sw = p.cape; g.poly([x - R * 0.2, y + R * 0.8, x - R * 1.05, y + R * 0.3, x - R * (1.5 + sw * 0.5), y - R * 1.2, x - R * (2.1 + sw * 0.9), y - R * 2.6, x - R * (1.0 + sw * 0.5), y - R * 2.0, x - R * 0.4, y - R * 0.9]).put(hc, { dark: 1 }); }
      g.poly([x-R,y, x-R*.7,y+R*.8, x+R*.55,y+R*.92, x+R*.88,y+R*.35,
        x+R*.9,y, x+R*1.07,y-R*.24, x+R*.85,y-R*.32, x+R*.69,y-R*.84,
        x+R*.29,y-R*.96, x-R*.6,y-R*.61]).put(sk);
      g.poly([x+R*.79,y, x+R*.88,y-R*.34, x+R*.51,y-R*.39]).put('#995045', { flat: 1 });
      g.ell(x - 0.6 * s, y + 0.8 * s, R + 0.6 * s, R + 0.4 * s, function (dx, dy) { return dx > -R * 0.15 && dy < R * 0.42 && !(dx < R * 0.5 && dy > R * 0.05 && dx - dy < R * 0.1); }).put(hc);
      g.cap(x+R*.22,y+R*.13, x+R*.74,y-R*.02, .68*s, .38*s).put(C.coal, { flat: 1 });
      g.dot(x+R*.56, y-R*.11, rgb(ey || '#fff8d6'), 1, 1);
      if (k === 'band') { g.cap(x - R * 0.9, y + R * 0.38, x + R * 0.95, y + R * 0.3, 0.8 * s).put(o.band || C.red); var bw = p.cape; g.cap(x - R * 0.9, y + R * 0.35, x - R * (1.9 + bw * 0.5), y + R * (0.1 - bw * 0.25), 0.8 * s).cap(x - R * 0.9, y + R * 0.3, x - R * (1.7 + bw * 0.6), y - R * (0.5 + bw * 0.2), 0.7 * s).put(o.band || C.red, { dark: 1 }); }
      if (k === 'hat') { var hcn = o.hat || C.ivory; g.poly([x - R * (o.tier >= 2 ? 2.85 : 2), y + R * 0.84, x + R * 2.1, y + R * 0.26, x + R * 1.0, y + R * 0.95, x - R * 1.0, y + R * 1.0]).put(hcn, { dark: 1 }); g.poly([x - R * 1.0, y + R * 0.7, x + R * 0.95, y + R * 0.6, x + R * 0.25, y + R * 1.9, x - R * (1.1 + p.cape * 0.25), y + R * 2.75, x - R * 0.7, y + R * 1.7]).put(hcn); g.cap(x - R * 1.0, y + R * 0.92, x + R * 0.95, y + R * 0.8, 0.8 * s).put(o.trim || C.gold); }
    } else if (k === 'hood') {
      g.ell(x - 0.4 * s, y + 0.2 * s, R + 0.8 * s, R + 0.8 * s).poly([x - R * 0.9, y + R * 0.9, x - R * 1.9, y + R * 0.2, x - R * 0.9, y - R * 0.9]).put(o.hood || o.cloth);
      g.ell(x + R * 0.5, y - R * 0.15, R * 0.56, R * 0.66).put(o.face || C.coal, { flat: 1 });
      if (o.mask) g.poly([x + R * 0.05, y - R * 0.35, x + R * 1.0, y - R * 0.3, x + R * 0.75, y - R * 0.85, x + R * 0.2, y - R * 0.8]).put(o.mask, { flat: 1 });
      if (ey) { g.dot(x + R * 0.45, y + R * 0.02, mix(rgb(ey), 0xffffff, 0.4), 2, 1); g.glow(x + R * 0.62, y + R * 0.02, ey, 1.2 * s); if (o.eyes2) g.glow(x + R * 0.05, y - R * 0.02, ey, 1.1 * s); } else g.dot(x + R * 0.5, y, C.pale);
    } else if (k === 'helm') {
      var hm = o.helm || o.metal || C.steel, hr = ramp(hm);
      if (o.tier != null) { g.ell(x, y, R + 0.4 * s, R + 0.3 * s).put(hm); g.rect(x, y - R * 0.2, R * 1.2, max(1.5, R * 0.3)).put(C.coal, { flat: 1 }); }
      else {   // 괴물의 투구: 목 가리개, 뒤로 흐르는 정수리, 앞으로 나온 얼굴 판과 가는 눈 틈
        g.poly([x - R * 0.85, y + R * 0.2, x - R * 1.4, y - R * 1.0, x - R * 0.45, y - R * 1.15, x - R * 0.05, y - R * 0.1]).put(hm, { dark: 1 });
        g.poly([x - R * 1.02, y - R * 0.25, x - R * 1.12, y + R * 0.45, x - R * 0.62, y + R * 1.02, x + R * 0.1, y + R * 1.16, x + R * 0.78, y + R * 0.72, x + R * 1.08, y + R * 0.02, x + R * 0.2, y - R * 0.2]).put(hm);
        g.poly([x - R * 0.3, y + R * 0.02, x + R * 1.1, y + R * 0.02, x + R * 1.26, y - R * 0.3, x + R * 0.86, y - R * 1.08, x + R * 0.22, y - R * 1.02, x - R * 0.22, y - R * 0.5]).put(hm);
        g.poly([x + R * 0.02, y + R * 0.2, x + R * 1.04, y + R * 0.08, x + R * 1.16, y - R * 0.2, x + R * 0.2, y - R * 0.14]).put(C.coal, { flat: 1 });
        g.line(x - R * 0.72, y + R * 0.88, x + R * 0.98, y + R * 0.36, hr.l); g.line(x + R * 0.5, y - R * 0.46, x + R * 0.42, y - R * 0.86, hr.d2); g.line(x + R * 0.8, y - R * 0.46, x + R * 0.72, y - R * 0.86, hr.d2);
      }
      if (ey) g.glow(x + R * 0.6, y - R * 0.05, ey, 1.2 * s);
      if (o.crest) g.poly([x - R * 0.2, y + R * 0.9, x + R * 0.6, y + R * 1.0, x - R * (0.8 + p.cape * 0.3), y + R * 2.0, x - R * (1.8 + p.cape * 0.6), y + R * 1.3, x - R * (1.5 + p.cape * 0.5), y + R * 0.2]).put(o.crest);
    } else if (k === 'skull') {
      g.ell(x, y + R * 0.1, R, R * 0.95).rect(x - R * 0.1, y - R * 1.15, R * 0.95, R * 0.7).put(o.skull || C.bone);
      g.ell(x + R * 0.42, y + R * 0.05, R * 0.34, R * 0.38).put(C.coal, { flat: 1 }); g.dot(x + R * 0.85, y - R * 0.35, INK); g.line(x + R * 0.1, y - R * 0.7, x + R * 0.8, y - R * 0.7, INK);
      if (ey) g.glow(x + R * 0.42, y + R * 0.05, ey, 1.2 * s);
    } else if (k === 'beast') {   // 주둥이가 나온 머리 (용인, 심해의 사도)
      var jo = p.open * 2.5 * s; g.ell(x, y, R, R * 0.92).poly([x + R * 0.3, y + R * 0.55, x + R * 2.0, y + R * 0.05 + jo * 0.3, x + R * 1.9, y - R * 0.3 + jo * 0.3, x + R * 0.4, y - R * 0.35]).put(sk);
      g.poly([x + R * 0.2, y - R * 0.4, x + R * 1.7, y - R * 0.45 - jo, x + R * 1.5, y - R * 0.8 - jo, x + R * 0.0, y - R * 0.95]).put(sk, { dark: 1 });
      g.glow(x + R * 0.45, y + R * 0.25, ey || C.amber, 1.2 * s);
      if (o.fin) g.poly([x - R * 0.9, y + R * 0.3, x - R * 0.1, y + R * 0.9, x - R * 0.9, y + R * 1.9, x - R * 1.7, y + R * 1.0, x - R * 1.5, y - R * 0.6]).put(o.fin, { dark: 1 });
    } else if (k === 'rock') {   // 바위 머리: 모난 덩이 둘과 깊은 눈
      g.poly([x - R * 1.05, y - R * 0.5, x - R * 0.95, y + R * 0.5, x - R * 0.3, y + R * 1.0, x + R * 0.55, y + R * 0.9, x + R * 1.05, y + R * 0.3, x + R * 0.9, y - R * 0.2, x - R * 0.2, y - R * 0.3]).put(o.helm || o.cloth);
      g.poly([x - R * 0.5, y - R * 0.2, x + R * 1.1, y - R * 0.12, x + R * 1.2, y - R * 0.6, x + R * 0.6, y - R * 1.1, x - R * 0.3, y - R * 0.95]).put(o.helm || o.cloth, { dark: 1 });
      if (ey) { g.glow(x + R * 0.7, y + R * 0.06, ey, 1.2 * s); g.glow(x + R * 0.2, y + R * 0.1, ey, 1 * s); }
    } else if (k === 'orb') { g.ell(x, y, R, R).put(o.helm || o.cloth); g.ell(x + R * 0.2, y, R * 0.5).put(C.coal, { flat: 1 }); g.glow(x + R * 0.25, y, ey || C.cyan, 2 * s); }
    if (o.tier != null) {
      // 투구는 강화계 각성부터. 다른 얼굴은 기존 콧날과 턱선을 남긴다.
      var light = ey || o.accent;
      if (k === 'helm') {
        g.poly([x-R,y+.26*R, x-.35*R,y+.78*R, x+.92*R,y+.52*R, x+1.3*R,y+.1*R, x+.24*R,y+.06*R, x-.4*R,y-.5*R]).put(o.helm || C.steel);
        g.poly([x-.62*R,y+.02*R, x+1.12*R,y-.3*R, x+.74*R,y-1.12*R, x-.23*R,y-.8*R]).put(C.iron);
        g.line(x+.15*R,y-.32*R, x+.63*R,y-.93*R, rgb(C.pale));
        g.poly([x-.2*R,y+.22*R, x+1.12*R,y+.08*R, x+.89*R,y-.4*R, x+.23*R,y-.33*R]).put('#100e21',{flat:1});
        g.cap(x+.18*R,y+.015*R,x+.93*R,y-.17*R,.07*R,.145*R).put(light,{flat:1});
        g.glow(x+.76*R,y-.1*R,light,.82*s);
      } else if (k === 'hood') {
        g.poly([x-.12*R,y+.43*R,x+.93*R,y+.17*R,x+R,y-.32*R,x+.14*R,y-.46*R]).put('#cb8478');
        g.poly([x-.23*R,y-.17*R,x+R,y-.25*R,x+.68*R,y-R,x-.24*R,y-.67*R]).put('#241b40');
        g.cap(x+.08*R,y+.21*R,x+.84*R,y-.07*R,.18*R,.1*R).put(C.coal,{flat:1});
        g.dot(x+.65*R,y-.1*R,rgb(light),1.7,1);
        g.line(x,y-.28*R,x+.53*R,y-.72*R,rgb(C.violet));
      } else {
        var stern = k === 'band', sage = k === 'long';
        g.cap(x-.55*R,y+.55*R,x-.12*R,y-(sage ? 1.5 : .67)*R,.39*R,.08*R).put(hc);
        g.cap(x+.1*R,y+(stern ? .24 : .1)*R,x+.8*R,y+.01*R,.13*R,.07*R).put(C.coal,{flat:1});
        g.ell(x+.56*R,y-.13*R,.24*R,stern ? .1*R : .2*R).put(C.coal,{flat:1});
        g.dot(x+.68*R,y-.1*R,rgb(light),1,1);
        g.line(x+.44*R,y-.59*R,x+.76*R,y-.56*R,0x753733);
        if (stern) g.line(x+.18*R,y-.18*R,x+.4*R,y-.57*R,0x9b453a);
        else if (sage) {
          g.cap(x-.63*R,y+.34*R,x+.9*R,y+.47*R,.13*R).put(C.gold);
          g.ell(x+.32*R,y+.47*R,.21*R,.33*R).put(C.green);
        } else g.ell(x-.16*R,y-.6*R,.21*R,.35*R).put(C.cyan);
      }
    }
    if (o.horns) { var hn = o.horns === true ? C.bone : o.horns, hs = o.hornS || 1; g.cap(x + R * 0.1, y + R * 0.75, x + R * 0.9 * hs, y + R * 1.45 * hs, 1.5 * s, 1 * s).cap(x + R * 0.9 * hs, y + R * 1.45 * hs, x + R * 0.6 * hs, y + R * 2.25 * hs, 1 * s, 0.4 * s).put(hn); g.cap(x - R * 0.7, y + R * 0.6, x - R * 1.3 * hs, y + R * 1.5 * hs, 1.5 * s, 1 * s).cap(x - R * 1.3 * hs, y + R * 1.5 * hs, x - R * 0.9 * hs, y + R * 2.3 * hs, 1 * s, 0.4 * s).put(hn, { dark: 1 }); }
    if (o.crown) { var cr = o.crown === true ? C.gold : o.crown; g.poly([x - R * 0.9, y + R * 0.6, x - R * 1.05, y + R * 1.7, x - R * 0.5, y + R * 1.15, x - R * 0.05, y + R * 1.95, x + R * 0.4, y + R * 1.15, x + R * 0.95, y + R * 1.7, x + R * 0.85, y + R * 0.6]).put(cr); g.glow(x - R * 0.05, y + R * 1.05, o.gem || C.red, 1.1 * s); }
    if (o.halo) { g.ell(x - R * 0.3, y + R * 1.75, R * 1.25, R * 0.42, function (dx, dy) { return abs(dy) < R * 0.2 && abs(dx) < R * 0.85; }).put(o.halo, { flat: 1 }); g.glow(x - R * 0.3, y + R * 2.1, o.halo, 1.5 * s); }
  }
  // 손에 든 것. w: { k 종류, c 색, len 길이, glow 빛, w 굵기 }
  function held(g, w, x, y, p, J, back) {
    var s = J.s, a = p.wa + (back ? (w.ba || 0) : 0) + (w.rot || 0), L2 = (w.len || 30) * s, ux = cos(a), uy = sin(a), nx = -uy, ny = ux, c = w.c || C.wood, m = w.m || C.steel, gl = w.glow, bk = (w.back != null ? w.back : 0.3) * L2, tx = x + ux * (L2 - bk), ty = y + uy * (L2 - bk), bx = x - ux * bk, by = y - uy * bk, o = { dark: back }, k = w.k, th = (w.w || 1) * s;
    if (!back && k !== 'shield' && k !== 'tome') {
      var end = (k === 'spear' ? 9 : k === 'staff' ? 3.5 : k === 'halberd' ? 8 : 0) * s;
      J.tip = [tx + ux * end, ty + uy * end];
    }
    if (k === 'spear' || k === 'halberd' || k === 'trident' || k === 'scythe' || k === 'staff' || k === 'banner' || k === 'axe' || k === 'mace') g.cap(bx, by, tx, ty, 0.95 * th).put(c, o);
    if (k === 'spear') { g.poly([tx - ux * 1 * s + nx * 2.4 * th, ty - uy * 1 * s + ny * 2.4 * th, tx + ux * 9 * s, ty + uy * 9 * s, tx - ux * 1 * s - nx * 2.4 * th, ty - uy * 1 * s - ny * 2.4 * th, tx - ux * 3 * s, ty - uy * 3 * s]).put(m, o); if (w.tassel) { var sw = p.cape; g.poly([tx - ux * 4 * s, ty - uy * 4 * s, tx - ux * 6 * s, ty - uy * 6 * s, tx - ux * (9 + sw * 3) * s - nx * 5 * s, ty - uy * 9 * s - ny * (5 + sw) * s - 2 * s, tx - ux * (5 + sw * 2) * s - nx * 6 * s, ty - uy * 5 * s - ny * 6 * s - 1 * s]).put(w.tassel, o); } if (gl) g.glow(tx + ux * 8 * s, ty + uy * 8 * s, gl, 1.5 * s); }
    else if (k === 'halberd') { g.poly([tx + nx * 1 * s, ty + ny * 1 * s, tx + ux * 8 * s, ty + uy * 8 * s, tx - nx * 1 * s, ty - ny * 1 * s]).poly([tx - ux * 1 * s, ty - uy * 1 * s, tx - ux * 2 * s + nx * 7 * th, ty - uy * 2 * s + ny * 7 * th, tx - ux * 8 * s + nx * 6 * th, ty - uy * 8 * s + ny * 6 * th, tx - ux * 7 * s, ty - uy * 7 * s]).put(m, o); if (gl) g.glow(tx + ux * 7 * s, ty + uy * 7 * s, gl, 1.5 * s); }
    else if (k === 'trident') { g.cap(tx - nx * 3.2 * s, ty - ny * 3.2 * s, tx + nx * 3.2 * s, ty + ny * 3.2 * s, 0.9 * th).cap(tx, ty, tx + ux * 8 * s, ty + uy * 8 * s, 0.9 * th, 0.4).cap(tx - nx * 3.2 * s, ty - ny * 3.2 * s, tx - nx * 3.4 * s + ux * 6 * s, ty - ny * 3.4 * s + uy * 6 * s, 0.9 * th, 0.4).cap(tx + nx * 3.2 * s, ty + ny * 3.2 * s, tx + nx * 3.4 * s + ux * 6 * s, ty + ny * 3.4 * s + uy * 6 * s, 0.9 * th, 0.4).put(m, o); }
    else if (k === 'scythe') { g.poly([tx, ty, tx + ux * 2 * s + nx * 1 * s, ty + uy * 2 * s + ny * 1 * s, tx - ux * 2 * s - nx * 9 * th, ty - uy * 2 * s - ny * 9 * th, tx - ux * 9 * s - nx * 15 * th, ty - uy * 9 * s - ny * 15 * th, tx - ux * 5 * s - nx * 8 * th, ty - uy * 5 * s - ny * 8 * th, tx - ux * 3 * s, ty - uy * 3 * s]).put(m, o); if (gl) g.glow(tx - ux * 8 * s - nx * 14 * th, ty - uy * 8 * s - ny * 14 * th, gl, 1.5 * s); }
    else if (k === 'axe') { g.poly([tx - ux * 1 * s, ty - uy * 1 * s, tx + ux * 3 * s - nx * 8 * th, ty + uy * 3 * s - ny * 8 * th, tx - ux * 3 * s - nx * 10 * th, ty - uy * 3 * s - ny * 10 * th, tx - ux * 10 * s - nx * 8 * th, ty - uy * 10 * s - ny * 8 * th, tx - ux * 7 * s, ty - uy * 7 * s]).put(m, o); if (w.two) g.poly([tx - ux * 1 * s, ty - uy * 1 * s, tx + ux * 2 * s + nx * 6 * th, ty + uy * 2 * s + ny * 6 * th, tx - ux * 9 * s + nx * 6 * th, ty - uy * 9 * s + ny * 6 * th, tx - ux * 7 * s, ty - uy * 7 * s]).put(m, { dark: 1 }); if (gl) { g.glow(tx - ux * 3 * s - nx * 9 * th, ty - uy * 3 * s - ny * 9 * th, gl, 2 * s); g.glow(tx - ux * 8 * s - nx * 7 * th, ty - uy * 8 * s - ny * 7 * th, gl, 1.4 * s); } }
    else if (k === 'mace') { g.ell(tx, ty, 4.2 * th, 4.2 * th).put(m, o); g.dot(tx + ux * 5 * th, ty + uy * 5 * th, ramp(m).l, 1, 1); g.dot(tx + nx * 5 * th, ty + ny * 5 * th, ramp(m).l); g.dot(tx - nx * 5 * th, ty - ny * 5 * th, ramp(m).d); if (gl) g.glow(tx, ty, gl, 2 * s); }
    else if (k === 'staff') { var ox = tx + ux * 3.5 * s, oy = ty + uy * 3.5 * s; g.cap(tx - nx * 2.6 * s, ty - ny * 2.6 * s, ox - nx * 3.6 * s, oy - ny * 3.6 * s, 0.9 * s).cap(tx + nx * 2.6 * s, ty + ny * 2.6 * s, ox + nx * 3.6 * s, oy + ny * 3.6 * s, 0.9 * s).put(w.m || C.gold, o); g.ell(ox, oy, 2.6 * s).put(gl || C.cyan, { flat: 1 }); g.glow(ox, oy, gl || C.cyan, (3 + p.open * 1.6) * s); g.dot(ox - 1 * s, oy + 1 * s, 0xffffff); }
    else if (k === 'banner') { var bsw = sin(J.t * 2 * PI) * 2 * s; g.poly([tx, ty, tx - ux * 13 * s, ty - uy * 13 * s, tx - ux * 12 * s - nx * (14 * s) + bsw, ty - uy * 12 * s - ny * 14 * s, tx - ux * 6 * s - nx * 10 * s + bsw, ty - uy * 6 * s - ny * 10 * s, tx - nx * 15 * s + bsw, ty - ny * 15 * s]).put(w.flag || C.blood, o); }
    else if (k === 'sword' || k === 'gsword' || k === 'dagger' || k === 'katana') {
      var bw = (k === 'gsword' ? 2.6 : k === 'dagger' ? 1.2 : 1.5) * th, hl = (k === 'dagger' ? 2 : 3.2) * s; tx = x + ux * L2; ty = y + uy * L2;
      if (!back) J.tip = [tx, ty];
      g.cap(x - ux * hl, y - uy * hl, x + ux * 1 * s, y + uy * 1 * s, 0.9 * s).put(c, o);
      g.poly([x + ux * 1.5 * s + nx * bw, y + uy * 1.5 * s + ny * bw, tx - ux * 3 * s + nx * bw * (k === 'katana' ? 1 : 0.9), ty - uy * 3 * s + ny * bw * 0.9, tx, ty, tx - ux * 2.5 * s - nx * bw * 0.9, ty - uy * 2.5 * s - ny * bw * 0.9, x + ux * 1.5 * s - nx * bw, y + uy * 1.5 * s - ny * bw]).put(m, o);
      g.cap(x + ux * 1.3 * s + nx * (bw + 1.6 * s), y + uy * 1.3 * s + ny * (bw + 1.6 * s), x + ux * 1.3 * s - nx * (bw + 1.6 * s), y + uy * 1.3 * s - ny * (bw + 1.6 * s), 0.9 * s).put(w.guard || C.gold, o);
      if (gl) { g.line(x + ux * 3 * s, y + uy * 3 * s, tx - ux * 2 * s, ty - uy * 2 * s, mix(rgb(gl), 0xffffff, 0.3)); g.glow(tx, ty, gl, 1.3 * s); } else g.line(x + ux * 3 * s, y + uy * 3 * s, tx - ux * 4 * s, ty - uy * 4 * s, ramp(m).d);
    }
    else if (k === 'tome') { var op = 0.62 + p.open * 0.38, bx2 = x + 1.5 * s, by2 = y + 4.5 * s; s *= 1.35; g.poly([bx2, by2 - 2 * s, bx2 - 6 * s * op - 1, by2 + 3 * s * op, bx2 - 6 * s * op - 1, by2 + 7 * s, bx2, by2 + 2 * s]).put(c, { dark: 1 }); g.poly([bx2, by2 - 2 * s, bx2 + 6 * s * op + 1, by2 + 3 * s * op, bx2 + 6 * s * op + 1, by2 + 7 * s, bx2, by2 + 2 * s]).put(c); g.poly([bx2, by2 - 0.5 * s, bx2 + 5 * s * op, by2 + 3.5 * s * op, bx2 + 5 * s * op, by2 + 6 * s, bx2, by2 + 2 * s]).put(C.ivory); g.poly([bx2, by2 - 0.5 * s, bx2 - 5 * s * op, by2 + 3.5 * s * op, bx2 - 5 * s * op, by2 + 6 * s, bx2, by2 + 2 * s]).put(C.bone); if (gl) { g.glow(bx2, by2 + (9 + p.open * 5) * s, gl, (2 + p.open * 1.6) * s); g.glow(bx2 + 3 * s, by2 + 5.5 * s, gl, 1 * s); } }
    else if (k === 'shield') { var sr = (w.r || 7) * s; g.ell(x + 2 * s, y + 1 * s, sr * 0.72, sr).put(m, o); g.ell(x + 2 * s, y + 1 * s, sr * 0.36, sr * 0.55).put(w.c2 || C.gold, o); if (gl) g.glow(x + 2 * s, y + 1 * s, gl, 1.6 * s); }
    else if (k === 'orb') { g.ell(x, y + 4 * s, 2.6 * s).put(gl || C.cyan, { flat: 1 }); g.glow(x, y + 4 * s, gl || C.cyan, 3.2 * s); }
    else if (k === 'claw') { var ci; for (ci = -1; ci <= 1; ci++) g.cap(x, y, x + ux * 6 * s + nx * ci * 2.2 * s, y + uy * 6 * s + ny * ci * 2.2 * s, 1 * s, 0.4); g.put(m, o); }
    else if (k === 'lantern') { g.line(x, y, x, y - 4 * s, INK); g.rect(x - 2 * s, y - 9 * s, 4.5 * s, 5 * s).put(C.iron, o); g.glow(x + 0.2 * s, y - 6.5 * s, gl || C.amber, 2.6 * s); }
    if (w.aura && gl && !back) { var ai, an = w.aura + 1; for (ai = 1; ai <= an; ai++) g.glow(x + ux * (L2 - bk) * (0.25 + 0.7 * ai / an), y + uy * (L2 - bk) * (0.25 + 0.7 * ai / an), gl, (1.1 + 0.35 * w.aura) * s); }   // 각성한 무기: 날을 따라 빛이 돈다
  }
  function wings(g, J, o, p) {
    var s = J.s, k = o.wings, wc = o.wingC || C.ivory, x = J.sx - 3 * s, y = J.sy + 1 * s, fl = sin(J.t * 2 * PI) * 0.25 + p.open * 0.5, ws = (o.wingS || 1) * s, i, a;
    if (k === 'feather') { for (i = 0; i < 4; i++) { a = 2.2 - i * 0.42 + fl; g.cap(x, y, x + cos(a) * (20 - i * 2.5) * ws, y + sin(a) * (20 - i * 2.5) * ws, 2.6 * ws, 0.9 * ws); } g.put(wc, { dark: 1 }); for (i = 0; i < 3; i++) { a = 2.0 - i * 0.45 + fl; g.cap(x, y - 1 * s, x + cos(a) * (13 - i * 2) * ws, y + sin(a) * (13 - i * 2) * ws, 2.2 * ws, 0.8 * ws); } g.put(wc); }
    else { a = 2.3 + fl; var tx = x + cos(a) * 22 * ws, ty = y + sin(a) * 22 * ws; g.poly([x, y, tx, ty, tx - 3 * ws, ty - 9 * ws, tx + 3 * ws, ty - 12 * ws, tx + 2 * ws, ty - 19 * ws, tx + 9 * ws, ty - 16 * ws, x + 1 * ws, y - 9 * ws]).put(wc, { dark: 1 }); g.cap(x, y, tx, ty, 1.3 * ws, 0.7 * ws).put(o.wingB || wc); }
  }

  // ---------- 헌터 넷: 상아빛 겉옷에 계열의 빛. 전직과 초월을 거칠 때마다 차림이 바뀐다 ----------
  var ST = {   // 선 자세
    enhancer: { lean: 0.06, f0: 0.3, f1: 0.15, b0: -0.35, b1: 0.12, a0: 0.55, a1: 1.0, c0: -0.25, c1: 0.5, wa: 0.3 },
    elementalist: { lean: 0.02, f0: 0.15, f1: 0.05, b0: -0.15, b1: 0.05, a0: 0.75, a1: 1.15, c0: -0.1, c1: 0.4, wa: 1.42 },
    shadow: { lean: 0.2, f0: 0.45, f1: 0.5, b0: -0.45, b1: 0.4, a0: 0.5, a1: 1.3, c0: -0.5, c1: 1.3, wa: 0.45 },
    summoner: { lean: 0.03, f0: 0.18, f1: 0.05, b0: -0.18, b1: 0.05, a0: 0.9, a1: 1.3, c0: -0.15, c1: 0.5, wa: 0 }
  };
  // 계열의 색: 바탕, 빛, 가장 밝은 빛
  var CG = { enhancer: ['#e8503f', '#ff9a5c', '#ffe2b0'], elementalist: ['#4f9fe8', '#6fd6ff', '#e6f8ff'], shadow: ['#9a72e8', '#c9a8ff', '#f3e8ff'], summoner: ['#3fc98a', '#7dffb0', '#eafff4'] };
  // 덧그림: 빛의 날개, 떠도는 결정, 머리 위의 별, 가슴의 보석
  function lwings(col, core, n, size) {
    return function (g, J) {
      var s = J.s * size, x = J.sx - 1.5 * J.s, y = J.sy + 1 * J.s, i, a, L2, fl = sin(J.t * 2 * PI) * 0.07 + J.p.cape * 0.1 + J.p.open * 0.14, pass, wd;
      for (pass = 0; pass < 2; pass++) {
        for (i = 0; i < n; i++) {
          a = 1.92 + i * (1.75 / n) + fl * (1 + i * 0.35); L2 = (31 - i * (15 / n)) * s * (pass ? 0.66 : 1); wd = (pass ? 0.085 : 0.17);
          g.poly([x, y, x + cos(a + wd) * L2 * 0.52, y + sin(a + wd) * L2 * 0.52, x + cos(a - 0.1) * L2, y + sin(a - 0.1) * L2, x + cos(a - wd * 1.5) * L2 * 0.58, y + sin(a - wd * 1.5) * L2 * 0.58]);
        }
        g.put(pass ? core : col, { flat: 1 });
      }
      for (i = 0; i < n; i += 2) { a = 1.92 + i * (1.75 / n) + fl * (1 + i * 0.35); L2 = (31 - i * (15 / n)) * s; g.glow(x + cos(a - 0.1) * L2, y + sin(a - 0.1) * L2, core, 1.3 * J.s); }
    };
  }
  function shards(col, n, rad) {
    return function (g, J) {
      var s = J.s, i, a, x, y;
      for (i = 0; i < n; i++) { a = J.t * 2 * PI + i * 2 * PI / n; x = J.cx - 6 * s + cos(a) * rad * s; y = J.cy + 5 * s + sin(a) * rad * 0.5 * s + sin(a * 2 + i) * 1.4 * s; g.poly([x - 1.5 * s, y, x, y + 3.4 * s, x + 1.5 * s, y, x, y - 3.4 * s]).put(col, { flat: 1 }); g.glow(x, y, col, 1.5 * s); }
    };
  }
  function starCrown(col, n) {
    return function (g, J) {
      var s = J.s, i, a; for (i = 0; i < n; i++) { a = J.t * 2 * PI + i * 2 * PI / n; g.glow(J.hdx - 0.5 * s + cos(a) * 8.5 * s, J.hdy + J.HR * 2.05 + sin(a) * 2.2 * s, col, (0.8 + 0.3 * (i % 2)) * s); }
      g.poly([J.hdx - 0.5 * s, J.hdy + J.HR * 2.9, J.hdx + 1.1 * s, J.hdy + J.HR * 2.05, J.hdx - 0.5 * s, J.hdy + J.HR * 1.3, J.hdx - 2.1 * s, J.hdy + J.HR * 2.05]).put(col, { flat: 1 }); g.glow(J.hdx - 0.5 * s, J.hdy + J.HR * 2.05, col, 1.6 * s);
    };
  }
  function gem(col) { return function (g, J) { var s = J.s, x = J.cx + 1.2 * s, y = J.cy - 4.2 * s; g.poly([x - 1.5 * s, y, x, y + 2 * s, x + 1.5 * s, y, x, y - 2 * s]).put(col, { flat: 1 }); g.glow(x, y, col, 1.3 * s); }; }
  function veins(col) { return function (g, J) { var s = J.s; g.line(J.cx - 2.6 * s, J.cy - 1.5 * s, J.hx - 1.5 * s, J.hy + 2.5 * s, rgb(col)); g.line(J.cx + 3.2 * s, J.cy - 2 * s, J.hx + 3 * s, J.hy + 2.5 * s, rgb(col)); g.line(J.hx + 1 * s, J.hy - 1 * s, J.hx + 2 * s, J.hy - 9 * s, rgb(col)); }; }
  function spikes(col) { return function (g, J) { var s = J.s; g.poly([J.sx - 3 * s, J.sy + 3 * s, J.sx - 5.5 * s, J.sy + 9 * s, J.sx - 0.5 * s, J.sy + 4.5 * s]).poly([J.sx - 0.5 * s, J.sy + 4.2 * s, J.sx + 0.5 * s, J.sy + 8 * s, J.sx + 2.6 * s, J.sy + 3.6 * s]).put(col); }; }
  function chain() { var f = Array.prototype.slice.call(arguments).filter(function (x) { return x; }); return f.length ? function (g, J, o) { for (var i = 0; i < f.length; i++) f[i](g, J, o); } : null; }
  // 0 각성자 · 1 첫 전직 · 2 둘째 전직 · 3 각성(40층) · 4 정점(S급) · 5 초월
  var TIERS = 6, TS = [0.93, 0.975, 1.02, 1.07, 1.115, 1.16];
  var HUN = {
    enhancer: { s: 1.12, cloth: C.iron, legs: C.iron, body: 'coat', coat: C.ivory, coatL: 1.0, trim: C.red, head: 'band', hair: '#3a2c34', band: C.red, sleeve: C.steel, glove: C.leather, pauldron: C.steel, pauldronS: 1.1, belt: C.red, boot: C.leather, weapon: { k: 'spear', len: 44, back: 0.38, w: 1.25, c: C.wood, m: C.pale, tassel: C.red, glow: C.red }, cape: C.red, capeL: 0.9, build: 1.1 },
    elementalist: { s: 1.12, cloth: C.ivory, body: 'robe', robe: C.ivory, trimHem: 1, trim: C.blue, head: 'hat', hat: C.ivory, hair: '#4a5a8a', sleeve: C.ivory, glove: C.skin, belt: C.blue, boot: C.iron, weapon: { k: 'staff', len: 36, back: 0.42, w: 1.15, c: C.wood, m: C.gold, glow: C.cyan }, cape: C.blue, capeL: 1.0, build: 0.95, chest: function (g, J) { var s = J.s; g.line(J.cx + 2.5 * s, J.cy - 2 * s, J.hx + 3 * s, J.hy - 14 * s, rgb(C.blue)); g.line(J.cx + 3.5 * s, J.cy - 2 * s, J.hx + 4 * s, J.hy - 14 * s, ramp(C.blue).d); } },
    shadow: { s: 1.12, cloth: C.iron, legs: C.iron, head: 'hood', hood: C.ivory, face: '#1c1830', mask: C.iron, eye: C.violet, sleeve: C.iron, glove: C.coal, belt: C.violet, boot: C.coal, weapon: { k: 'katana', len: 19, w: 1.2, c: C.coal, m: C.pale, guard: C.violet, glow: C.violet }, off: { k: 'katana', len: 18, w: 1.2, c: C.coal, m: C.pale, guard: C.violet, glow: C.violet, ba: 0.6 }, offFront: 0, cape: C.ivory, capeL: 0.8, build: 0.92, leg: 0.98, chest: function (g, J) { var s = J.s; g.cap(J.cx - 3 * s, J.cy + 1.5 * s, J.cx + 4 * s, J.cy + 0.5 * s, 1.6 * s).put(C.violet); } },
    summoner: { s: 1.12, cloth: C.night, legs: C.iron, body: 'coat', coat: C.ivory, coatL: 1.3, trim: C.green, head: 'long', hair: '#2f7a66', sleeve: C.ivory, glove: C.skin, belt: C.green, boot: C.leather, weapon: { k: 'tome', c: '#2c5a48', glow: C.green }, build: 0.95 }
  };
  function wisp(n) {   // 소환계의 등 뒤를 맴도는 영혼의 불
    return function (g, J) { var s = J.s, i, a, x, y; for (i = 0; i < n; i++) { a = J.t * 2 * PI + i * 2.2; x = J.hx - (13 + i * 5) * s + cos(a) * 2 * s; y = J.cy + (3 + i * 4.5) * s + sin(a) * 2.5 * s + J.p.open * 5 * s; g.poly([x - 2.5 * s, y, x, y - 3 * s, x + 2.5 * s, y, x + 1 * s, y + 3 * s, x, y + 6 * s, x - 1.2 * s, y + 3 * s]).put('#7dffb0', { flat: 1 }); g.glow(x, y + 0.5 * s, C.green, 3.2 * s); g.dot(x - 0.5, y + 1, 0xffffff); } };
  }
  // 등 뒤의 형상은 어깨를 따라간다. 빈 공간과 바깥 윤곽으로도 계열을 읽을 수 있게 한다.
  function mantle(name, tier, palette) {
    return function (g, j) {
      var x = j.sx, y = j.sy, s = j.s, final = tier === 5, i, a, b, h;
      var mid = palette[0], lit = palette[final ? 2 : 1], dark = mix(rgb(mid), SHADE, .68);
      var wave = sin(j.t*2*PI);
      function plate(points, col) {
        for (var k=0; k<points.length; k+=2) { points[k]=x+points[k]*s; points[k+1]=y+points[k+1]*s; }
        g.poly(points).put(col);
      }
      function line(ax,ay,bx,by,col) { g.line(x+ax*s,y+ay*s,x+bx*s,y+by*s,rgb(col)); }
      // 둘째 전직부터 한 점씩 펼쳐지고 정점에서 한 세트를 이룬다.
      var count = tier < 4 ? 1 : final ? 3 : 2;
      if (name === 'enhancer') {
        // 성벽처럼 층진 중갑과 수직으로 선 창날.
        for (i=0; i<count; i++) {
          a=count===1 ? -15 : -10-i*8; h=(final ? 36 : 26)-i*7;
          plate([a-4,-14,a-4,h-10,a,h,a+4,h-10,a+4,-12,a,-21],dark);
          plate([a-3,h-11,a,h,a+3,h-11,a,h-15],C.gold);
          line(a,h-2,a,-15,lit);
          plate([a-4,3-i*3,a+5,7-i*3,a+5,-9-i*3,a-4,-14-i*3],mid);
          line(a-4,3-i*3,a+5,7-i*3,C.gold);
        }
      } else if (name === 'shadow') {
        // 뒤로 낮게 풀리는 겹망토. 위아래 조각은 서로 반대로 흔들린다.
        for (i=0; i<count+1; i++) {
          a=-(final ? 48 : 36)+i*4; b=6-i*9; h=b+(i%2 ? 1 : -1)*wave*3;
          plate([1,4,-14,b+4,a+12,h-1,a,h+5,a+6,h-4,-16,b-5,-3,-10],i%2 ? '#211535' : dark);
          plate([a,h+5,a+12,h-1,a+22,h+1,a+8,h-3],i===0 ? lit : mid);
          line(-14,b+3,a+12,h-1,mid);
        }
      } else if (name === 'elementalist') {
        // 천구의 서로 기운 궤도와 공전하는 세 개의 위성.
        for (i=0; i<count; i++) {
          var turn = i===0 ? -.62 : i===1 ? .62 : 1.57, r = final ? 36 : 29;
          var last, step=2*PI/40;
          for (var k=0; k<=40; k++) {
            var theta=k*step+j.t*2*PI+i*2, dx=cos(theta)*r, dy=sin(theta)*13;
            a=dx*cos(turn)-dy*sin(turn); b=dx*sin(turn)+dy*cos(turn)+4;
            if (k) line(last[0],last[1],a,b,k%10 ? mid : lit);
            else {
              g.ell(x+a*s,y+b*s,4*s).put(dark);
              g.ell(x+(a+1)*s,y+(b+1)*s,2.8*s).put(lit);
              g.glow(x+a*s,y+b*s,lit,2*s);
            }
            last=[a,b];
          }
        }
      } else {
        // 소환서에서 풀린 인장. 가운데를 비운 마름모와 매달린 봉인 끈.
        for (i=0; i<count; i++) {
          a=i===0 ? -25 : i===1 ? -7 : 16;
          b=(i===0 ? 5 : i===1 ? 24 : 16)+sin(j.t*2*PI+i*2)*2;
          plate([a-9,b,a,b+13,a+9,b,a,b-13],C.gold);
          plate([a-7,b,a,b+10,a+7,b,a,b-10],dark);
          plate([a-3,b,a,b+6,a+3,b,a,b-6],lit);
          line(a-5,b-5,a-5,b-18,mid); line(a+5,b-5,a+5,b-14,C.gold);
          g.glow(x+a*s,y+b*s,lit,2*s);
        }
      }
    };
  }
  function evo(name, t) {
    var b = HUN[name], o = {}, k, w = {}, f = null, cg = CG[name], gold = '#f0c060', dull = function (c, a) { return mix(rgb(c), rgb('#5a5560'), a); };
    for (k in b) o[k] = b[k]; for (k in b.weapon) w[k] = b.weapon[k]; o.weapon = w; if (b.off) { f = {}; for (k in b.off) f[k] = b.off[k]; o.off = f; }
    o.s = b.s * TS[t]; o.tier = t; o.accent = cg[1]; o.rim = t >= 3 ? rgb(cg[1]) : null;
    var back = [], extra = [], chest = [b.chest];
    if (!t) extra.push(function (g, j) {
      g.cap(j.sx-3, j.sy+2, j.hx+4, j.hy+2, 1.2).put(C.leather);
      for (var i=0; i<3; i++) g.line(j.sx-3+i, j.sy-i*2, j.sx-1+i, j.sy+1-i*2, rgb(C.ivory));
    });
    else back.push(function (g, j) {
      var x = j.sx, y = j.sy, l = (t === 1 ? 12 : 20) * j.s, h = name === 'shadow' ? -3 : 6;
      g.poly([x,y-7, x-l*.7,y+h, x-l,y+h+5, x-6,y+4, x+1,y+3]).put(cg[0]);
      g.cap(x-l,y+h+5, x-5,y+3, .45, 1).put(t === 1 ? cg[1] : gold);
      if (name === 'shadow') {
        g.poly([x-3,y-4, x-l-7,y-6, x-l-12,y-4, x-9,y-12, x-l-10,y-19, x-2,y-13]).put(C.violet);
      }
    });
    if (name === 'summoner' && t >= 1 && t < 4) back.push(wisp(t >= 3 ? 3 : t >= 2 ? 2 : 1));
    if (t === 0) {   // 각성자: 막 깨어난 차림. 망토도 어깨 갑주도 없고, 무기는 빛나지 않는다
      o.cape = null; o.pauldron = null; w.glow = name === 'elementalist' ? '#8fb0c0' : null; w.tassel = null; w.len = (w.len || 30) * 0.9; if (f) { f.glow = null; f.len *= 0.85; }
      if (o.coat) o.coat = dull(o.coat, 0.35); if (o.robe) { o.robe = dull(o.robe, 0.35); o.cloth = o.robe; o.sleeve = o.robe; } if (o.hood) o.hood = dull(o.hood, 0.4); if (o.hat) { o.head = 'hair'; }
      if (o.trim) o.trim = dull(o.trim, 0.45); o.belt = C.leather; if (name === 'shadow') { w.k = 'dagger'; w.len = 11; f.k = 'dagger'; f.len = 10; o.eye = null; chest = []; }
      if (name === 'summoner') w.glow = null;
    }
    if (t >= 2) {   // 둘째 전직: 금빛 단을 댄 긴 망토, 큰 어깨 갑주, 가슴의 보석
      o.cape = o.cape || cg[0]; o.capeL = (b.capeL || 1) * 1.16; o.capeTrim = gold; o.pauldron = o.pauldron || (name === 'shadow' ? C.iron : C.ivory); o.pauldronS = 1.18; w.len = (w.len || 30) * 1.08; w.w = (w.w || 1) * 1.1; if (f && f.len) f.len *= 1.08;
      if (t < 4) back.unshift(mantle(name, t, cg));
      chest.push(gem(cg[1])); extra.push(spikes(name === 'shadow' ? C.steel : gold));
      if (name === 'enhancer') { o.pauldronS = 1.52; w.len += 4; o.body = 'armor'; o.metal = C.steel; o.tabard = C.ivory; o.cloth = C.iron; }
      if (name === 'shadow') o.eyes2 = 1;
    }
    if (t >= 3) {   // 각성: 눈과 무기에 빛이 돌고, 결정이 등 뒤를 맴돈다. 망토의 단이 빛난다
      o.capeL = (b.capeL || 1) * 1.3; o.capeTrim = cg[1]; o.cape = mix(rgb(o.cape), SHADE, 0.35); o.eye = cg[1]; w.aura = 1; w.glow = cg[1]; w.len *= 1.06; if (f) { f.glow = cg[1]; f.aura = 1; }
      if (t === 3) back.push(shards(cg[1], 3, 15));
      chest.push(veins(cg[1]));
      if (name === 'enhancer') { o.head = 'helm'; o.helm = C.steel; o.crest = C.red; } if (name === 'shadow') { o.horns = '#4a3a7a'; o.hornS = 0.75; } if (name === 'summoner') { o.crown = gold; o.gem = cg[1]; }
    }
    if (t >= 4) {
      back.unshift(mantle(name, t, cg)); o.trim = gold; o.pauldron = gold; o.pauldronS = name === 'enhancer' ? 1.75 : 1.12; o.belt = gold; w.len *= 1.07; w.w *= 1.12; w.m = mix(rgb(w.m || C.steel), WHITE, 0.45); if (f && f.m) f.m = mix(rgb(f.m), WHITE, 0.45);
      if (name !== 'elementalist') o.halo = cg[1]; if (name === 'enhancer') { o.metal = '#b8433a'; o.helm = '#b8433a'; o.crest = gold; o.tabard = '#f4ead2'; }
      if (name === 'elementalist') { o.robe = '#f4ecd8'; o.cloth = '#f4ecd8'; o.cape = '#1f3f8a'; } if (name === 'shadow') { o.cloth = '#2a2448'; o.legs = '#2a2448'; o.sleeve = '#2a2448'; } if (name === 'summoner') o.cloth = '#1f4a3c';
    }
    if (t >= 5) {
      if (name !== 'shadow') extra.push(starCrown(cg[2], 5)); o.halo = null; w.m = '#ffffff'; w.glow = cg[2]; w.aura = 2; w.len *= 1.05; if (f) { f.m = '#ffffff'; f.glow = cg[2]; f.aura = 2; }
      o.capeTrim = cg[2]; o.cape = mix(rgb(cg[0]), SHADE, 0.6); o.rim = rgb(cg[2]); o.eye = cg[2];
      if (o.coat) o.coat = '#f8f3e6'; if (o.robe) { o.robe = '#f8f3e6'; o.cloth = '#f8f3e6'; } if (o.hood) o.hood = '#f8f3e6'; if (o.tabard) o.tabard = '#f8f3e6';
      if (name === 'shadow') { o.hood = '#43356c'; o.cape = '#221633'; o.rim = rgb(cg[1]); }
    }
    if (name === 'artificer' || name === 'radiant') back.push(function (g, j) { regalia(g, j, name); });
    o.back = chain.apply(null, back); o.extra = chain.apply(null, extra); o.chest = chain.apply(null, chest);
    return o;
  }
  // 헌터의 동작 이름 → 움직임의 틀
  var HMOVE = {
    enhancer: { attack1: 'thrust', attack2: 'high', attack3: 'chop', sweep: 'sweep', guard: 'guard', roar: 'roar', javelin: 'toss', aw_spear: 'leap', aw_shield: 'guard', aw_fist: 'punch' },
    elementalist: { attack1: 'cast', attack2: 'raise', attack3: 'chop', frost: 'cast', chain: 'raise', focus: 'channel', transmute: 'palm', aw_fire: 'raise', aw_frost: 'channel', aw_thunder: 'leap' },
    shadow: { attack1: 'slash', attack2: 'back', attack3: 'twin', mark: 'palm', flurry: 'flurry', vanish: 'dash', plunder: 'back', aw_shade: 'dash', aw_night: 'flurry', aw_dagger: 'leap' },
    summoner: { attack1: 'cast', attack2: 'palm', attack3: 'raise', ward: 'raise', charge: 'palm', harvest: 'channel', rest: 'kneel', aw_lord: 'raise', aw_binder: 'channel', aw_legion: 'cast' }
  };
  // A sun knight carries an arched fan of wing blades. The engineer has a
  // short recoil cannon and a pair of independently suspended sensor pods.
  CG.radiant = ['#9d551e', '#ffd570', '#fffbe8'];
  CG.artificer = ['#156682', '#62ffff', '#ddffff'];
  ST.radiant = Object.assign({}, ST.enhancer, { wa: .99, lean: .02 });
  ST.artificer = Object.assign({}, ST.summoner, { wa: .12, lean: .17, f0: .42 });
  HMOVE.radiant = { attack1: 'slash', attack2: 'sweep', attack3: 'leap' };
  HMOVE.artificer = { attack1: 'thrust', attack2: 'cast', attack3: 'raise' };
  HUN.radiant = Object.assign({}, HUN.enhancer, {
    body: 'armor', metal: '#e7e3d7', tabard: '#fff1ce', trim: '#f8b93c', cape: '#924325',
    hair: '#ffd58a', head: 'helm', helm: '#f0c260', crest: '#fff6d0', halo: '#fff39c',
    weapon: { k: 'gsword', len: 36, w: 1.7, c: '#aa621a', m: '#fff1bf', glow: '#ffb930' }
  });
  HUN.artificer = Object.assign({}, HUN.summoner, {
    head: 'band', band: '#ff9441', hair: '#184057', coat: '#24718c', coatL: .82, glove: '#db8549',
    belt: '#ef9637', cape: '#16314e', eye: '#66ffff', trim: '#76edff', off: null,
    weapon: { k: 'staff', len: 23, w: 1.4, back: .16, c: '#2f586c', m: '#f08a30', glow: '#77fbff' }
  });
  function regalia(g, j, name) {
    var x = j.sx, y = j.sy, i, h, a, b;
    if (name === 'radiant') {
      for (i = 0; i < 5; i++) {
        h = 32 - i * 11 + sin(j.t * 2 * PI) * 1.7;
        a = x - 23 - i * 3;
        g.poly([x,y-5, a+4,y+h-9, a,y+h+3, x-3,y+7]).put(i % 2 ? '#b0762f' : '#f9c962');
        g.poly([x-6,y+2, a+5,y+h-6, a+1,y+h+1]).put('#fffadd');
      }
    } else if (name === 'artificer') {
      for (i = 0; i < 2; i++) {
        a = x - 22 - 9*i; b = y + 19 - i*21 + 3*sin(j.t*PI*2+i*3);
        g.poly([a-10,b+4, a+5,b+5, a+10,b-2, a-4,b-5]).put('#1b4358');
        g.cap(a-9,b+4,a+4,b+5,1.2).put('#f2ae62');
        g.cap(a-7,b-4,a-10,b-11,1.5,.2).put('#3de1fa');
        g.glow(a+4,b,'#98ffff',2.2);
      }
    }
  }
  function hunterFrame(name, o) {
    return function (g, anim, u, t) {
      var st = ST[name], p = anim === 'idle' ? idle(st, t) : anim === 'run' ? run(st, t) : move(st, anim === 'hurt' ? 'hurt' : HMOVE[name][anim] || 'thrust', u), fx = {};
      if (name === 'shadow') p.sq += o.tier >= 2 ? 2.6 : 1;
      if (name === 'summoner') p.wx += o.tier >= 2 ? 9 : 4;
      var j = human(g, o, p, t);
      if (name === 'artificer') {
        g.cap(j.hand[0]-3,j.hand[1]+2,j.tip[0],j.tip[1],5.5,3.8).put('#234969');
        g.cap(j.hand[0]-2,j.hand[1]+5,j.tip[0],j.tip[1]+3,1.4,.8).put('#f8a149');
        g.cap(j.hand[0]+3,j.hand[1],j.tip[0],j.tip[1],1.3).put('#6dffff');
      }
      fx.joint = { hand: j.hand, tip: j.tip, head: [j.hdx, j.hdy], shoulder: [j.sx, j.sy], move: HMOVE[name][anim] };
      if (anim === 'hurt' && u < 0.3) fx.flash = 0.6; if (o.rim != null) fx.rim = o.rim;
      return fx;
    };
  }

  // ---------- 그림의 목록과 시트 만들기 ----------
  var DEF = {}, MAN = { hunters: {}, monsters: {}, summons: {}, pets: {} };
  function def(group, name, cell, cx, foot, top, anims, fn) { var m = MAN[group][name] = { cell: cell, anims: anims, foot: foot, cx: cx }; Object.defineProperty(m, 'top', { enumerable: true, get: function () { return fit(group, name)._top; } }); DEF[group + '/' + name] = fn; }
  var HA = { idle: 4, run: 8, hurt: 5, attack1: 9, attack2: 9, attack3: 9 };
  // 헌터의 그림은 단계마다 따로 있다: 'shadow@0' ~ 'shadow@5'. 이름만 쓴 'shadow' 는 둘째 전직의 차림이다 (제목 화면, 숙적, 잔영이 쓴다)
  function hunterDef(name, extra) { var a = {}, k, t; for (k in HA) a[k] = HA[k]; extra.forEach(function (x) { a[x] = 9; }); for (t = 0; t < TIERS; t++) def('hunters', name + '@' + t, 160, 72, 138, 78, a, hunterFrame(name, evo(name, t))); def('hunters', name, 160, 72, 138, 78, a, hunterFrame(name, evo(name, 2))); }
  hunterDef('radiant', []);
  hunterDef('artificer', []);
  hunterDef('shadow', ['mark', 'flurry', 'vanish', 'plunder', 'aw_shade', 'aw_night', 'aw_dagger']);
  hunterDef('enhancer', ['sweep', 'guard', 'roar', 'javelin', 'aw_spear', 'aw_shield', 'aw_fist']);
  hunterDef('elementalist', ['frost', 'chain', 'focus', 'transmute', 'aw_fire', 'aw_frost', 'aw_thunder']);
  hunterDef('summoner', ['ward', 'charge', 'harvest', 'rest', 'aw_lord', 'aw_binder', 'aw_legion']);

  // ---------- 네발짐승 꼴 ----------
  // o: s 크기, len 몸 길이, h 어깨 높이, rb/rc 엉덩이·가슴 굵기, body 색, head 머리 모양(wolf lizard horse bear dragon), neck 목 길이, tail, spikes, wings, mane, flame
  function beast(g, o, p, t) {
    var s = o.s || 1, LN = (o.len || 22) * s, H = (o.h || 15) * s, bc = o.body || C.iron, lean = p.lean, hxp = p.dx * s - LN / 2, hyp = H + p.dy * s - p.sq * s, cxp = hxp + LN, cyp = hyp + (o.rise || 0) * s - lean * 5 * s, rb = (o.rb || 6) * s, rc = (o.rc || 7) * s,
      lw = (o.legW || 2.2) * s, gait = p.f0, J, i, a;
    function leg(tx, ty, sw, kdir, dark) { var fx = tx + sw * H * 0.55, fy = max(0, p.dy * s * 0.8) + 1.2 * s, kx = (tx + fx) / 2 + kdir * H * 0.2, ky = (ty + fy) / 2; g.cap(tx, ty, kx, ky, lw * 1.25, lw).cap(kx, ky, fx, fy, lw, lw * 0.8).cap(fx, fy, fx + 2.6 * s, fy - 0.2 * s, lw * 0.85).put(o.legC || bc, { dark: dark }); }
    if (o.wings) wings(g, { sx: cxp - LN * 0.3, sy: cyp + rc * 0.6, s: s * (o.wingS || 1.2), t: t }, { wings: o.wings, wingC: o.wingC || bc, wingS: 1 }, p);
    // 꼬리
    if (o.tail !== 0) { var tl = (o.tail || 14) * s, tsw = sin(t * 2 * PI) * 2 * s + p.cape * 3 * s, tu = o.tailUp || 0; g.cap(hxp - rb * 0.5, hyp + 1 * s, hxp - tl * 0.55, hyp + tu * tl * 0.5 - 2 * s + tsw * 0.5, (o.tailR || 2.6) * s, (o.tailR || 2.6) * s * 0.7).cap(hxp - tl * 0.55, hyp + tu * tl * 0.5 - 2 * s + tsw * 0.5, hxp - tl, hyp + tu * tl - 3 * s - tsw, (o.tailR || 2.6) * s * 0.7, 0.7 * s).put(o.tailC || bc, { dark: 1 }); if (o.tailTip) g.glow(hxp - tl, hyp + tu * tl - 3 * s - tsw, o.tailTip, 2 * s); }
    leg(hxp + 1.5 * s, hyp - 1 * s, -gait * 0.8 - 0.1, -1, 1); leg(cxp - 2.5 * s, cyp - 2 * s, gait * 0.8 + 0.25, 1, 1);
    g.cap(hxp, hyp, cxp, cyp, rb, rc).put(bc);
    if (o.belly) g.cap(hxp + 1 * s, hyp - rb * 0.55, cxp - 1 * s, cyp - rc * 0.55, rb * 0.42, rc * 0.42).put(o.belly, { vol: 0 });
    if (o.spikes) { var n = o.spikeN || 5, sc = o.spikes, sl = (o.spikeL || 5) * s; for (i = 0; i < n; i++) { a = i / (n - 1); var px = L(hxp - rb * 0.4, cxp + rc * 0.2, a), py = L(hyp + rb * 0.75, cyp + rc * 0.8, a); g.poly([px - 2 * s, py, px + 2 * s, py, px - 1.5 * s, py + sl * (0.7 + 0.3 * sin(i * 2.4))]); } g.put(sc); }
    if (o.flame) { for (i = 0; i < 4; i++) { a = (i + 0.5) / 4; var fx2 = L(hxp, cxp, a), fy2 = L(hyp + rb, cyp + rc, a), fh = (5 + 3 * sin(t * 2 * PI * 2 + i * 1.9)) * s; g.poly([fx2 - 2.4 * s, fy2 - 1 * s, fx2 + 2.4 * s, fy2 - 1 * s, fx2 - 1 * s, fy2 + fh]); } g.put(o.flame, { flat: 1 }); for (i = 0; i < 4; i++) g.glow(L(hxp, cxp, (i + 0.5) / 4), L(hyp + rb, cyp + rc, (i + 0.5) / 4) + 1 * s, C.ember, 1.6 * s); }
    leg(hxp - 1 * s, hyp - 1.5 * s, gait * 0.8 - 0.05, -1, 0); leg(cxp, cyp - 2.5 * s, -gait * 0.8 + 0.3, 1, 0);
    // 목과 머리
    var na = (o.neckA != null ? o.neckA : 0.55) - lean * 0.9, NL = (o.neck || 7) * s, nx0 = cxp + rc * 0.45, ny0 = cyp + rc * 0.35, hx = nx0 + cos(na) * NL, hy = ny0 + sin(na) * NL, R = (o.headR || 4.6) * s, jo = p.open;
    g.cap(nx0, ny0, hx, hy, (o.neckR || 4.2) * s, (o.neckR || 4.2) * s * 0.8).put(bc);
    if (o.mane) { g.poly([nx0 - 2 * s, ny0 + 3 * s, hx - 1 * s, hy + R * 1.2, hx - R * 1.6, hy + R * 0.6, nx0 - 6 * s, ny0 + 1 * s, nx0 - 8 * s - p.cape * 2 * s, ny0 - 4 * s]).put(o.mane); }
    bhead(g, o, hx, hy, R, p, s);
    J = { hx: hxp, hy: hyp, cx: cxp, cy: cyp, hdx: hx, hdy: hy, HR: R, s: s, t: t, p: p, rb: rb, rc: rc };
    if (o.extra) o.extra(g, J, o);
    return J;
  }
  function bhead(g, o, hx, hy, R, p, s) {
    var jo = p.open, k = o.head || 'wolf', hcol = o.headC || o.body || C.iron;
    var sn = (o.snout || 1) * R;
    // 아래턱
    g.poly([hx + R * 0.1, hy - R * 0.35, hx + R * 0.6 + sn * cos(-jo * 0.6) * 1.2, hy - R * 0.45 + sn * sin(-jo * 0.6) * 1.2, hx + R * 0.4 + sn * cos(-jo * 0.6) * 1.1, hy - R * 0.9 + sn * sin(-jo * 0.6) * 1.2, hx - R * 0.3, hy - R * 0.95]).put(hcol, { dark: 1 });
    if (jo > 0.3) g.poly([hx + R * 0.4, hy - R * 0.3, hx + R * 0.5 + sn * 1.0, hy - R * 0.15, hx + R * 0.5 + sn * cos(-jo * 0.6), hy - R * 0.5 + sn * sin(-jo * 0.6)]).put(o.maw || C.blood, { flat: 1 });
    g.ell(hx, hy, R, R * 0.92).poly([hx + R * 0.2, hy + R * 0.62, hx + R * 0.7 + sn * 1.25, hy + R * 0.12, hx + R * 0.7 + sn * 1.2, hy - R * 0.3, hx + R * 0.2, hy - R * 0.4]).put(hcol);
    if (jo > 0.3) { g.dot(hx + R * 0.7 + sn * 0.9, hy - R * 0.42, C.ivory); g.dot(hx + R * 0.7 + sn * 0.45, hy - R * 0.42, C.ivory); }
    if (k === 'wolf' || k === 'bear') { g.poly([hx - R * 0.7, hy + R * 0.5, hx - R * (k === 'bear' ? 0.5 : 0.3), hy + R * (k === 'bear' ? 1.35 : 1.75), hx + R * 0.25, hy + R * 0.75]).put(hcol); g.poly([hx - R * 1.2, hy + R * 0.3, hx - R * 1.1, hy + R * (k === 'bear' ? 1.1 : 1.5), hx - R * 0.5, hy + R * 0.7]).put(hcol, { dark: 1 }); }
    if (k === 'lizard' || k === 'dragon') { g.cap(hx - R * 0.5, hy + R * 0.6, hx - R * 1.9, hy + R * 1.3, 1.3 * s, 0.5 * s).put(o.horn || C.bone); if (k === 'dragon') g.cap(hx - R * 0.2, hy + R * 0.8, hx - R * 1.3, hy + R * 2.0, 1.4 * s, 0.5 * s).put(o.horn || C.bone); }
    if (k === 'horse') { g.poly([hx - R * 0.6, hy + R * 0.6, hx - R * 0.5, hy + R * 1.6, hx, hy + R * 0.8]).put(hcol); }
    if (o.eye !== 0) g.glow(hx + R * 0.35, hy + R * 0.22, o.eye || C.amber, (o.eyeR || 1.2) * s);
  }
  var BST = { lean: 0, f0: 0.1 }, BMOVE = {
    attack: [[0, {}], [0.3, { dx: -4, sq: 2.5, lean: -0.3, f0: -0.3, cape: -1 }], [0.5, { dx: 9, dy: 2, lean: 0.55, open: 1, f0: 0.9, cape: 1 }], [0.72, { dx: 8, lean: 0.5, open: 1, f0: 0.7, cape: 0.5 }], [1, {}]],
    attack2: [[0, {}], [0.4, { sq: 3, lean: -0.5, open: 0.4, cape: -1 }], [0.7, { sq: 1, lean: -0.7, dy: 2, open: 1, cape: 1 }], [1, { lean: -0.6, open: 1 }]],
    hurt: [[0, {}], [0.3, { dx: -6, lean: -0.5, open: 0.6, f0: -0.5, cape: 1 }], [0.65, { dx: -4, lean: -0.3, open: 0.3, f0: -0.3 }], [1, {}]]
  };
  function bmove(name, u) { var m = BMOVE[name] || BMOVE.hurt, keys = [], i; for (i = 0; i < m.length; i++) keys.push([m[i][0], pose(BST, m[i][1])]); return track(keys, u); }
  // 괴물의 프레임 함수를 만든다. kind: 'h' 사람 꼴, 'b' 짐승 꼴. mv: 동작 이름 → 움직임의 틀. fxo: 늘 입히는 효과(유령의 투명도 같은 것)
  function mob(kind, o, st, mv, fxo) {
    mv = mv || {};
    function render(g, anim, u, t) {
      var p, fx = null, k;
      if (kind === 'b') p = anim === 'idle' || anim === 'appear' ? pose(BST, { dy: sin(t * 2 * PI) * 0.5, f0: 0.1 + sin(t * 2 * PI) * 0.06, open: o.pant ? 0.3 + 0.2 * sin(t * 2 * PI) : 0 }) : bmove(anim, u);
      else p = anim === 'idle' || anim === 'appear' ? idle(st, t, o.float ? 2.4 : 1) : move(st, anim === 'hurt' ? 'hurt' : mv[anim] || 'chop', u);
      var joint = (kind === 'b' ? beast : human)(g, o, p, anim === 'appear' ? 0 : t);
      if (anim === 'hurt' && u < 0.35) fx = { flash: 0.65 };
      if (anim === 'appear') fx = { rise: 0.22 + 0.78 * u, riseC: rgb(o.glowC || C.amber) };
      if (o.glowC || o.eye) { fx = fx || {}; fx.rim = rgb(o.glowC || o.eye); }   // 역광은 그 괴물의 빛깔
      if (fxo) { fx = fx || {}; for (k in fxo) if (fx[k] == null) fx[k] = fxo[k]; }
      fx = fx || {};
      if (joint) fx.joint = { head: [joint.hdx, joint.hdy], shoulder: [joint.sx, joint.sy], human: kind !== 'b' };
      return fx;
    }
    // 구역의 소재·색·고유 장식은 원본에서 이어받고 뼈대와 장비를 함께 바꾼다.
    render.variant = function (heavy) {
      var v = Object.assign({}, o), stance = st, trim = o.eye || o.trim || C.gold;
      // 중량형의 황동 판과 경량형의 푸른 털은 구역 고유색을 섞어 남긴다.
      var tint = heavy ? 0x9c7450 : 0x7fa6b8;
      v.s = (o.s || 1) * (heavy ? 1.1 : .86);
      (kind === 'b' ? ['body','headC','mane','belly'] : ['metal','helm','hood','cloth','robe','coat','sleeve']).forEach(function (key) {
        if (o[key]) v[key] = mix(rgb(o[key]),tint,.34);
      });
      v.glowC = mix(rgb(trim),tint,.64);
      if (kind === 'b') {
        v.len = o.len * (heavy ? .84 : 1.14);
        v.h = o.h * (heavy ? 1.1 : .76);
        v.legW = (o.legW || 1.8) * (heavy ? 1.38 : .78);
        v.neckA = heavy ? .82 : .18;
        if (heavy) {
          v.spikes = C.gold; v.spikeN = 4; v.spikeL = 12;
          v.extra = chain(o.extra, function (g,j) {
            g.ell(j.cx-2*j.s,j.cy+2*j.s,j.rc*1.24,j.rc*.86).put(v.body || C.stone);
            g.line(j.cx-j.rc,j.cy+4*j.s,j.cx+2*j.s,j.cy-j.s,rgb(trim));
          });
        } else { v.tailUp = 1.05; v.tail = 19; v.mane = v.mane || v.belly || C.cyan; }
      } else if (heavy) {
        v.build = (o.build || 1)*1.36; v.leg = .8; v.armW = (o.armW || 1)*1.25;
        v.pauldron = v.metal || v.helm || v.cloth; v.pauldronS = 2;
        v.horns = o.horns || C.bone; v.hornS = 1.2;
        v.off = {k:'shield',m:v.pauldron,c2:trim,r:10}; v.offFront = 1;
        stance = pose(st,{lean:.25,f0:.57,b0:-.55,wa:.48});
      } else {
        v.horns = null; v.pauldron = null; v.off = null;
        v.build = .8; v.leg = 1.12; v.armW = .81;
        stance = pose(st,{lean:-.09,f0:.09,b0:-.15,wa:1.36});
        if (o.float || o.body === 'robe') {
          v.float = 1; v.trail = 4; v.back = chain(o.back, orbit(3,trim,16,9,2.5,10));
        } else {
          v.crest = trim; v.weapon = {k:'spear',len:39,back:.35,w:1,c:C.wood,m:o.metal || C.pale,tassel:trim};
        }
      }
      return mob(kind, v, stance, mv, fxo);
    };
    return render;
  }
  var MA = { idle: 4, attack: 7, hurt: 5 }, BA = { idle: 4, attack: 9, attack2: 9, hurt: 5, appear: 5 };
  function mdef(name, cell, fn, anims) {
    [fn,fn.variant(true),fn.variant(false)].forEach(function (draw,i) {
      def('monsters', name+(i ? '@'+i : ''), cell, round(cell * 0.5), cell - 10, 0, anims || MA, draw);
    });
  }
  var MST = { lean: 0.08, f0: 0.28, f1: 0.2, b0: -0.3, b1: 0.15, a0: 0.5, a1: 1.0, c0: -0.25, c1: 0.5, wa: 0.9 };   // 괴물의 선 자세
  function st(d) { return pose(MST, d); }
  function crack(col, n) { return function (g, J) { var s = J.s, i; for (i = 0; i < (n || 4); i++) { var a = i * 2.4 + 0.6, x = J.hx + sin(a) * 3.2 * s + (J.cx - J.hx) * (i / (n || 4)), y = J.hy + 2 * s + (J.cy - J.hy) * (i / (n || 4)); g.line(x, y, x + 1.5 * s, y + 2 * s, rgb(col)); g.glow(x + 0.8 * s, y + 1 * s, col, 1.1 * s); } }; }

  // 1구역 폐허 도시
  mdef('hound', 96, mob('b', { s: 1.05, len: 22, h: 15, body: '#4a5560', belly: '#6a7680', head: 'wolf', snout: 1.1, eye: '#7dffb0', spikes: C.bone, spikeN: 4, spikeL: 4, tail: 13, tailUp: 0.5, pant: 1 }));
  mdef('sentinel', 96, mob('h', { s: 1.12, build: 1.2, skin: C.stone, cloth: C.stone, legs: '#5d6170', head: 'helm', helm: C.stone, eye: '#7dffb0', sleeve: C.stone, glove: C.stone, boot: '#4a4d5a', belt: C.moss, pauldron: C.stone, weapon: { k: 'sword', len: 20, w: 1.3, c: C.basalt, m: '#9da2ae', guard: C.stone }, off: { k: 'shield', m: '#6a6e7c', c2: C.moss, r: 7 }, offFront: 1, extra: function (g, J) { var s = J.s; g.ell(J.cx - 2 * s, J.cy + 1 * s, 2.5 * s, 1.5 * s).put(C.moss, { flat: 1 }); g.dot(J.hx + 2 * s, J.hy + 6 * s, C.moss, 2, 1); } }, st({ wa: 1.0, c0: 0.5, c1: 0.9 }), { attack: 'chop' }));
  // 2구역 수몰 지구
  mdef('ghoul', 96, mob('h', { s: 1.1, hunch: 0.3, skin: '#8fb5b0', cloth: '#8fb5b0', legs: '#3c4a5a', head: 'skull', skull: '#9cc0ba', eye: '#5fd0ff', sleeve: '#8fb5b0', glove: '#7aa39e', arm: 1.25, boot: '#6a8f8a', belt: '#3c5a52', weapon: { k: 'claw', m: '#d7e6e0' }, off: { k: 'claw', m: '#d7e6e0' }, extra: function (g, J) { var s = J.s; g.cap(J.hdx - 3 * s, J.hdy + 3 * s, J.hdx - 7 * s, J.hdy - 4 * s, 1.2 * s, 0.6 * s).cap(J.hdx - 1 * s, J.hdy + 4 * s, J.hdx - 4 * s, J.hdy - 6 * s, 1.1 * s, 0.5 * s).put('#3c6a52', { dark: 1 }); } }, st({ lean: 0.2, a0: 0.9, a1: 0.7, c0: 0.5, c1: 0.8, wa: 0.2 }), { attack: 'slash' }));
  mdef('deepone', 96, mob('h', { s: 1.12, skin: '#3f8f9a', cloth: '#2c4a5c', body: 'robe', robe: '#2c4a5c', trimHem: 1, trim: '#5fd0ff', head: 'beast', fin: '#5fd0ff', eye: '#ffe08a', sleeve: '#3f8f9a', glove: '#3f8f9a', belt: '#5fd0ff', weapon: { k: 'trident', len: 36, back: 0.4, c: '#6a5a4a', m: '#bfeaff' } }, st({ wa: 1.25, a0: 0.7, a1: 1.1 }), { attack: 'thrust' }));
  // 3구역 화산 지대
  mdef('golem', 112, mob('h', { s: 1.35, build: 1.55, armW: 1.9, legW: 1.5, arm: 1.2, leg: 0.8, headR: 0.75, skin: C.basalt, cloth: C.basalt, legs: '#2e2c3a', head: 'rock', helm: C.basalt, eye: '#ff8a4a', sleeve: C.basalt, glove: '#4a4658', boot: '#2e2c3a', belt: 0, chest: crack('#ff8a4a', 5), glowC: '#ff8a4a', extra: function (g, J) { var s = J.s; g.glow(J.cx + 1 * s, J.cy - 3 * s, C.fire, 2.4 * s); g.poly([J.sx - 4 * s, J.sy + 2 * s, J.sx - 1 * s, J.sy + 7 * s, J.sx + 2 * s, J.sy + 2 * s]).put('#4a4658'); } }, st({ lean: 0.15, a0: 0.4, a1: 0.6, c0: 0.1, c1: 0.5 }), { attack: 'smash' }));
  mdef('salamander', 96, mob('b', { s: 1.05, len: 24, h: 9, rb: 4.6, rc: 5, body: '#7a2e2a', belly: '#e88a4a', head: 'lizard', snout: 1.3, headR: 4, neck: 5, neckA: 0.25, eye: '#ffe08a', flame: C.fire, tail: 18, tailR: 2.6, tailUp: 0.25, tailTip: C.fire, legW: 1.8, horn: '#3a1e1e' }));
  // 4구역 설원
  mdef('wraith', 96, mob('h', { s: 1.12, float: 1, trail: 3, cloth: '#5d7fa6', head: 'hood', hood: '#7fa3c8', face: '#16203a', eye: '#cfefff', eyes2: 1, sleeve: '#5d7fa6', glove: '#bfeaff', arm: 1.2, belt: 0, weapon: { k: 'claw', m: '#e9f6ff' }, off: { k: 'claw', m: '#e9f6ff' }, glowC: '#cfefff' }, st({ lean: 0.18, a0: 1.0, a1: 0.5, c0: 0.6, c1: 0.7, wa: 0.1 }), { attack: 'slash' }, { ghost: 0.9 }));
  mdef('bear', 112, mob('b', { s: 1.4, len: 24, h: 17, rb: 8.5, rc: 9.5, body: '#b9c8d6', belly: '#8fa3b8', head: 'bear', headR: 5.6, snout: 0.8, neck: 5, neckR: 6, neckA: 0.3, eye: '#5fd0ff', spikes: '#bfeaff', spikeN: 4, spikeL: 6, tail: 4, legW: 3.2 }));
  // 5구역 심연
  mdef('voidknight', 96, mob('h', { s: 1.15, build: 1.15, body: 'armor', metal: '#2f2a4a', cloth: '#2f2a4a', legs: '#221e38', trim: '#b78cff', head: 'helm', helm: '#2f2a4a', eye: '#b78cff', horns: '#4a4270', hornS: 0.8, sleeve: '#2f2a4a', glove: '#221e38', boot: '#221e38', pauldron: '#4a4270', cape: '#3a2a5c', capeL: 0.9, weapon: { k: 'gsword', len: 27, w: 1.2, c: '#221e38', m: '#6a5fa0', guard: '#b78cff', glow: '#b78cff' } }, st({ wa: 1.1 }), { attack: 'chop' }));
  mdef('cultist', 96, mob('h', { s: 1.1, cloth: '#3a2a5c', body: 'robe', robe: '#3a2a5c', trimHem: 1, trim: '#b78cff', head: 'hood', hood: '#4a3670', face: '#120e22', eye: '#ff7ad0', sleeve: '#3a2a5c', glove: C.pale, belt: '#b78cff', weapon: { k: 'dagger', len: 10, c: '#221e38', m: '#d9c8ff', guard: '#b78cff' }, off: { k: 'orb', glow: '#b78cff' }, offFront: 1 }, st({ wa: 1.0, c0: 0.8, c1: 1.2 }), { attack: 'cast' }));
  // 6구역 천공의 문
  mdef('sentry', 96, mob('h', { s: 1.15, build: 1.1, body: 'armor', metal: '#c99a3a', cloth: '#2c3a66', legs: '#2c3a66', trim: '#ffe08a', head: 'helm', helm: '#c99a3a', eye: '#ffffff', crest: '#4f9fe8', sleeve: '#c99a3a', glove: '#8a6a2a', boot: '#8a6a2a', pauldron: '#e8b04a', wings: 'feather', wingC: '#d9d2c0', wingS: 0.62, weapon: { k: 'halberd', len: 38, back: 0.42, w: 1.1, c: '#6a5a4a', m: '#ffe9b0' } }, st({ wa: 1.3, a0: 0.7, a1: 1.1 }), { attack: 'chop' }));
  mdef('seraph', 96, mob('h', { s: 1.1, float: 1, trail: 2, cloth: '#2c3a66', head: 'helm', helm: '#e8b04a', eye: '#ffffff', halo: '#ffe08a', sleeve: '#2c3a66', glove: '#e8b04a', belt: '#ffe08a', wings: 'feather', wingC: '#e6d6b8', wingS: 0.95, weapon: { k: 'sword', len: 22, w: 1.1, c: '#8a6a2a', m: '#fff1c8', guard: '#e8b04a', glow: '#ffe08a' }, glowC: '#ffe08a' }, st({ wa: 1.3, a0: 0.8, a1: 1.0, c0: 0.3, c1: 0.9 }), { attack: 'slash' }));
  // 7구역 망자의 전장
  mdef('revenant', 96, mob('h', { s: 1.12, cloth: '#3d3f57', legs: '#2e2c3a', body: 'coat', coat: '#8f8a96', coatL: 1.0, trim: '#ff7a5a', head: 'hood', hood: '#8f8a96', face: '#1a1320', eye: '#ff7a5a', sleeve: '#5d5a6a', glove: '#3d3f57', boot: '#2e2c3a', belt: '#6a2a2a', cape: '#6a2a2a', capeL: 0.8, weapon: { k: 'sword', len: 19, w: 1.1, c: '#3a2c34', m: '#b9a8a8', guard: '#6a2a2a' }, glowC: '#ff7a5a' }, st({ wa: 0.6 }), { attack: 'slash' }, { ghost: 0.88 }));
  mdef('warhorse', 112, mob('b', { s: 1.4, len: 22, h: 20, rb: 5.5, rc: 6.5, rise: 2, body: C.bone, belly: '#8f8676', legC: C.bone, head: 'horse', headC: '#e6dcc4', snout: 1.6, headR: 4, neck: 12, neckR: 3.4, neckA: 1.0, eye: '#ff7a5a', eyeR: 1.4, mane: '#8a1a1e', tail: 13, tailR: 2, tailC: '#8a1a1e', tailUp: -0.3, legW: 1.7, extra: function (g, J) { var s = J.s, i; for (i = 0; i < 4; i++) g.line(J.hx + 2 * s + i * 4.2 * s, J.hy + 3 * s, J.hx + 1 * s + i * 4.2 * s, J.hy - 4 * s, INK); g.poly([J.hx + 2 * s, J.hy + 6 * s, J.cx - 2 * s, J.cy + 6.5 * s, J.cx - 3 * s, J.cy - 1 * s, J.hx + 5 * s, J.hy - 2 * s]).put('#6a2a2a'); g.dot(J.hx + 9 * s, J.hy + 2 * s, C.gold, 2, 2); } }));
  // 8구역 세계수의 뿌리
  mdef('sporethrall', 96, mob('h', { s: 1.1, hunch: 0.28, skin: '#7a8a5a', cloth: '#4a5a3a', legs: '#3a4030', head: 'hair', hair: '#4a5a3a', sleeve: '#7a8a5a', glove: '#7a8a5a', arm: 1.2, boot: '#3a4030', belt: '#8a6a3a', weapon: { k: 'claw', m: '#c9b98a' }, extra: function (g, J) { var s = J.s, a = sin(J.t * 2 * PI); g.cap(J.hdx - 1 * s, J.hdy + 5 * s, J.hdx - 1 * s, J.hdy + 8 * s, 1.2 * s).put('#d9cdb0'); g.ell(J.hdx - 1 * s, J.hdy + 9.5 * s, 6 * s, 3.2 * s, function (dx, dy) { return dy < -0.5; }).put('#c9603a'); g.dot(J.hdx - 3 * s, J.hdy + 10.5 * s, '#ffe2a0', 1, 1); g.dot(J.hdx + 1.5 * s, J.hdy + 10 * s, '#ffe2a0', 1, 1); g.ell(J.cx - 5 * s, J.cy + 3.5 * s, 3.4 * s, 2 * s, function (dx, dy) { return dy < -0.5; }).put('#c9603a'); g.ell(J.hx - 4 * s, J.hy + 6 * s, 2.6 * s, 1.6 * s, function (dx, dy) { return dy < -0.5; }).put('#e8a04a'); g.glow(J.hdx + 5 * s, J.hdy + (14 + a * 2) * s, '#ffc36b', 1.3 * s); g.glow(J.hdx - 8 * s, J.hdy + (11 - a * 2) * s, '#ffc36b', 1 * s); g.dot(J.hdx + 3 * s, J.hdy, '#ffc36b'); } }, st({ lean: 0.2, a0: 0.8, a1: 0.6, c0: 0.3, c1: 0.7, wa: 0.1 }), { attack: 'slash' }));
  mdef('thornbeast', 112, mob('b', { s: 1.35, len: 24, h: 15, rb: 7, rc: 8, body: '#4a3a2c', belly: '#6a5238', head: 'wolf', headC: '#5a4632', headR: 5.2, snout: 1.2, neck: 6, neckR: 5, eye: '#ffc36b', eyeR: 1.4, spikes: '#8fa34a', spikeN: 7, spikeL: 7, tail: 15, tailR: 2.2, tailUp: 0.6, tailC: '#5f8f4a', tailTip: '#ffc36b', legW: 2.6, maw: '#ffc36b' }));
  // 9구역 용의 둥지
  mdef('drake', 112, mob('b', { s: 1.3, len: 22, h: 15, rb: 6, rc: 7.5, rise: 2, body: '#3f5a8a', belly: '#b9a878', head: 'dragon', headR: 4.8, snout: 1.4, neck: 10, neckR: 3.8, neckA: 0.95, eye: '#ffe08a', wings: 'bat', wingC: '#2c4270', wingS: 1.25, spikes: '#8fb8ff', spikeN: 5, spikeL: 3.5, tail: 20, tailR: 3, tailUp: 0.15, legW: 2.6, horn: '#d9d2c0' }));
  mdef('dragonkin', 96, mob('h', { s: 1.15, build: 1.12, skin: '#3f5a8a', body: 'armor', metal: '#8a7a4a', cloth: '#3f5a8a', legs: '#2c4270', trim: '#8fb8ff', head: 'beast', fin: '#8fb8ff', eye: '#ffe08a', sleeve: '#3f5a8a', glove: '#2c4270', boot: '#2c4270', pauldron: '#b9a878', tail: 1, tailC: '#3f5a8a', weapon: { k: 'halberd', len: 36, back: 0.42, w: 1.15, c: '#4a3a2c', m: '#cfe0ff' } }, st({ wa: 1.2, a0: 0.7, a1: 1.1 }), { attack: 'sweep' }));
  // 사역령 (소환계): 초록빛 영혼
  def('summons', 'soldier', 96, 48, 86, 0, { idle: 4, attack: 9 }, mob('h', { s: 1.1, build: 1.1, body: 'armor', metal: '#3fa37a', cloth: '#2c6a55', legs: '#2c6a55', skin: '#8fe8c0', trim: '#b8ffe0', head: 'helm', helm: '#3fa37a', eye: '#eafff4', sleeve: '#3fa37a', glove: '#2c6a55', boot: '#1f4a3c', weapon: { k: 'sword', len: 20, w: 1.2, c: '#1f4a3c', m: '#b8ffe0', guard: '#58e0a0', glow: '#58e0a0' }, off: { k: 'shield', m: '#2c6a55', c2: '#58e0a0', r: 6 }, offFront: 1 }, st({ wa: 0.9, c0: 0.5, c1: 0.9 }), { attack: 'slash' }, { ghost: 0.92 }));
  def('summons', 'lord', 176, 88, 164, 0, { idle: 4, attack: 6 }, mob('h', { s: 2.0, build: 1.2, body: 'armor', metal: '#3fa37a', cloth: '#2c6a55', legs: '#1f4a3c', skin: '#8fe8c0', trim: '#b8ffe0', head: 'helm', helm: '#3fa37a', eye: '#eafff4', crown: '#b8ffe0', gem: '#eafff4', sleeve: '#3fa37a', glove: '#2c6a55', boot: '#1f4a3c', pauldron: '#58e0a0', pauldronS: 1.2, cape: '#1f4a3c', weapon: { k: 'gsword', len: 30, w: 1.1, c: '#1f4a3c', m: '#b8ffe0', guard: '#58e0a0', glow: '#58e0a0' } }, st({ wa: 1.15 }), { attack: 'chop' }, { ghost: 0.92 }));

  // ---------- 관리자 (열 층마다 하나) ----------
  var FIT = {};   // 관리자는 전투 화면의 높이(점 122개)에 맞춰 그린다. 그린 뒤 줄이면 점의 크기가 달라지므로, 처음부터 맞는 크기로 그린다
  function bdef(name, o, stn, mv, anims, kind, fxo) { var k, o2 = {}; for (k in o) o2[k] = o[k]; FIT[name] = o2; def('monsters', name, 192, 96, 182, 0, anims || BA, mob(kind || 'h', o2, stn, mv, fxo)); }
  function orbit(n, col, rx, ry, r, yo) { return function (g, J) { var s = J.s, i, a; for (i = 0; i < n; i++) { a = J.t * 2 * PI + i * 2 * PI / n; g.ell(J.cx + cos(a) * rx * s, J.cy + (yo || 0) * s + sin(a) * ry * s, r * s).put(Array.isArray(col) ? col[i % col.length] : col, { flat: 1 }); g.glow(J.cx + cos(a) * rx * s, J.cy + (yo || 0) * s + sin(a) * ry * s, Array.isArray(col) ? col[i % col.length] : col, (r + 1.2) * s); } }; }
  function both(a, b) { return function (g, J, o) { a(g, J, o); b(g, J, o); }; }
  function rune(col) { return function (g, J) { var s = J.s; g.rect(J.cx - 0.5 * s, J.cy - 6 * s, 1.4 * s, 4 * s).rect(J.cx - 2 * s, J.cy - 4.6 * s, 4.4 * s, 1.3 * s).put(col, { flat: 1 }); g.glow(J.cx + 0.2 * s, J.cy - 4 * s, col, 1.8 * s); }; }
  bdef('warden1', { s: 2.3, build: 1.45, armW: 1.5, legW: 1.4, headR: 0.85, body: 'armor', metal: '#7b7f8c', cloth: '#5d6170', legs: '#4a4d5a', trim: C.moss, skin: C.stone, head: 'helm', helm: '#8a8e9c', eye: '#7dffb0', horns: '#5d6170', sleeve: '#6a6e7c', glove: '#5d6170', boot: '#3d3f4c', pauldron: '#8a8e9c', pauldronS: 1.5, weapon: { k: 'mace', len: 24, back: 0.3, w: 1.7, c: '#4a3a2c', m: '#8a8e9c', glow: '#7dffb0' }, off: { k: 'shield', m: '#6a6e7c', c2: '#3d6a52', r: 12, glow: '#7dffb0' }, offFront: 1, glowC: '#7dffb0', chest: rune('#7dffb0'),
    extra: function (g, J) { var s = J.s; g.ell(J.sx - 2 * s, J.sy + 4 * s, 3 * s, 1.6 * s).put(C.moss, { flat: 1 }); g.ell(J.hx + 3 * s, J.hy - 6 * s, 2 * s, 1.2 * s).put(C.moss, { flat: 1 }); g.line(J.cx - 5 * s, J.cy - 9 * s, J.cx - 2 * s, J.cy - 13 * s, INK); g.line(J.cx - 2 * s, J.cy - 13 * s, J.cx - 3 * s, J.cy - 16 * s, INK); } }, st({ wa: 1.25, c0: 0.75, c1: 0.9, f0: 0.35, b0: -0.4 }), { attack: 'smash', attack2: 'guard' });
  bdef('warden2', { s: 2.3, float: 1, trail: 4, cloth: '#1f4a66', head: 'hood', hood: '#2c6a8a', face: '#06121e', eye: '#5fd0ff', eyes2: 1, sleeve: '#1f4a66', glove: '#8fd0d8', arm: 1.15, belt: '#5fd0ff', cape: '#12324a', weapon: { k: 'staff', len: 40, back: 0.45, w: 1.4, c: '#3c5a52', m: '#8fd0d8', glow: '#5fd0ff' }, glowC: '#5fd0ff',
    chest: function (g, J) { var s = J.s; g.poly([J.cx - 1.5 * s, J.cy + 1 * s, J.cx + 2.5 * s, J.cy + 1 * s, J.hx + 3 * s, J.hy - 12 * s, J.hx - 0.5 * s, J.hy - 12 * s]).put('#8fd0d8'); g.glow(J.hx + 1.2 * s, J.hy - 6 * s, '#5fd0ff', 1.3 * s); g.glow(J.cx + 0.6 * s, J.cy - 5 * s, '#5fd0ff', 1.3 * s); }, extra: orbit(3, '#5fd0ff', 15, 5, 2.2, 6) }, st({ wa: 1.45, a0: 0.8, a1: 1.1, lean: 0.03 }), { attack: 'cast', attack2: 'raise' });
  bdef('warden3', { s: 2.35, build: 1.4, armW: 1.5, legW: 1.3, skin: '#6a4040', cloth: '#5a3434', legs: '#2a1a1e', head: 'hood', hood: '#2a1a1e', face: '#120a0c', eye: '#ff8a4a', eyes2: 1, sleeve: '#6a4040', glove: '#2a1a1e', boot: '#1e1216', belt: '#8a1a1e', cape: '#7a1a1a', capeL: 0.9, weapon: { k: 'axe', len: 38, back: 0.36, w: 1.5, two: 1, c: '#2a1a1e', m: '#b9a8a8', glow: '#ff8a4a' }, glowC: '#ff8a4a',
    chest: both(crack('#ff8a4a', 4), function (g, J) { var s = J.s; g.cap(J.sx - 3 * s, J.sy + 1 * s, J.hx + 4 * s, J.hy + 4 * s, 0.9 * s).put('#3a3a44', { flat: 1 }); g.poly([J.hx - 4 * s, J.hy + 2 * s, J.hx + 4.5 * s, J.hy + 2 * s, J.hx + 3 * s, J.hy - 9 * s, J.hx - 1 * s, J.hy - 7 * s, J.hx - 3 * s, J.hy - 10 * s]).put('#2a1a1e'); }) }, st({ wa: 1.15, a0: 0.7, a1: 1.0, f0: 0.35, b0: -0.4 }), { attack: 'chop', attack2: 'raise' });
  bdef('warden4', { s: 2.35, build: 1.2, body: 'armor', metal: '#8fb8d8', cloth: '#3f5a8a', legs: '#2c4270', trim: '#e9f6ff', head: 'orb', helm: '#5d7fa6', eye: '#ffffff', horns: '#bfeaff', hornS: 1.25, sleeve: '#8fb8d8', glove: '#5d7fa6', boot: '#2c4270', pauldron: '#bfeaff', pauldronS: 1.45, cape: '#2c4270', tabard: '#3f5a8a', weapon: { k: 'spear', len: 44, back: 0.42, w: 1.5, c: '#5d7fa6', m: '#e9f6ff', glow: '#cfefff' }, glowC: '#cfefff',
    extra: function (g, J) { var s = J.s; g.poly([J.sx - 3 * s, J.sy + 3 * s, J.sx - 5 * s, J.sy + 11 * s, J.sx - 0.5 * s, J.sy + 4.5 * s]).poly([J.sx + 0 * s, J.sy + 4 * s, J.sx + 1 * s, J.sy + 9 * s, J.sx + 3 * s, J.sy + 3.5 * s]).put('#e9f6ff'); g.glow(J.cx + 0.5 * s, J.cy - 4 * s, '#cfefff', 1.6 * s); } }, st({ wa: 1.35, a0: 0.75, a1: 1.1 }), { attack: 'thrust', attack2: 'channel' });
  bdef('warden5', { s: 2.3, float: 1, trail: 5, cloth: '#2a1e4a', head: 'hood', hood: '#3a2a5c', face: '#0a0616', eye: '#b78cff', eyes2: 1, sleeve: '#2a1e4a', glove: '#d9c8ff', arm: 1.2, belt: '#b78cff', cape: '#1a1232', weapon: { k: 'tome', c: '#5a2a7a', glow: '#b78cff' }, off: { k: 'scythe', len: 40, back: 0.5, w: 1.3, c: '#3a2a5c', m: '#d9c8ff', glow: '#ff7ad0', rot: 0.9 }, glowC: '#b78cff',
    extra: function (g, J) { var s = J.s, i, a, x, y; for (i = 0; i < 4; i++) { a = J.t * 2 * PI + i * 1.57; x = J.cx + cos(a) * 19 * s - 2 * s; y = J.cy + 8 * s + sin(a) * 6 * s + (i % 2) * 6 * s; g.ell(x, y, 2.6 * s, 1.7 * s).put('#1a1232'); g.glow(x, y, i % 2 ? '#ff7ad0' : '#b78cff', 1.5 * s); } g.line(J.cx + 1 * s, J.cy - 1 * s, J.hx + 2 * s, J.hy - 11 * s, rgb('#b78cff')); } }, st({ wa: 0, a0: 0.9, a1: 1.3, c0: -0.2, c1: 0.6, lean: 0.04 }), { attack: 'cast', attack2: 'channel' });
  bdef('warden6', { s: 2.35, build: 1.25, body: 'armor', metal: '#e8b04a', cloth: '#2c3a66', legs: '#2c3a66', trim: '#fff1c8', head: 'helm', helm: '#e8b04a', eye: '#ffffff', crest: '#fff1c8', halo: '#ffe08a', sleeve: '#e8b04a', glove: '#c99a3a', boot: '#8a6a2a', pauldron: '#ffd98a', pauldronS: 1.45, wings: 'feather', wingC: '#e6d6b8', wingS: 1.0, tabard: '#2c3a66', weapon: { k: 'halberd', len: 44, back: 0.42, w: 1.5, c: '#8a6a2a', m: '#fff1c8', glow: '#ffe08a' }, glowC: '#ffe08a', chest: rune('#fff1c8') }, st({ wa: 1.38, a0: 0.75, a1: 1.1 }), { attack: 'chop', attack2: 'raise' });
  bdef('warden7', { s: 2.35, build: 1.3, body: 'armor', metal: '#6a3034', cloth: '#3a1a1e', legs: '#2a1418', trim: '#c9a04a', skin: '#d9d0b8', head: 'skull', skull: '#d9d0b8', eye: '#ff7a5a', horns: '#3a1a1e', hornS: 1.1, sleeve: '#6a3034', glove: '#3a1a1e', boot: '#2a1418', pauldron: '#8a4044', pauldronS: 1.5, cape: '#8a1a1e', capeL: 1.1, tabard: '#3a1a1e', weapon: { k: 'gsword', len: 36, w: 1.35, c: '#2a1418', m: '#b9a8a8', guard: '#c9a04a', glow: '#ff7a5a' }, glowC: '#ff7a5a',
    chest: function (g, J) { var s = J.s, i; for (i = 0; i < 3; i++) g.line(J.cx - 3 * s, J.cy - (3 + i * 2.4) * s, J.cx + 4 * s, J.cy - (3.6 + i * 2.4) * s, rgb('#c9a04a')); } }, st({ wa: 1.2, f0: 0.35, b0: -0.4 }), { attack: 'chop', attack2: 'roar' });
  bdef('warden8', { s: 2.3, float: 1, trail: 0, skin: '#c9b98a', cloth: '#4a5a2e', head: 'long', hair: '#5f8f4a', crown: '#8a6a3a', gem: '#ffc36b', sleeve: '#6a5238', glove: '#4a3a2c', arm: 1.2, belt: '#ffc36b', weapon: { k: 'staff', len: 38, back: 0.45, w: 1.4, c: '#4a3a2c', m: '#8fa34a', glow: '#ffc36b' }, glowC: '#ffc36b',
    back: function (g, J) { var s = J.s, i, a, sw; for (i = 0; i < 6; i++) { a = -1.25 + i * 0.5; sw = sin(J.t * 2 * PI + i) * 1.5 * s; g.cap(J.hx, J.hy - 4 * s, J.hx + sin(a) * 12 * s, J.hy - 14 * s, 3.4 * s, 2.6 * s).cap(J.hx + sin(a) * 12 * s, J.hy - 14 * s, J.hx + sin(a) * 26 * s + sw, 1.5 * s, 2.6 * s, 1.2 * s); } g.put('#4a3a2c', { dark: 1 }); for (i = 0; i < 3; i++) { a = -0.9 + i * 0.9; sw = sin(J.t * 2 * PI + i * 2) * 3 * s; g.cap(J.hx + a * 9 * s, J.hy - 10 * s, J.hx + a * 20 * s + sw, J.hy + 12 * s, 1.8 * s, 1 * s).cap(J.hx + a * 20 * s + sw, J.hy + 12 * s, J.hx + a * 24 * s - sw, J.hy + 24 * s, 1 * s, 0.5 * s); } g.put('#5f8f4a', { dark: 1 }); },
    extra: function (g, J) { var s = J.s, i; for (i = 0; i < 5; i++) g.glow(J.hx + (i - 2) * 8 * s, J.hy - (10 + (i % 2) * 5) * s, '#ffc36b', 1.2 * s); g.ell(J.hx, J.hy - 3 * s, 7 * s, 3 * s).put('#5f8f4a'); } }, st({ wa: 1.4, a0: 0.8, a1: 1.1, lean: 0.02 }), { attack: 'cast', attack2: 'raise' });
  bdef('warden9', { s: 2.3, len: 26, h: 19, rb: 8, rc: 10, rise: 4, body: '#3f5a8a', belly: '#c9c2a0', head: 'dragon', headR: 6, snout: 1.5, neck: 15, neckR: 5, neckA: 1.05, eye: '#cfe0ff', eyeR: 1.6, wings: 'bat', wingC: '#2c4270', wingS: 1.5, spikes: '#8fb8ff', spikeN: 7, spikeL: 5, tail: 26, tailR: 4, tailUp: 0.2, tailTip: '#cfe0ff', legW: 3.6, horn: '#e9f6ff', maw: '#cfe0ff', glowC: '#8fb8ff' }, null, null, null, 'b');
  // 탑의 주인 (100층): 별빛 갑주의 군주. 여섯 갈래 빛의 날개, 머리 위의 별, 금실을 두른 긴 망토, 빛의 대검, 둘레를 도는 별자리
  var LORD = { s: 2.45, build: 1.2, armW: 1.2, body: 'armor', metal: '#4a3c96', cloth: '#2a1e5a', legs: '#221848', trim: '#ffd98a', skin: C.pale, head: 'helm', helm: '#3a2e7a', eye: '#fff1c4', crown: '#ffd98a', gem: '#ff7ad0', sleeve: '#4a3c96', glove: '#2a1e5a', boot: '#1e1638', bracer: '#ffd98a', knee: '#ffd98a', pauldron: '#ffd98a', pauldronS: 1.34, cape: '#5a3cd8', capeL: 1.28, capeTrim: '#ffd98a', tabard: '#efe6ff', horns: '#ffd98a', hornS: 1.15,
    weapon: { k: 'gsword', len: 40, w: 1.5, c: '#1e1638', m: '#cfc4ff', guard: '#ffd98a', glow: '#ffffff', aura: 2 }, glowC: '#d9c8ff',
    back: chain(lwings('#8a6cff', '#e6dcff', 6, 0.74), shards('#ffd98a', 4, 21)),
    chest: chain(rune('#ffd98a'), veins('#d9c8ff')),
    extra: chain(spikes('#ffd98a'), starCrown('#ffffff', 6), orbit(5, ['#ffe08a', '#d9c8ff', '#ff7ad0'], 24, 7.5, 1.5, 13)) };
  bdef('warden10', LORD, st({ wa: 1.25, f0: 0.3, b0: -0.35 }), { attack: 'chop', attack2: 'raise' });
  var LORD2 = {}; Object.keys(LORD).forEach(function (k) { LORD2[k] = LORD[k]; }); LORD2.s = 2.85; LORD2.float = 1; LORD2.trail = 5; LORD2.back = chain(lwings('#8a6cff', '#ffffff', 8, 0.84), shards('#ffd98a', 6, 24));
  bdef('warden10final', LORD2, st({ wa: 1.3, lean: 0.02 }), { attack: 'chop', attack2: 'channel' }, { idle: 4, attack: 9, attack2: 9, hurt: 5 });
  // 종말의 화룡 (95층): 흑요석 비늘과 용암이 흐르는 가슴. 긴 목을 세우고, 두 날개를 펼친 채 숨을 모은다
  function dwing(g, x, y, A, sc, dark, mem, mem2, bone, flap) {
    var ex = x + cos(A) * 24 * sc, ey = y + sin(A) * 24 * sc, wa = A - 1.05 + flap * 0.25, wx = ex + cos(wa) * 22 * sc, wy = ey + sin(wa) * 22 * sc, fa = [2.3, 2.85, 3.4, 3.95], fl = [50, 46, 40, 30], T = [], i, a, P = [wx, wy], P2 = [wx, wy], mx, my;
    for (i = 0; i < 4; i++) { a = fa[i] + flap * (0.5 - i * 0.12); T.push([wx + cos(a) * fl[i] * sc, wy + sin(a) * fl[i] * sc]); }
    for (i = 0; i < 4; i++) {
      P.push(T[i][0], T[i][1]); P2.push(wx + (T[i][0] - wx) * 0.72, wy + (T[i][1] - wy) * 0.72);
      if (i < 3) { mx = (T[i][0] + T[i + 1][0]) / 2; my = (T[i][1] + T[i + 1][1]) / 2; P.push(mx + (wx - mx) * 0.3, my + (wy - my) * 0.3); P2.push(wx + (mx - wx) * 0.5, wy + (my - wy) * 0.5); }
    }
    P.push(x - 12 * sc, y - 12 * sc, x - 2 * sc, y - 2 * sc, ex, ey); P2.push(x - 6 * sc, y - 5 * sc, ex, ey);
    g.poly(P).put(mem, { dark: dark, R: 2.2 }); g.poly(P2).put(mem2, { dark: dark, vol: 0, R: 2, noSh: 1 });
    for (i = 0; i < 4; i++) g.cap(wx, wy, T[i][0], T[i][1], 1.5 * sc, 0.5 * sc); g.cap(x, y, ex, ey, 3.4 * sc, 2.6 * sc).cap(ex, ey, wx, wy, 2.6 * sc, 1.8 * sc); g.put(bone, { dark: dark });
    g.cap(wx, wy, wx + cos(wa + 0.5) * 7 * sc, wy + sin(wa + 0.5) * 7 * sc, 1.3 * sc, 0.3 * sc).put('#e8dcc0', { dark: dark });   // 날개 끝의 발톱
    if (!dark) for (i = 0; i < 4; i += 1) g.glow(T[i][0], T[i][1], '#ff8a3a', 1.0 * sc);
  }
  def('monsters', 'apex95', 192, 96, 182, 0, BA, function (g, anim, u, t) {
    var br = anim === 'idle' || anim === 'appear' ? sin(t * 2 * PI) : 0, lunge = anim === 'attack' ? sin(min(1, u * 1.5) * PI) : 0, rear = anim === 'attack2' ? ease(min(1, u * 1.5)) : 0, rec = anim === 'hurt' ? sin(u * PI) : 0,
      jo = anim === 'attack' ? lunge : anim === 'attack2' ? 0.25 + rear * 0.75 : anim === 'hurt' ? 0.55 : 0.1 + 0.05 * br, flap = br * 0.12 + rear * 0.55 - lunge * 0.3 + rec * 0.25,
      B = '#6e1c22', BD = '#42101a', BEL = '#f29a48', HORN = '#1a0e14', BONE = '#2c1016', MEM = '#7a1a1c', MEM2 = '#c44a1e', i, a, k,
      bx = -4 - rec * 5 + lunge * 6 - rear * 3, by = 46 + br * 0.8 + rear * 7, hpx = bx - 32 + rear * 3, hpy = by - 13 - rear * 5;
    function bez(p0, p1, p2, n) { var out = [], q; for (i = 0; i <= n; i++) { q = i / n; out.push([(1 - q) * (1 - q) * p0[0] + 2 * q * (1 - q) * p1[0] + q * q * p2[0], (1 - q) * (1 - q) * p0[1] + 2 * q * (1 - q) * p1[1] + q * q * p2[1]]); } return out; }
    function leg(x, y, kx, ky, fx, fy, r, dark) {
      g.cap(x, y, kx, ky, r, r * 0.7).cap(kx, ky, fx, fy, r * 0.62, r * 0.42).cap(fx, fy, fx + r * 1.25, fy - r * 0.12, r * 0.5, r * 0.4).put(B, { dark: dark });
      for (k = 0; k < 3; k++) g.cap(fx + r * (0.5 + k * 0.42), fy - r * 0.1, fx + r * (1.0 + k * 0.45), fy - r * 0.42, r * 0.17, r * 0.05); g.put('#e8dcc0', { dark: dark });
    }
    dwing(g, bx - 16, by + 12, 2.0 + flap * 0.4, 0.92, 1, MEM, MEM2, BONE, flap);   // 뒤 날개
    // 꼬리: 엉덩이에서 뒤로 휘어 올라가고, 끝에 불이 붙었다
    var tl = bez([hpx - 4, hpy], [hpx - 34, hpy - 26 + br * 2], [hpx - 44 - rec * 3, hpy + 14 + br * 3 + rear * 6], 9), tr;
    for (i = 0; i < 9; i++) { tr = 9.5 - i * 0.95; g.cap(tl[i][0], tl[i][1], tl[i + 1][0], tl[i + 1][1], tr, tr - 0.95); } g.put(B, { dark: 1 });
    for (i = 1; i < 9; i += 1) g.poly([tl[i][0] - 2.2, tl[i][1] + (9 - i) * 0.7, tl[i][0] + 2.2, tl[i][1] + (9 - i) * 0.75, tl[i][0] - 2.8, tl[i][1] + (9 - i) * 0.8 + 4.4]); g.put(HORN);
    g.poly([tl[9][0] - 2.5, tl[9][1] - 2, tl[9][0] + 2.5, tl[9][1] - 1, tl[9][0] + 3.5, tl[9][1] + 5, tl[9][0] + 0.5, tl[9][1] + 11 + br * 1.5, tl[9][0] - 1.5, tl[9][1] + 6, tl[9][0] - 4.5, tl[9][1] + 8]).put(C.fire, { flat: 1 }); g.glow(tl[9][0], tl[9][1] + 3, C.ember, 3.2);
    leg(hpx - 5, hpy - 3, hpx + 3, hpy - 22, hpx - 8, 3.2, 8.2, 1); leg(bx - 2, by - 9, bx + 2, by - 27, bx + 6 + lunge * 3, 3.2 + lunge * 3, 6.2, 1);   // 뒤쪽 다리
    g.cap(hpx, hpy, bx, by, 13.5, 16.5).put(B);   // 몸통
    // 배의 비늘판: 용암빛이 스민다
    for (i = 0; i < 6; i++) { a = i / 5; g.cap(L(hpx + 2, bx + 6, a) - 2.5, L(hpy - 9.5, by - 11.5, a), L(hpx + 2, bx + 6, a) + 3, L(hpy - 9.5, by - 11.5, a) - 0.6, 3.1); } g.put(BEL, { vol: 0, R: 1.6 });
    for (i = 0; i < 5; i++) { a = (i + 0.5) / 5; g.line(L(hpx + 2, bx + 6, a) + 1.4, L(hpy - 7.6, by - 9.6, a), L(hpx + 2, bx + 6, a) + 0.4, L(hpy - 12.5, by - 14.5, a), rgb('#ffe9a8')); }
    for (i = 0; i < 5; i++) { a = i * 1.9 + 0.5; k = L(hpx + 4, bx + 4, i / 4); g.line(k, by - 2 + sin(a) * 4, k + 3.2, by + 2 + cos(a) * 3, rgb('#ff8a3a')); g.glow(k + 1.6, by + sin(a) * 3, '#ff6a2a', 1.3); }
    // 등의 가시
    for (i = 0; i < 7; i++) { a = i / 6; k = L(hpx - 6, bx + 4, a); var sy = L(hpy + 12, by + 15.5, a), sl = 6 + 3.5 * sin(i * 1.7 + 1); g.poly([k - 2.6, sy - 1, k + 2.6, sy - 0.6, k - 3.2, sy + sl]); } g.put(HORN);
    leg(hpx + 2, hpy - 4, hpx + 12, hpy - 22, hpx + 1, 3.2, 9, 0);   // 앞쪽 뒷다리
    // 목: 가슴에서 위로 휘어 머리까지
    var hx = bx + 44 + lunge * 17 - rec * 9 - rear * 12, hy = by + 36 - lunge * 20 + rear * 13 + br * 1.4 - rec * 3, nk = bez([bx + 9, by + 8], [bx + 12 + rear * 4, by + 48 + rear * 6 - lunge * 14], [hx - 7, hy - 1], 8), nr;
    for (i = 0; i < 8; i++) { nr = 10.5 - i * 0.62; g.cap(nk[i][0], nk[i][1], nk[i + 1][0], nk[i + 1][1], nr, nr - 0.62); } g.put(B);
    for (i = 1; i < 8; i++) { nr = 10.5 - i * 0.62; g.cap(nk[i][0] + nr * 0.55, nk[i][1] - nr * 0.25, nk[i][0] + nr * 0.72, nk[i][1] - nr * 0.62, nr * 0.34); } g.put(BEL, { vol: 0, R: 1.3 });
    for (i = 1; i < 8; i++) { nr = 10.5 - i * 0.62; g.poly([nk[i][0] - nr * 0.75, nk[i][1] + nr * 0.3, nk[i][0] - nr * 0.45, nk[i][1] + nr * 0.8, nk[i][0] - nr * 1.5, nk[i][1] + nr * 1.25]); } g.put(HORN);
    leg(bx + 5, by - 9, bx + 13, by - 26, bx + 15 + lunge * 9, 3.2 + lunge * 12, 6.8, 0);   // 앞다리
    dwing(g, bx - 9, by + 14, 1.86 + flap * 0.4, 1.0, 0, MEM, MEM2, BONE, flap);   // 앞 날개
    // 머리: 뒤로 뻗은 두 쌍의 뿔, 볏, 벌어지는 턱과 그 안의 불
    var R = 7.4, ja = -jo * 0.62;
    g.cap(hx - R * 0.5, hy + R * 0.5, hx - R * 2.9, hy + R * 1.5, 1.9, 0.5).cap(hx - R * 0.2, hy + R * 0.75, hx - R * 2.2, hy + R * 2.6, 2.1, 0.5).put(HORN, { dark: 1 });
    if (jo > 0.2) { g.poly([hx + R * 0.3, hy - R * 0.2, hx + R * 2.3, hy - R * 0.1, hx + R * 0.6 + cos(ja) * R * 1.9, hy - R * 0.55 + sin(ja) * R * 1.9, hx + R * 0.1, hy - R * 0.7]).put(jo > 0.5 ? '#ffe08a' : C.fire, { flat: 1 }); g.glow(hx + R * 1.3, hy - R * 0.4 - jo * 2.5, C.fire, 2.4 + jo * 3.2); }
    g.poly([hx - R * 0.2, hy - R * 0.3, hx + R * 0.5 + cos(ja) * R * 2.3, hy - R * 0.5 + sin(ja) * R * 2.3, hx + R * 0.3 + cos(ja) * R * 2.1, hy - R * 1.0 + sin(ja) * R * 2.1, hx - R * 0.5, hy - R * 1.05]).put(BD);   // 아래턱
    g.ell(hx, hy, R, R * 0.9).poly([hx + R * 0.2, hy + R * 0.7, hx + R * 1.5, hy + R * 0.55, hx + R * 2.75, hy + R * 0.05, hx + R * 2.7, hy - R * 0.32, hx + R * 0.2, hy - R * 0.42]).put(B);
    for (i = 0; i < 4; i++) g.poly([hx + R * (0.9 + i * 0.45), hy - R * 0.36, hx + R * (1.2 + i * 0.45), hy - R * 0.36, hx + R * (1.05 + i * 0.45), hy - R * 0.36 - 1.9]); g.put('#f0e6cc', { noSh: 1 });
    if (jo > 0.3) { for (i = 0; i < 3; i++) g.poly([hx + R * 0.7 + cos(ja) * R * (0.6 + i * 0.5), hy - R * 0.55 + sin(ja) * R * (0.6 + i * 0.5), hx + R * 0.7 + cos(ja) * R * (0.9 + i * 0.5), hy - R * 0.55 + sin(ja) * R * (0.9 + i * 0.5), hx + R * 0.7 + cos(ja) * R * (0.75 + i * 0.5), hy - R * 0.55 + sin(ja) * R * (0.75 + i * 0.5) + 1.8]); g.put('#f0e6cc', { noSh: 1 }); }
    g.cap(hx - R * 0.3, hy + R * 0.7, hx - R * 3.3, hy + R * 1.0, 2.2, 0.5).cap(hx + R * 0.1, hy + R * 0.85, hx - R * 2.5, hy + R * 2.2, 2.4, 0.5).put(HORN);
    g.poly([hx + R * 0.5, hy + R * 0.72, hx + R * 1.3, hy + R * 0.6, hx + R * 0.6, hy + R * 1.5]).poly([hx + R * 1.5, hy + R * 0.52, hx + R * 2.1, hy + R * 0.32, hx + R * 1.7, hy + R * 1.05]).put(HORN);   // 콧등의 볏
    g.poly([hx - R * 0.6, hy - R * 0.5, hx - R * 0.1, hy - R * 0.75, hx - R * 1.4, hy - R * 1.5]).put(HORN, { dark: 1 });
    g.poly([hx + R * 0.15, hy + R * 0.42, hx + R * 0.95, hy + R * 0.3, hx + R * 0.3, hy + R * 0.02]).put('#ffe08a', { flat: 1 }); g.glow(hx + R * 0.5, hy + R * 0.24, '#ffd24a', 1.9); g.dot(hx + R * 0.52, hy + R * 0.26, INK, 0.5, 1);
    g.glow(hx + R * 2.5, hy + R * 0.1, '#ff8a3a', 1.1);
    return anim === 'hurt' && u < 0.35 ? { flash: 0.65, rim: rgb(C.fire) } : anim === 'appear' ? { rise: 0.22 + 0.78 * u, riseC: rgb(C.fire), rim: rgb(C.fire) } : { rim: rgb(C.fire) };
  });
  // 관리자급 (91~98층)
  bdef('apex91', { s: 2.45, build: 1.3, body: 'armor', metal: '#3a3058', cloth: '#221c38', legs: '#1c1730', trim: '#b78cff', head: 'helm', helm: '#3a3058', eye: '#ff5fb0', crown: '#b78cff', gem: '#ff5fb0', sleeve: '#3a3058', glove: '#221c38', boot: '#1c1730', pauldron: '#54467e', pauldronS: 1.5, cape: '#5a1040', capeL: 1.1, tabard: '#221c38', weapon: { k: 'gsword', len: 40, w: 1.45, c: '#15111f', m: '#54467e', guard: '#b78cff', glow: '#ff5fb0' }, glowC: '#ff5fb0', chest: rune('#ff5fb0') }, st({ wa: 1.2, f0: 0.35, b0: -0.4 }), { attack: 'chop', attack2: 'guard' });
  bdef('apex92', { s: 2.35, float: 1, trail: 4, cloth: '#1f3a6a', head: 'hat', hat: '#2c4a8a', hair: '#d9d2c0', skin: C.pale, trim: '#ffe08a', sleeve: '#1f3a6a', glove: C.pale, belt: '#ffe08a', cape: '#6a2a8a', weapon: { k: 'staff', len: 42, back: 0.45, w: 1.4, c: '#4a3a2c', m: '#ffe08a', glow: '#ff7ad0' }, off: { k: 'orb', glow: '#5fd0ff' }, offFront: 1, glowC: '#ff7ad0', extra: orbit(3, ['#ff7a2a', '#5fd0ff', '#58e0a0'], 20, 6, 2.2, 10),
    chest: function (g, J) { var s = J.s; g.poly([J.cx - 2 * s, J.cy + 1 * s, J.cx + 3 * s, J.cy + 1 * s, J.hx + 2.5 * s, J.hy - 13 * s, J.hx - 0.5 * s, J.hy - 13 * s]).put('#ffe08a'); } }, st({ wa: 1.45, a0: 0.8, a1: 1.1, c0: 0.6, c1: 1.2, lean: 0.03 }), { attack: 'cast', attack2: 'channel' });
  bdef('apex94', { s: 2.6, build: 1.7, armW: 1.9, legW: 1.6, arm: 1.15, leg: 0.9, headR: 0.72, skin: '#9a8a78', cloth: '#9a8a78', legs: '#4a3a2c', head: 'hair', hair: '#3a2c34', eye: '#ff7a5a', sleeve: '#9a8a78', glove: '#7a6a5a', boot: '#3a2c24', belt: '#8a1a1e', glowC: '#ff7a5a',
    chest: function (g, J) { var s = J.s; g.line(J.cx - 5 * s, J.cy - 2 * s, J.cx + 1 * s, J.cy - 9 * s, rgb('#6a4a44')); g.line(J.cx + 2 * s, J.cy - 3 * s, J.cx + 5 * s, J.cy - 8 * s, rgb('#6a4a44')); g.glow(J.cx - 1 * s, J.cy - 5 * s, '#ff7a5a', 2.4 * s); g.cap(J.sx - 4 * s, J.sy + 2 * s, J.hx + 5 * s, J.hy + 5 * s, 1.1 * s).put('#3a3a44', { flat: 1 }); g.poly([J.hx - 6 * s, J.hy + 3 * s, J.hx + 6.5 * s, J.hy + 3 * s, J.hx + 5 * s, J.hy - 8 * s, J.hx, J.hy - 5 * s, J.hx - 5 * s, J.hy - 9 * s]).put('#4a3a2c'); } }, st({ lean: 0.14, a0: 0.4, a1: 0.6, c0: 0.1, c1: 0.5, f0: 0.35, b0: -0.4 }), { attack: 'smash', attack2: 'roar' });
  bdef('apex97', { s: 2.45, build: 1.35, armW: 1.4, skin: '#8a3a5a', cloth: '#5a1e40', legs: '#2a0e24', head: 'helm', helm: '#8a3a5a', eye: '#ff3a4a', horns: '#1e0e1a', hornS: 1.5, sleeve: '#8a3a5a', glove: '#5a1e40', boot: '#1e0e1a', belt: '#ffb648', wings: 'bat', wingC: '#3a1230', wingS: 1.25, tail: 1, tailC: '#5a1e40', weapon: { k: 'claw', m: '#f0d0c0' }, off: { k: 'claw', m: '#f0d0c0' }, glowC: '#ff3a4a',
    extra: function (g, J) { var s = J.s, R = J.HR; g.rect(J.hdx - R * 1.1, J.hdy - R * 0.2, R * 0.9, max(1.5, R * 0.3)).put(C.coal, { flat: 1 }); g.glow(J.hdx - R * 0.7, J.hdy - R * 0.05, '#5fd0ff', 1.2 * s); g.line(J.hdx, J.hdy + R, J.hdx, J.hdy - R, INK); }, chest: crack('#ff3a4a', 4) }, st({ lean: 0.1, a0: 0.9, a1: 0.7, c0: 0.5, c1: 0.8, wa: 0.2, f0: 0.35, b0: -0.4 }), { attack: 'slash', attack2: 'roar' });
  // 천룡: 구불거리는 긴 몸
  def('monsters', 'apex98', 192, 96, 182, 0, BA, function (g, anim, u, t) {
    var s = 2.3, N = 15, i, a, pts = [], lunge = anim === 'attack' ? sin(min(1, u * 1.6) * PI) : 0, rear = anim === 'attack2' ? min(1, u * 1.6) : 0, rec = anim === 'hurt' ? sin(u * PI) : 0, ph = anim === 'idle' ? t * 2 * PI : 0, col = '#3f8fa6', bel = '#e6dcc4', x, y, r, jo = anim === 'attack' ? lunge : anim === 'attack2' ? rear * 0.8 : anim === 'hurt' ? 0.5 : 0.15;
    for (i = 0; i <= N; i++) { a = i / N; x = L(-34, 14, a) * s + sin(a * 6.2 + 0.4) * 9 * s * (1 - a * 0.3) + lunge * a * a * 14 * s - rec * a * 6 * s; y = (4 + a * 44 + sin(a * 9 + ph) * (3 + a * 3) + rear * a * 10) * s * 0.92 + cos(a * 6.2) * 5 * s; r = (1.6 + sin(min(1, a * 1.5) * PI * 0.62) * 5.2) * s; pts.push([x, y, r]); }
    for (i = 0; i < N; i++) g.cap(pts[i][0], pts[i][1], pts[i + 1][0], pts[i + 1][1], pts[i][2], pts[i + 1][2]); g.put(col);
    for (i = 1; i < N; i++) g.cap(pts[i][0] + 0.6 * s, pts[i][1] - pts[i][2] * 0.5, pts[i + 1][0] + 0.6 * s, pts[i + 1][1] - pts[i + 1][2] * 0.5, pts[i][2] * 0.4, pts[i + 1][2] * 0.4); g.put(bel, { vol: 0 });
    for (i = 2; i < N; i += 1) g.poly([pts[i][0] - 2 * s, pts[i][1] + pts[i][2] * 0.7, pts[i][0] + 1.5 * s, pts[i][1] + pts[i][2] * 0.8, pts[i][0] - 3 * s, pts[i][1] + pts[i][2] + 3.2 * s]); g.put('#ffe08a');
    for (i = 4; i < N; i += 4) { g.cap(pts[i][0], pts[i][1] - pts[i][2] * 0.6, pts[i][0] + 4 * s, pts[i][1] - pts[i][2] - 3 * s, 1.5 * s, 1.1 * s).put(col, { dark: 1 }); g.cap(pts[i][0] + 4 * s, pts[i][1] - pts[i][2] - 3 * s, pts[i][0] + 6.5 * s, pts[i][1] - pts[i][2] - 2.5 * s, 0.9 * s, 0.4 * s).put('#f0e8d0'); }
    var h = pts[N], hp = pose({}, { open: jo, cape: sin(ph) });
    bhead(g, { head: 'dragon', headC: col, horn: '#ffe08a', eye: '#ffffff', eyeR: 1.7, snout: 1.5, maw: '#ffe08a' }, h[0] + 2 * s, h[1] + 1 * s, 6 * s, hp, s);
    g.cap(h[0] + 12 * s, h[1] + 1 * s, h[0] + 20 * s, h[1] + (6 + sin(ph) * 2) * s, 0.6 * s, 0.3 * s).cap(h[0] + 12 * s, h[1], h[0] + 19 * s, h[1] - (5 + sin(ph) * 2) * s, 0.6 * s, 0.3 * s).put('#ffe08a', { flat: 1 });
    g.glow(pts[6][0], pts[6][1], '#ffe08a', 2 * s); g.glow(h[0] + 22 * s + lunge * 4 * s, h[1] - 6 * s, '#ffffff', 2.4 * s);
    return anim === 'hurt' && u < 0.35 ? { flash: 0.65, rim: 0xffe08a } : anim === 'appear' ? { rise: 0.22 + 0.78 * u, riseC: 0xffe08a, rim: 0xffe08a } : { rim: 0xffe08a };
  });
  // 재앙 (전장): 그 구역 관리자의 몸에 핏빛이 내려앉고, 머리 위에 부서진 고리가 돈다
  function calamity(n, tint) {
    var base = DEF['monsters/warden' + n];
    def('monsters', 'calamity' + n, 192, 96, 182, 0, { idle: 4, attack: 9 }, function (g, anim, u, t) {
      var fx = base(g, anim, u, t) || {}, i, a, top = g.top();
      for (i = 0; i < 7; i++) { if (i === 3) continue; a = i / 7 * 2 * PI + t * 2 * PI / 7; g.glow(cos(a) * 26, g.fy / K - top + 10 + sin(a) * 6, tint[2] || '#ff3a4a', 2.6); }
      fx.tint = [rgb(tint[0]), tint[1]]; return fx;
    });
  }
  calamity(1, ['#8a8ea8', 0.5, '#ff5a4a']); calamity(2, ['#0a3a5a', 0.45, '#5fd0ff']); calamity(3, ['#7a0a1a', 0.42, '#ffb648']); calamity(4, ['#d8f0ff', 0.4, '#5fd0ff']); calamity(5, ['#120a22', 0.5, '#ff5fb0']); calamity(6, ['#5a1040', 0.4, '#ff5fb0']); calamity(7, ['#1a1a1a', 0.45, '#ff3a4a']); calamity(8, ['#3a0a1a', 0.42, '#ff3a4a']);
  // 최초의 성좌: 별자리로 이어진 몸
  bdef('firststar', { s: 2.5, float: 1, trail: 6, cloth: '#1f1f5a', skin: '#d9c8ff', head: 'orb', helm: '#2a2a6a', eye: '#ffffff', halo: '#ffffff', crown: '#d9c8ff', gem: '#ffffff', sleeve: '#2a2a6a', glove: '#d9c8ff', belt: 0, wings: 'feather', wingC: '#4a4ac8', wingS: 1.2, cape: '#14143c', weapon: { k: 'spear', len: 44, back: 0.42, w: 1.4, c: '#d9c8ff', m: '#ffffff', glow: '#ffffff' }, glowC: '#ffffff',
    extra: function (g, J) { var s = J.s, P2 = [[J.cx, J.cy - 3 * s], [J.cx - 3 * s, J.cy - 10 * s], [J.hx + 2 * s, J.hy], [J.hx - 2 * s, J.hy - 9 * s], [J.hx + 3 * s, J.hy - 17 * s]], i; for (i = 0; i + 1 < P2.length; i++) g.line(P2[i][0], P2[i][1], P2[i + 1][0], P2[i + 1][1], rgb('#8a8aff')); for (i = 0; i < P2.length; i++) g.glow(P2[i][0], P2[i][1], '#ffffff', 1.5 * s); } }, st({ wa: 1.35, a0: 0.75, a1: 1.1, lean: 0.02 }), { attack: 'thrust' }, { idle: 4, attack: 9 });
  // 두 몸은 서로 다른 자세와 재단을 갖는다. 각자 높이를 재므로 원본의 크기를 바꾸지 않는다.
  function variant(name, light) {
    var o = Object.assign({}, FIT[name]), id = name + (light ? '_light' : '_dark');
    o.horns = false; o.crown = light ? '#ffd472' : null; o.helm = light ? '#492c26' : '#291740';
    o.pauldronS = light ? 1.05 : 1.72; o.extra = light ? rune('#ffe8a2') : spikes('#c395ff');
    o.back = function (g, j) {
      var x = j.sx, y = j.sy, s = j.s;
      [-1, 1].forEach(function (sign) {
        for (var i=0; i<3; i++) {
          var a = sign * s, reach = light ? 8+i*2 : 29-i*3, rise = light ? 16-i*6 : 10-i*7+sign*3;
          g.poly([x,y-9*s, x+a*6,y+s*3, x+a*reach,y+rise*s, x+a*(reach-4),y+(rise-8)*s, x+a*6,y-16*s]).put(i%2 ? '#463361' : '#9986d6');
          g.cap(x+a*6,y+s*3, x+a*reach,y+rise*s, s*.6, .2).put('#ead4ff');
        }
      });
    };
    bdef(id, o, st({ wa: light ? 1.48 : .58, lean: light ? -.06 : .26, f0: .38, b0: -.44 }), { attack: 'chop', attack2: 'raise' }, MAN.monsters[name].anims, 'h',
      { duo: (light ? ['#311d39','#c58a43','#ffeac0'] : ['#100d2b','#633fa2','#ff9abf']).map(function (v) { return rgb(v); }) });
  }
  ['apex97', 'warden10'].forEach(function (n) { variant(n, true); variant(n, false); });
  // ---------- 환수 (작게, 오른쪽을 본다) ----------
  function pet(name, fn) { def('pets', name, 64, 30, 58, 0, { idle: 1 }, fn); }
  pet('dragon', function (g) { var i, pts = [], a, s = 1; for (i = 0; i <= 10; i++) { a = i / 10; pts.push([L(-20, 6, a) + sin(a * 6) * 4, 8 + a * 26 + cos(a * 6) * 4, 1.4 + sin(min(1, a * 1.4) * PI * 0.6) * 3.2]); } for (i = 0; i < 10; i++) g.cap(pts[i][0], pts[i][1], pts[i + 1][0], pts[i + 1][1], pts[i][2], pts[i + 1][2]); g.put('#3fa6c8'); for (i = 2; i < 10; i += 2) g.poly([pts[i][0] - 1.5, pts[i][1] + pts[i][2] * 0.7, pts[i][0] + 1.5, pts[i][1] + pts[i][2] * 0.7, pts[i][0] - 2, pts[i][1] + pts[i][2] + 2.5]); g.put('#bfeaff'); bhead(g, { head: 'dragon', headC: '#3fa6c8', horn: '#e9f6ff', eye: '#ffffff', snout: 1.3 }, pts[10][0] + 2, pts[10][1] + 1, 4.6, pose({}, { open: 0.2 }), s); });
  pet('phoenix', function (g) { g.poly([-6, 20, -20, 12, -24, 2, -14, 10, -18, 0, -9, 12, -2, 16]).put('#e8503f', { dark: 1 }); g.poly([-4, 30, -16, 44, -10, 34, -6, 46, -1, 32]).put('#ff7a2a', { dark: 1 }); g.ell(0, 24, 8, 6.5).put('#ff7a2a'); g.poly([2, 30, -8, 48, -2, 36, 4, 50, 7, 32]).put('#ffb648'); g.cap(4, 28, 8, 35, 3.4, 3).put('#ff7a2a'); g.ell(9, 37, 4, 3.8).put('#ffb648'); g.poly([12, 38, 18, 36.5, 12, 35]).put('#ffe08a'); g.poly([7, 40, 5, 47, 10, 41]).put('#ffe08a'); g.dot(10, 38, INK); g.glow(-22, 3, '#ffb648', 2.2); g.cap(-1, 18, -2, 13, 0.8).cap(3, 18, 3, 13, 0.8).put('#ffe08a', { flat: 1 }); });
  pet('tiger', function (g) { var p = pose(BST, { f0: 0.15 }); beast(g, { s: 0.95, len: 20, h: 13, rb: 5.6, rc: 6.2, body: '#e6e6ee', belly: '#ffffff', head: 'bear', headR: 5, snout: 0.75, neck: 4, neckR: 4.6, neckA: 0.4, eye: '#5fd0ff', tail: 14, tailUp: 0.7, tailR: 2, legW: 2.2, extra: function (g2, J) { var i; for (i = 0; i < 4; i++) g2.line(J.hx + 1 + i * 5, J.hy + 5.5, J.hx + i * 5, J.hy + 0.5, rgb('#3d3f57')); g2.line(J.hdx - 1, J.hdy + 4, J.hdx - 2, J.hdy + 1.5, rgb('#3d3f57')); } }, p, 0); });
  pet('tortoise', function (g) { var p = pose(BST, { f0: 0.1 }); beast(g, { s: 0.95, len: 17, h: 8, rb: 5, rc: 5, body: '#4a6a5a', head: 'lizard', headC: '#5a8a6a', headR: 3.8, snout: 0.9, neck: 6, neckR: 2.8, neckA: 0.35, eye: '#ffe08a', tail: 8, tailR: 1.6, legW: 2.4, horn: '#4a6a5a', extra: function (g2, J) { g2.ell((J.hx + J.cx) / 2, J.hy + 3, 12.5, 9.5, function (dx, dy) { return dy < -2.5; }).put('#7a5ac8'); g2.ell((J.hx + J.cx) / 2, J.hy + 5.5, 7, 5, function (dx, dy) { return dy < -1; }).put('#9a72e8'); g2.glow((J.hx + J.cx) / 2 - 1, J.hy + 8, '#d9c8ff', 1.6); g2.cap(J.hx - 6, J.hy + 3, J.hx - 13, J.hy + 9, 1.3, 0.7).put('#3fc98a'); g2.glow(J.hx - 14, J.hy + 10, '#58e0a0', 1.3); } }, p, 0); });

  // 한 동작의 프레임들을 가로로 이어 그린다. 프레임마다 빈 둘레를 잘라 내고 같은 크기의 칸에 담는다.
  // 돌려주는 것: { width, height, data(RGBA), fw, fh(칸의 크기), ox, oy(칸의 왼쪽 위가 그림판의 어디인가. 화소) }
  // 큰 그림은 한 번에 그리면 화면이 멈칫하므로, 한 걸음(프레임 하나)씩 나눠 그릴 수 있게 만든다 (build().step()).
  function build(key) {
    var q = key.split('/'), m = fit(q[0], q[1]), fn = DEF[q[0] + '/' + q[1]], n = m.anims[q[2]], cell = m.cell, loop = q[2] === 'idle' || q[2] === 'run', mir = q[0] === 'monsters', gs = [], fxs = [], i = 0, j = 0, crop = null, dst = null, self;
    return self = {
      out: null,
      step: function () {
        var g, fx, u, b, k;
        if (i < n) { g = new G(cell, mir ? cell - m.cx : m.cx, m.foot); u = n > 1 ? i / (n - 1) : 0; fx = fn(g, q[2], u, loop ? i / n : u) || {}; if (mir) fx.mirror = 1; gs.push(g); fxs.push(fx); i++; return false; }
        if (!dst) {
          for (k = 0; k < n; k++) { b = gs[k].bounds(mir); if (!b) continue; crop = crop ? [min(crop[0], b[0]), min(crop[1], b[1]), max(crop[2], b[2]), max(crop[3], b[3])] : b; }
          if (!crop) crop = [0, 0, 1, 1];
          dst = { width: (crop[2] - crop[0] + 1) * n, height: crop[3] - crop[1] + 1, fw: crop[2] - crop[0] + 1, fh: crop[3] - crop[1] + 1, ox: crop[0], oy: crop[1], K: K }; dst.joints = fxs.map(function (f) { return f.joint; }); dst.data = new Uint8ClampedArray(dst.width * dst.height * 4);
        }
        if (j < n) { gs[j].out(dst, j, crop, fxs[j]); gs[j] = null; j++; if (j < n) return false; }
        self.out = dst; return true;
      }
    };
  }
  function sheet(key) { var b = build(key); while (!b.step()) { /* 끝까지 */ } return b.out; }
  // 그림의 키(맨 윗줄)는 처음 물을 때 잰다. 관리자는 전투 화면의 높이(점 122개)에 맞게 줄여 그린다
  function fit(gk, nk) {
    var m = MAN[gk][nk], g, n, o; if (m._fit) return m; m._fit = 1;
    for (n = 0; n < 4; n++) { g = new G(m.cell, m.cx, m.foot); DEF[gk + '/' + nk](g, 'idle', 0, 0); m._top = max(0, g.top() - 1); o = gk === 'monsters' && FIT[nk]; if (!o || m.foot - m._top <= 122) break; o.s *= 120 / (m.foot - m._top); }
    return m;
  }
  var api = { K: K, manifest: MAN, sheet: sheet, keys: function () { var out = [], g, n, a; for (g in MAN) for (n in MAN[g]) for (a in MAN[g][n].anims) out.push(g + '/' + n + '/' + a); return out; }, G: G, ramp: ramp, C: C, mix: mix, rgb: rgb, INK: INK, human: human, held: held, pose: pose, MOVES: MOVES, def: def, DEF: DEF, TIERS: TIERS, hunterKey: function (name, tier) { return name + '@' + max(0, min(TIERS - 1, tier | 0)); } };
  // 브라우저: 캔버스로 바꿔 돌려준다 (처음 쓸 때 그리고 다시 쓴다)
  var cache = {}, jobs = [], jobKey = {}, timer = 0, bytes = 0, clock = 0, BUDGET = 3.2e8;   // BUDGET: 그려 둔 그림이 차지해도 되는 기억 (바이트). 넘으면 오래 안 쓴 것부터 버린다 (다시 쓰일 때 다시 그린다)
  function trim(keep) { var ks = Object.keys(cache).sort(function (a, b) { return cache[a].at - cache[b].at; }), i, cv; for (i = 0; i < ks.length && bytes > BUDGET * 0.7; i++) { if (ks[i] === keep) continue; cv = cache[ks[i]]; bytes -= cv.sz; cv.width = cv.height = 0; delete cache[ks[i]]; } }
  function toCanvas(key, s) {
    var cv = document.createElement('canvas'), x; cv.width = s.width; cv.height = s.height; x = cv.getContext('2d'); x.putImageData(new ImageData(s.data, s.width, s.height), 0, 0);
    cv.joints = s.joints; cv.fw = s.fw; cv.fh = s.fh; cv.ox = s.ox; cv.oy = s.oy; cv.at = ++clock; cv.sz = s.width * s.height * 4; bytes += cv.sz; cache[key] = cv; if (bytes > BUDGET) trim(key); return cv;
  }
  api.canvas = function (key) {
    if (cache[key]) { cache[key].at = ++clock; return cache[key]; }
    var b = jobKey[key];
    if (b) { delete jobKey[key]; jobs.splice(jobs.indexOf(b), 1); b = b.builder; }
    if (!b) b = build(key);
    while (!b.step()) { /* 지금 필요하다: 남은 걸음을 마저 걷는다 */ }
    return toCanvas(key, b.out);
  };
  api.ready = function (key) { return !!cache[key]; };
  // 곧 쓸 그림을 미리, 한 걸음씩 그려 둔다 (전투가 멈칫하지 않게)
  function tick() {
    timer = 0; var t0 = Date.now(), b;
    while (jobs.length && Date.now() - t0 < 9) {
      b = jobs[0];
      // build 안에서 첫 자세의 높이를 실측하므로 대기열에 넣을 때도 그림을 만들지 않는다.
      if (!b.builder) b.builder = build(b.key);
      else if (b.builder.step()) { jobs.shift(); delete jobKey[b.key]; toCanvas(b.key, b.builder.out); }
    }
    if (jobs.length) timer = setTimeout(tick, 16);
  }
  api.warm = function (keys, priority) {
    if (typeof document === 'undefined') return;
    keys.forEach(function (key) {
      var q = key.split('/'), m = MAN[q[0]] && MAN[q[0]][q[1]];
      if (!m || !m.anims[q[2]] || cache[key] || jobKey[key]) return;
      jobKey[key] = { key: key, builder: null };
      jobs.push(jobKey[key]);
    });
    if (priority) {
      var urgent = keys.map(function (k) { return jobKey[k]; }).filter(Boolean);
      jobs = urgent.concat(jobs.filter(function (b) { return urgent.indexOf(b) < 0; }));
    }
    if (jobs.length && !timer) timer = setTimeout(tick, priority ? 0 : 30);
  };
  api.pending = function () { return jobs.length; };
  // 한 프레임을 그린다: 지금의 원점이 발바닥 가운데, s 는 점 하나의 크기. (칸을 잘라 두었으므로 직접 drawImage 하지 말고 이것을 쓴다)
  api.blit = function (ctx, key, fi, s) {
    var cv = api.canvas(key), q = key.split('/'), m = MAN[q[0]][q[1]], n = m.anims[q[2]], k = s / K; fi = fi < 0 ? 0 : fi >= n ? n - 1 : fi | 0;
    ctx.drawImage(cv, fi * cv.fw, 0, cv.fw, cv.fh, (cv.ox - m.cx * K) * k, (cv.oy - m.foot * K) * k, cv.fw * k, cv.fh * k);
  };
  /* v13:begin 도트 시트 (Style A). 그려 둔 4배 그림을 '점 하나 = 1화소'로 줄여 진짜 도트로 만든다.
     덮인 몫이 절반을 넘는 점만 칠하고(가장자리를 흐리지 않는다), 색은 16단계로 고정하고, 바깥에 먹색 윤곽 1점을 두른다.
     빛을 받는 왼쪽 위의 윤곽은 한 단 밝은 색(그 점의 색을 먹색 쪽으로 기울인 것), 오른쪽 아래 가장자리에는 찬 역광 한 줄.
     이미 어두운 가장자리(그림의 먹선)와 스스로 빛나는 밝은 점에는 윤곽을 더하지 않는다. 흰 실루엣 시트는 맞은 순간의 번쩍임에 쓴다. */
  var pxc = {}, pxBytes = 0, PXINK = [18, 17, 30], PXCOOL = [116, 174, 203], PXIV = [242, 234, 216];
  function q16(v) { v = Math.round(v / 16) * 16; return v > 255 ? 255 : v; }
  function pxBuild(key) {
    var cv = api.canvas(key), q = key.split('/'), m = MAN[q[0]][q[1]], n = m.anims[q[2]], fw = cv.fw, fh = cv.fh, ox = cv.ox, oy = cv.oy;
    var bx0 = floor(ox / K), by0 = floor(oy / K), bw = Math.ceil((ox + fw) / K) - bx0, bh = Math.ceil((oy + fh) / K) - by0, pw = bw + 2, ph = bh + 2;
    var src = cv.getContext('2d').getImageData(0, 0, cv.width, cv.height).data, W2 = cv.width, out = new Uint8ClampedArray(pw * n * ph * 4), sol = new Uint8Array(pw * ph), lum = new Float32Array(pw * ph), col = new Float32Array(pw * ph * 3);
    var f, bx, by, sx, sy, X, Y, a, sa, sr, sg, sb, i, j, k, o, nb, L, d, rgb3, off;
    for (f = 0; f < n; f++) {
      sol.fill(0);
      for (by = 0; by < bh; by++) for (bx = 0; bx < bw; bx++) {
        sa = sr = sg = sb = 0;
        for (j = 0; j < K; j++) { Y = (by0 + by) * K + j - oy; if (Y < 0 || Y >= fh) continue; for (i = 0; i < K; i++) { X = (bx0 + bx) * K + i - ox; if (X < 0 || X >= fw) continue; o = (Y * W2 + f * fw + X) * 4; a = src[o + 3]; sa += a; sr += src[o] * a; sg += src[o + 1] * a; sb += src[o + 2] * a; } }
        if (sa < K * K * 255 * 0.45) continue;
        k = (by + 1) * pw + bx + 1; sol[k] = 1; col[k * 3] = q16(sr / sa); col[k * 3 + 1] = q16(sg / sa); col[k * 3 + 2] = q16(sb / sa); lum[k] = 0.299 * col[k * 3] + 0.587 * col[k * 3 + 1] + 0.114 * col[k * 3 + 2];
      }
      off = f * pw;
      for (Y = 0; Y < ph; Y++) for (X = 0; X < pw; X++) {
        k = Y * pw + X; o = (Y * pw * n + off + X) * 4;
        if (sol[k]) {
          rgb3 = [col[k * 3], col[k * 3 + 1], col[k * 3 + 2]];
          if (lum[k] > 40 && lum[k] < 225) {
            if ((X + 1 < pw && !sol[k + 1]) || (Y + 1 < ph && !sol[k + pw])) for (d = 0; d < 3; d++) rgb3[d] = rgb3[d] + (PXCOOL[d] - rgb3[d]) * 0.38;   // 오른쪽 아래의 찬 역광
            else if ((X > 0 && !sol[k - 1]) || (Y > 0 && !sol[k - pw])) for (d = 0; d < 3; d++) rgb3[d] = rgb3[d] + (PXIV[d] - rgb3[d]) * 0.18;   // 왼쪽 위의 주광
          }
          out[o] = rgb3[0]; out[o + 1] = rgb3[1]; out[o + 2] = rgb3[2]; out[o + 3] = 255; continue;
        }
        nb = -1; L = 999;
        if (X + 1 < pw && sol[k + 1]) { nb = k + 1; L = lum[nb]; }
        if (Y + 1 < ph && sol[k + pw] && lum[k + pw] < L) { nb = k + pw; L = lum[nb]; }
        var lit = nb >= 0;   // 오른쪽이나 아래에 몸이 있다: 왼쪽 위의 윤곽 (빛을 받는 쪽)
        if (X > 0 && sol[k - 1] && lum[k - 1] < L) { nb = k - 1; L = lum[nb]; lit = false; }
        if (Y > 0 && sol[k - pw] && lum[k - pw] < L) { nb = k - pw; L = lum[nb]; lit = false; }
        if (nb < 0 || L < 46 || L > 236) continue;
        if (lit) { out[o] = col[nb * 3] * 0.45 + PXINK[0] * 0.55; out[o + 1] = col[nb * 3 + 1] * 0.45 + PXINK[1] * 0.55; out[o + 2] = col[nb * 3 + 2] * 0.45 + PXINK[2] * 0.55; }
        else { out[o] = PXINK[0]; out[o + 1] = PXINK[1]; out[o + 2] = PXINK[2]; }
        out[o + 3] = 255;
      }
    }
    var pc = document.createElement('canvas'); pc.width = pw * n; pc.height = ph; pc.getContext('2d').putImageData(new ImageData(out, pw * n, ph), 0, 0);
    pc.fw = pw; pc.fh = ph; pc.px0 = bx0 - 1; pc.py0 = by0 - 1; pc.n = n; pc.sil = {}; pc.at = ++clock;
    pxBytes += pw * n * ph * 4; pxc[key] = pc;
    if (pxBytes > 6e7) { var ks = Object.keys(pxc).sort(function (a2, b2) { return pxc[a2].at - pxc[b2].at; }); for (i = 0; i < ks.length && pxBytes > 4e7; i++) { if (ks[i] === key) continue; pxBytes -= pxc[ks[i]].width * pxc[ks[i]].height * 4; delete pxc[ks[i]]; } }
    return pc;
  }
  api.px = function (key) { var p = pxc[key]; if (p) { p.at = ++clock; return p; } return pxBuild(key); };
  // 같은 모양을 한 색으로 칠한 시트 (맞은 순간의 흰 실루엣, 계열 색 실루엣, 관리자의 금빛 테두리)
  api.pxSil = function (key, color) {
    var p = api.px(key), s = p.sil[color], x; if (s) return s;
    s = document.createElement('canvas'); s.width = p.width; s.height = p.height; x = s.getContext('2d'); x.drawImage(p, 0, 0); x.globalCompositeOperation = 'source-in'; x.fillStyle = color; x.fillRect(0, 0, s.width, s.height);
    s.fw = p.fw; s.fh = p.fh; s.px0 = p.px0; s.py0 = p.py0; return (p.sil[color] = s);
  };
  // 도트 한 프레임을 그린다. 원점은 발바닥 가운데, s 는 점 하나의 크기(논리 좌표, 도트 무대에서 2 = 1화소). sil: 실루엣의 색
  api.pxBlit = function (ctx, key, fi, s, sil) {
    var p = sil ? api.pxSil(key, sil) : api.px(key), q = key.split('/'), m = MAN[q[0]][q[1]], n = m.anims[q[2]]; fi = fi < 0 ? 0 : fi >= n ? n - 1 : fi | 0;
    ctx.drawImage(p, fi * p.fw, 0, p.fw, p.fh, Math.round(p.px0 - m.cx) * s, Math.round(p.py0 - m.foot) * s, p.fw * s, p.fh * s);
  };
  /* v13:end */
  // ---------- 장비 그림 (v12): 32x32 선 없는 면 그림. 빛은 늘 왼쪽 위에서 온다. 글자 하나가 면의 색, 뒤가 길 ----------
  //   m 쇠 h 밝은 쇠 d 어두운 쇠 / l 가죽 k 밝은 가죽 n 어두운 가죽 / g 황동 y 밝은 황동 b 어두운 황동 / a 계열의 색 A 밝은 계열의 색 / z 그늘 w 흰빛
  var GEARC = { gate: ['#C6AA76', '#F2E2B8'], ember: ['#D9693C', '#FFC27A'], astral: ['#8E79D6', '#DCD0FF'], hunt: ['#5F9A70', '#C2E6B6'], edge: ['#5FB9C4', '#DDF8FA'], plain: ['#7E8494', '#B9BFCC'] };
  GEARC.mint = ['#e6a733','#fff7b3'];
  var GEARI = {
    'mint.w': ['mint','k:M5 28L3 25 22 6 25 9z|a:M8 5Q22 1 29 19L20 11z|A:M9 5L19 5 25 10 18 8z'],
    'mint.a': ['mint','a:M5 4L11 3 16 8 21 3 27 4 24 14 28 27 4 27 8 14z|k:M11 5L16 9 21 5 17 25 15 25z|A:M5 25H27V27H5z'],
    'mint.r': ['mint','a:M16 2L30 16 16 30 2 16z|k:M16 6L26 16 16 26 6 16z|A:M20 10L17 17 11 22 14 14z'],
    'mint.c': ['mint','a:M3 16A13 13 0 1 0 29 16A13 13 0 1 0 3 16|A:M6 16A10 10 0 1 0 26 16A10 10 0 1 0 6 16|k:M16 9L22 16 16 23 10 16z'],
    'plain.w': ['plain', 'n:M6 25L9 28 13 24 10 21z|k:M6 25L7.5 26.5 11.5 22.5 10 21z|b:M8 18L16 26 17.5 24 10 16.5z|m:M11 19L21 8 25 7 25 10 15 23z|h:M11 19L21 8 25 7 13 21z|d:M19 13L21 12 20 15z'],
    'gate.w': ['gate', 'n:M3 28L5 30 19 16 17 14z|k:M3 28L4 29 18 15 17 14z|b:M12 14L18 20 20 18 14 12z|y:M12 14L13 15 15 13 14 12z|h:M15 13L21 6 30 2 17.5 14.5z|m:M19 17L26 11 30 2 17.5 14.5z|a:M8 19L10 21 8.5 25 6.5 24z|A:M8 19L9 20 7.4 24.4 6.5 24z'],
    'ember.w': ['ember', 'n:M5 28L7 30 21 14 19 12z|k:M5 28L6 29 20 13 19 12z|m:M13 7C18 1 28 2 30 11 30 17 26 21 20 21 22 16 19 11 13 7z|h:M13 7C18 1 28 2 30 11 26 5 19 4 14.5 8z|d:M20 21C26 21 30 17 30 11 28 16 25 18 21.2 18.6z|a:M20 6L23 10 21.5 12 26 17 24.5 12.5 26 10.5z|A:M20 6L23 10 21.5 12 22.6 13.2 24.2 10.6z'],
    'astral.w': ['astral', 'n:M6 30L8 31 19 15 17 14z|k:M6 30L7 30.5 18 14.5 17 14z|g:M14 15C10 9 13 3 18 2 15 6 16 11 21 13 25 14 28 12 29 9 30 14 25 19 20 18z|y:M14 15C10 9 13 3 18 2 14 6 14 11 16 15.6z|a:M22 4A4 4 0 1 0 22.01 4z|A:M21 5A1.8 1.8 0 1 0 21.01 5z'],
    'hunt.w': ['hunt', 'd:M7 27L27 7 27.6 7.6 7.6 27.6z|m:M5 27C4 14 14 4 27 5L24 8C15 8 8 15 8 24z|h:M5 27C4 14 14 4 27 5L25.8 6.2C14 6 6 14 6.4 25.6z|l:M11 11L15 8 17 11 12 15z|k:M11 11L15 8 15.8 9.2 11.6 12.4z|a:M4 24L9 22 9 25 5 29z|A:M24 4L29 4 25 9 22 9z'],
    'edge.w': ['edge', 'n:M4 26L6 28 10 24 8 22z|b:M3 27A2 2 0 1 0 5 29z|g:M6 18L14 26 15.6 24.4 7.6 16.4z|y:M6 18L7 19 8.6 17.4 7.6 16.4z|h:M10 20L26 4 29 3 11 21z|m:M11 21L29 3 28 6 12 22z|d:M12 22L28 6 27.4 7.6 12.8 22.8z|a:M17 14.4L24 7.4 24.6 8 17.6 15z'],
    'plain.a': ['plain', 'l:M8 6L13 4 16 7 19 4 24 6 27 12 23 14 23 28 9 28 9 14 5 12z|k:M8 6L13 4 16 7 14 28 9 28 9 14 5 12z|n:M15.4 7H16.6V28H15.4zM9 21H23V23H9z|g:M14.6 21H17.4V23.4H14.6z'],
    'gate.a': ['gate', 'd:M8 7L12 4 20 4 24 7 25 17 21 28 11 28 7 17z|m:M9 8L13 5 16 7 16 27 12 27 8 17z|h:M9 8L13 5 14 6 10.6 10 10.4 17 13 26 12 27 8 17z|m:M16 7L19 5 23 8 24 17 20 27 16 27z|a:M16 9L20 12 20 17 16 22 12 17 12 12z|A:M16 9L12 12 12 17 16 22z|z:M16 12L18 14 16 18 14 14z|g:M11 24H21V25.6H11z'],
    'ember.a': ['ember', 'n:M9 5L23 5 28 30 4 30z|l:M9 5L14 8 13 30 4 30z|k:M9 5L12 6.8 7.6 30 4 30z|l:M23 5L18 8 19 30 28 30z|z:M14 8L16 10 18 8 19 30 13 30z|a:M4 30L6 24 8 27 10 23 13 30z|A:M6 30L7 27 8.4 29 10 26.4 11.4 30z|a:M28 30L26 25 24 27 22 23.6 19 30z|g:M13.6 14H18.4V15.6H13.6z'],
    'astral.a': ['astral', 'a:M10 4L22 4 25 13 22 14 27 30 5 30 10 14 7 13z|A:M10 4L14 4 11 16 9 30 5 30 10 14 7 13z|z:M13 4L19 4 16 12z|g:M15 12H17V30H15z|y:M15 12H15.8V30H15z|w:M11 20L11.7 22 13.6 22.2 12.2 23.4 12.6 25.4 11 24.4 9.4 25.4 9.8 23.4 8.4 22.2 10.3 22zM21 18L21.5 19.4 23 19.6 21.9 20.6 22.2 22 21 21.2 19.8 22 20.1 20.6 19 19.6 20.5 19.4z'],
    'hunt.a': ['hunt', 'l:M8 6L12 4 16 8 20 4 24 6 26 15 23 16 22 28 10 28 9 16 6 15z|k:M8 6L12 4 16 8 11 27 10 28 9 16 6 15z|n:M9 12L23 22 22.8 24.6 9 14.8z|a:M6 15C5 10 6 6 9 4 11 6 10 10 12 11 9 12 8 14 6 15z|A:M6 15C5 10 6 6 9 4 8 8 8 11 6 15z|a:M26 15C27 10 26 6 23 4 21 6 22 10 20 11 23 12 24 14 26 15z|g:M14.6 16.4A1.8 1.8 0 1 0 17.4 18.6 1.8 1.8 0 0 0 14.6 16.4z'],
    'edge.a': ['edge', 'd:M8 6L12 4 20 4 24 6 27 13 23 14 22 28 10 28 9 14 5 13z|m:M10 6L12 5 16 6 16 27 11 27 10 13zM18 7H22V11H18zM18 13H22V17H18zM18 19H21.6V23H18z|h:M11 8H15V9.6H11zM11 12H15V13.6H11zM11 16H15V17.6H11zM11 20H15V21.6H11zM11.4 24H15V25.4H11.4z|a:M12 4H20L16 8z|A:M12 4H16V8z'],
    'plain.r': ['plain', 'b:M16 8A10 10 0 1 0 16.01 8zM16 12A6 6 0 1 1 15.99 12z|y:M16 8A10 10 0 0 0 6 18 10 10 0 0 0 7.4 23 11 11 0 0 1 16 9.6z'],
    'gate.r': ['gate', 'd:M16 11A9.4 9.4 0 1 0 16.01 11zM16 15A5.4 5.4 0 1 1 15.99 15z|m:M16 11A9.4 9.4 0 0 0 6.6 20.4 9.4 9.4 0 0 0 8 25.4 10 10 0 0 1 16 12.8z|g:M10 4H22V13H10z|y:M10 4H22L20 6H12V11L10 13z|z:M14.8 6.6H17.2V9L18 11.4H14L14.8 9z'],
    'ember.r': ['ember', 'd:M16 12A9 9 0 1 0 16.01 12zM16 16A5 5 0 1 1 15.99 16z|m:M16 12A9 9 0 0 0 7 21 9 9 0 0 0 8.4 25.8 10 10 0 0 1 16 13.8z|a:M16 2C20 6 22 8 21 12 20 15 12 15 11 12 10 9 13 8 13.4 5 14.6 6 15 7 15 8 16 6 16.4 4 16 2z|A:M16 7.4C18 9.4 18.6 10.6 18 12.2 17 13.8 14.4 13.6 14 12 13.8 10.6 15.6 10 16 7.4z'],
    'astral.r': ['astral', 'b:M16 12A9 9 0 1 0 16.01 12zM16 15.6A5.4 5.4 0 1 1 15.99 15.6z|y:M16 12A9 9 0 0 0 7 21 9 9 0 0 0 8.4 25.8 10 10 0 0 1 16 13.6z|a:M16 1L18.2 6 23.6 6.6 19.6 10.2 20.8 15.4 16 12.8 11.2 15.4 12.4 10.2 8.4 6.6 13.8 6z|A:M16 1L16 12.8 11.2 15.4 12.4 10.2 8.4 6.6 13.8 6z'],
    'hunt.r': ['hunt', 'n:M16 11A9.4 9.4 0 1 0 16.01 11zM16 15A5.4 5.4 0 1 1 15.99 15z|k:M16 11A9.4 9.4 0 0 0 6.6 20.4 9.4 9.4 0 0 0 8 25.4 10 10 0 0 1 16 12.8z|w:M10 5C13 6 15 9 15.4 14L11 13C9.6 10 9.4 7 10 5zM22 5C19 6 17 9 16.6 14L21 13C22.4 10 22.6 7 22 5z|a:M9.6 12.4L22.4 12.4 21 15.4 11 15.4z'],
    'edge.r': ['edge', 'd:M16 12A9 9 0 1 0 16.01 12zM16 16A5 5 0 1 1 15.99 16z|h:M16 12A9 9 0 0 0 7 21 9 9 0 0 0 8.4 25.8 10 10 0 0 1 16 13.6z|m:M6 9C10 3 22 3 26 9 22 15 10 15 6 9z|w:M8 9C11 5 21 5 24 9 21 13 11 13 8 9z|a:M16 5.6A3.4 3.4 0 1 0 16.01 5.6z|z:M15.4 6.4H16.6V11.6H15.4z'],
    'plain.c': ['plain', 'n:M15 3H17V8H15z|l:M9 8H23V27L16 24 9 27z|k:M9 8H16V24L9 27z|b:M12 12H20V13.4H12zM12 15.4H20V16.8H12zM13.6 18.8H18.4V20.2H13.6z'],
    'gate.c': ['gate', 'b:M10 3A7 7 0 1 0 10.01 3zM10 7A3 3 0 1 1 9.99 7z|y:M10 3A7 7 0 0 0 3 10 7 7 0 0 0 4.4 14.2 7.6 7.6 0 0 1 10 4.6z|g:M14 12L28 26 26 28 22.6 24.6 20.6 26.6 18.2 24.2 20.2 22.2 18.6 20.6 17 22.2 15 20.2 16.6 18.6 12 14z|y:M14 12L28 26 27.2 26.8 13.2 12.8z'],
    'ember.c': ['ember', 'l:M11 9C5 14 4 20 6 25 8 29 24 29 26 25 28 20 27 14 21 9z|k:M11 9C5 14 4 20 6 25 8 27 10 20 14 9z|n:M10 7H22L21 10H11z|b:M9.4 8.4H22.6V10.4H9.4z|a:M16 13C19 16 21 18 20 21.6 19 24.4 13 24.4 12 21.6 11.4 19.4 13.4 18.6 13.6 16.4 15 17.4 15.4 18 15.2 18.8 16.4 17 16.6 15 16 13z|A:M16 18.6C17.4 20 17.8 21 17.2 22.2 16.6 23.2 15 23 14.8 21.8 14.8 20.8 15.8 20.2 16 18.6z'],
    'astral.c': ['astral', 'b:M16 3A13 13 0 1 0 16.01 3zM16 5A11 11 0 1 1 15.99 5z|y:M16 3A13 13 0 0 0 3 16 13 13 0 0 0 5 23 13.6 13.6 0 0 1 16 4.6z|g:M16 4C21 8 21 24 16 28 11 24 11 8 16 4zM16 7C13 11 13 21 16 25 19 21 19 11 16 7z|g:M4 16C8 11 24 11 28 16 24 21 8 21 4 16zM7 16C11 19 21 19 25 16 21 13 11 13 7 16z|a:M16 12.4A3.6 3.6 0 1 0 16.01 12.4z|A:M15.2 13.4A1.5 1.5 0 1 0 15.21 13.4z'],
    'hunt.c': ['hunt', 'n:M22 4L24 6 18 12 16 10z|w:M4 20C8 20 14 16 18 10L22 14C18 22 11 28 5 28 3 26 3 22 4 20z|k:M4 20C8 20 14 16 18 10L19.4 11.4C14 19 9 22.6 3.6 23z|a:M9.6 18.6L13 23.6 11 25 7.6 19.4z|a:M14 15.2L17.6 19.6 16 21.2 12.4 16.6z|z:M4 22A1.8 1.8 0 1 0 4.01 22z'],
    'edge.c': ['edge', 'd:M6 12L22 5 27 12 27 21 11 28 6 20z|m:M6 12L22 5 27 12 11 19z|h:M6 12L22 5 22.8 6.2 7.4 13.4z|d:M11 19L27 12V21L11 28z|a:M13 13.6L21 10 21.8 11.2 13.8 14.8z|A:M27 3L28 5.6 30.6 6.6 28 7.6 27 10.2 26 7.6 23.4 6.6 26 5.6z'],
    oblivion: ['gate', 'b:M16 2L28 6 27 18 16 30 5 18 4 6z|y:M16 2L4 6 5 18 16 30 16 28 6.6 17.4 5.8 7.2 16 3.8z|d:M16 5L25.4 8 24.6 17.2 16 27 7.4 17.2 6.6 8z|z:M16 8A7 7 0 1 0 16.01 8z|a:M16 8A7 7 0 0 0 9 15 7 7 0 0 0 16 22 5 5 0 0 1 12 16 5 5 0 0 1 16 8z|w:M18.4 13.6A1.4 1.4 0 1 0 18.41 13.6z'],
    lantern: ['gate', 'b:M11 3C13 0 19 0 21 3L19.6 4C18 2 14 2 12.4 4z|d:M9 6H23L21 9H11zM9 25H23L25 29H7z|b:M9 9H11V25H9zM21 9H23V25H21z|z:M11 9H21V25H11z|a:M16 11C20 15 21 18 19.6 21.4 18.4 24 13.6 24 12.4 21.4 11 18 14.6 16.4 16 11z|A:M16 16C18 18 18.2 19.6 17.4 21 16.6 22 15 22 14.6 20.8 14.2 19.2 15.8 18.4 16 16z|y:M9 6H23L22.4 7H9.6z'],
    cinder: ['ember', 'd:M10 4H22L21 8 25 14C26 22 22 28 16 29 10 28 6 22 7 14L11 8z|m:M10 4H14L12.6 8 9 14C8.4 21 11 26 16 29 10 28 6 22 7 14L11 8z|a:M16 11L19 15 17.6 18 22 23 18 21.6 16 26 14.4 20.6 11 21 14 17 12.6 14.4 15.4 15z|A:M16 13.4L17.4 15.4 16.2 18 18.6 20.4 16.4 20 15.8 22.6 15.2 19.4 13.4 19.4 15.4 17 14.8 15.6 16 15.6z|g:M9.4 3H22.6V5H9.4z'],
    ring: ['astral', 'b:M16 8A10 10 0 1 0 16.01 8zM16 11.4A6.6 6.6 0 1 1 15.99 11.4z|y:M16 8A10 10 0 0 0 6 18 10 10 0 0 0 7.6 23.4 11 11 0 0 1 16 9.6z|a:M2 20C2 14 14 6 24 5 31 5 31 10 26 15 29 10 28 8 24 8 15 9 6 15 5 20 4 22 6 23 9 22 5 24 2 24 2 20z|A:M16 3.4A3.2 3.2 0 1 0 16.01 3.4z|w:M27 16.4A2.2 2.2 0 1 0 27.01 16.4zM6.4 8.4A1.8 1.8 0 1 0 6.41 8.4z'],
    solitary: ['edge', 'n:M3 27L5 29 11 22.4 9.4 20.8z|g:M8 19L13 24 14 23 9 18z|h:M11 21L29 2 30 1.6 11.8 21.8z|m:M11.8 21.8L30 1.6 29.4 3.6 13 22.8z|a:M12.6 20.6L27 4.8 27.4 5.2 13.2 21z|A:M30 1.6L29.4 3.6 27 6.4 26.6 5.4z'],
    glass: ['edge', 'a:M8 5H24L26 13 20 17 26 22 24 29H8L6 22 12 17 6 13z|A:M8 5H15L10 14 13.6 17 8 22 10 29H8L6 22 12 17 6 13z|g:M7 3H25V6H7zM7 27H25V30H7z|y:M7 3H25V4H7zM7 27H25V28H7z|y:M11 11H21L16.6 16V21L22 26H10L15.4 21V16z|w:M19 8L17 13 20 16 18 20 21 24 19.4 24 16.6 20 18.4 16.4 15.6 13z'],
    storm: ['hunt', 'm:M16 2C24 2 30 8 30 16L26 14C25 9 21 6 16 6zM30 16C30 24 24 30 16 30L18 26C23 25 26 21 26 16zM16 30C8 30 2 24 2 16L6 18C7 23 11 26 16 26zM2 16C2 8 8 2 16 2L14 6C9 7 6 11 6 16z|h:M2 16C2 8 8 2 16 2L15 4C9 4.6 4.6 9 4 15zM16 2C20 2 24 3.6 26.6 6.4 23 4.4 20 3.8 16 4z|a:M8 16C11 10 21 10 24 16 21 22 11 22 8 16z|A:M8 16C11 10 21 10 24 16 20 12.6 12 12.6 8 16z|z:M16 12.4A3.6 3.6 0 1 0 16.01 12.4z|w:M15 13.6A1.2 1.2 0 1 0 15.01 13.6z'],
    echo: ['hunt', 'd:M16 5A11 11 0 1 0 16.01 5zM16 7.4A8.6 8.6 0 1 1 15.99 7.4z|a:M16 9A7 7 0 1 0 16.01 9zM16 11A5 5 0 1 1 15.99 11z|A:M16 12.4A3.6 3.6 0 1 0 16.01 12.4zM16 14A2 2 0 1 1 15.99 14z|h:M16 5A11 11 0 0 0 5 16 11 11 0 0 0 6.6 21.6 11.6 11.6 0 0 1 16 6.2z|w:M24.6 4A3 3 0 1 0 24.61 4z|a:M2 13L4 13 4 19 2 19zM28 13L30 13 30 19 28 19z'],
    heart: ['gate', 'b:M16 29C6 22 2 16 4 10 6 5 13 4 16 9 19 4 26 5 28 10 30 16 26 22 16 29z|y:M16 29C6 22 2 16 4 10 6 5 13 4 16 9 12 7 7 8 6 12 5 17 9 23 16 27z|d:M16 25C9 20 6.6 16 7.6 12 9 9 13.6 9 16 13 18.4 9 23 9 24.4 12 25.4 16 23 20 16 25z|a:M16 12L18 16 22 16 18.8 18.6 20 22.6 16 20.2 12 22.6 13.2 18.6 10 16 14 16z|A:M16 12V20.2L12 22.6 13.2 18.6 10 16 14 16z|b:M11 2H14V7H11zM18 2H21V7H18z'],
    undying: ['ember', 'b:M4 19H28C28 25 23 28 16 28 9 28 4 25 4 19zM11 28H21L23 30.6H9z|y:M4 19H28L27.4 21H4.6zM4 19C4 24 7 27 12 27.8 8 25.4 6.6 23 6.4 20z|g:M26 18C31 16 32 23 26.4 24L26.8 22C29 21.4 28.6 19.4 26.4 20z|a:M15 2C20 7 22 10 20.4 14.6 19 18.4 11.6 18.4 10.4 14.4 9.4 11 12 9.6 12.4 6.4 14 7.4 14.4 8.6 14.2 9.8 15.6 7.6 15.8 4.6 15 2z|A:M15.4 9.6C17.6 12 18 13.4 17 15.4 16 17 13.6 16.6 13.2 14.8 13 13 15 12.4 15.4 9.6z'],
    crown: ['astral', 'b:M3 12L9 17 16 6 23 17 29 12 26 26H6z|y:M3 12L9 17 16 6 16 12 10 20 7 18 8 26H6z|g:M6 24H26V28H6z|y:M6 24H26V25.2H6z|a:M16 16L18 20 16 23 14 20z|A:M16 1.6A2.4 2.4 0 1 0 16.01 1.6zM3 8A2 2 0 1 0 3.01 8zM29 8A2 2 0 1 0 29.01 8z|w:M15.4 2.6A.9.9 0 1 0 15.41 2.6z'],
    promise: ['edge', 'n:M3 27L5.4 29.4 10 24.8 7.6 22.4z|g:M5 16L16 27 18.4 24.6 7.4 13.6z|y:M5 16L6 17 8.4 14.6 7.4 13.6z|m:M9 15L22 2 30 2 30 10 17 23z|h:M9 15L22 2 30 2 11.6 17.6z|d:M17 23L30 10V7L15.4 21.4z|a:M14.6 16L25.6 5 27 6.4 16 17.4z|A:M14.6 16L25.6 5 26.2 5.6 15.2 16.6z']
  };
  var GEARF = { m: '#8B94A8', h: '#E0E6EF', d: '#4A5267', l: '#6D5443', k: '#A58262', n: '#41312A', g: '#C6AA76', y: '#F2E0B2', b: '#8A6F45', z: '#12141B', w: '#F3F1E6' }, gearC = {};
  api.gear = function (id) {
    var q = GEARI[id], c; if (gearC[id]) return gearC[id]; if (!q) return '<svg class="gi" viewBox="0 0 32 32" aria-hidden="true"><path fill="#4A5267" d="M16 4L28 16 16 28 4 16z"/><path fill="#8B94A8" d="M16 4L16 28 4 16z"/></svg>'; c = GEARC[q[0]];
    return (gearC[id] = '<svg class="gi" viewBox="0 0 32 32" aria-hidden="true">' + q[1].split('|').map(function (s) { var k = s.charAt(0); return '<path fill="' + (k === 'a' ? c[0] : k === 'A' ? c[1] : GEARF[k]) + '" fill-rule="evenodd" d="' + s.slice(2) + '"/>'; }).join('') + '</svg>');
  };
  api.gearIds = Object.keys(GEARI); api.gearColor = function (set) { return GEARC[set] || GEARC.plain; };
  var familiarSheet, familiarOrder = ['dragon','phoenix','tiger','tortoise','wolf','falcon','fox','lynx','whale','stag','bee','hare'];
  if (typeof Image !== 'undefined') {
    familiarSheet = new Image();
    familiarSheet.src = 'assets/sprites/familiars.webp';
  }
  api.familiar = function (x, k, cx, cy, scale, t, pulse) {
    var i = familiarOrder.indexOf(k), size = Math.round(scale * 28);
    if (i < 0 || !familiarSheet || !familiarSheet.naturalWidth) return;
    var leap = pulse >= 0 && pulse < .55 ? Math.sin(pulse * Math.PI / .55) : 0;
    var fly = i === 0 || i === 1 || i === 5 || i === 8 || i === 10;
    x.save(); x.imageSmoothingEnabled = false;
    x.translate(Math.round(cx + size * leap * (fly ? .46 : .31)), Math.round(cy - size * (.22 * leap + (fly ? .055 * Math.sin(t * (i === 10 ? 9 : 4)) : 0))));
    x.drawImage(familiarSheet, i % 4 * 64, Math.floor(i / 4) * 64, 64, 64, -Math.floor(size / 2), -Math.floor(size / 2), size, size);
    x.restore();
  };
  root.ART = api;
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
})(typeof window !== 'undefined' ? window : globalThis);
