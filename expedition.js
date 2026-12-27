// 선택한 현장마다 0 또는 1 한 글자를 헌터의 저장에 덧붙인다. 전투와 난수를 사용하지 않는다.
(function (root) {
  'use strict';
  var floors = [36, 45, 52, 60, 64, 72, 80];
  function status(s, demo) {
    if (!s || demo || !s.run) return null;
    var reached = Math.max(Number.isFinite(s.best) ? s.best + 1 : 0, Number.isFinite(s.run.floor) ? s.run.floor : 0);
    if (!(reached >= floors[0])) return null;
    var path = Object.prototype.hasOwnProperty.call(s, 'expedition') && typeof s.expedition === 'string' &&
      s.expedition.length <= floors.length && !/[^01]/.test(s.expedition) ? s.expedition : '';
    var floor = floors[path.length] || 0;
    return { path: path, stage: path.length, floor: floor, ready: !!floor && reached >= floor };
  }
  function choose(s, demo, stage, pick) {
    var v = status(s, demo);
    if (!v || !v.ready || v.stage !== stage || (pick !== 0 && pick !== 1)) return false;
    s.expedition = v.path + pick;
    return true;
  }
  var titles = [
    "36층 / 역방향 발자국",
    "45층 / 인양 바구니",
    "52층 / 물에 잠긴 초소",
    "60층 / 천공의 우편낭",
    "64층 / 군기 모형",
    "72층 / 빈 수신처",
    "80층 / 돌아온 우편낭"
  ];
  function scene(stage, path) {
    var tag = path.charAt(1) === '1', depot = path.charAt(5) === '1';
    switch (stage) {
      case 0: return { report: "회귀하기 전의 내 군번이 배낭에 찍혀 있다. 한 줄로 이어진 발자국과 바위에 감긴 밧줄이 서로 다른 곳에서 끊긴다.", options: ["마지막 발자국을 뜬다", "밧줄을 타고 내려간다"], results: ["석고에 박힌 뒤축이 길을 가리켰다. 아래에는 초소의 우편 바구니가 매달려 있다.", "밧줄 끝에서 배낭의 끊긴 끈을 찾았다. 더 아래로 우편 바구니가 보인다."] };
      case 1: return { report: path.charAt(0) === '1' ? "끊긴 끈으로 바구니를 낚았다. 종과 봉인된 명패가 실려 있다. 끈이 풀리기 전에 한 손으로 하나만 건질 수 있다." : "발자국은 초소에서 돌아나왔다. 주인이 버린 종과 봉인된 명패가 바구니 바닥에서 굴러다닌다. 바닥이 갈라져 하나만 들어 올릴 수 있다.", options: ["명패를 놓고 종을 건진다", "종을 놓고 명패를 건진다"], results: ["명패는 물속으로 가라앉았다. 종 안쪽에 세 번 두드린 자국이 있다.", "종이 벽에 한 번 부딪히고 사라졌다. 명패 뒷면에 반쪽짜리 주소가 새겨져 있다."] };
      case 2: return tag ? { report: "명패의 주소가 침상 하나와 맞는다. 베개 밑에 나머지 주소가 있다. 원본은 젖어 가고 있다.", options: ["주소를 탁본으로 뜬다", "명패를 침상에 돌려놓는다"], results: ["주소를 다 옮기자 종이가 풀어졌다. 탁본을 회신 봉투에 넣었다.", "명패가 제자리에 맞자 침상 서랍이 열렸다. 주인이 남긴 회신 봉투가 나왔다."] } : { report: "초소 벽 너머에서 세 번 두드린다. 문을 열려면 종으로 답하거나, 종을 매달아 뒤에 올 사람에게 신호를 남겨야 한다.", options: ["세 번 울려 답한다", "다음 사람을 위해 종을 건다"], results: ["문틈으로 회신 봉투가 밀려 나왔다.", "뒤에서 종이 울렸다. 뒤따라온 정찰병이 회신 봉투를 건넸다."] };
      case 3: return { report: "천공의 문에서 우편낭 둘이 갈라진다. 봉투는 하나다. 전장의 전령은 곧 떠나고, 뿌리 우편함에는 먼저 지난 이들의 자국이 있다.", options: ["전령의 외투에 꽂는다", "뿌리 우편함에 넣는다"], results: ["전령이 말고삐에 흰 천을 묶었다. 다음 훈련장에 먼저 닿을 것이다.", "우편함 틈에서 가는 뿌리가 봉투를 감았다. 훈련장까지 뻗어 있다."] };
      case 4: return { report: path.charAt(3) === '1' ? "훈련장 뿌리가 군기 모형의 받침을 들췄다. 70층 무덤의 장군은 군기가 선 동안 회복한다. 모형에 두 수법을 시험할 수 있다." : "전령의 흰 천 아래 군기 모형이 섰다. 70층 무덤의 장군은 군기가 선 동안 회복한다. 모형에 두 수법을 시험할 수 있다.", options: ["깃대를 여러 번 가볍게 친다", "깃대 밑동을 한 번 세게 친다"], results: ["천은 찢어져도 깃대가 서 있다. 장군의 회복은 이어진다.", "깃대가 꺾여 회복이 멎는다. 8초 뒤 다시 선다."] };
      case 5: return { report: tag ? "세계수가 명패의 반쪽 주소를 읽었다. 피난소 사람에게 안부를 보낼 수도, 유류품 보관소에 이름을 올릴 수도 있다." : "세계수까지 온 우편낭에 주소 두 줄이 돋았다. 한 줄은 종소리를 듣던 피난소로, 다른 줄은 지난 헌터의 유류품 보관소로 간다.", options: ["피난소에 안부를 전한다", "보관소에 분실자를 등록한다"], results: ["피난소의 창마다 작은 불이 들어왔다. 봉투가 되돌아오기를 기다린다.", "보관소가 서랍 하나를 열어 두었다. 봉투의 주인을 찾고 있다."] };
      case 6: return depot ? { report: "보관소가 옛 내 이름이 적힌 꼬리표를 보냈다. 뒷면에 아직 빈 인수란이 남았다.", options: ["꼬리표에 지금 이름을 쓴다", "다음 회차를 위해 빈칸을 둔다"], results: ["서로 다른 두 이름이 같은 꼬리표에 남았다. 보관소가 배낭을 주인에게 돌려줬다.", "빈 인수란 위로 새 잎이 접혔다. 보관소는 다음 회차의 나를 기다린다."] } : { report: "피난소에서 작은 장갑 한 짝을 보냈다. 예전의 내가 두고 갔다는 쪽지가 안에 들었다.", options: ["배낭 옆에 장갑을 단다", "피난소 현관에 장갑을 건다"], results: ["배낭이 흔들릴 때마다 작은 손이 등을 두드린다. 피난소의 답장은 여기까지 왔다.", "피난소 문고리에 작은 장갑이 흔들린다. 다음 헌터가 찾아올 주소가 하나 남았다."] };
    }
  }
  // 훈련 쪽지: 현장 사이의 다섯 곳에서 다음 관리자나 구역의 규칙을 모형으로 시험하고 수법 하나를 적는다.
  // 고른 수법은 s.drills 에 0 또는 1 한 글자로 남는다. 전투력·시간·난수를 바꾸지 않고, 글 속의 숫자는 tools/expedition_test.cjs 가 엔진의 값과 맞춰 본다.
  var drillFloors = [39, 48, 56, 68, 76];
  var drillFor = [40, 50, 60, 71, 80];   // 그 쪽지가 본뜬 관리자의 층 (71은 71~80층의 구역 규칙)
  var drillTitles = [
    "39층 / 얼음 입힌 과녁",
    "48층 / 등불 셋",
    "56층 / 세 겹 문 모형",
    "68층 / 포자 주머니",
    "76층 / 가시 껍질 조각"
  ];
  var drillScenes = [
    { report: "배낭 안쪽 주머니에 훈련 쪽지가 접혀 있다. 회귀하기 전의 내가 세운 과녁에 얼음이 갑주처럼 덮였다. 40층 서리의 감시자가 두른 얼음과 같다. 과녁에 두 수법을 시험할 수 있다.", options: ["잔 타격을 쉬지 않고 넣는다", "무거운 한 방을 넣는다"], results: ["26번째 타격에 얼음이 깨진다. 8초 동안 맨 과녁이 드러나 더 크게 다친다.", "얼음이 충격의 대부분을 받아 낸다. 타격 한 번만큼만 금이 간다."], captions: ["얼음 깨짐 · 8초 동안 드러남", "얼음 남음 · 충격 대부분 막힘"] },
    { report: "쪽지 둘째 장. 초소 천장에 등불 셋이 매달려 있다. 50층 심연의 사서 곁에 뜨는 저주의 눈을 본떴다. 등불이 켜져 있는 동안 추가 팔을 당긴다. 두 수법을 시험할 수 있다.", options: ["등불을 하나씩 끈다", "셋을 한꺼번에 쓸어 끈다"], results: ["하나를 끌 때마다 추 하나가 풀린다. 꺼진 등불은 저마다 10초 뒤에 다시 켜진다.", "추 셋이 함께 풀린다. 등불이 다시 켜지기까지 10초 동안 팔이 가볍다."], captions: ["등불 둘 켜짐 · 팔이 무거움", "등불 셋 꺼짐 · 10초 동안 가벼움"] },
    { report: "쪽지 셋째 장. 천공의 문을 본뜬 모형에 문이 세 겹이다. 60층 천공의 수문장은 철갑, 물의 장막, 빙결 갑주로 모습을 바꾼다. 세 겹에 두 수법을 시험할 수 있다.", options: ["세 겹 모두 무거운 한 방으로 친다", "겹마다 수법을 바꾼다"], results: ["철갑은 뚫린다. 물 구슬 셋은 남아 5초 뒤에 터지고, 얼음에는 금만 간다.", "철갑은 무거운 한 방에, 물 구슬 셋은 한꺼번에 친 공격에, 얼음은 16번째 잔 타격에 열린다."], captions: ["첫 겹만 열림", "세 겹 모두 열림"] },
    { report: "쪽지 넷째 장. 세계수의 뿌리에서 떼어 온 포자 주머니가 말뚝에 걸려 있다. 71층부터는 한 층에 머무는 동안 8초마다 포자가 하나씩 앉고, 앉은 만큼 타격이 무뎌진다. 주머니 아래에서 두 수법을 시험할 수 있다.", options: ["자리를 지키며 계속 친다", "생존 스킬로 몸을 턴다"], results: ["포자가 여덟까지 쌓인다. 타격이 40% 무뎌진다.", "생존 스킬을 쓸 때마다 포자 둘이 떨어진다. 타격의 무게가 돌아온다."], captions: ["포자 8 · 피해 -40%", "포자 털림 · 피해 회복"] },
    { report: "쪽지 마지막 장. 80층 뿌리의 여왕에게서 떨어진 가시 껍질 조각이 받침에 묶여 있다. 여왕은 맞을 때마다 가시를 되돌린다. 조각에 두 수법을 시험할 수 있다.", options: ["여러 번 가볍게 친다", "한 번 무겁게 친다"], results: ["친 횟수만큼 가시가 되돌아온다. 손등에 자국이 줄지어 남는다.", "가시는 한 번만 되돌아온다. 껍질에는 깊은 금이 간다."], captions: ["가시 여러 번 되돌아옴", "가시 한 번 되돌아옴"] }
  ];
  function drillPath(s) {
    return Object.prototype.hasOwnProperty.call(s, 'drills') && typeof s.drills === 'string' &&
      s.drills.length <= drillFloors.length && !/[^01]/.test(s.drills) ? s.drills : '';
  }
  function drillStatus(s, demo) {
    var v = status(s, demo);
    if (!v) return null;
    var reached = Math.max(Number.isFinite(s.best) ? s.best + 1 : 0, Number.isFinite(s.run.floor) ? s.run.floor : 0);
    var path = drillPath(s), floor = drillFloors[path.length] || 0;
    return { path: path, stage: path.length, floor: floor, ready: !!floor && reached >= floor };
  }
  function drillChoose(s, demo, stage, pick) {
    var v = drillStatus(s, demo);
    if (!v || !v.ready || v.stage !== stage || (pick !== 0 && pick !== 1)) return false;
    s.drills = v.path + pick;
    return true;
  }
  // 현장과 쪽지를 층 순서로 이은 다음 차례. 둘 다 남았으면 낮은 층이 먼저다.
  function next(s, demo) {
    var site = status(s, demo), drill = drillStatus(s, demo);
    if (!site) return null;
    var a = site.floor ? { kind: 'site', stage: site.stage, floor: site.floor, ready: site.ready } : null;
    var b = drill.floor ? { kind: 'drill', stage: drill.stage, floor: drill.floor, ready: drill.ready } : null;
    return a && b ? (a.floor < b.floor ? a : b) : a || b;
  }
  // 그 관리자 층(71은 71~80층의 구역 규칙)에 대해 적어 둔 수법. 64층 군기 모형(현장 다섯째)은 70층의 것이다.
  function note(s, demo, bossFloor) {
    var site = status(s, demo);
    if (!site) return null;
    if (bossFloor === 70) return site.stage > 4 ? { floor: floors[4], pick: +site.path.charAt(4), text: scene(4, site.path).results[+site.path.charAt(4)] } : null;
    var i = drillFor.indexOf(bossFloor), path = drillPath(s);
    return i >= 0 && path.length > i ? { floor: drillFloors[i], pick: +path.charAt(i), text: drillScenes[i].results[+path.charAt(i)] } : null;
  }
  root.HunterExpedition = { floors: Object.freeze(floors), status: status, choose: choose, scene: scene, titles: Object.freeze(titles),
    drillFloors: Object.freeze(drillFloors), drillFor: Object.freeze(drillFor), drillTitles: Object.freeze(drillTitles), drillScene: function (stage) { return drillScenes[stage]; },
    drillStatus: drillStatus, drillChoose: drillChoose, next: next, note: note };
})(typeof window === 'undefined' ? globalThis : window);
