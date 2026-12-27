// 효과음과 배경 음악. 소리 파일 없이 코드로 만든다.
// 브라우저에서는 소리를 내고, Node에서는 소리 자료만 만들어 점검한다 (tools/sound_check.cjs).
(function (root) {
  'use strict';
  var SR = 44100, PI2 = Math.PI * 2;

  /*
    zz(): ZzFX v1.3.2 (Zuper Zmall Zound Zynth) 의 buildSamples 를 이름 붙은 값으로 받도록 옮긴 것.
    https://github.com/KilledByAPixel/ZzFX

    ZzFX MIT License
    Copyright (c) 2019 - Frank Force

    Permission is hereby granted, free of charge, to any person obtaining a copy
    of this software and associated documentation files (the "Software"), to deal
    in the Software without restriction, including without limitation the rights
    to use, copy, modify, merge, publish, distribute, sublicense, and/or sell
    copies of the Software, and to permit persons to whom the Software is
    furnished to do so, subject to the following conditions:

    The above copyright notice and this permission notice shall be included in all
    copies or substantial portions of the Software.

    THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR
    IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY,
    FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE
    AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER
    LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM,
    OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE
    SOFTWARE.
  */
  // f 높이(Hz), a 올라오는 시간, s 유지, r 사라지는 시간, sh 파형(0 사인 1 삼각 2 톱니 3 탄젠트 4 잡음 5 사각), sc 파형 굽힘(사각은 폭),
  // sl 높이 미끄러짐(1 = 초당 500Hz), ds 미끄러짐의 변화, pj/pjt 높이 건너뛰기와 그 시각, rep 되풀이 간격, n 떨림 잡음, mod 변조,
  // bc 거칠게, dl 메아리, sv 유지 크기, dc 줄어드는 시간, tr 떨림, fl 거르기(양수: 낮은 소리를 거른다, 음수: 높은 소리를 거른다)
  function zz(o) {
    var volume = o.v == null ? 1 : o.v, frequency = o.f == null ? 220 : o.f, attack = o.a || 0, sustain = o.s || 0, release = o.r == null ? 0.1 : o.r,
      shape = o.sh || 0, shapeCurve = o.sc == null ? 1 : o.sc, slide = o.sl || 0, deltaSlide = o.ds || 0, pitchJump = o.pj || 0, pitchJumpTime = o.pjt || 0,
      repeatTime = o.rep || 0, noise = o.n || 0, modulation = o.mod || 0, bitCrush = o.bc || 0, delay = o.dl || 0, sustainVolume = o.sv == null ? 1 : o.sv,
      decay = o.dc || 0, tremolo = o.tr || 0, filter = o.fl || 0;
    var abs = Math.abs, sign = function (v) { return v < 0 ? -1 : 1; };
    var startSlide = slide *= 500 * PI2 / SR / SR, startFrequency = frequency *= PI2 / SR, modOffset = 0, repeat = 0, crush = 0, jump = 1, length, b = [], t = 0, i = 0, s = 0, f,
      quality = 2, w = PI2 * abs(filter) * 2 / SR, cos = Math.cos(w), alpha = Math.sin(w) / 2 / quality, a0 = 1 + alpha, a1 = -2 * cos / a0, a2 = (1 - alpha) / a0,
      b0 = (1 + sign(filter) * cos) / 2 / a0, b1 = -(sign(filter) + cos) / a0, b2 = b0, x2 = 0, x1 = 0, y2 = 0, y1 = 0;
    attack = attack * SR || 9; decay *= SR; sustain *= SR; release *= SR; delay *= SR; deltaSlide *= 500 * PI2 / Math.pow(SR, 3);
    modulation *= PI2 / SR; pitchJump *= PI2 / SR; pitchJumpTime *= SR; repeatTime = repeatTime * SR | 0;
    var crushN = bitCrush * 100 | 0;
    for (length = attack + decay + sustain + release + delay | 0; i < length; b[i++] = s * volume) {
      if (!(++crush % crushN)) {
        s = shape ? shape > 1 ? shape > 2 ? shape > 3 ? shape > 4 ? (t / PI2 % 1 < shapeCurve / 2) * 2 - 1 : Math.sin(t * t * t) : Math.max(Math.min(Math.tan(t), 1), -1) : 1 - (2 * t / PI2 % 2 + 2) % 2 : 1 - 4 * abs(Math.round(t / PI2) - t / PI2) : Math.sin(t);
        s = (repeatTime ? 1 - tremolo + tremolo * Math.sin(PI2 * i / repeatTime) : 1) * (shape > 4 ? s : sign(s) * Math.pow(abs(s), shapeCurve)) *
          (i < attack ? i / attack : i < attack + decay ? 1 - ((i - attack) / decay) * (1 - sustainVolume) : i < attack + decay + sustain ? sustainVolume : i < length - delay ? (length - i - delay) / release * sustainVolume : 0);
        s = delay ? s / 2 + (delay > i ? 0 : (i < length - delay ? 1 : (length - i) / delay) * b[i - delay | 0] / 2 / volume) : s;
        if (filter) s = y1 = b2 * x2 + b1 * (x2 = x1) + b0 * (x1 = s) - a2 * y2 - a1 * (y2 = y1);
      }
      f = (frequency += slide += deltaSlide) * Math.cos(modulation * modOffset++);
      t += f + f * noise * Math.sin(Math.pow(i, 5));
      if (jump && ++jump > pitchJumpTime) { frequency += pitchJump; startFrequency += pitchJump; jump = 0; }
      if (repeatTime && !(++repeat % repeatTime)) { frequency = startFrequency; slide = startSlide; jump = jump || 1; }
    }
    return b;
  }

  // ---------- 덧붙이는 음색 (ZzFX로는 내기 어려운 것) ----------
  // g: 'nz' 걸러 낸 잡음(f0에서 f1로 움직인다. lp면 낮은 소리만, 아니면 그 높이의 띠만) · 'fm' 쇠 울림과 종 · 'sub' 낮게 떨어지는 울림 · 'ks' 뜯는 줄
  // a 올라오는 시간, r 사라지는 시간, p 사라지는 굽이(클수록 빨리 잦아든다)
  var vSeed = 1;
  function vrnd() { vSeed = (vSeed * 1664525 + 1013904223) % 4294967296; return vSeed / 2147483648 - 1; }
  function gen(o) {
    var n = Math.round(SR * ((o.a || 0) + (o.s || 0) + o.r)), b = new Float32Array(n), an = Math.round(SR * (o.a || 0)) || 1, sn = Math.round(SR * (o.s || 0)), pw = o.p || 2, i, t, e, peak = 0;
    var env = function (j) { return j < an ? j / an : j < an + sn ? 1 : Math.pow(1 - (j - an - sn) / (n - an - sn), pw); };
    if (o.g === 'nz') {
      var lo = 0, bd = 0, q = 1 / (o.q || 1.2), f, hi;
      for (i = 0; i < n; i++) { f = o.f0 * Math.pow(o.f1 / o.f0, i / n); f = 2 * Math.sin(Math.PI * Math.min(f, SR / 6.5) / SR); hi = vrnd() - lo - q * bd; bd += f * hi; lo += f * bd; b[i] = (o.lp ? lo : bd) * env(i); }
    } else if (o.g === 'fm') {
      var ph = 0, pm = 0;
      for (i = 0; i < n; i++) { t = i / SR; e = env(i); pm += PI2 * o.f * (o.ratio || 1.41) / SR; ph += PI2 * o.f * (1 + (o.sl || 0) * t) / SR; b[i] = Math.sin(ph + (o.idx || 2) * Math.pow(e, 1.5) * Math.sin(pm)) * e; }
    } else if (o.g === 'saw') {
      var s1 = 0, s2 = 0.37, l1 = 0, l2 = 0, fc;
      for (i = 0; i < n; i++) { t = i / SR; s1 += o.f * 0.997 / SR; s2 += o.f * 1.003 / SR; fc = 1 - Math.exp(-PI2 * Math.min(9000, o.f * (2.5 + 5 * Math.exp(-t * 7))) / SR); l1 += ((s1 - Math.floor(s1)) + (s2 - Math.floor(s2)) - 1 - l1) * fc; l2 += (l1 - l2) * fc; b[i] = l2 * env(i); }
    } else if (o.g === 'sub') {
      var p2 = 0;
      for (i = 0; i < n; i++) { t = i / SR; p2 += PI2 * (o.f1 + (o.f - o.f1) * Math.exp(-t * (o.k || 30))) / SR; b[i] = Math.sin(p2) * env(i); }
    } else {
      var N = Math.max(2, Math.round(SR / o.f)), d = new Float32Array(N), k = 0, last = 0, x;
      for (i = 0; i < N; i++) { last += (vrnd() - last) * 0.6; d[i] = last; }
      for (i = 0; i < n; i++) { x = d[k]; d[k] = (x + d[k + 1 >= N ? 0 : k + 1]) * 0.498; if (++k >= N) k = 0; b[i] = x * env(i); }
    }
    for (i = 0; i < n; i++) peak = Math.max(peak, Math.abs(b[i]));
    if (peak) for (i = 0; i < n; i++) b[i] /= peak;
    return b;
  }
  var NZ = function (at, g, f0, f1, r, o) { o = o || {}; return [at, g, { g: 'nz', f0: f0, f1: f1, r: r, a: o.a, q: o.q, lp: o.lp, p: o.p }]; };
  var FM = function (at, g, f, ratio, idx, r, o) { o = o || {}; return [at, g, { g: 'fm', f: f, ratio: ratio, idx: idx, r: r, a: o.a, p: o.p == null ? 2.5 : o.p, sl: o.sl }]; };
  var SUB = function (at, g, f, f1, r, k) { return [at, g, { g: 'sub', f: f, f1: f1, r: r, k: k || 14 }]; };
  var COIN = 3.5, CLANG = 2.76, GONG = 1.41;   // 변조 비율: 맑은 종 / 쇠 부딪는 소리 / 징

  // ---------- 효과음 ----------
  // 한 소리는 여러 겹으로 만든다: [시작 시각(초), 크기, 소리 값]. 묵직한 울림 + 날카로운 타격 + 음색.
  // lv 전체 크기, dr 눌러서 단단하게 만드는 정도, rv 울림(잔향)을 섞는 양, jit 칠 때마다 높이가 달라지는 폭, gap 겹침 방지 간격(초)
  var THUMP = function (f, r, g) { return [0, g == null ? 1 : g, { f: f, r: r, sl: -(f * 0.7) / r / 500 }]; };            // 낮게 떨어지는 울림
  var CRACK = function (f, r, g, hp, at) { return [at || 0, g, { f: f, sh: 4, r: r, fl: hp || 0 }]; };                    // 잡음 타격
  var NOTE = function (at, f, len, g, sc, rel) { return [at, g, { g: 'saw', f: f, a: 0.008, s: len, r: rel == null ? 0.08 : rel, p: 1.5 }]; };   // 길게 끄는 음
  var BELL = function (at, f, r, g) { return [at, g, { f: f, sh: 0, r: r }]; };
  var DEFS = {
    // 평타: 묵직한 울림 + 짧은 타격 + 음색
    hit: { lv: 0.5, dr: 2.2, jit: 0.12, gap: 0.085, L: [THUMP(170, 0.09), CRACK(900, 0.045, 0.7, 700), [0, 0.4, { f: 520, sh: 5, sc: 0.6, r: 0.05, sl: -6 }]] },
    crit: { lv: 0.72, dr: 2.6, jit: 0.06, gap: 0.085, L: [THUMP(130, 0.16), CRACK(1500, 0.1, 0.8, 500), [0, 0.35, { f: 300, sh: 5, sc: 0.6, r: 0.08, sl: -3 }], [0.012, 0.5, { f: 1760, sh: 1, r: 0.24, pj: 880, pjt: 0.035, dl: 0.045 }]] },
    // 스킬을 쓰는 순간
    c_slash: { lv: 0.5, jit: 0.08, gap: 0.1, L: [[0, 1, { f: 260, sh: 4, a: 0.02, r: 0.13, sl: 9, fl: 500 }], [0.03, 0.3, { f: 2600, sh: 2, r: 0.12, sl: -14, fl: 1500 }]] },
    c_heavy: { lv: 0.62, jit: 0.04, gap: 0.15, L: [[0, 1, { f: 62, sh: 2, a: 0.14, r: 0.1, sl: 1.1, fl: -900 }], [0, 0.5, { f: 180, sh: 4, a: 0.14, r: 0.08, sl: 4, fl: -2500 }]] },
    c_beam: { lv: 0.6, jit: 0.04, gap: 0.15, L: [[0, 1, { f: 180, sh: 2, a: 0.2, s: 0.05, r: 0.1, sl: 3.2, mod: 18, fl: -3500 }], [0, 0.4, { f: 1400, sh: 0, a: 0.2, r: 0.12, sl: 6, tr: 0.5, rep: 0.03 }]] },
    c_ice: { lv: 0.52, jit: 0.05, gap: 0.15, L: [[0, 1, { f: 1568, sh: 0, a: 0.01, r: 0.32, pj: 523, pjt: 0.07, rep: 0.14, tr: 0.4, dl: 0.06 }], [0, 0.35, { f: 3000, sh: 4, a: 0.05, r: 0.25, fl: 3500 }]] },
    c_fire: { lv: 0.6, jit: 0.06, gap: 0.15, L: [[0, 1, { f: 140, sh: 4, a: 0.1, r: 0.32, sl: 2, fl: -1600 }], [0, 0.5, { f: 70, sh: 2, a: 0.08, r: 0.3, sl: 0.5, n: 0.6, fl: -700 }]] },
    c_spirit: { lv: 0.55, jit: 0.04, gap: 0.15, L: [[0, 1, { f: 196, sh: 1, a: 0.06, s: 0.1, r: 0.3, pj: 98, pjt: 0.12, tr: 0.5, rep: 0.06, dl: 0.09 }], [0, 0.5, { f: 49, sh: 2, a: 0.1, r: 0.35, fl: -500 }], [0.1, 0.25, { f: 1175, sh: 0, r: 0.3, sl: 1.5, dl: 0.08 }]] },
    c_pillar: { lv: 0.62, jit: 0.04, gap: 0.15, L: [[0, 1, { f: 82, sh: 2, a: 0.12, s: 0.04, r: 0.16, sl: 2.2, fl: -1500 }], [0, 0.45, { f: 440, sh: 0, a: 0.1, r: 0.2, sl: 7 }]] },
    c_flurry: { lv: 0.5, jit: 0.08, gap: 0.15, L: [[0, 1, { f: 480, sh: 4, a: 0.008, r: 0.055, sl: 16, fl: 900 }], [0.065, 0.9, { f: 560, sh: 4, a: 0.008, r: 0.055, sl: 16, fl: 900 }], [0.13, 1, { f: 660, sh: 4, a: 0.008, r: 0.07, sl: 16, fl: 900 }]] },
    c_awaken: { lv: 0.95, dr: 1.6, rv: 0.5, jit: 0, gap: 0.5, L: [[0, 0.7, { f: 98, sh: 2, a: 0.34, r: 0.1, sl: 1.5, fl: -3000 }], [0, 0.35, { f: 400, sh: 4, a: 0.34, r: 0.06, sl: 12, fl: 800 }], [0.36, 1, { f: 86, r: 0.6, sl: -0.2 }], CRACK(500, 0.55, 0.6, -4500, 0.36), NOTE(0.36, 220, 0.3, 0.3, 0.6, 0.35), NOTE(0.36, 329.6, 0.3, 0.26, 0.6, 0.35), NOTE(0.36, 440, 0.3, 0.24, 0.5, 0.35), NOTE(0.36, 659.3, 0.3, 0.16, 0.5, 0.35)] },
    // 스킬이 맞는 순간
    h_slash: { lv: 0.58, dr: 2.2, jit: 0.1, gap: 0.085, L: [THUMP(150, 0.08, 0.8), CRACK(1300, 0.06, 0.9, 1100), [0, 0.45, { f: 1500, sh: 2, r: 0.07, sl: -18, fl: 900 }]] },
    h_heavy: { lv: 0.9, dr: 3, jit: 0.05, gap: 0.12, L: [THUMP(105, 0.36), CRACK(420, 0.24, 0.8, -2600), CRACK(1800, 0.05, 0.5, 900), [0, 0.3, { f: 210, sh: 5, sc: 0.7, r: 0.1, sl: -1.6 }]] },
    h_beam: { lv: 0.75, dr: 2.4, jit: 0.06, gap: 0.1, L: [THUMP(120, 0.2, 0.8), [0, 0.8, { f: 1250, sh: 2, r: 0.2, sl: -10, mod: 45, fl: -5000 }], CRACK(2200, 0.08, 0.4, 1500)] },
    h_ice: { lv: 0.62, dr: 1.8, jit: 0.08, gap: 0.1, L: [THUMP(180, 0.07, 0.6), CRACK(3200, 0.16, 0.9, 3000), [0.01, 0.55, { f: 2794, sh: 0, r: 0.22, pj: -698, pjt: 0.04, rep: 0.045 }]] },
    h_fire: { lv: 0.72, dr: 2.4, jit: 0.08, gap: 0.1, L: [THUMP(95, 0.24, 0.9), CRACK(240, 0.32, 1, -1700), CRACK(1400, 0.05, 0.4, 900)] },
    h_spirit: { lv: 0.58, dr: 1.6, jit: 0.08, gap: 0.1, L: [THUMP(140, 0.1, 0.7), [0, 0.8, { f: 392, sh: 1, r: 0.22, sl: -1.2, tr: 0.5, rep: 0.04, dl: 0.05 }], CRACK(1000, 0.05, 0.4, 800)] },
    h_pillar: { lv: 0.85, dr: 2.6, jit: 0.05, gap: 0.12, L: [THUMP(100, 0.34), CRACK(520, 0.3, 0.7, -3500), [0, 0.5, { f: 330, sh: 0, r: 0.3, sl: 5.5 }], CRACK(2400, 0.06, 0.4, 1600)] },
    h_flurry: { lv: 0.45, dr: 2, jit: 0.14, gap: 0.05, L: [THUMP(200, 0.045, 0.6), CRACK(1700, 0.035, 1, 1500), [0, 0.5, { f: 760, sh: 5, sc: 0.5, r: 0.03, sl: -9 }]] },
    // 괴물이 쓰러지고 골드가 떨어진다
    kill: { lv: 0.42, jit: 0.05, gap: 0.12, L: [[0, 0.8, { f: 380, sh: 0, r: 0.07, sl: 7 }], CRACK(700, 0.05, 0.4, 500), [0.035, 0.75, { f: 988, sh: 5, sc: 1, s: 0.04, r: 0.16, pj: 331, pjt: 0.05 }]] },
    hurt: { lv: 0.6, dr: 2.2, jit: 0.08, gap: 0.28, L: [THUMP(95, 0.13), CRACK(320, 0.09, 0.7, -1400), [0, 0.5, { f: 150, sh: 5, sc: 0.8, r: 0.14, sl: -1.2, bc: 0.15 }]] },
    block: { lv: 0.55, jit: 0.06, gap: 0.2, L: [[0, 1, { f: 1900, sh: 5, sc: 0.3, r: 0.08, pj: -640, pjt: 0.014, n: 0.25 }], CRACK(2600, 0.04, 0.6, 2000), BELL(0.005, 2637, 0.3, 0.35)] },
    tele: { lv: 0.6, jit: 0, gap: 0.6, L: [NOTE(0, 740, 0.09, 1, 1, 0.03), NOTE(0.15, 587, 0.09, 1, 1, 0.03), NOTE(0.3, 740, 0.09, 1, 1, 0.03), NOTE(0.45, 587, 0.14, 1, 1, 0.08)] },
    interrupt: { lv: 0.7, dr: 1.8, jit: 0.04, gap: 0.3, L: [[0, 1, { f: 280, sh: 2, r: 0.16, sl: 15, fl: -6000 }], CRACK(2000, 0.07, 0.6, 1200), THUMP(160, 0.1, 0.6)] },
    execute: { lv: 1, dr: 3, rv: 0.3, jit: 0.03, gap: 0.3, L: [THUMP(84, 0.55), CRACK(300, 0.55, 0.9, -2200), CRACK(1600, 0.06, 0.5, 1000), [0, 0.3, { f: 110, sh: 5, sc: 0.7, r: 0.3, sl: -0.3, bc: 0.3 }]] },
    boom: { lv: 0.7, dr: 2.6, jit: 0.08, gap: 0.15, L: [THUMP(100, 0.3), CRACK(380, 0.3, 0.9, -2400), CRACK(1500, 0.04, 0.4, 900)] },
    shatter: { lv: 0.85, dr: 2, rv: 0.25, jit: 0.04, gap: 0.3, L: [THUMP(120, 0.25, 0.8), CRACK(3400, 0.4, 1, 2800), [0.01, 0.6, { f: 3136, sh: 0, r: 0.4, pj: -784, pjt: 0.05, rep: 0.055 }], [0.03, 0.4, { f: 2093, sh: 0, r: 0.4, pj: -523, pjt: 0.06, rep: 0.07 }]] },
    orbs: { lv: 0.5, jit: 0.04, gap: 0.3, L: [[0, 1, { f: 440, sh: 0, r: 0.1, sl: 9, rep: 0.065 }], [0.13, 0.9, { f: 554, sh: 0, r: 0.1, sl: 9 }], [0.26, 0.8, { f: 659, sh: 0, r: 0.14, sl: 9 }]] },
    orbBurst: { lv: 0.55, jit: 0.08, gap: 0.12, L: [[0, 1, { f: 900, sh: 0, r: 0.1, sl: -12 }], CRACK(1800, 0.06, 0.5, 1200)] },
    seal: { lv: 0.6, jit: 0.03, gap: 0.3, L: [[0, 1, { f: 220, sh: 5, sc: 0.6, s: 0.06, r: 0.16, sl: -0.7, bc: 0.25 }], CRACK(2400, 0.03, 0.6, 1800, 0.1), [0.1, 0.7, { f: 82, sh: 1, r: 0.3 }]] },
    // 관리자
    boss: { lv: 1, dr: 2.2, rv: 0.45, jit: 0, gap: 1, L: [THUMP(92, 0.34), CRACK(300, 0.2, 0.5, -1500), [0.24, 0.9, { f: 92, r: 0.34, sl: -0.37 }], CRACK(300, 0.2, 0.45, -1500, 0.24), [0.48, 1, { f: 84, r: 0.6, sl: -0.2 }], CRACK(300, 0.4, 0.6, -1800, 0.48), [0.48, 0.5, { f: 55, sh: 2, a: 0.06, s: 0.5, r: 0.5, fl: -650 }], [0.48, 0.4, { f: 82.4, sh: 2, a: 0.06, s: 0.5, r: 0.5, fl: -800 }], [0.48, 0.28, { f: 130.8, sh: 2, a: 0.1, s: 0.45, r: 0.5, fl: -1100 }]] },
    bossDead: { lv: 1, dr: 2.4, rv: 0.4, jit: 0, gap: 1, L: [THUMP(96, 0.5), CRACK(340, 0.5, 0.9, -2600), [0.16, 0.8, { f: 80, r: 0.5, sl: -0.2 }], CRACK(600, 0.4, 0.6, -4000, 0.16), NOTE(0.3, 523.3, 0.07, 0.35, 0.6), NOTE(0.39, 659.3, 0.07, 0.35, 0.6), NOTE(0.48, 784, 0.07, 0.35, 0.6), NOTE(0.57, 1046.5, 0.3, 0.4, 0.6, 0.4)] },
    // 성장
    floor: { lv: 0.32, jit: 0.02, gap: 0.5, L: [[0, 1, { f: 659.3, sh: 5, sc: 0.5, s: 0.035, r: 0.1, pj: 220, pjt: 0.045 }]] },
    rank: { lv: 0.95, rv: 0.4, jit: 0, gap: 1, L: [NOTE(0, 523.3, 0.07, 0.5, 0.6), NOTE(0.1, 659.3, 0.07, 0.5, 0.6), NOTE(0.2, 784, 0.07, 0.5, 0.6), NOTE(0.3, 1046.5, 0.1, 0.55, 0.6, 0.12), NOTE(0.46, 1046.5, 0.5, 0.5, 0.6, 0.5), NOTE(0.46, 1318.5, 0.5, 0.4, 0.5, 0.5), NOTE(0.46, 1568, 0.5, 0.34, 0.5, 0.5), [0.46, 0.5, { f: 130.8, sh: 1, s: 0.4, r: 0.5 }], [0.46, 0.7, { f: 90, r: 0.4, sl: -0.25 }], CRACK(4000, 0.5, 0.25, 4000, 0.46)] },
    top: { lv: 1, rv: 0.5, jit: 0, gap: 2, L: [NOTE(0, 523.3, 0.1, 0.5, 0.6), NOTE(0.14, 523.3, 0.05, 0.5, 0.6), NOTE(0.24, 523.3, 0.05, 0.5, 0.6), NOTE(0.34, 659.3, 0.12, 0.5, 0.6), NOTE(0.5, 784, 0.12, 0.5, 0.6), NOTE(0.66, 698.5, 0.12, 0.5, 0.6), NOTE(0.82, 784, 0.12, 0.5, 0.6), NOTE(0.98, 1046.5, 0.6, 0.55, 0.6, 0.55), NOTE(0.98, 1318.5, 0.6, 0.4, 0.5, 0.55), NOTE(0.98, 1568, 0.6, 0.35, 0.5, 0.55), [0.98, 0.5, { f: 130.8, sh: 1, s: 0.55, r: 0.55 }], [0.98, 0.8, { f: 88, r: 0.6, sl: -0.2 }], CRACK(4000, 0.7, 0.25, 4000, 0.98)] },
    insight: { lv: 0.6, rv: 0.2, jit: 0.02, gap: 0.3, L: [BELL(0, 1318.5, 0.3, 1), BELL(0.07, 1661.2, 0.3, 0.9), BELL(0.14, 1975.5, 0.45, 0.9), [0.14, 0.3, { f: 3951, sh: 0, r: 0.3, dl: 0.07 }]] },
    ach: { lv: 0.7, rv: 0.25, jit: 0, gap: 0.6, L: [NOTE(0, 784, 0.06, 0.6, 0.5), NOTE(0.09, 1046.5, 0.06, 0.6, 0.5), NOTE(0.18, 1318.5, 0.25, 0.65, 0.5, 0.3), BELL(0.18, 2637, 0.5, 0.35), CRACK(5000, 0.3, 0.15, 5000, 0.18)] },
    od: { lv: 0.9, dr: 2, rv: 0.2, jit: 0.02, gap: 0.5, L: [[0, 0.8, { f: 140, sh: 2, a: 0.02, s: 0.16, r: 0.1, sl: 4.2, fl: -3600 }], [0.26, 1, { f: 96, r: 0.45, sl: -0.3 }], CRACK(700, 0.35, 0.6, -5000, 0.26), [0.26, 0.4, { f: 880, sh: 5, sc: 0.5, r: 0.3, sl: 1.6 }]] },
    ok: { lv: 0.8, rv: 0.25, jit: 0.02, gap: 0.15, L: [[0, 1, { f: 1245, sh: 5, sc: 0.3, r: 0.3, n: 0.15 }], BELL(0, 1865, 0.5, 0.5), CRACK(2800, 0.04, 0.7, 2000), THUMP(170, 0.08, 0.7), NOTE(0.1, 1046.5, 0.03, 0.4, 0.5, 0.06), NOTE(0.16, 1318.5, 0.03, 0.4, 0.5, 0.06), NOTE(0.22, 1568, 0.03, 0.4, 0.5, 0.06), NOTE(0.28, 2093, 0.1, 0.45, 0.5, 0.25)] },
    fail: { lv: 0.6, jit: 0.03, gap: 0.15, L: [[0, 1, { f: 170, sh: 5, sc: 0.8, r: 0.16, sl: -1.2, bc: 0.2 }], CRACK(500, 0.08, 0.6, -2000), [0.08, 0.7, { f: 300, sh: 1, r: 0.32, sl: -0.9 }]] },
    gate: { lv: 0.7, rv: 0.45, jit: 0.02, gap: 0.6, L: [[0, 1, { f: 440, sh: 0, a: 0.04, r: 0.55, pj: 220, pjt: 0.12, rep: 0.24, tr: 0.3, dl: 0.1 }], [0, 0.5, { f: 110, sh: 1, a: 0.1, s: 0.2, r: 0.5 }], [0.1, 0.4, { f: 1318.5, sh: 0, a: 0.05, r: 0.5, sl: 1, dl: 0.12 }], CRACK(3500, 0.5, 0.15, 3500, 0.05)] },
    item: { lv: 0.62, rv: 0.2, jit: 0.03, gap: 0.15, L: [[0, 0.7, { f: 2200, sh: 2, r: 0.16, sl: -7, fl: 1200 }], BELL(0.06, 1318.5, 0.35, 1), BELL(0.06, 1975.5, 0.35, 0.5), THUMP(160, 0.06, 0.5)] },
    regress: { lv: 0.85, rv: 0.45, jit: 0, gap: 1, L: [[0, 1, { f: 1500, sh: 1, a: 0.02, s: 0.3, r: 0.5, sl: -2.3, tr: 0.6, rep: 0.07, dl: 0.1 }], [0, 0.6, { f: 60, sh: 2, a: 0.5, r: 0.4, sl: 0.3, fl: -600 }], [0, 0.3, { f: 2400, sh: 4, a: 0.3, r: 0.5, sl: -3, fl: 2000 }], [0.8, 0.7, { f: 90, r: 0.5, sl: -0.25 }]] },
    down: { lv: 0.62, jit: 0, gap: 0.6, L: [NOTE(0, 440, 0.1, 1, 0.5, 0.06), NOTE(0.17, 349.2, 0.1, 1, 0.5, 0.06), NOTE(0.34, 293.7, 0.2, 1, 0.5, 0.3), [0.34, 0.8, { f: 73.4, sh: 1, s: 0.2, r: 0.3 }], THUMP(110, 0.2, 0.7)] },
    revive: { lv: 0.9, rv: 0.4, jit: 0, gap: 1, L: [THUMP(80, 0.2), [0.3, 1, { f: 80, r: 0.2, sl: -0.56 }], [0.5, 0.7, { f: 392, sh: 0, a: 0.1, r: 0.5, sl: 3, tr: 0.4, rep: 0.05 }], NOTE(0.6, 784, 0.3, 0.3, 0.5, 0.4), NOTE(0.6, 1174.7, 0.3, 0.25, 0.5, 0.4)] },
    // 누르는 소리
    click: { lv: 0.3, jit: 0.04, gap: 0.04, L: [[0, 1, { f: 1150, sh: 5, sc: 0.6, r: 0.028, sl: -8 }], CRACK(2500, 0.012, 0.6, 2000)] },
    tab: { lv: 0.28, jit: 0.03, gap: 0.04, L: [[0, 1, { f: 740, sh: 5, sc: 0.5, s: 0.012, r: 0.04, pj: 250, pjt: 0.018 }]] },
    speed: { lv: 0.45, jit: 0.02, gap: 0.1, L: [[0, 1, { f: 400, sh: 4, a: 0.01, r: 0.14, sl: 14, fl: 800 }], NOTE(0.06, 988, 0.03, 0.5, 0.5, 0.08)] },
    train: { lv: 0.42, jit: 0.06, gap: 0.05, L: [[0, 1, { f: 523.3, sh: 5, sc: 0.5, s: 0.02, r: 0.07, pj: 262, pjt: 0.03 }], THUMP(200, 0.04, 0.5)] },
    welcome: { lv: 0.6, rv: 0.4, jit: 0, gap: 1, L: [BELL(0, 659.3, 0.6, 1), BELL(0.12, 830.6, 0.6, 0.9), BELL(0.24, 987.8, 0.6, 0.9), BELL(0.36, 1318.5, 0.9, 1), [0, 0.5, { f: 164.8, sh: 1, a: 0.05, s: 0.3, r: 0.6 }]] }
  };

  // 위의 소리마다 덧붙이는 겹: 쇠가 부딪는 울림, 바람을 가르는 소리, 터지는 소리, 종. vr 은 칠 때마다 번갈아 나오는 변형의 수
  var ADD = {
    hit: { vr: 4, L: [SUB(0, 1, 170, 60, 0.09), FM(0, 0.5, 2100, CLANG, 2.5, 0.06), NZ(0, 0.3, 2600, 700, 0.07, { q: 0.8 })] },
    crit: { vr: 3, L: [FM(0, 0.6, 1400, COIN, 3, 0.3), NZ(0, 0.45, 6000, 1500, 0.12), SUB(0, 0.7, 170, 55, 0.2)] },
    c_slash: { vr: 2, L: [NZ(0, 0.9, 500, 5200, 0.12, { a: 0.05, q: 1.5 })] },
    h_slash: { vr: 3, L: [FM(0, 0.6, 2600, CLANG, 3, 0.14), NZ(0, 0.5, 5000, 900, 0.09)] },
    c_heavy: { L: [NZ(0, 0.8, 150, 900, 0.1, { a: 0.13, q: 1 })] },
    h_heavy: { vr: 2, L: [SUB(0, 1, 150, 38, 0.5), NZ(0, 0.8, 2500, 90, 0.5, { lp: 1 }), NZ(0.03, 0.4, 900, 300, 0.35, { q: 3 })] },
    c_beam: { L: [FM(0, 0.6, 330, 2, 4, 0.15, { a: 0.2, sl: 2 })] },
    h_beam: { vr: 2, L: [FM(0, 0.7, 880, 1.5, 5, 0.3), NZ(0, 0.5, 8000, 2000, 0.2), SUB(0, 0.6, 150, 50, 0.25)] },
    c_ice: { L: [FM(0, 0.6, 3136, COIN, 1, 0.4, { p: 3 }), FM(0.06, 0.5, 4186, COIN, 1, 0.4, { p: 3 })] },
    h_ice: { vr: 2, L: [NZ(0, 0.8, 9000, 5000, 0.2, { q: 2 }), FM(0, 0.5, 3520, CLANG, 2, 0.25), SUB(0, 0.6, 190, 70, 0.1)] },
    c_fire: { L: [NZ(0, 1, 300, 2500, 0.3, { a: 0.12, lp: 1 })] },
    h_fire: { vr: 2, L: [NZ(0, 1, 3000, 120, 0.45, { lp: 1 }), SUB(0, 0.9, 120, 40, 0.4, 12), NZ(0.05, 0.35, 5000, 2500, 0.3, { q: 4 })] },
    c_spirit: { L: [FM(0, 0.5, 392, 1.005, 3, 0.4, { a: 0.1 })] },
    h_spirit: { vr: 2, L: [NZ(0, 0.5, 1200, 300, 0.25, { q: 4 }), FM(0, 0.5, 587, 1.5, 2, 0.3), SUB(0, 0.5, 150, 60, 0.12)] },
    c_pillar: { L: [NZ(0, 0.7, 200, 3000, 0.15, { a: 0.12, q: 2 })] },
    h_pillar: { vr: 2, L: [SUB(0, 0.9, 140, 45, 0.45), FM(0, 0.7, 660, 2, 3, 0.5, { p: 2 }), NZ(0, 0.6, 4000, 200, 0.4, { lp: 1 })] },
    c_flurry: { L: [NZ(0, 0.6, 800, 4000, 0.05, { a: 0.01 }), NZ(0.065, 0.6, 900, 4400, 0.05, { a: 0.01 }), NZ(0.13, 0.7, 1000, 4800, 0.06, { a: 0.01 })] },
    h_flurry: { vr: 4, L: [FM(0, 0.5, 2400, CLANG, 2, 0.04)] },
    kill: { vr: 3, L: [FM(0.03, 0.7, 2637, COIN, 0.8, 0.18, { p: 3 }), FM(0.085, 0.6, 3520, COIN, 0.8, 0.22, { p: 3 }), NZ(0, 0.5, 1800, 200, 0.09, { lp: 1 })] },
    hurt: { vr: 2, L: [SUB(0, 1, 115, 45, 0.14), NZ(0, 0.6, 1500, 150, 0.15, { lp: 1 })] },
    block: { L: [FM(0, 0.8, 1800, CLANG, 4, 0.25)] },
    interrupt: { L: [FM(0, 0.6, 1500, CLANG, 4, 0.2), NZ(0, 0.5, 6000, 800, 0.12)] },
    execute: { L: [SUB(0, 1, 130, 30, 0.7, 9), NZ(0, 0.9, 5000, 80, 0.7, { lp: 1 }), FM(0, 0.5, 220, GONG, 6, 0.5)] },
    boom: { vr: 2, L: [NZ(0, 0.9, 3500, 100, 0.4, { lp: 1 }), SUB(0, 0.8, 130, 40, 0.35)] },
    shatter: { L: [NZ(0, 0.9, 9000, 3000, 0.45, { q: 2 }), FM(0.02, 0.5, 4186, CLANG, 2, 0.4), FM(0.07, 0.4, 5274, CLANG, 2, 0.4)] },
    orbBurst: { L: [NZ(0, 0.6, 3000, 400, 0.12, { lp: 1 }), FM(0, 0.4, 1568, COIN, 1, 0.2)] },
    seal: { L: [FM(0.1, 0.5, 147, GONG, 5, 0.5)] },
    boss: { L: [SUB(0, 0.9, 110, 32, 0.8, 8), SUB(0.48, 1, 100, 28, 1.0, 6), NZ(0.48, 0.7, 2500, 60, 1.0, { lp: 1 }), FM(0.48, 0.35, 110, GONG, 5, 1.0)] },
    bossDead: { L: [SUB(0, 1, 140, 30, 0.9, 8), NZ(0, 0.9, 6000, 80, 0.9, { lp: 1 }), FM(0.3, 0.4, 1046.5, COIN, 1.2, 0.8, { p: 3 }), FM(0.57, 0.4, 2093, COIN, 1, 0.9, { p: 3 })] },
    floor: { L: [FM(0, 0.5, 1318.5, COIN, 0.8, 0.25, { p: 3 })] },
    rank: { L: [NZ(0, 0.4, 300, 5000, 0.05, { a: 0.44, q: 2 }), FM(0.46, 0.5, 1046.5, COIN, 1.5, 1, { p: 3 }), SUB(0.46, 0.6, 100, 40, 0.6, 10), NZ(0.46, 0.3, 9000, 4000, 0.8, { p: 3 })] },
    top: { L: [FM(0.98, 0.5, 1046.5, COIN, 1.5, 1.1, { p: 3 }), SUB(0.98, 0.6, 100, 40, 0.7, 10), NZ(0.98, 0.3, 9000, 4000, 1, { p: 3 })] },
    insight: { L: [NZ(0, 0.4, 7000, 9000, 0.5, { p: 3 }), FM(0.14, 0.5, 2637, COIN, 1, 0.6, { p: 3 })] },
    ach: { L: [FM(0.18, 0.5, 1568, COIN, 1, 0.7, { p: 3 })] },
    od: { L: [NZ(0, 0.8, 200, 4000, 0.05, { a: 0.25, q: 2 }), SUB(0.26, 1, 150, 36, 0.6, 10), NZ(0.26, 0.8, 5000, 150, 0.55, { lp: 1 })] },
    ok: { L: [FM(0, 1, 1100, CLANG, 5, 0.5), FM(0, 0.6, 2750, GONG, 3, 0.3)] },
    fail: { L: [NZ(0, 0.6, 900, 120, 0.2, { lp: 1 }), FM(0, 0.4, 180, GONG, 5, 0.25)] },
    gate: { L: [NZ(0, 0.5, 300, 2500, 0.4, { a: 0.3, q: 3 }), FM(0.1, 0.4, 880, 1.005, 4, 0.6, { a: 0.1 })] },
    item: { L: [FM(0.06, 0.6, 1975.5, COIN, 1, 0.5, { p: 3 })] },
    regress: { L: [NZ(0, 0.6, 6000, 200, 0.9, { a: 0.05, q: 3 })] },
    down: { L: [SUB(0.34, 0.7, 90, 30, 0.5, 8)] },
    revive: { L: [NZ(0.5, 0.4, 400, 6000, 0.3, { a: 0.3, q: 2 })] },
    train: { vr: 3, L: [FM(0, 0.5, 1568, COIN, 0.6, 0.1, { p: 3 })] },
    welcome: { L: [NZ(0, 0.3, 5000, 9000, 0.8, { a: 0.3, p: 3 })] }
  };
  Object.keys(ADD).forEach(function (k) { DEFS[k].L = DEFS[k].L.concat(ADD[k].L); if (ADD[k].vr) DEFS[k].vr = ADD[k].vr; });
  // 성좌의 시선(하늘에서 내려오는 맑은 종), 후원을 받는 순간, 의뢰 완료(도장 + 세 음), 황금 변이종(동전이 쏟아진다)
  DEFS.gaze = { lv: 0.6, rv: 0.45, jit: 0, gap: 1, L: [FM(0, 0.8, 1318.5, COIN, 1, 0.5, { p: 3 }), FM(0.1, 0.8, 1661.2, COIN, 1, 0.5, { p: 3 }), FM(0.2, 0.8, 1975.5, COIN, 1, 0.5, { p: 3 }), FM(0.3, 1, 2637, COIN, 1, 0.9, { p: 3 }), NZ(0, 0.25, 6000, 10000, 0.7, { a: 0.3, p: 3 }), [0, 0.3, { f: 329.6, sh: 1, a: 0.2, s: 0.3, r: 0.5 }]] };
  DEFS.gazeTake = { lv: 0.92, rv: 0.45, jit: 0, gap: 0.5, L: [SUB(0, 1, 120, 45, 0.5), NZ(0, 0.5, 300, 7000, 0.5, { a: 0.12, q: 2 }), FM(0.1, 0.5, 523.3, 2, 1.5, 0.9, { p: 2 }), FM(0.1, 0.45, 659.3, 2, 1.5, 0.9, { p: 2 }), FM(0.1, 0.45, 784, 2, 1.5, 0.9, { p: 2 }), FM(0.1, 0.4, 1046.5, 2, 1.5, 0.9, { p: 2 }), FM(0.2, 0.4, 3136, COIN, 0.8, 0.7, { p: 3 }), FM(0.3, 0.35, 4186, COIN, 0.8, 0.7, { p: 3 })] };
  DEFS.quest = { lv: 0.65, rv: 0.2, jit: 0.01, gap: 0.2, L: [SUB(0, 1, 180, 70, 0.1), NZ(0, 0.5, 2000, 300, 0.06, { lp: 1 }), FM(0.05, 0.6, 784, COIN, 1, 0.3, { p: 3 }), FM(0.13, 0.6, 987.8, COIN, 1, 0.3, { p: 3 }), FM(0.21, 0.7, 1318.5, COIN, 1, 0.45, { p: 3 })] };
  DEFS.gold = { lv: 0.8, rv: 0.3, jit: 0.02, gap: 0.3, L: [SUB(0, 0.8, 150, 60, 0.15), NZ(0, 0.3, 8000, 5000, 0.4, { p: 3 }), FM(0, 0.7, 2637, COIN, 0.8, 0.25, { p: 3 }), FM(0.05, 0.6, 3136, COIN, 0.8, 0.25, { p: 3 }), FM(0.1, 0.6, 3520, COIN, 0.8, 0.25, { p: 3 }), FM(0.16, 0.6, 2794, COIN, 0.8, 0.25, { p: 3 }), FM(0.23, 0.6, 4186, COIN, 0.8, 0.3, { p: 3 }), FM(0.31, 0.6, 3520, COIN, 0.8, 0.4, { p: 3 })] };

  // 직접 공격(가볍게 긋는 소리), 일섬(쇠가 크게 울린다), 공방에서 물건이 완성될 때, 만든 것을 쓸 때
  DEFS.tap = { lv: 0.34, jit: 0.07, gap: 0.04, L: [NZ(0, 0.5, 2600, 900, 0.05, { q: 1 }), FM(0, 0.3, 2200, CLANG, 2, 0.03)] };
  DEFS.fin = { lv: 0.88, rv: 0.3, jit: 0.03, gap: 0.15, L: [SUB(0, 1, 150, 42, 0.32), FM(0, 0.6, 1800, CLANG, 3, 0.22), NZ(0, 0.6, 5200, 500, 0.2)] };
  DEFS.craft = { lv: 0.62, rv: 0.22, jit: 0.03, gap: 0.2, L: [FM(0, 0.5, 1568, COIN, 1, 0.3, { p: 3 }), FM(0.08, 0.5, 2093, COIN, 1, 0.35, { p: 3 }), SUB(0, 0.6, 170, 60, 0.1)] };
  DEFS.potion = { lv: 0.7, rv: 0.3, jit: 0.03, gap: 0.2, L: [NZ(0, 0.45, 500, 6000, 0.35, { a: 0.1, q: 2 }), FM(0.08, 0.5, 784, 2, 1.5, 0.5, { p: 2 }), FM(0.16, 0.5, 1174.7, 2, 1.5, 0.5, { p: 2 })] };

  DEFS.plate = { lv: .56, gap: .16, rv: .12, L: [SUB(0,1,135,62,.16,5), FM(0,.48,355,CLANG,2.2,.19)] };
  DEFS.breach = { lv: .82, gap: .25, rv: .2, L: [FM(0,.7,523,COIN,1.4,.25), FM(.085,.9,784,COIN,1.2,.42)] };
  DEFS.deep = { lv: .87, gap: 1, rv: .42, jit: 0, L: DEFS.regress.L.concat([.64,.99,1.34].map(function (t) { return FM(t,.85,196,COIN,2.5,.68); })) };
  // 미래의 나 (2026-11-20, 모두 코드로 만든 소리): 들어설 때 차오르다 터지는 소리, 힘이 빠져나가며 낮게 가라앉는 소리
  DEFS.visIn = { lv: 0.92, rv: 0.5, jit: 0, gap: 1, L: [NZ(0, 0.6, 200, 7000, 0.1, { a: 0.9, q: 2.5 }), FM(0, 0.5, 110, 2, 3, 0.15, { a: 0.9, sl: 1.1 }), SUB(0.95, 1, 170, 34, 0.9, 8), NZ(0.95, 0.7, 5000, 90, 0.8, { lp: 1 }), FM(0.95, 0.4, 784, COIN, 1.2, 1.0, { p: 3 })] };
  DEFS.visDrain = { lv: 0.8, rv: 0.4, jit: 0, gap: 1, L: [FM(0, 0.8, 880, 1.5, 2, 1.5, { sl: -0.55, p: 1.5 }), NZ(0, 0.45, 6000, 120, 1.5, { q: 2, p: 1.5 }), SUB(1.25, 0.9, 90, 30, 0.6, 8)] };

  // 해외 긴급 요청이 들어올 때의 경보 (코드로 만든 소리): 높고 낮은 두 음이 번갈아 울린다
  DEFS.sos = { lv: 0.7, rv: 0.3, jit: 0, gap: 1, L: [NOTE(0, 932.3, 0.11, 1, 1, 0.04), NOTE(0.19, 698.5, 0.11, 1, 1, 0.04), NOTE(0.38, 932.3, 0.11, 1, 1, 0.04), NOTE(0.57, 698.5, 0.11, 1, 1, 0.04), NOTE(0.76, 932.3, 0.16, 1, 1, 0.2), SUB(0, 0.7, 120, 50, 0.3)] };

  /* v13:begin 타격 한 번을 세 겹으로 (도트 그림 방식에서만 쓴다. 예전 그림 방식과 창 시험은 hit, crit, h_* 를 그대로 쓴다)
     몸통 p_*: 50~170Hz 의 낮은 펀치, 세기 0~4. 어택 a_*: 첫 30밀리초의 날카로운 소리, 계열과 원소. 장식 s_*: 뜻을 알리는 높은 소리 */
  DEFS.p_light = { lv: 0.36, dr: 2, jit: 0.04, gap: 0.05, vr: 3, L: [THUMP(170, 0.05, 0.9), CRACK(700, 0.02, 0.35, 500)] };
  DEFS.p_mid = { lv: 0.5, dr: 2.4, jit: 0.04, gap: 0.07, vr: 3, L: [THUMP(140, 0.1), SUB(0, 0.5, 150, 60, 0.08)] };
  DEFS.p_heavy = { lv: 0.72, dr: 2.8, rv: 0.15, jit: 0.04, gap: 0.1, vr: 3, L: [THUMP(105, 0.2), SUB(0, 0.8, 120, 48, 0.18), CRACK(380, 0.12, 0.5, -2400)] };
  DEFS.p_final = { lv: 0.92, dr: 3, rv: 0.3, jit: 0.03, gap: 0.2, vr: 3, L: [THUMP(84, 0.34), SUB(0, 1, 110, 38, 0.32, 10), CRACK(300, 0.3, 0.7, -2200), [0.02, 0.35, { f: 60, sh: 2, r: 0.3, sl: -0.2 }]] };
  DEFS.a_metal = { lv: 0.5, dr: 2, jit: 0.08, gap: 0.05, vr: 3, L: [CRACK(1600, 0.03, 0.8, 1300), FM(0, 0.55, 1150, CLANG, 3, 0.09)] };
  DEFS.a_arcane = { lv: 0.48, jit: 0.08, gap: 0.05, vr: 3, L: [NZ(0, 0.8, 600, 3200, 0.07, { q: 2 }), FM(0, 0.35, 880, 2, 2, 0.06)] };
  DEFS.a_frost = { lv: 0.46, jit: 0.08, gap: 0.05, vr: 3, L: [CRACK(3600, 0.04, 0.7, 3200), FM(0.004, 0.45, 2349, COIN, 1.5, 0.1, { p: 3 })] };
  DEFS.a_volt = { lv: 0.48, jit: 0.08, gap: 0.05, vr: 3, L: [NZ(0, 0.9, 7000, 1500, 0.05, { q: 1 }), [0, 0.4, { f: 1250, sh: 2, r: 0.05, mod: 60, fl: -5000 }]] };
  DEFS.a_shade = { lv: 0.44, jit: 0.1, gap: 0.04, vr: 3, L: [NZ(0, 0.8, 5200, 900, 0.035, { q: 1 }), NZ(0.012, 0.35, 400, 160, 0.09, { lp: 1 })] };
  DEFS.a_spirit = { lv: 0.44, jit: 0.07, gap: 0.05, vr: 3, L: [[0, 0.6, { f: 392, sh: 1, r: 0.14, sl: -1.2, tr: 0.4, rep: 0.03 }], CRACK(900, 0.03, 0.4, 700), [0, 0.3, { f: 196, sh: 1, r: 0.16 }]] };
  DEFS.s_crit = { lv: 0.55, jit: 0.02, gap: 0.08, L: [[0.012, 0.8, { f: 1760, sh: 1, r: 0.22, pj: 880, pjt: 0.035, dl: 0.045 }], FM(0.012, 0.3, 3520, COIN, 0.8, 0.12, { p: 3 })] };
  DEFS.s_weak = { lv: 0.5, jit: 0.01, gap: 0.1, L: [FM(0, 0.8, 2637, COIN, 1, 0.3, { p: 3 })] };
  DEFS.s_chain = { lv: 0.42, jit: 0, gap: 0.03, L: [FM(0, 0.7, 1318.5, COIN, 1.2, 0.08, { p: 3 }), NZ(0, 0.25, 6000, 3000, 0.03, { q: 1 })] };
  DEFS.s_break = { lv: 0.9, dr: 2, rv: 0.35, jit: 0.02, gap: 0.3, L: [CRACK(3000, 0.32, 1, 2600), FM(0.01, 0.6, 1568, CLANG, 4, 0.5), SUB(0, 0.8, 160, 50, 0.3)] };
  DEFS.s_enrage = { lv: 0.85, dr: 2.2, rv: 0.4, jit: 0, gap: 0.6, L: [SUB(0, 1, 70, 32, 0.7, 8), NZ(0, 0.5, 200, 900, 0.5, { a: 0.05, lp: 1 }), FM(0.05, 0.4, 110, 1.5, 4, 0.6, { sl: -0.4 })] };
  DEFS.s_setproc = { lv: 0.4, jit: 0.02, gap: 0.12, L: [FM(0, 0.7, 1046.5, COIN, 1, 0.16, { p: 3 }), FM(0.05, 0.5, 1568, COIN, 1, 0.14, { p: 3 })] };
  /* v13:end */
  // 녹음된 효과음 (sfx-samples.js). 있으면 그 소리를 바탕으로 쓰고, 코드로 만든 겹은 낮은 울림과 쇠 울림 같은 덧붙임만 남긴다
  var SMP = root.SFX_SAMPLES || null, smpCache = {};
  function sample(name, idx) {
    var key = name + ':' + idx; if (smpCache[key]) return smpCache[key];
    var str = SMP.s[name][idx], bin, n, i, out, src, k, x;
    if (typeof atob === 'function') { bin = atob(str); n = bin.length >> 1; src = new Float32Array(n); for (i = 0; i < n; i++) { x = bin.charCodeAt(i * 2) | (bin.charCodeAt(i * 2 + 1) << 8); src[i] = (x > 32767 ? x - 65536 : x) / 32768; } }
    else { bin = Buffer.from(str, 'base64'); n = bin.length >> 1; src = new Float32Array(n); for (i = 0; i < n; i++) src[i] = bin.readInt16LE(i * 2) / 32768; }
    k = SMP.sr / SR; out = new Float32Array(Math.floor((n - 1) / k));   // 재생 속도에 맞춰 늘린다
    for (i = 0; i < out.length; i++) { x = i * k; var i0 = Math.floor(x); out[i] = src[i0] + (src[i0 + 1] - src[i0]) * (x - i0); }
    return (smpCache[key] = out);
  }
  if (SMP) Object.keys(SMP.s).forEach(function (k) { if (DEFS[k]) DEFS[k].vr = Math.max(DEFS[k].vr || 1, SMP.s[k].length); });
  // 여러 겹을 하나로 섞고, 눌러서 단단하게 만든 뒤 크기를 맞춘다. v 는 변형 번호 (0이 기본, 1부터는 높이를 조금씩 달리한다)
  function render(name, v) {
    var d = DEFS[name], parts = [], n = 0, i, k, out, peak = 0, dr = d.dr || 0, norm, o, c, j;
    vSeed = 7 + name.length * 131 + name.charCodeAt(0) * 17 + (v || 0) * 977;
    var real = SMP && SMP.s[name] ? sample(name, (v || 0) % SMP.s[name].length) : null;
    if (real) { parts.push([0, 1, real]); n = real.length; }
    for (k = 0; k < d.L.length; k++) {
      o = d.L[k][2];
      if (real && !o.g) continue;   // 녹음된 소리가 있으면 옛 음색의 겹은 뺀다
      if (!o.g && o.sh === 5) o = { g: 'fm', f: o.f, ratio: 3.5, idx: 0.8, r: Math.max(0.06, (o.s || 0) + o.r), p: 3 };   // 네모파 삑 소리는 맑은 종으로 바꾼다
      if (v) { c = {}; for (j in o) c[j] = o[j]; j = 1 + 0.07 * vrnd(); if (c.f) c.f *= j; if (c.f0) { c.f0 *= j; c.f1 *= j; } o = c; }
      var b = o.g ? gen(o) : zz(o), at = Math.round(d.L[k][0] * SR); parts.push([at, d.L[k][1] * (real ? 0.55 : 1), b]); n = Math.max(n, at + b.length);
    }
    out = new Float32Array(n);
    for (k = 0; k < parts.length; k++) for (i = 0; i < parts[k][2].length; i++) out[parts[k][0] + i] += parts[k][2][i] * parts[k][1];
    for (i = 0; i < n; i++) peak = Math.max(peak, Math.abs(out[i]));
    if (dr && peak) { norm = Math.tanh(dr); for (i = 0; i < n; i++) out[i] = Math.tanh(out[i] / peak * dr) / norm; peak = 1; }
    if (peak) for (i = 0; i < n; i++) out[i] *= d.lv / peak;
    for (i = 0, k = Math.min(n, 220); i < k; i++) out[n - 1 - i] *= i / k;   // 끝이 딱 끊기지 않게
    return out;
  }

  // ---------- 배경 음악: 구역마다 조와 빠르기가 다른 16마디 곡을 만들어 되풀이한다 ----------
  // 앞 여덟 마디는 단출하게, 뒤 여덟 마디는 북과 화음 가락이 더해져 꽉 차게 간다.
  // 악기: 현악 합주(여러 톱니파를 살짝 어긋나게 겹쳐 거른 것), 뜯는 줄(하프), 걸러 낸 가락 악기, 종, 큰북.
  // 이 함수는 바깥의 것을 쓰지 않는다 (브라우저에서는 통째로 뒤쪽 일꾼(Worker)에게 넘겨, 곡을 만드는 동안 화면이 멈추지 않게 한다)
  function MUSIC() {
    var MSR = 32000, PI2 = Math.PI * 2;
    var DEG = { i: [0, 'm'], III: [3, 'M'], iv: [5, 'm'], V: [7, 'M'], VI: [8, 'M'], VII: [10, 'M'] };
    var SONGS = {
      title: { key: 0, bpm: 72, prog: ['i', 'VI', 'III', 'VII', 'i', 'VI', 'iv', 'V'], style: 'calm' },
      z0: { key: 0, bpm: 96, prog: ['i', 'VI', 'III', 'VII', 'i', 'VI', 'iv', 'V'], style: 'march' },
      z1: { key: 5, bpm: 100, prog: ['i', 'III', 'VII', 'iv', 'i', 'III', 'VI', 'V'], style: 'march' },
      z2: { key: 7, bpm: 104, prog: ['i', 'VII', 'VI', 'VII', 'i', 'VII', 'VI', 'V'], style: 'march' },
      z3: { key: -3, bpm: 90, prog: ['i', 'iv', 'VI', 'III', 'i', 'iv', 'VII', 'i'], style: 'calm' },
      z4: { key: 3, bpm: 108, prog: ['i', 'VI', 'VII', 'i', 'iv', 'VI', 'VII', 'V'], style: 'march' },
      z5: { key: -2, bpm: 114, prog: ['i', 'VI', 'III', 'VII', 'iv', 'V', 'i', 'i'], style: 'march' }
    };
    ['z0', 'z1', 'z2', 'z3', 'z4', 'z5'].forEach(function (z, n) { SONGS['b' + n] = { key: SONGS[z].key, bpm: 138, prog: ['i', 'i', 'VI', 'VII', 'i', 'i', 'iv', 'V'], style: 'boss' }; });
    var MOTIF = [   // 가락: [칸, 길이, 화음 구성음 번호(0 근음 1 3음 2 5음 3 높은 근음 4 높은 3음)]
      [[0, 3, 2], [3, 1, 3], [4, 4, 4], [8, 2, 3], [10, 2, 2], [12, 4, 3]],
      [[0, 6, 4], [6, 2, 3], [8, 4, 2], [12, 2, 3], [14, 2, 4]],
      [[0, 2, 3], [2, 2, 4], [4, 2, 3], [6, 2, 2], [8, 8, 3]],
      [[0, 4, 2], [4, 4, 3], [8, 8, 4]]
    ];
    var MORDER = [0, 1, 0, 2, 0, 1, 2, 3], DRUMS = { kick: 1, snare: 1, hat: 1, tom: 1, crash: 1 };
    function hz(n) { return 440 * Math.pow(2, n / 12); }
    function fold(n, top) { while (n > top) n -= 12; while (n <= top - 12) n += 12; return n; }
    // 곡의 음표 목록: [성부, 시작 칸, 길이(칸), 음 높이(가 음에서 반음 수; 북은 종류 번호)]. 점검에서 음계에 맞는지 볼 수 있게 따로 만든다
    function notes(key) {
      var sg = SONGS[key], out = [], bar, st, k, boss = sg.style === 'boss', calm = sg.style === 'calm';
      for (bar = 0; bar < 16; bar++) {
        var full = bar >= 8, pb = bar % 8, dg = DEG[sg.prog[pb]], rootN = sg.key + dg[0], tones = dg[1] === 'm' ? [0, 3, 7, 12, 15] : [0, 4, 7, 12, 16], b0 = bar * 16;
        var bs = fold(rootN - 24, -17), ld = fold(rootN, 3), ar = ld - 12;
        if (boss) for (st = 0; st < 16; st += 2) out.push(['bass', b0 + st, 2, bs + (st % 8 === 4 ? 12 : st === 14 ? 7 : 0)]);
        else if (calm) { out.push(['bass', b0, 8, bs]); out.push(['bass', b0 + 8, 8, bs + 7]); }
        else [[0, 3, 0], [3, 3, 0], [6, 2, 12], [8, 3, 0], [11, 3, 7], [14, 2, 12]].forEach(function (q) { out.push(['bass', b0 + q[0], q[1], bs + q[2]]); });
        for (k = 0; k < 3; k++) out.push(['pad', b0, 16, ar + tones[k]]);
        if (full) out.push(['pad', b0, 16, ar + 12 + tones[k = pb % 3]]);
        var ap = [0, 1, 2, 3, 2, 1], step = calm ? 2 : 1;
        for (st = 0; st < 16; st += step) out.push(['arp', b0 + st, step, ar + 12 + tones[ap[(st / step) % 6]] - (calm ? 0 : 12)]);
        if (boss || full || pb >= 4) MOTIF[MORDER[pb]].forEach(function (q) {   // 가락은 다섯째 마디부터 들어오고, 뒤 여덟 마디에서는 화음 가락이 따라붙는다
          var up = full && pb >= 4 && !boss ? 12 : 0;
          if (boss && q[1] > 4) { out.push(['lead', b0 + q[0], 2, ld + tones[q[2]]]); out.push(['lead', b0 + q[0] + 3, 2, ld + tones[q[2]]]); out.push(['lead', b0 + q[0] + 6, 2, ld + tones[Math.max(0, q[2] - 1)]]); }
          else out.push(['lead', b0 + q[0], q[1], ld + tones[q[2]] + up]);
          if (full && q[1] >= 2) out.push(['lead2', b0 + q[0], q[1], ld + tones[Math.max(0, q[2] - 1)]]);
        });
        if (calm || pb === 0) out.push(['bell', b0, 16, ld + 12 + tones[calm ? (pb % 2 ? 2 : 0) : 0]]);
        if (pb === 0) out.push(['crash', b0, 16, 0]);
        for (st = 0; st < 16; st++) {
          if (boss) {
            if (st % 4 === 0 || st === 14) out.push(['kick', b0 + st, 1, 0]); if (st === 4 || st === 12 || (pb === 7 && st >= 12)) out.push(['snare', b0 + st, 1, 0]); out.push(['hat', b0 + st, 1, st % 2 ? 1 : 0]);
            if (full && (st === 0 || st === 6 || st === 10)) out.push(['tom', b0 + st, 4, st === 0 ? 3 : 1]);
          } else if (calm) {
            if (st === 0) out.push(['kick', b0 + st, 1, 0]); if (st === 4 || st === 12) out.push(['hat', b0 + st, 1, 1]);
            if (full && st === 8) out.push(['tom', b0 + st, 4, 3]);
          } else {
            if (st === 0 || st === 8 || (pb % 4 === 3 && st === 11)) out.push(['kick', b0 + st, 1, 0]); if ((full || pb >= 4) && (st === 4 || st === 12)) out.push(['snare', b0 + st, 1, 0]); if (st % 2 === 0) out.push(['hat', b0 + st, 1, st % 4 === 2 ? 1 : 0]);
            if (pb === 7 && st >= 12) out.push(['tom', b0 + st, 3, st - 12]);
            if (full && st === 0) out.push(['tom', b0 + st, 4, 3]);
          }
        }
      }
      return out;
    }
    // 잔향: 빗 모양 거름 넷과 통과 거름 둘. 두 바퀴 돌려서 되풀이 이음매에도 꼬리가 이어지게 한다
    function reverb(x, N, off) {
      var out = new Float32Array(N), tmp = new Float32Array(N), cb = [810, 862, 927, 984], apd = [404, 160], c, i, pass, D, buf, k, lp, y;
      for (c = 0; c < 4; c++) {
        D = cb[c] + off; buf = new Float32Array(D); k = 0; lp = 0;
        for (pass = 0; pass < 2; pass++) for (i = 0; i < N; i++) { y = buf[k]; lp += (y - lp) * 0.42; buf[k] = x[i] + lp * 0.82; if (++k >= D) k = 0; if (pass) tmp[i] += y * 0.25; }
      }
      for (c = 0; c < 2; c++) {
        D = apd[c] + off; buf = new Float32Array(D); k = 0;
        for (pass = 0; pass < 2; pass++) for (i = 0; i < N; i++) { var d0 = buf[k]; y = d0 - 0.5 * tmp[i]; buf[k] = tmp[i] + 0.5 * y; if (++k >= D) k = 0; if (pass) out[i] = y; }
        if (c === 0) { tmp.set(out); }
      }
      return out;
    }
    function song(key) {
      var sg = SONGS[key], stepN = Math.round(MSR * 60 / sg.bpm / 4), N = stepN * 256, L = new Float32Array(N), R = new Float32Array(N), sL = new Float32Array(N), sR = new Float32Array(N),
        list = notes(key), seed = 12345, i, peak = 0, calm = sg.style === 'calm', boss = sg.style === 'boss';
      var rnd = function () { seed = (seed * 1664525 + 1013904223) % 4294967296; return seed / 2147483648 - 1; };
      var VOL = { bass: 0.34, pad: 0.07, arp: 0.2, lead: 0.17, lead2: 0.085, bell: 0.1, kick: 0.72, snare: 0.3, hat: 0.07, tom: 0.5, crash: 0.1 };
      // 소리를 왼쪽·오른쪽에 나눠 싣고, 일부를 잔향으로 보낸다
      var put = function (idx, s, pan, send) { idx %= N; var gl = pan > 0 ? 1 - pan : 1, gr = pan < 0 ? 1 + pan : 1; L[idx] += s * gl; R[idx] += s * gr; if (send) { sL[idx] += s * gl * send; sR[idx] += s * gr * send; } };
      list.forEach(function (q, qi) {
        var v = q[0], at = q[1] * stepN, len = q[2] * stepN, f = hz(q[3]), g = VOL[v], n, j, ph = 0, ph2 = 0, ph3 = 0, e, s, lp = 0, lp2 = 0, last = 0, t, a, x;
        if (v === 'kick') { n = Math.round(MSR * 0.3); for (j = 0; j < n; j++) { t = j / MSR; ph += PI2 * (44 + 120 * Math.exp(-t * 30)) / MSR; put(at + j, (Math.sin(ph) * Math.exp(-t * 11) + (j < 90 ? rnd() * 0.5 * (1 - j / 90) * Math.min(1, j / 8) : 0)) * g, 0, 0.05); } return; }
        if (v === 'snare') { n = Math.round(MSR * 0.22); for (j = 0; j < n; j++) { t = j / MSR; s = rnd(); lp += (s - lp) * 0.55; x = lp - lp2; lp2 += (lp - lp2) * 0.08; ph += PI2 * (180 + 60 * Math.exp(-t * 40)) / MSR; put(at + j, (x * 1.1 * Math.exp(-t * 19) + Math.sin(ph) * 0.5 * Math.exp(-t * 34)) * g, 0.1, 0.3); } return; }
        if (v === 'hat') { n = Math.round(MSR * (q[3] ? 0.09 : 0.035)); for (j = 0; j < n; j++) { t = j / MSR; s = rnd(); e = s - last; last = s; put(at + j, e * 0.6 * Math.exp(-t * (q[3] ? 42 : 110)) * g * (q[3] ? 1.2 : 1) * Math.min(1, j / 6), 0.3, 0.1); } return; }
        if (v === 'tom') { var tf = [150, 126, 104, 72][q[3]] || 72; n = Math.round(MSR * (q[3] === 3 ? 0.9 : 0.45)); for (j = 0; j < n; j++) { t = j / MSR; ph += PI2 * tf * (0.62 + 0.38 * Math.exp(-t * 9)) / MSR; s = rnd(); lp += (s - lp) * 0.06; put(at + j, (Math.sin(ph) * Math.exp(-t * (q[3] === 3 ? 4.2 : 8)) + lp * 2.2 * Math.exp(-t * 46)) * g * (q[3] === 3 ? 1.15 : 0.8), q[3] === 3 ? 0 : -0.45 + q[3] * 0.3, 0.4); } return; }
        if (v === 'crash') { n = Math.round(MSR * 1.9); for (j = 0; j < n; j++) { t = j / MSR; s = rnd(); e = s - last; last = s; lp += (e - lp) * 0.6; put(at + j, lp * Math.exp(-t * 2.6) * g * Math.min(1, j / 60), -0.2, 0.5); } return; }
        if (v === 'bell') { n = Math.round(MSR * 2.2); for (j = 0; j < n; j++) { t = j / MSR; e = Math.exp(-t * 2.4); ph += PI2 * f / MSR; ph2 += PI2 * f * 3.5 / MSR; put(at + j, Math.sin(ph + 1.3 * e * Math.sin(ph2)) * e * g * Math.min(1, j / 40), 0.25, 0.6); } return; }
        if (v === 'arp') {   // 뜯는 줄
          var D = Math.max(2, Math.round(MSR / f)), dl = new Float32Array(D), k2 = 0, pn = (q[1] % 2 ? 0.5 : -0.5), nx;
          for (j = 0; j < D; j++) { s = rnd(); last += (s - last) * 0.55; dl[j] = last; }
          n = Math.max(len, Math.round(MSR * 0.9));
          for (j = 0; j < n; j++) { x = dl[k2]; nx = dl[k2 + 1 >= D ? 0 : k2 + 1]; dl[k2] = (x + nx) * 0.498; if (++k2 >= D) k2 = 0; put(at + j, x * g * (j > n - 800 ? (n - j) / 800 : 1) * Math.min(1, j / 12), pn, 0.4); }
          return;
        }
        if (v === 'pad') {   // 현악 합주: 톱니파 셋을 살짝 어긋나게 겹치고 높은 소리를 걸러 낸다. 천천히 들어오고 천천히 사라진다
          var atk = Math.round(MSR * 0.28), rel = Math.round(MSR * 0.5), fc = 1 - Math.exp(-PI2 * (1100 + 700 * Math.sin(PI2 * q[1] / 256)) / MSR), pp = [-0.55, 0.1, 0.55, -0.2][qi % 4];
          n = len + rel; ph = rnd(); ph2 = rnd(); ph3 = rnd();
          for (j = 0; j < n; j++) {
            ph += f * 0.9955 / MSR; ph2 += f / MSR; ph3 += f * 1.0045 / MSR;
            s = (ph - Math.floor(ph)) + (ph2 - Math.floor(ph2)) + (ph3 - Math.floor(ph3)) - 1.5; lp += (s - lp) * fc; lp2 += (lp - lp2) * fc;
            e = j < atk ? j / atk : j < len ? 1 : 1 - (j - len) / rel;
            put(at + j, lp2 * e * g * (1 + 0.12 * Math.sin(PI2 * 5.1 * j / MSR)), pp, 0.55);
          }
          return;
        }
        if (v === 'bass') {
          n = len + Math.round(MSR * 0.05);
          for (j = 0; j < n; j++) {
            t = j / MSR; ph += f / MSR; x = ph - Math.floor(ph); a = 1 - Math.exp(-PI2 * (170 + 1000 * Math.exp(-t * 8)) / MSR);
            s = (x * 2 - 1) * 0.7; lp += (s - lp) * a; lp2 += (lp - lp2) * a;
            e = j < 160 ? j / 160 : j < len ? 0.82 + 0.18 * Math.exp(-t * 9) : 0.82 * (1 - (j - len) / (n - len));
            put(at + j, (lp2 + Math.sin(PI2 * x) * 0.6) * e * g, 0, 0);
          }
          return;
        }
        // 가락 악기. 조용한 곡은 피리처럼(사인파 + 숨소리), 나머지는 걸러 낸 톱니파 둘
        var rl = Math.round(MSR * 0.11), at0 = Math.round(MSR * (calm ? 0.05 : 0.016)), pan = v === 'lead2' ? 0.4 : -0.15;
        n = len + rl;
        for (j = 0; j < n; j++) {
          t = j / MSR; a = t > 0.16 ? 1 + 0.0055 * Math.sin(PI2 * 5.6 * t) * Math.min(1, (t - 0.16) * 5) : 1;
          ph += f * a / MSR; ph2 += f * a * 1.006 / MSR; x = ph - Math.floor(ph);
          if (calm) { s = Math.sin(PI2 * x) + 0.28 * Math.sin(PI2 * 2 * x) + 0.1 * Math.sin(PI2 * 3 * x); last += (rnd() - last) * 0.3; s += last * 0.12 * Math.exp(-t * 6); s *= 0.8; }
          else { s = (x * 2 - 1) + ((ph2 - Math.floor(ph2)) * 2 - 1); a = 1 - Math.exp(-PI2 * (boss ? 1500 : 1000) * (1 + 2.2 * Math.exp(-t * 5)) / MSR); lp += (s - lp) * a; lp2 += (lp - lp2) * a; s = lp2 * 0.7; }
          e = j < at0 ? j / at0 : j < len ? 0.8 + 0.2 * Math.exp(-(j - at0) / MSR * 7) : 0.8 * (1 - (j - len) / rl);
          put(at + j, s * e * g, pan, 0.45);
          put(at + j + stepN * 3, s * e * g * 0.24, -pan * 1.6, 0.5);   // 메아리는 반대쪽에서
        }
      });
      var wL = reverb(sL, N, 0), wR = reverb(sR, N, 23);
      for (i = 0; i < N; i++) { L[i] += wL[i] * 0.85; R[i] += wR[i] * 0.85; peak = Math.max(peak, Math.abs(L[i]), Math.abs(R[i])); }
      var dr = 1.8, nm = 0.8 / (Math.exp(dr) - Math.exp(-dr)) * (Math.exp(dr) + Math.exp(-dr));   // 살짝 눌러서 작은 소리도 들리게 한다 (가장 큰 곳은 그대로 0.8)
      for (i = 0; i < N; i++) { var e1 = Math.exp(2 * dr * L[i] / peak), e2 = Math.exp(2 * dr * R[i] / peak); L[i] = (e1 - 1) / (e1 + 1) * nm; R[i] = (e2 - 1) / (e2 + 1) * nm; }
      return { L: L, R: R, sr: MSR, bpm: sg.bpm, stepN: stepN };
    }
    return { SONGS: SONGS, DRUMS: DRUMS, notes: notes, song: song, MSR: MSR };
  }
  var Mu = MUSIC(), SONGS = Mu.SONGS, notes = Mu.notes, song = Mu.song;

  // ---------- 브라우저에서 소리 내기 ----------
  function create() {
    var ctx = null, sfxG, musG, comp, revIn, cache = {}, lastAt = {}, live = 0, vol = 2, mus = 2, want = '', curKey = '', cur = null, songs = {}, songOrder = [], warm = [], worker = null, waiting = {};
    var LV = [0, 0.4, 1], NAME = ['꺼짐', '작게', '보통'];
    var get = function (k, d) { try { var v = localStorage.getItem(k); return v === null ? d : Math.max(0, Math.min(2, +v || 0)); } catch (e) { return d; } };
    var put = function (k, v) { try { localStorage.setItem(k, String(v)); } catch (e) { /* 넘어간다 */ } };
    try { vol = get('hunter-vol', localStorage.getItem('hunter-mute') === '1' ? 0 : 2); mus = get('hunter-mus', 2); } catch (e) { /* 넘어간다 */ }
    function buffer(name, v) {
      var key = v ? name + ':' + v : name; if (cache[key]) return cache[key];
      var d = render(name, v), b = ctx.createBuffer(1, d.length, SR); b.getChannelData(0).set(d); return (cache[key] = b);
    }
    function warmUp() { var n = warm.shift(); if (n && ctx) { try { buffer(n); } catch (e) { /* 넘어간다 */ } setTimeout(warmUp, 15); } }
    function keep(key, r) {
      var sd = ctx.createBuffer(2, r.L.length, r.sr); sd.getChannelData(0).set(r.L); sd.getChannelData(1).set(r.R); songs[key] = sd; songOrder.push(key); if (songOrder.length > 3) delete songs[songOrder.shift()];
      return sd;
    }
    function ensure(key) { return songs[key] || keep(key, song(key)); }
    // 곡은 뒤쪽 일꾼(Worker)이 만든다. 만드는 동안 화면이 멈추지 않는다. 일꾼을 못 쓰는 곳에서는 그 자리에서 만든다
    function need(key, cb) {
      if (songs[key]) { cb(songs[key]); return; }
      if (worker === null) {
        try {
          worker = new root.Worker(root.URL.createObjectURL(new root.Blob(['var M=(' + MUSIC.toString() + ')();onmessage=function(e){var r=M.song(e.data);postMessage({k:e.data,L:r.L,R:r.R,sr:r.sr},[r.L.buffer,r.R.buffer]);};'], { type: 'text/javascript' })));
          worker.onmessage = function (e) { var q = waiting[e.data.k] || []; delete waiting[e.data.k]; if (!ctx) return; var sd = songs[e.data.k] || keep(e.data.k, e.data); q.forEach(function (f) { f(sd); }); };
          worker.onerror = function () { worker = false; var w = waiting; waiting = {}; Object.keys(w).forEach(function (k) { if (!ctx) return; var sd = ensure(k); w[k].forEach(function (f) { f(sd); }); }); };
        } catch (e) { worker = false; }
      }
      if (!worker) { cb(ensure(key)); return; }
      if (waiting[key]) { waiting[key].push(cb); return; }
      waiting[key] = [cb]; worker.postMessage(key);
    }
    // 음악 파일 (music/*.mp3). 파일이 없거나 못 트는 곳에서는 코드로 만든 곡으로 대신한다
    var FILES = { title: 'title', z0: 'z0', z1: 'z1', z2: 'z2', z3: 'z3', z4: 'z4', z5: 'z5', b0: 'boss', b1: 'boss', b2: 'boss', b3: 'boss', b4: 'boss', b5: 'last' }, fileBad = !(root.Audio && root.document), fa = null;
    var duckUntil = 0, duckTimer = 0;
    var vDuck = 0, vNow = null, vEnd = -1e9, vLast = {}, vTimer = 0, voc = get('hunter-voc', 2), VTEST = !!(root.location && /(?:^|[#&])test=/.test(root.location.hash || ''));   // 음성 (v13.1): 음악과 같은 방식으로 파일을 튼다
    function fileMix(el) {
      var left = Math.max(0, duckUntil - Date.now());
      el.volume = .42 * LV[mus] * (el.mix || 0) * (1 - .37 * Math.min(1, left/315)) * (1 - .55 * vDuck);
    }
    function emphasize() {
      duckUntil = Date.now()+380;
      clearInterval(duckTimer);
      if (fa) fileMix(fa.el);
      duckTimer = setInterval(function () {
        if (fa) fileMix(fa.el);
        if (Date.now() >= duckUntil) clearInterval(duckTimer);
      }, 25);
    }
    function fade(el, to, ms, done) {
      clearInterval(el.fadeId);
      var from = el.mix || 0, t0 = Date.now();
      el.fadeId = setInterval(function () {
        var u = Math.min(1, (Date.now()-t0)/ms);
        el.mix = from + (to-from)*u; fileMix(el);
        if (u >= 1) { clearInterval(el.fadeId); if (done) done(); }
      },40);
    }
    // 음성이 나는 동안 음악은 45%, 효과음은 63% 로 줄인다: 0.12초에 줄이고, 끝나면 0.35초에 돌린다
    function voiceDuck(on) {
      var from = vDuck, to = on ? 1 : 0, ms = on ? 120 : 350, t0 = Date.now(), t;
      if (ctx) { t = ctx.currentTime; [[sfxG, 0.6 * LV[vol], .63], [musG, 0.2 * LV[mus], .45]].forEach(function (q) { if (!q[0]) return; q[0].gain.cancelScheduledValues(t); q[0].gain.setValueAtTime(q[0].gain.value, t); q[0].gain.linearRampToValueAtTime(q[1] * (on ? q[2] : 1), t + ms / 1000); }); }
      clearInterval(vTimer); vTimer = setInterval(function () { var u = Math.min(1, (Date.now() - t0) / ms); vDuck = from + (to - from) * u; if (fa) fileMix(fa.el); if (u >= 1) clearInterval(vTimer); }, 20);
    }
    function voiceStop(ms) {   // 틀던 줄을 ms 동안 줄이고 멈춘다
      var o = vNow, t0 = Date.now(), v0, id; if (!o) return; vNow = null; vEnd = Date.now(); v0 = o.el.volume;
      id = setInterval(function () { var u = ms ? Math.min(1, (Date.now() - t0) / ms) : 1; o.el.volume = v0 * (1 - u); if (u >= 1) { clearInterval(id); try { o.el.pause(); } catch (e) { /* 넘어간다 */ } } }, 16);
    }
    if (root.document) root.document.addEventListener('visibilitychange', function () { if (root.document.hidden && vNow) { voiceStop(0); voiceDuck(false); } });
    function stopFile() { if (!fa) return; var o = fa.el; fa = null; fade(o, 0, 500, function () { try { o.pause(); o.src = ''; } catch (e) { /* 넘어간다 */ } }); }
    function startFile(key) {
      var file = FILES[key]; if (fa && fa.file === file) { curKey = key; return; }
      stopFile();
      var el = new root.Audio('music/' + file + '.mp3'), me = { el: el, file: file }; el.loop = true; el.volume = 0; fa = me; curKey = key; root.hunterMusic = me;   // 시험에서 재생 상태를 볼 수 있게 내놓는다
      var giveUp = function (bad) { if (fa !== me) return; fa = null; curKey = ''; root.hunterMusic = null; if (bad) { fileBad = true; if (want) api.music(want); } };
      el.addEventListener('error', function () { giveUp(true); });
      try { var p = el.play(); if (p && p.then) p.then(function () { if (fa === me) fade(el, 1, 900); }, function () { giveUp(false); }); else fade(el, 1, 900); } catch (e) { giveUp(true); }
    }
    if (root.document) root.document.addEventListener('visibilitychange', function () {
      if (!fa) return;
      try {
        if (root.document.hidden) fa.el.pause();
        else {
          var p = fa.el.play();
          if (p && p.catch) p.catch(function () { /* 자동 재생을 막은 창은 다음 입력을 기다린다 */ });
        }
      } catch (e) { /* 넘어간다 */ }
    });
    function startSong(key, now) {
      if (!ctx || key !== want || key === curKey) return;
      if (now) playSong(key, ensure(key)); else need(key, function (sd) { playSong(key, sd); });
    }
    function playSong(key, sd) {
      if (!ctx || key !== want || key === curKey) return;
      if (key.charAt(0) === 'z') setTimeout(function () { if (ctx && curKey === key) need('b' + key.charAt(1), function () {}); }, 3000);   // 관리자 곡을 한가할 때 미리 만들어 둔다
      var t = ctx.currentTime, src = ctx.createBufferSource(), g = ctx.createGain();
      src.buffer = sd; src.loop = true; g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(1, t + 0.8); src.connect(g); g.connect(musG); src.start(t);
      if (cur) { var o = cur; o.g.gain.cancelScheduledValues(t); o.g.gain.setValueAtTime(o.g.gain.value, t); o.g.gain.linearRampToValueAtTime(0.0001, t + 0.8); try { o.src.stop(t + 0.9); } catch (e) { /* 넘어간다 */ } }
      cur = { src: src, g: g }; curKey = key;
    }
    function stopSong() { if (cur && ctx) { var t = ctx.currentTime; cur.g.gain.setValueAtTime(cur.g.gain.value, t); cur.g.gain.linearRampToValueAtTime(0.0001, t + 0.3); try { cur.src.stop(t + 0.4); } catch (e) { /* 넘어간다 */ } } cur = null; curKey = ''; }
    var api = {
      unlock: function () {
        if (ctx) return; var AC = root.AudioContext || root.webkitAudioContext; if (!AC) return;
        try {
          ctx = new AC();
          comp = ctx.createDynamicsCompressor(); comp.threshold.value = -10; comp.ratio.value = 6; comp.attack.value = 0.002; comp.release.value = 0.12; comp.connect(ctx.destination);
          sfxG = ctx.createGain(); sfxG.gain.value = 0.6 * LV[vol]; sfxG.connect(comp);
          musG = ctx.createGain(); musG.gain.value = 0.2 * LV[mus]; musG.connect(comp);
          // 울림: 줄어드는 잡음으로 만든 공간감. 큰 순간(관리자 등장, 승급, 각성)에만 섞는다
          revIn = ctx.createGain(); revIn.gain.value = 0.5;
          try {   // 울림용 자료는 이 기기의 재생 속도(ctx.sampleRate)에 맞춰야 한다. 실패해도 다른 소리는 난다
            var n = Math.round(ctx.sampleRate * 1.5), ir = ctx.createBuffer(2, n, ctx.sampleRate), c, i, d;
            for (c = 0; c < 2; c++) { d = ir.getChannelData(c); for (i = 0; i < n; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / n, 3.2); }
            var cv = ctx.createConvolver(); cv.buffer = ir; revIn.connect(cv); cv.connect(sfxG); api.reverb = true;
          } catch (e2) { api.reverb = false; }
          warm = Object.keys(DEFS); setTimeout(warmUp, 30);
          if (root.document) root.document.addEventListener('visibilitychange', function () { if (!ctx) return; if (root.document.hidden) ctx.suspend(); else ctx.resume(); });
          if (want) setTimeout(function () { api.music(want); }, 60);
        } catch (e) { ctx = null; }
      },
      // 소리를 낸다. o.pan: 왼쪽(-1)~오른쪽(1), o.rate: 높이 배수
      play: function (n, o) {
        if (!vol || !ctx || !DEFS[n]) return false;
        var d = DEFS[n], now = ctx.currentTime, gap = d.gap || 0;
        if (!(o && o.force)) {
          if (gap && lastAt[n] !== undefined && now - lastAt[n] < gap) return false;
          if (live > 18 && d.lv < 0.7 && n.slice(0, 2) !== 's_') return false;   // 너무 많이 겹치면 작은 소리부터 건너뛴다 (v13: 뜻을 알리는 장식 s_* 은 남긴다)
        }
        lastAt[n] = now;
        try {
          if (ctx.state === 'suspended' && !(root.document && root.document.hidden)) ctx.resume();
          var src = ctx.createBufferSource(), jit = d.jit == null ? 0.05 : d.jit, node = src;
          var variant = d.vr ? Math.floor(Math.random() * d.vr) : 0; src.buffer = buffer(n, variant); src.playbackRate.value = ((o && o.rate) || 1) * (1 + (Math.random() * 2 - 1) * jit);
          if (o && o.pan && ctx.createStereoPanner) { var p = ctx.createStereoPanner(); p.pan.value = o.pan; node.connect(p); node = p; }
          if (o && o.gain && o.gain !== 1) { var gg = ctx.createGain(); gg.gain.value = o.gain; node.connect(gg); node = gg; }   // 소리마다 세기를 달리한다 (큰 타격은 크게)
          node.connect(sfxG);
          var rv = d.rv == null ? (d.lv >= 0.4 ? 0.1 : 0) : d.rv;   // 따로 정하지 않은 소리에도 울림을 조금 섞어 공간감을 준다
          if (rv) { var g = ctx.createGain(); g.gain.value = rv; node.connect(g); g.connect(revIn); }
          live++; src.onended = function () { live--; }; src.start();
          if (api.onPlay) api.onPlay(n, variant, src.playbackRate.value, o && o.gain || 1, o && o.pan || 0);
          if (n === 'boss' || n === 'shatter' || n === 'breach' || n === 'interrupt' || n === 's_break' || n === 's_enrage') {
            emphasize();
            if (cur) { var t = ctx.currentTime; cur.g.gain.cancelScheduledValues(t); cur.g.gain.setValueAtTime(cur.g.gain.value, t); cur.g.gain.linearRampToValueAtTime(.63, t+.04); cur.g.gain.linearRampToValueAtTime(1, t+.38); }
          }
        } catch (e) { return false; }
        return true;
      },
      // 배경 음악을 바꾼다. 같은 곡이면 그대로 둔다
      music: function (key) {
        want = key;
        if (!fileBad) { if (!mus || !FILES[key]) { stopFile(); curKey = ''; } else if (ctx && key !== curKey) startFile(key); return; }
        if (!ctx || !mus || !SONGS[key]) { if (!key) stopSong(); return; } if (key !== curKey) setTimeout(function () { startSong(key); }, 0);
      },
      // 음성 한 줄을 튼다. 틀었으면 true. pr 우선순위: 2 각성기, 3 관리자, 4 컷인, 9 설정에서 들어 보기
      // 한 번에 한 줄(더 급한 것만 끼어든다), 앞 줄이 끝나고 6초 안에는 틀지 않는다(컷인은 예외), 각성기(ult_*)는 같은 줄을 20초에 한 번. 그림 쪽은 이 값으로 아무것도 정하지 않는다
      voice: function (id, pr, lang) {
        var q = root.VOICE, L = q && q.langs.indexOf(lang || 'ko') >= 0 && q.lines[id], now = Date.now(), el, me, fin; pr = pr || 1;
        if (api.onVoice) api.onVoice(id, pr);
        if (VTEST || !L || !voc || !ctx || !root.Audio || (root.document && root.document.hidden)) return false;
        if (vNow && vNow.pr >= pr && pr < 9) return false;
        if (pr < 4 && !vNow && now - vEnd < 6000) return false;
        if (/^ult_/.test(id) && pr < 9 && now - (vLast[id] || -1e9) < 20000) return false;
        if (vNow) voiceStop(80);
        el = new root.Audio('voice/' + (lang || 'ko') + '/' + id + '.mp3'); el.volume = 0.95 * [0, 0.5, 1][voc]; me = { el: el, id: id, pr: pr }; vNow = me; vLast[id] = now; root.hunterVoice = me;
        fin = function () { if (vNow !== me) return; vNow = null; vEnd = Date.now(); voiceDuck(false); }; el.addEventListener('ended', fin); el.addEventListener('error', fin);
        voiceDuck(true); try { var p = el.play(); if (p && p.then) p.then(null, fin); } catch (e) { fin(); return false; }
        return true;
      },
      voc: function () { return voc; }, setVoc: function (v) { voc = v; put('hunter-voc', v); if (!v && vNow) { voiceStop(80); voiceDuck(false); } return v; },
      voiceInfo: function () { return { id: vNow && vNow.id, duck: vDuck, sfx: sfxG && sfxG.gain.value, test: VTEST }; },
      cycle: function () { vol = (vol + 2) % 3; put('hunter-vol', vol); if (sfxG) sfxG.gain.value = 0.6 * LV[vol]; return NAME[vol]; },
      label: function () { return NAME[vol]; }, level: function () { return vol; },
      musCycle: function () { mus = (mus + 2) % 3; put('hunter-mus', mus); if (musG) musG.gain.value = 0.2 * LV[mus]; if (fa) { try { fileMix(fa.el); } catch (e) { /* 넘어간다 */ } } if (!mus) { stopSong(); stopFile(); curKey = ''; } else if (want) api.music(want); return NAME[mus]; },
      musLabel: function () { return NAME[mus]; }, musLevel: function () { return mus; },
      // 시험용: 곡을 바로 만들어 튼다. 틀었으면 true
      musicNow: function (key) { want = key; if (!ctx || !mus || !SONGS[key]) return false; if (!fileBad) startFile(key); else startSong(key, true); return curKey === key; },
      files: function () { return !fileBad; },
      names: function () { return Object.keys(DEFS); }, playing: function () { return curKey; }, wanted: function () { return want; }
    };
    return api;
  }

  var Sfx = { SR: SR, zz: zz, gen: gen, samples: function () { return SMP ? Object.keys(SMP.s) : []; }, DEFS: DEFS, SONGS: SONGS, DRUMS: Mu.DRUMS, MSR: Mu.MSR, render: render, notes: notes, song: song, create: create, names: function () { return Object.keys(DEFS); } };
  root.Sfx = Sfx;   // engine.js 와 같은 방식: 브라우저와 Node 모두 전역에 담는다
})(typeof window !== 'undefined' ? window : globalThis);
