// 체험판인지와 가게 주소. 정식판은 false, 체험판 묶음에서는 tools/make_zip.py 가 true 로 바꿔 넣는다.
// Steam 페이지 공개 후 HUNTER_STORE 한 줄에 https://store.steampowered.com/app/숫자/ 를 넣는다.
// itch 데모용. 유료 상품의 일반 주소만 넣는다 (미리보기·Claim 주소 제외).
const PAID_URL = 'https://8plutus8.itch.io/transcendent-hunter-supporter-beta';
window.HUNTER_DEMO = true;
window.HUNTER_STORE = '';
window.hunterSteamStore = function () {
  const url = window.HUNTER_STORE;
  const match = typeof url === 'string' && /^https:\/\/store\.steampowered\.com\/app\/([1-9]\d{0,9})(?:\/[\w-]+)?\/?$/.exec(url.trim());
  return match ? 'https://store.steampowered.com/app/' + match[1] + '/' : '';
};
window.HUNTER_PAID = PAID_URL;
window.HUNTER_SUPPORT = 'https://8plutus8.itch.io/transcendenthunter';
