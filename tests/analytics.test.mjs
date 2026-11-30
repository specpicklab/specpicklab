/**
 * 더실속 V1.3 — GA4 계측 단위 테스트 (개인정보 차단 검증)
 * ------------------------------------------------------------------
 * 실행: node tests/analytics.test.mjs
 *   - 외부 의존성 없음(순수 모듈 + 가짜 window/gtag).
 *   - "민감 입력값이 절대 외부로 전송되지 않는다"를 값·이름 양쪽에서 검증한다.
 */
import analytics from '../assets/analytics.js';
import { createRequire } from 'node:module';
const nodeRequire = createRequire(import.meta.url);

let pass = 0, fail = 0;
const failures = [];
function ok(name, cond, detail) {
  if (cond) { pass++; } else { fail++; failures.push(name + (detail ? ' :: ' + detail : '')); }
}
function eq(name, actual, expected) {
  const norm = (o) => (o && typeof o === 'object' && !Array.isArray(o))
    ? JSON.stringify(Object.keys(o).sort().map((k) => [k, o[k]]))
    : JSON.stringify(o);
  ok(name, norm(actual) === norm(expected), 'actual=' + JSON.stringify(actual) + ' expected=' + JSON.stringify(expected));
}
function lacks(name, obj, keys) {
  const s = JSON.stringify(obj);
  const found = keys.filter((k) => s.indexOf(k) >= 0);
  ok(name, found.length === 0, 'leaked=' + found.join(',') + ' in ' + s);
}

console.log('■ GA4 계측 개인정보 차단 테스트');

/* ── 1. 이벤트 정의 ─────────────────────────────────────── */
eq('이벤트 7종만 허용', analytics.EVENTS && Object.keys(analytics.EVENTS).sort(), [
  'calculation_completed', 'calculator_view', 'family_link_click', 'guide_clicked',
  'preset_selected', 'related_calculator_clicked', 'result_shared'
]);
eq('계산기 9종', analytics.CALCULATORS.length, 9);
eq('가이드 17편', analytics.GUIDES.length, 17);
ok('알 수 없는 이벤트는 차단', analytics.sanitize('user_salary_submitted', { salary: '54000000' }) === null);
ok('이벤트 이름 오타도 차단', analytics.sanitize('calculator_veiw', { page_type: 'calculator' }) === null);
eq('패밀리 링크 클릭은 상수 3개만', analytics.sanitize('family_link_click', {
  from_site: 'thesilsok', to_site: 'silsokplus', placement: 'footer',
  url: 'https://silsokplus.com/?q=연봉', email: 'beyond5913@gmail.com'
}), { from_site: 'thesilsok', to_site: 'silsokplus', placement: 'footer' });
ok('패밀리 링크 허용값 밖 사이트명 차단', (() => {
  const r = analytics.sanitize('family_link_click', { from_site: 'thesilsok', to_site: 'evil.example' });
  return !r || r.to_site === undefined;
})());

/* ── 2. 민감한 파라미터 이름 차단 ───────────────────────── */
const leaky = analytics.sanitize('calculation_completed', {
  page_type: 'calculator',
  calculator: 'salary-2027',
  inputs_changed: '4',
  salary: '54000000',
  annual_income: '54000000',
  monthly_rent: '800000',
  device_price: '1403600',
  tax_amount: '3012560',
  user_name: '이정현',
  phone: '01063455912',
  email: 'test@example.com',
  address: '천안시',
  birth: '1995-02-11',
  annual: '54000000',
  rent: '800000',
  price: '1403600',
  cost: '24000000'
});
eq('허용 파라미터만 남는다', leaky, {
  page_type: 'calculator', calculator: 'salary-2027', inputs_changed: '4'
});
lacks('민감 값이 결과에 없다', leaky, ['54000000', '800000', '1403600', '3012560', '이정현', '01063455912', 'example.com']);

/* ── 3. 값 자체가 금액이면 차단 ─────────────────────────── */
eq('slug 값은 통과', analytics.sanitize('guide_clicked', { page_type: 'calculator', guide: 'year-end-tax-refund-checklist' }), {
  page_type: 'calculator', guide: 'year-end-tax-refund-checklist'
});
ok('허용 키라도 4자리 이상 숫자 값은 차단',
  analytics.sanitize('calculator_view', { page_type: 'calculator', calculator: '54000000' }) === null ||
  analytics.sanitize('calculator_view', { page_type: 'calculator', calculator: '54000000' }).calculator === undefined);
ok('금액 문자열(콤마)도 차단', (() => {
  const r = analytics.sanitize('related_calculator_clicked', { page_type: 'calculator', target: '54,000,000' });
  return !r || r.target === undefined;
})());

/* ── 4. 값 화이트리스트 ─────────────────────────────────── */
eq('method 허용값', analytics.sanitize('result_shared', { page_type: 'calculator', calculator: 'year-end-tax', method: 'copy' }), {
  page_type: 'calculator', calculator: 'year-end-tax', method: 'copy'
});
ok('method 비허용값 차단', (() => {
  const r = analytics.sanitize('result_shared', { page_type: 'calculator', method: 'email' });
  return !r || r.method === undefined;
})());
ok('page_type 비허용값 차단', (() => {
  const r = analytics.sanitize('calculator_view', { page_type: 'admin', calculator: 'ai-roi' });
  return !r || r.page_type === undefined;
})());
ok('preset 비허용값 차단', (() => {
  const r = analytics.sanitize('preset_selected', { page_type: 'calculator', preset: '연봉 5400만' });
  return !r || r.preset === undefined;
})());
eq('preset 허용값', analytics.sanitize('preset_selected', { page_type: 'calculator', preset: 'b' }).preset, 'b');

/* ── 5. 입력 개수는 작은 정수만 ─────────────────────────── */
eq('inputs_changed 3', analytics.sanitize('calculation_completed', { inputs_changed: '3' }).inputs_changed, '3');
eq('inputs_changed 상한 20', analytics.sanitize('calculation_completed', { inputs_changed: '57' }).inputs_changed, '20');
ok('inputs_changed 문자 차단', (() => {
  const r = analytics.sanitize('calculation_completed', { inputs_changed: '12개' });
  return !r || r.inputs_changed === undefined;
})());
ok('inputs_changed 8자리 숫자 차단', (() => {
  const r = analytics.sanitize('calculation_completed', { inputs_changed: '54000000' });
  return !r || r.inputs_changed === undefined;
})());

/* ── 6. URL·검색어 파라미터 차단 ───────────────────────── */
lacks('검색·URL 파라미터는 남지 않는다',
  analytics.sanitize('calculator_view', { page_type: 'calculator', calculator: 'mvno-phone-tco', q: '연봉', query: '월세', search: 'x', utm_source: 'naver', referrer: 'http://x' }),
  ['연봉', '월세', 'utm_source', 'referrer']);
eq('pageContext는 search를 읽지 않는다', analytics.pageContext('/tools/salary-2027-calculator?annual=54000000&rent=800000'), {
  page_type: 'calculator', calculator: 'salary-2027'
});

/* ── 7. 페이지 문맥 ─────────────────────────────────────── */
eq('계산기 경로', analytics.pageContext('/tools/year-end-tax-calculator'), { page_type: 'calculator', calculator: 'year-end-tax' });
eq('가이드 경로', analytics.pageContext('/guides/pension-irp-tax-credit-2026'), { page_type: 'guide', guide: 'pension-irp-tax-credit-2026' });
eq('홈', analytics.pageContext('/'), { page_type: 'hub' });
eq('용어사전', analytics.pageContext('/glossary'), { page_type: 'glossary' });
eq('약관', analytics.pageContext('/terms'), { page_type: 'legal' });
eq('모르는 계산기', analytics.pageContext('/tools/secret-calculator'), { page_type: 'calculator', calculator: null });
eq('해외주식 양도세 계산기 경로', analytics.pageContext('/tools/overseas-stock-tax-calculator'), { page_type: 'calculator', calculator: 'overseas-stock-tax' });

/* ── 8. 측정 ID 없으면 네트워크 0 ───────────────────────── */
const noNet = analytics.create({ window: {}, document: null, measurementId: '' });
ok('ID 없음 → 비활성', noNet.enabled === false);
noNet.track('calculator_view', { page_type: 'calculator', calculator: 'salary-2027' });
ok('ID 없음 → 전송 0건', noNet.debug().sent.length === 0);
ok('ID 없음 → 큐에만 기록', noNet.debug().queued.length === 1);
ok('잘못된 ID 형식(G-) 비활성', analytics.create({ measurementId: 'G-' }).enabled === false);
ok('잘못된 ID 형식(UA-) 비활성', analytics.create({ measurementId: 'UA-12345-1' }).enabled === false);
ok('정상 ID 활성', analytics.create({ measurementId: 'G-AB12CD34EF' }).enabled === true);

/* ── 9. 측정 ID가 있을 때 전송 내용도 정제됨 ────────────── */
const sent = [];
const fakeWin = { gtag: function () { sent.push(Array.prototype.slice.call(arguments)); }, dataLayer: [] };
const live = analytics.create({ window: fakeWin, document: null, measurementId: 'G-AB12CD34EF' });
live.track('calculation_completed', {
  page_type: 'calculator', calculator: 'salary-2027', inputs_changed: '3',
  annual: '54000000', salary: '54000000', monthlyRent: '800000', devicePrice: '1403600'
});
const evt = sent.find((a) => a[0] === 'event');
ok('gtag로 이벤트 전송', !!evt);
eq('전송 파라미터는 정제된 3개', evt && evt[2], { page_type: 'calculator', calculator: 'salary-2027', inputs_changed: '3' });
lacks('전송 payload에 금액이 없다', evt && evt[2], ['54000000', '5400', '800000', '1403600']);

/* ── 10. 실제 입력 필드 전체를 넣어도 새지 않는다 ───────── */
const fieldPayload = {
  page_type: 'calculator', calculator: 'year-end-tax',
  salary: '54000000', grossSalary: '54000000', annual: '54000000',
  monthlyRent: '800000', rentTotal: '9600000',
  creditCard: '24000000', debitCard: '12000000',
  pension: '6000000', irp: '3000000',
  devicePrice: '1403600', carrierFee: '69000', subsidy: '450000',
  kids: '2', dependents: '4', age: '31'
};
const r10 = live.track('calculation_completed', fieldPayload);
const s10 = JSON.stringify(live.debug().sent);
lacks('필드 전체 투입 시 금액 미전송', r10, ['54000000', '9600000', '24000000', '12000000', '6000000', '3000000', '1403600', '69000', '450000']);
lacks('전송 로그 전체에 민감값 없음', s10, ['54000000', '800000', '9600000', '24000000', '1403600', '450000']);

/* ── 10. page_view: 페이지당 1회, 쿼리스트링 없이 ─────── */
const pvSent = [];
const pvWin = {
  gtag: function () { pvSent.push(Array.prototype.slice.call(arguments)); },
  location: { origin: 'https://thesilsok.com', pathname: '/tools/salary-2027-calculator' }
};
const pvInst = analytics.create({ window: pvWin, document: null, measurementId: 'G-AB12CD34EF' });
const pvPayload = pvInst.sendPageView();
eq('page_view 는 origin+pathname 만', pvPayload, {
  page_location: 'https://thesilsok.com/tools/salary-2027-calculator', page_title: ''
});
ok('page_view gtag event 1건', pvSent.filter((a) => a[0] === 'event' && a[1] === 'page_view').length === 1);
lacks('page_view 에 쿼리·검색어 없음', JSON.stringify(pvSent), ['?', 'annual', 'search']);
ok('ID 없으면 page_view 도 전송 안 함', analytics.create({ window: pvWin, document: null, measurementId: '' }).sendPageView() === null);
const pvQWin = {
  gtag: function () {},
  location: { origin: 'https://thesilsok.com', pathname: '/guides/' + 'x', search: '?q=연봉5,400만' }
};
const pvQ = analytics.create({ window: pvQWin, document: null, measurementId: 'G-AB12CD34EF' }).sendPageView();
lacks('location.search 는 page_location 에 섞이지 않는다', pvQ, ['?', 'q=', '연봉']);

/* ── 11. 자유 문자열 길이 제한 ──────────────────────────── */
const long = analytics.sanitize('preset_selected', { page_type: 'calculator', preset: 'a', calculator: 'ai-roi' });
ok('40자 초과·허용 목록 밖 문자열은 차단', (analytics.sanitize('guide_clicked', { page_type: 'hub', guide: 'x'.repeat(200) }) || {}).guide === undefined);
ok('허용 목록 밖 문자열은 길이와 무관하게 차단', long && Object.keys(long).every((k) => ['page_type', 'calculator', 'preset'].indexOf(k) >= 0));

/* ── 12. DOM 계측(jsdom) — 실제 페이지에서 이벤트가 새지 않는지 ── */
const jsdomPkg = (() => {
  try {
    for (const p of [process.env.JSDOM_DIR, '/workspace/tmp/domtest/node_modules/jsdom']) {
      if (!p) { continue; }
      try { return nodeRequire(p); } catch (e) {}
    }
  } catch (e) {}
  return null;
})();
if (!jsdomPkg) {
  console.log('· jsdom 없음 — DOM 계측 테스트는 건너뜀');
} else {
  const { JSDOM } = jsdomPkg;
  const dom = new JSDOM(`<!DOCTYPE html><html><body>
    <div class="spl-calc-wrap">
      <input id="splSalaryNum" class="spl-num" value="54,000,000">
      <input id="splRentNum" class="spl-num" value="800,000">
      <div class="spl-presets"><button id="splPresetA" data-p="b" class="spl-chip">연봉 4,000만</button></div>
      <button id="splQuickPlus" class="spl-chip" data-a="100000">+10만</button>
      <button id="splSaveImage">이미지 저장</button>
      <a href="/guides/year-end-tax-refund-checklist">가이드</a>
      <a href="/tools/mvno-phone-tco-calculator">계산기</a>
      <a id="splFamilyLink" href="https://silsokplus.com" target="_blank" rel="noopener noreferrer" data-family-link="silsokplus"><b>Silsok+ 실속플러스</b><span>일상에 실속을 더하다.</span></a>
    </div></body></html>`, { url: 'https://thesilsok.com/tools/salary-2027-calculator?annual=54000000' });
  const { window } = dom;
  const sent2 = [];
  window.gtag = function () { sent2.push(Array.prototype.slice.call(arguments)); };
  const inst = analytics.create({ window, document: window.document, measurementId: 'G-AB12CD34EF' });
  inst.init();
  const byName = (n) => sent2.filter((a) => a[0] === 'event' && a[1] === n);
  ok('페이지뷰는 페이지당 1건', byName('page_view').length === 1, 'n=' + byName('page_view').length);
  eq('페이지뷰 주소에 쿼리 없음', byName('page_view')[0] && byName('page_view')[0][2], {
    page_location: 'https://thesilsok.com/tools/salary-2027-calculator', page_title: ''
  });
  ok('계산기 방문 이벤트 자동 발생', byName('calculator_view').length === 1);
  eq('방문 이벤트 파라미터', byName('calculator_view')[0] && byName('calculator_view')[0][2], { page_type: 'calculator', calculator: 'salary-2027' });

  const input = window.document.getElementById('splSalaryNum');
  input.value = '61000000';
  input.dispatchEvent(new window.Event('input', { bubbles: true }));
  await new Promise((r) => setTimeout(r, 800));
  const done = byName('calculation_completed');
  ok('입력 후 계산 완료 이벤트 1건', done.length === 1, 'count=' + done.length);
  eq('계산 완료는 개수만 전송', done[0] && done[0][2], { page_type: 'calculator', calculator: 'salary-2027', inputs_changed: '1' });
  lacks('입력값 6100만이 전송되지 않음', JSON.stringify(sent2), ['61000000', '61,000,000', '800000']);

  window.document.getElementById('splSaveImage').click();
  eq('이미지 저장 클릭 → result_shared', byName('result_shared')[0] && byName('result_shared')[0][2], { page_type: 'calculator', calculator: 'salary-2027', method: 'image' });

  window.document.getElementById('splPresetA').click();
  eq('프리셋 클릭 → preset_selected(data-p 값만)', byName('preset_selected')[0] && byName('preset_selected')[0][2], { page_type: 'calculator', calculator: 'salary-2027', preset: 'b' });
  window.document.getElementById('splQuickPlus').click();
  ok('금액 칩(+10만)은 프리셋 이벤트를 만들지 않음', byName('preset_selected').length === 1, 'n=' + byName('preset_selected').length);
  lacks('칩의 금액(100000)이 전송되지 않음', JSON.stringify(sent2), ['100000', '10만']);

  const links = window.document.querySelectorAll('a');
  links[0].click();
  links[1].click();
  eq('가이드 클릭 → guide_clicked', byName('guide_clicked')[0] && byName('guide_clicked')[0][2], { page_type: 'calculator', calculator: 'salary-2027', guide: 'year-end-tax-refund-checklist' });
  eq('계산기 클릭 → related_calculator_clicked', byName('related_calculator_clicked')[0] && byName('related_calculator_clicked')[0][2], { page_type: 'calculator', calculator: 'salary-2027', target: 'mvno-phone-tco' });
  window.document.getElementById('splFamilyLink').click();
  eq('패밀리 링크 클릭 → family_link_click(상수만)', byName('family_link_click')[0] && byName('family_link_click')[0][2], { from_site: 'thesilsok', to_site: 'silsokplus', placement: 'footer' });
  ok('패밀리 링크 클릭이 다른 이벤트를 늘리지 않음', byName('guide_clicked').length === 1 && byName('related_calculator_clicked').length === 1);
  lacks('패밀리 링크 이벤트에 URL·문구가 없다', JSON.stringify(byName('family_link_click')), ['https://', '일상에', 'silsokplus.com']);
  lacks('DOM 이벤트 전체에 금액 없음', JSON.stringify(sent2), ['61000000', '800,000', '54000000']);

  /* v2 슬라이더: 드래그해도 금액·비율은 전송되지 않고 입력 개수만 집계된다 */
  const slider = window.document.createElement('input');
  slider.type = 'range';
  slider.id = 'splRangeProbe';
  slider.value = '10000000';
  window.document.querySelector('.spl-calc-wrap').appendChild(slider);
  slider.dispatchEvent(new window.Event('input', { bubbles: true }));
  await new Promise((r) => setTimeout(r, 800));
  const done2 = byName('calculation_completed');
  eq('슬라이더 입력도 개수만 전송', done2[done2.length - 1] && done2[done2.length - 1][2],
    { page_type: 'calculator', calculator: 'salary-2027', inputs_changed: '2' });
  lacks('슬라이더 금액 미전송', JSON.stringify(sent2), ['10000000', '10,000,000', 'splRangeProbe']);
}

/* ── 결과 ───────────────────────────────────────────────── */
console.log('# --------------------------------------------------');
if (fail) {
  console.log('실패 ' + fail + '건:');
  failures.forEach((f) => console.log('  ✗ ' + f));
}
console.log('# GA4 계측 통과 ' + pass + ' / ' + (pass + fail));
console.log(fail ? '# 실패 ✗' : '# 전체 통과 ✔');
process.exit(fail ? 1 : 0);
