// 언어: 한국어가 기본이고, 영어는 game/lang-en.js 의 사전("한국어 문자열 → 영어 문자열")으로 바꾼다.
// 고르는 순서: 주소의 #lang=en → 설정에서 고른 값 → 브라우저 언어(한국어가 아니면 영어).
(function (root) {
  'use strict';
  var HAN = /[가-힣ㄱ-ㆎ]/, lang = null, m = ((root.location && root.location.hash) || '').match(/lang=(\w+)/);
  try { lang = m ? m[1] : root.localStorage.getItem('hunter-lang'); } catch (e) { /* 넘어간다 */ }
  if (lang !== 'ko' && lang !== 'en') lang = /^ko/i.test((root.navigator && root.navigator.language) || 'en') ? 'ko' : 'en';
  var D = lang === 'en' ? (root.LANG_EN || {}) : null, keys = null, cache = {}, cacheN = 0, miss = {};

  // 코드에 적힌 문자열을 옮긴다. 사전에 없으면 한국어 그대로 둔다
  function T(s) { if (!D) return s; var v = D[s]; return v === undefined ? s : v; }
  // 게임 자료에서 온 이름과 설명(스킬, 관리자, 능력, 장비)처럼 문장 안에 섞여 나오는 한국어를 옮긴다
  function X(s) {
    if (!D || typeof s !== 'string' || !HAN.test(s)) return s;
    if (cache[s] !== undefined) return cache[s];
    var t = s.trim(), v = D[t], out = s, i, k;
    if (v !== undefined) out = s.replace(t, v);
    else {
      if (!keys) keys = Object.keys(D).filter(function (q) { return q.length >= 2 && HAN.test(q) && q.indexOf('<') < 0 && q.indexOf('{') < 0; }).sort(function (a, b) { return b.length - a.length; });
      for (i = 0; i < keys.length && HAN.test(out); i++) { k = keys[i]; if (out.indexOf(k) >= 0) out = out.split(k).join(D[k]); }
    }
    if (HAN.test(out)) miss[s] = 1;
    if (cacheN++ > 4000) { cache = {}; cacheN = 0; }
    return (cache[s] = out);
  }
  function walk(node) {
    if (node.nodeType === 3) { var pn = node.parentNode; if (pn && pn.hasAttribute && (pn.hasAttribute('data-keep') || pn.id === 'testout')) return; var v = node.nodeValue, x = X(v); if (x !== v) node.nodeValue = x; return; }
    if (node.nodeType !== 1 || node.id === 'testout' || node.hasAttribute('data-keep') ||   // data-keep: 옮기지 않는 글자 (언어 이름)
        node.tagName === 'SCRIPT' || node.tagName === 'STYLE' || node.tagName === 'TEXTAREA') return;
    for (var c = node.firstChild; c; c = c.nextSibling) walk(c);
  }
  if (D && root.document) {
    var doc = root.document, start = function () {
      doc.documentElement.lang = 'en'; doc.title = X(doc.title); walk(doc.body);
      // 화면에 새로 들어오는 글자를 모두 지켜본다
      new root.MutationObserver(function (list) {
        for (var i = 0; i < list.length; i++) { var r = list[i], j; if (r.target.nodeType === 1 && r.target.closest('[data-keep]')) continue; if (r.type === 'characterData') walk(r.target); else for (j = 0; j < r.addedNodes.length; j++) walk(r.addedNodes[j]); }
      }).observe(doc.body, { childList: true, subtree: true, characterData: true });
    };
    if (doc.body) start(); else doc.addEventListener('DOMContentLoaded', start);
    // 그림판(canvas)에 쓰는 글자도 옮긴다
    var CP = root.CanvasRenderingContext2D && root.CanvasRenderingContext2D.prototype;
    if (CP) ['fillText', 'strokeText', 'measureText'].forEach(function (fn) { var o = CP[fn]; CP[fn] = function () { arguments[0] = X(String(arguments[0])); return o.apply(this, arguments); }; });
  }
  root.I18N = {
    lang: lang, T: T, X: X,
    // 언어를 바꾸고 화면을 다시 연다
    set: function (l) { try { root.localStorage.setItem('hunter-lang', l); } catch (e) { /* 넘어간다 */ } if (root.location) { root.location.hash = ''; root.location.reload(); } },
    misses: function () { return Object.keys(miss); }   // 영어로 옮기지 못하고 남은 글자 (점검용)
  };
})(typeof window !== 'undefined' ? window : globalThis);
