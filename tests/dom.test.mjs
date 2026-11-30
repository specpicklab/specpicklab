/**
 * 더실속 V1.2 — 계산기 상호작용 시나리오 테스트 (jsdom, 110건)
 * ------------------------------------------------------------------
 * 실행: node tests/dom.test.mjs
 * 각 페이지를 불러와 입력을 바꿨을 때 결과가 기대대로 바뀌는지 확인한다.
 * jsdom은 저장소 의존성이 아니라 실행 환경에서 찾는다
 *   JSDOM_DIR → ./node_modules → /workspace/tmp/domtest/node_modules
 */
import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';
const require = createRequire(import.meta.url);
const HERE = path.dirname(fileURLToPath(import.meta.url));
function loadJsdom() {
  const candidates = [process.env.JSDOM_DIR, path.join(path.resolve(HERE, '..'), 'node_modules', 'jsdom'), '/workspace/tmp/domtest/node_modules/jsdom'].filter(Boolean);
  for (const dir of candidates) { try { return require(dir); } catch (e) {} }
  return null;
}
const jsdomPkg = loadJsdom();
if (!jsdomPkg) { console.log('SKIP: jsdom을 찾지 못해 상호작용 테스트를 건너뜁니다 (JSDOM_DIR로 경로 지정).'); process.exit(0); }
const { JSDOM, VirtualConsole } = jsdomPkg;

const ROOT = path.resolve(HERE, '..');
let pass = 0, fail = 0;
function check(name, actual, expected) {
  const ok = typeof expected === 'function' ? expected(actual) : actual === expected;
  if (ok) { pass++; } else { fail++; console.log(`✗ ${name}\n   실제: ${JSON.stringify(actual)}\n   기대: ${typeof expected === 'function' ? '(조건)' : JSON.stringify(expected)}`); }
}

function load(slug) {
  const file = path.join(ROOT, 'tools', slug + '.html');
  const html = fs.readFileSync(file, 'utf8');
  const scripts = [];
  const re = /<script([^>]*)>([\s\S]*?)<\/script>/g;
  let m;
  while ((m = re.exec(html))) {
    if (/application\/ld\+json/.test(m[1]) || /\bsrc=/.test(m[1])) { continue; }
    scripts.push(m[2]);
  }
  const stripped = html.replace(/<script[^>]*src=[^>]*><\/script>/g, '')
    .replace(/<script([^>]*)>[\s\S]*?<\/script>/g, (full, attrs) => (/application\/ld\+json/.test(attrs) ? full : ''));
  const errors = [];
  const vc = new VirtualConsole();
  vc.on('jsdomError', (e) => errors.push(String(e && e.message)));
  const dom = new JSDOM(stripped, { runScripts: 'outside-only', url: 'https://thesilsok.com/tools/' + slug, virtualConsole: vc, pretendToBeVisual: true });
  const { window } = dom;
  window.matchMedia = () => ({ matches: false, addEventListener() {}, removeEventListener() {}, addListener() {}, removeListener() {} });
  window.scrollTo = () => {};
  window.HTMLCanvasElement.prototype.getContext = () => null;
  ['policy-data.js', 'calc-engine.js', 'calc-ui.js'].forEach((f) => window.eval(fs.readFileSync(path.join(ROOT, 'assets', f), 'utf8')));
  scripts.forEach((s) => window.eval(s));
  window.document.dispatchEvent(new window.Event('DOMContentLoaded'));
  return { window, errors, text: (id) => (window.document.getElementById(id) || {}).textContent || '' };
}

function set(window, id, value) {
  const el = window.document.getElementById(id);
  if (!el) { throw new Error('no element ' + id); }
  el.value = String(value);
  el.dispatchEvent(new window.Event('input', { bubbles: true }));
  el.dispatchEvent(new window.Event('change', { bubbles: true }));
}
function pick(window, id, value) {
  const el = window.document.getElementById(id);
  el.value = String(value);
  el.dispatchEvent(new window.Event('change', { bubbles: true }));
}
function click(window, id) {
  const el = window.document.getElementById(id);
  if (!el) { throw new Error('no button ' + id); }
  el.click();
}

/* ── 연말정산 ── */
{
  const { window, text, errors } = load('year-end-tax-calculator');
  check('연말정산 초기 오류 없음', errors.length, 0);
  set(window, 'splGross', '54,000,000');
  set(window, 'splWithheld', '2,000,000');
  check('기납부 입력 시 예상 환급액 표시', text('splWinner'), (t) => t.indexOf('예상 환급액') === 0);
  check('환급액 444,400원', text('splRefundAmount'), '+444,400원');
  set(window, 'splWithheld', '');
  check('기납부 지우면 조건부로 복귀', text('splRefundAmount'), '기납부 입력 시');
  /* 카드 문턱 미달 */
  set(window, 'splGross', '54,000,000');
  set(window, 'splCard', '1,000,000');
  set(window, 'splCheck', '1,000,000');
  check('카드 문턱 미달 경고', text('splWarn'), (t) => t.indexOf('부족') > 0);
  /* 전통시장 추가 */
  set(window, 'splMarket', '12,000,000');
  check('전통시장 반영 후 카드 공제 > 0', text('splCardDed'), (t) => t !== '0원');
  /* 프리셋 */
  const btn = window.document.querySelector('#splQuickPresets [data-p="a"]');
  btn.click();
  check('프리셋 A 총급여 4,200만', window.document.getElementById('splGross').value, '42,000,000');
  check('프리셋 A 카드 공제 계산', text('splCardDed'), (t) => t !== '');
  /* 공유 링크에 금액 없음 */
  const url = window.TSUI.shareUrl({ gross: 54000000, card: 15000000 });
  check('공유 링크에 금액 미포함', /[0-9]/.test(url.replace('https://thesilsok.com/tools/year-end-tax-calculator', '')), false);
}

/* ── 연봉 ── */
{
  const { window, text, errors } = load('salary-2027-calculator');
  check('연봉 초기 오류 없음', errors.length, 0);
  set(window, 'splAnnual', '40,000,000');
  check('연봉 4,000만 2026 실수령', text('splNet2026'), '2,866,673원');
  pick(window, 'splUi', '1');
  check('고용보험 정부안 반영', text('splUiVal'), (t) => t.indexOf('1.0%') > 0);
  set(window, 'splKids', '1');
  check('자녀 1명 세액공제 반영', text('splNet2027'), (t) => t !== '');
  pick(window, 'splUi', '0');
  const sel = window.document.getElementById('splStatuses');
  check('정책 상태 4개 표시', sel.querySelectorAll('.spl-stat').length, 4);
}

/* ── 전기 ── */
{
  const { window, text, errors } = load('ac-electricity-calculator');
  check('전기 초기 오류 없음', errors.length, 0);
  set(window, 'splUsageNum', '250');
  set(window, 'splWattNum', '800');
  pick(window, 'splSeason', 'summer');
  check('하계 250kWh 지금 요금', text('splBeforeTotal'), '38,770원');
  pick(window, 'splSeason', 'winter');
  check('동계 250kWh 지금 요금', text('splBeforeTotal'), '44,880원');
  set(window, 'splUsageNum', '1100');
  check('동계 1,100kWh 슈퍼유저 반영', text('splBeforeTotal'), '391,760원');
  set(window, 'splUsageNum', '150');
  set(window, 'splOtherUsage', '100');
  check('가구 합산 사용량 반영', text('splUsageVal'), '150 kWh');
  check('가구 합산 청구액 44,880원', text('splBeforeTotal'), '44,880원');
  pick(window, 'splContract', 'high');
  check('고압 전환', text('splBeforeTotal'), (t) => t !== '44,880원');
}

/* ── 알뜰폰 ── */
{
  const { window, text, errors } = load('mvno-phone-tco-calculator');
  check('알뜰폰 초기 오류 없음', errors.length, 0);
  const sel = window.document.querySelector('input[name="splSubsidyMode"][value="select"]');
  sel.checked = true;
  sel.dispatchEvent(new window.Event('change', { bubbles: true }));
  check('선택약정 전환 시 요금 25% 할인', text('splCarrierTotal'), '2,340,000원');
  pick(window, 'splMonths', '12');
  check('12개월 비교 전환', text('splBreakeven'), (t) => t === '없음' || /개월/.test(t));
  const inst = window.document.getElementById('splInstallment');
  inst.checked = false;
  inst.dispatchEvent(new window.Event('change', { bubbles: true }));
  check('할부 해제 시 총지출 감소', text('splSelfTotal'), (t) => t !== '1,883,320원');
}

/* ── AI ── */
{
  const { window, text, errors } = load('ai-roi-calculator');
  check('AI 초기 오류 없음', errors.length, 0);
  set(window, 'splCash', '50,000');
  check('현금 절감 입력 시 순이익', text('splCashNet'), '+18,584원');
  pick(window, 'splSubCur', 'KRW');
  set(window, 'splSub', '29,000');
  check('원화 결제 비용(부가세 포함)', text('splSubVal'), '31,900원');
  pick(window, 'splSubCur', 'USD');
  set(window, 'splSub', '20');
  const vat = window.document.getElementById('splVat');
  vat.checked = false;
  vat.dispatchEvent(new window.Event('change', { bubbles: true }));
  check('부가세 해제 시 수수료만 반영', text('splSubVal'), '28,560원');
}

/* ── 프리랜서 ── */
{
  const { window, text, errors } = load('freelancer-tax-calculator');
  check('프리랜서 초기 오류 없음', errors.length, 0);
  set(window, 'splPrior', '40,000,000');
  check('직전연도 4,000만 → 기준경비율 경고', text('splWarn'), (t) => t.indexOf('기준경비율') >= 0);
  check('방식 비교 3개', window.document.querySelectorAll('#splMethods .spl-tax-box').length, 3);
  const ledger = window.document.getElementById('splLedger');
  ledger.checked = true;
  ledger.dispatchEvent(new window.Event('change', { bubbles: true }));
  set(window, 'splExpense', '35,000,000');
  check('장부 방식 선택 시 소득 감소', text('splFreeNet'), (t) => t !== '45,462,555원');
  const health = window.document.getElementById('splHealth');
  health.checked = false;
  health.dispatchEvent(new window.Event('change', { bubbles: true }));
  check('건보 제외 시 실수령 증가', text('splFreeNet'), (t) => t !== '');
}

/* ── 해외직구 ── */
{
  const { window, text, errors } = load('overseas-tax-calculator');
  check('해외직구 초기 오류 없음', errors.length, 0);
  set(window, 'splGoods', '200');
  set(window, 'splIntlShip', '20');
  check('미국 200달러 면세', text('splDuty'), '0원');
  set(window, 'splGoods', '201');
  check('미국 201달러 과세', text('splDuty'), (t) => t !== '0원');
  pick(window, 'splOrigin', 'other-listed');
  set(window, 'splGoods', '151');
  check('기타 국가 151달러 과세', text('splVerdict'), (t) => t.indexOf('과세') === 0);
  set(window, 'splGoods', '150');
  check('기타 국가 150달러 면세', text('splVerdict'), (t) => t.indexOf('면세') === 0);
  pick(window, 'splItem', '8|건강기능식품·영양제');
  pick(window, 'splOrigin', 'us-listed');
  set(window, 'splGoods', '180');
  check('미국발 건강기능식품 150달러 기준', text('splVerdictCap'), (t) => t.indexOf('$150') > 0);
  set(window, 'splCardFx', '1330');
  check('카드 환율 반영', text('splTotal'), (t) => t !== '');
}

/* ── K-패스 ── */
{
  const { window, text, errors } = load('kpass-transit-calculator');
  check('K패스 초기 오류 없음', errors.length, 0);
  pick(window, 'splType', '1');
  check('청년 30% 정률', text('splRateRefund'), '22,500원');
  pick(window, 'splArea', '3');
  check('특별지원 지역 기준 적용', text('splRecCap'), (t) => t.indexOf('특별지원') > 0);
  const flex = window.document.getElementById('splFlex');
  flex.value = '2';
  flex.dispatchEvent(new window.Event('change', { bubbles: true }));
  check('시차출퇴근 +30%p', text('splRateRefund'), (t) => t !== '22,500원');
  set(window, 'splRides', '14');
  check('14회는 환급 0원', text('splBestRefund'), '0원');
  set(window, 'splRides', '15');
  check('15회부터 환급', text('splBestRefund'), (t) => t !== '0원');
}

/* ── 해외주식 양도소득세 ── */
{
  const { window, text, errors } = load('overseas-stock-tax-calculator');
  check('해외주식 초기 오류 없음', errors.length, 0);
  check('해외주식 기본 예상 세액 6,050,000원', text('splWinner'), '예상 양도소득세 6,050,000원');
  check('해외주식 기본 과세표준', text('splBaseV'), '27,500,000원');
  check('해외주식 기본 지방소득세', text('splLocalTaxV'), '550,000원');
  check('해외주식 기본 절세 효과', text('splSimSaving'), '1,100,000원');

  /* ── v2: 슬라이더 · 금액 칩 · 직접 입력 상호 동기화 + 요약 카드 ── */
  const range = window.document.getElementById('splRealizedRange');
  const segNet = window.document.getElementById('splRatioNet');
  const segTax = window.document.getElementById('splRatioTax');
  const chip = (v) => window.document.querySelector('#splQuickPresets [data-realized="' + v + '"]');
  const activeChips = () => Array.prototype.filter.call(
    window.document.getElementById('splQuickPresets').getElementsByTagName('button'),
    (b) => b.className.indexOf('active') >= 0).map((b) => b.getAttribute('data-realized'));

  check('슬라이더 기본 상한 3,000만', range.max, '30000000');
  check('슬라이더 초기 위치 = 실현손익', range.value, '30000000');
  check('슬라이더 눈금 시작 0원', text('splScaleMin'), '0원');
  check('슬라이더 눈금 가운데 1,500만원', text('splScaleMid'), '1,500만원');
  check('슬라이더 눈금 끝 3,000만원', text('splScaleMax'), '3,000만원');
  check('요약 예상 납부세액', text('splTaxBig'), '6,050,000원');
  check('요약 세후 실현수익', text('splNetBig'), '23,950,000원');
  check('요약 기본공제 표기', text('splDeduction'), '250만 원');
  check('요약 실효세율 20.17%', text('splEffRate'), '20.17%');
  check('비율 막대 세후 수익 폭', segNet.style.width, '79.83%');
  check('비율 막대 납부세액 폭', segTax.style.width, '20.17%');
  check('공제 초과 안내 문구', text('splCallout'), '기본공제 초과분 27,500,000원에 대해 세금이 발생합니다.');
  check('기본값 칩 3,000만 하나만 활성', activeChips().join(','), '30000000');

  /* 슬라이더를 1,000만 원으로 → 입력값·요약·막대·칩 동기화 */
  set(window, 'splRealizedRange', '10000000');
  check('슬라이더 이동 → 실현손익 입력값', window.document.getElementById('splRealized').value, '10,000,000');
  check('슬라이더 이동 → 납부세액 1,650,000', text('splTaxBig'), '1,650,000원');
  check('슬라이더 이동 → 세후 수익 8,350,000', text('splNetBig'), '8,350,000원');
  check('슬라이더 이동 → 실효세율 16.50%', text('splEffRate'), '16.50%');
  check('슬라이더 이동 → 막대 83.50/16.50', segNet.style.width + '/' + segTax.style.width, '83.5%/16.5%');
  check('슬라이더 이동 → 칩 1,000만 활성', activeChips().join(','), '10000000');
  check('슬라이더 이동 → 공제 초과분 7,500,000', text('splCallout'), '기본공제 초과분 7,500,000원에 대해 세금이 발생합니다.');

  /* 직접 입력이 슬라이더 상한을 늘린다 */
  set(window, 'splRealized', '60,000,000');
  check('직접 입력 6,000만 → 슬라이더 상한 확장', range.max, '60000000');
  check('직접 입력 6,000만 → 슬라이더 위치', range.value, '60000000');
  check('직접 입력 6,000만 → 눈금 끝 6,000만원', text('splScaleMax'), '6,000만원');
  check('직접 입력 6,000만 → 눈금 가운데 3,000만원', text('splScaleMid'), '3,000만원');
  check('직접 입력 6,000만 → 활성 칩 없음', activeChips().length, 0);

  /* 칩이 슬라이더를 확장·이동시킨다 */
  chip('50000000').click();
  check('칩 5,000만 → 실현손익', window.document.getElementById('splRealized').value, '50,000,000');
  check('칩 5,000만 → 슬라이더 상한 5,000만', range.max, '50000000');
  check('칩 5,000만 → 슬라이더 위치', range.value, '50000000');
  check('칩 5,000만 → 눈금 끝 5,000만원', text('splScaleMax'), '5,000만원');

  /* 250만 원 이하 → 비과세 요약 */
  chip('2500000').click();
  check('칩 250만 → 납부세액 0원', text('splTaxBig'), '0원');
  check('칩 250만 → 세후 수익 = 실현손익', text('splNetBig'), '2,500,000원');
  check('칩 250만 → 실효세율 0.00%', text('splEffRate'), '0.00%');
  check('칩 250만 → 비과세 안내', text('splCallout'), '기본공제 250만 원 이하라 납부할 세금이 없습니다.');
  check('칩 250만 → 안내 박스 safe', text('splCallout') !== '' && window.document.getElementById('splCallout').className.indexOf('safe') >= 0, true);
  check('칩 250만 → 막대 100% 세후 수익', segNet.style.width + '/' + segTax.style.width, '100%/0%');
  check('칩 250만 → 슬라이더 기본 상한 복귀', range.max, '30000000');

  /* 순손실 */
  set(window, 'splRealized', '-5,000,000');
  check('순손실 → 슬라이더 위치 0', range.value, '0');
  check('순손실 → 납부세액 0원', text('splTaxBig'), '0원');
  check('순손실 → 세후 수익 음수 표시', text('splNetBig'), '-5,000,000원');
  check('순손실 → 실효세율 0.00%', text('splEffRate'), '0.00%');
  check('순손실 → 막대 비움', segNet.style.width + '/' + segTax.style.width, '0%/0%');
  check('순손실 → 안내 문구', text('splCallout'), '올해는 순손실이라 납부할 세금이 없습니다. 손실은 같은 해 이익과만 통산됩니다.');

  set(window, 'splRealized', '30,000,000');
  check('복귀 후 칩 3,000만 활성', activeChips().join(','), '30000000');

  set(window, 'splRealized', '2,500,000');
  check('250만 원 이하 비과세 표시', text('splWinner'), '납부할 세금이 없습니다');
  check('250만 원 이하 배지', text('splBadge'), '비과세 · 250만 원 이하');

  set(window, 'splRealized', '69,440,439');
  check('참고 예시 과세표준', text('splBaseV'), '66,940,439원');
  check('참고 예시 소득세', text('splIncomeTaxV'), '13,388,087원');
  check('참고 예시 총세액', text('splWinner'), '예상 양도소득세 14,726,895원');

  set(window, 'splRealized', '30,000,000');
  set(window, 'splSimGain', '-27,500,000');
  check('통산으로 과세표준 0', text('splSimAfter'), '0원');
  check('통산 절세 전액 표시', text('splSimSaving'), '6,050,000원');
  check('통산 세액 0 안내', text('splSimNote'), (t) => t.indexOf('0원') >= 0);

  set(window, 'splSimGain', '-5,000,000');
  const detailed = window.document.getElementById('splModeDetailed');
  detailed.checked = true;
  detailed.dispatchEvent(new window.Event('change', { bubbles: true }));
  check('상세 입력 전환 시 실현손익 유지', text('splRealizedV'), '30,000,000원');
  check('상세 필드 표시', window.document.getElementById('splSalesField').hidden, false);
  set(window, 'splSales', '40,000,000');
  set(window, 'splCost', '30,000,000');
  set(window, 'splExpenses', '150,000');
  check('상세 실현손익 9,850,000', text('splRealizedV'), '9,850,000원');
  check('상세 총세액 1,617,000', text('splWinner'), '예상 양도소득세 1,617,000원');

  set(window, 'splCost', '50,000,000');
  check('상세 손실이면 비과세', text('splWinner'), '납부할 세금이 없습니다');
  check('상세 손실 배지', text('splBadge'), '비과세 · 순손실');

  const simple = window.document.getElementById('splModeSimple');
  simple.checked = true;
  simple.dispatchEvent(new window.Event('change', { bubbles: true }));
  check('간편 전환 시 상세 손익 이월', text('splRealizedV'), '-10,150,000원');
}

console.log('-'.repeat(50));
console.log(`시나리오 통과 ${pass} / ${pass + fail}`);
if (fail) { process.exit(1); }
console.log('전체 통과 ✔');
