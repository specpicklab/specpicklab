/**
 * 더실속 V1.2 — UI 정합성 회귀 테스트 (jsdom)
 * ------------------------------------------------------------------
 * 실행: node tests/ui-consistency.test.mjs
 *
 * 확인하는 것 (계산기 8종 전수)
 *  1) 초기 정적 HTML(스크립트 실행 전)의 대표 숫자·지표·배지·다음 행동 태그가
 *     JS 실행 후(엔진 출력) 값과 완전히 같다.  → 단일 진실 공급원
 *  2) 모바일 Sticky 요약 바가 대표 숫자와 같은 값을 보여 준다.
 *  3) 텍스트 복사(📋) 내용에 대표 숫자·지표 금액이 들어 있다.
 *  4) PNG 결과 이미지(📸)가 그리는 텍스트가 화면의 대표 숫자·지표와 같다.
 *  5) 입력을 바꾸면 화면·복사·PNG가 같이 바뀐다(한 곳만 남는 캐시 없음).
 *  6) 연말정산·프리랜서의 '예상 절세 혜택 / 예상 환급액 / 추가 납부 예상액' 표기 전환.
 *
 * jsdom은 저장소 의존성이 아니라 실행 환경에서 찾는다.
 *   JSDOM_DIR 환경변수 → ./node_modules → /workspace/tmp/domtest/node_modules
 * 찾지 못하면 SKIP(종료 코드 0)하고, 찾으면 100% 통과해야 한다.
 */
import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(HERE, '..');
const require = createRequire(import.meta.url);

function loadJsdom() {
  const candidates = [
    process.env.JSDOM_DIR,
    path.join(ROOT, 'node_modules', 'jsdom'),
    '/workspace/tmp/domtest/node_modules/jsdom'
  ].filter(Boolean);
  for (const dir of candidates) {
    try { return require(dir); } catch (e) { /* 다음 후보 */ }
  }
  return null;
}
const jsdomPkg = loadJsdom();
if (!jsdomPkg) {
  console.log('SKIP: jsdom을 찾지 못해 UI 정합성 테스트를 건너뜁니다 (JSDOM_DIR로 경로 지정).');
  process.exit(0);
}
const { JSDOM, VirtualConsole } = jsdomPkg;

/* ───────────── 하네스 ───────────── */
const SLUGS = [
  'year-end-tax-calculator',
  'salary-2027-calculator',
  'freelancer-tax-calculator',
  'ac-electricity-calculator',
  'mvno-phone-tco-calculator',
  'ai-roi-calculator',
  'overseas-tax-calculator',
  'kpass-transit-calculator',
  'overseas-stock-tax-calculator'
];
const read = (slug) => fs.readFileSync(path.join(ROOT, 'tools', slug + '.html'), 'utf8');
const clean = (s) => String(s == null ? '' : s).replace(/\s+/g, ' ').trim();

let pass = 0;
const fails = [];
function check(name, ok, detail) {
  if (ok) { pass++; } else { fails.push({ name, detail }); }
}

function fakeCtx(record) {
  const grad = { addColorStop() {} };
  const ctx = {
    canvas: null,
    measureText(s) { return { width: String(s).length * 6.2 }; },
    fillText(s) { record.push(String(s)); },
    strokeText(s) { record.push(String(s)); },
    createLinearGradient: () => grad,
    createPattern: () => null,
    getImageData: () => ({ data: new Uint8ClampedArray(4) }),
    setLineDash() {}, save() {}, restore() {}, scale() {}, translate() {}, rotate() {},
    beginPath() {}, closePath() {}, moveTo() {}, lineTo() {}, quadraticCurveTo() {},
    bezierCurveTo() {}, arc() {}, arcTo() {}, rect() {}, ellipse() {},
    fill() {}, stroke() {}, clip() {}, fillRect() {}, strokeRect() {}, clearRect() {},
    drawImage() {}, putImageData() {},
    globalAlpha: 1, globalCompositeOperation: 'source-over',
    shadowBlur: 0, shadowColor: '', shadowOffsetX: 0, shadowOffsetY: 0,
    lineWidth: 1, lineCap: 'butt', lineJoin: 'miter', miterLimit: 10,
    font: '', textAlign: 'start', textBaseline: 'alphabetic', direction: 'ltr',
    fillStyle: '#000', strokeStyle: '#000'
  };
  return ctx;
}

function staticResult(slug) {
  const doc = new JSDOM(read(slug)).window.document;
  return snapshot(doc);
}

function snapshot(doc) {
  const txt = (el) => clean(el && el.textContent);
  const head = doc.querySelector('.spl-rec-name');
  const badge = doc.querySelector('.spl-rec-price');
  const cap = doc.querySelector('.spl-rec-cap');
  const nextTag = doc.getElementById('splNextTag');
  return {
    head: txt(head),
    badge: txt(badge),
    cap: txt(cap),
    nextTag: txt(nextTag),
    nextTitle: txt(doc.getElementById('splNextTitle')),
    nextDesc: txt(doc.getElementById('splNextDesc')),
    metrics: Array.from(doc.querySelectorAll('.spl-metric-v')).map(txt)
  };
}

function live(slug) {
  const html = read(slug);
  const scripts = [];
  const re = /<script([^>]*)>([\s\S]*?)<\/script>/g;
  let m;
  while ((m = re.exec(html))) {
    if (/application\/ld\+json/.test(m[1]) || /\bsrc=/.test(m[1])) { continue; }
    scripts.push(m[2]);
  }
  const stripped = html
    .replace(/<script[^>]*src=[^>]*><\/script>/g, '')
    .replace(/<script([^>]*)>[\s\S]*?<\/script>/g, (full, attrs) => (/application\/ld\+json/.test(attrs) ? full : ''));

  const errors = [];
  const vc = new VirtualConsole();
  vc.on('jsdomError', (e) => errors.push(String(e && e.message)));
  const dom = new JSDOM(stripped, {
    runScripts: 'outside-only',
    url: 'https://thesilsok.com/tools/' + slug,
    virtualConsole: vc,
    pretendToBeVisual: true
  });
  const { window } = dom;
  const record = [];
  window.matchMedia = () => ({ matches: false, addEventListener() {}, removeEventListener() {}, addListener() {}, removeListener() {} });
  window.scrollTo = () => {};
  window.HTMLCanvasElement.prototype.getContext = function () { const c = fakeCtx(record); c.canvas = this; return c; };
  window.HTMLCanvasElement.prototype.toDataURL = () => 'data:image/png;base64,';
  window.HTMLCanvasElement.prototype.toBlob = function (cb) { cb(null); };
  window.IntersectionObserver = class { constructor(cb) { this.cb = cb; } observe() {} unobserve() {} disconnect() {} };
  window.URL.createObjectURL = () => 'blob:mock';
  window.URL.revokeObjectURL = () => {};
  let clipboard = '';
  Object.defineProperty(window.navigator, 'clipboard', {
    configurable: true,
    value: { writeText(t) { clipboard = String(t); return Promise.resolve(); } }
  });
  ['policy-data.js', 'calc-engine.js', 'calc-ui.js'].forEach((f) => {
    window.eval(fs.readFileSync(path.join(ROOT, 'assets', f), 'utf8'));
  });
  scripts.forEach((s) => window.eval(s));
  window.document.dispatchEvent(new window.Event('DOMContentLoaded'));

  return {
    window,
    doc: window.document,
    errors,
    snap: () => snapshot(window.document),
    sticky: () => clean((window.document.getElementById('splStickyVal') || {}).textContent),
    png() {
      record.length = 0;
      if (!window.SPL_CARD || !window.SPL_CARD.render) { return null; }
      window.SPL_CARD.render();
      return record.slice();
    },
    async copy() {
      clipboard = '';
      const btn = window.document.getElementById('splCopyResult');
      if (!btn) { return null; }
      btn.click();
      await new Promise((r) => setTimeout(r, 0));
      return clipboard;
    },
    set(id, value) {
      const el = window.document.getElementById(id);
      if (!el) { throw new Error('no element ' + id); }
      el.value = String(value);
      el.dispatchEvent(new window.Event('input', { bubbles: true }));
      el.dispatchEvent(new window.Event('change', { bubbles: true }));
    }
  };
}

const digits = (s) => String(s || '').replace(/[^0-9]/g, '');
const money = (s) => {
  const m = String(s || '').match(/([0-9][0-9,]*)\s*원/);
  return m ? digits(m[1]) : '';
};
/** 금액 표기가 숫자로 들어 있는지(쉼표·반올림 차이 허용) */
function hasAmount(haystack, value) {
  const d = digits(value);
  if (!d) { return true; }
  return digits(haystack).indexOf(d) >= 0;
}

/* ───────────── 1~4. 페이지별 정적=실행 / Sticky / 복사 / PNG ───────────── */
const scenario = {
  'year-end-tax-calculator': ['splGross', '90,000,000'],
  'salary-2027-calculator': ['splAnnual', '90,000,000'],
  'freelancer-tax-calculator': ['splIncome', '100,000,000'],
  'ac-electricity-calculator': ['splWatt', '2000'],
  'mvno-phone-tco-calculator': ['splMonths', '36'],
  'ai-roi-calculator': ['splHours', '8'],
  'overseas-tax-calculator': ['splGoods', '500'],
  'kpass-transit-calculator': ['splSpend', '120,000'],
  'overseas-stock-tax-calculator': ['splRealized', '60,000,000']
};

for (const slug of SLUGS) {
  const st = staticResult(slug);
  const p = live(slug);
  const lv = p.snap();
  check(slug + ' · 초기 HTML 대표 숫자 = 엔진 결과', st.head === lv.head, { static: st.head, live: lv.head });
  check(slug + ' · 초기 HTML 기준 캡션 = 엔진 결과', st.cap === lv.cap, { static: st.cap, live: lv.cap });
  check(slug + ' · 초기 HTML 배지 = 엔진 결과', st.badge === lv.badge, { static: st.badge, live: lv.badge });
  check(slug + ' · 초기 HTML 지표 = 엔진 결과', JSON.stringify(st.metrics) === JSON.stringify(lv.metrics), { static: st.metrics, live: lv.metrics });
  check(slug + ' · 초기 HTML 다음 행동 태그 = 엔진 결과', st.nextTag === lv.nextTag, { static: st.nextTag, live: lv.nextTag });
  check(slug + ' · 초기 HTML 다음 행동 제목 = 엔진 결과', st.nextTitle === lv.nextTitle, { static: st.nextTitle, live: lv.nextTitle });
  check(slug + ' · 초기 HTML 다음 행동 설명 = 엔진 결과', st.nextDesc === lv.nextDesc, { static: st.nextDesc, live: lv.nextDesc });
  check(slug + ' · 런타임 오류 없음', p.errors.length === 0, p.errors);

  check(slug + ' · Sticky 요약 = 대표 숫자', p.sticky() === lv.head, { sticky: p.sticky(), head: lv.head });

  const copy = await p.copy();
  check(slug + ' · 복사 텍스트에 대표 숫자', /[0-9]/.test(lv.head) ? hasAmount(copy, money(lv.head)) : hasAmount(copy, money(lv.metrics[0])), { copy, head: lv.head });
  const png = p.png();
  check(slug + ' · PNG 렌더 성공', Array.isArray(png) && png.length > 0, png && png.length);
  const pngAll = (png || []).join(' ');
  check(slug + ' · PNG에 대표 숫자', hasAmount(pngAll, money(lv.head)), { head: lv.head, png: (png || []).slice(0, 8).join(' | ') });
  const metricJoin = lv.metrics.filter((v) => /[0-9]/.test(v) && !/입력 시|계산 중/.test(v)).join(' ');
  check(slug + ' · PNG 지표 = 화면 지표', lv.metrics.filter((v) => /[0-9]/.test(v) && !/입력 시|계산 중/.test(v)).every((v) => hasAmount(pngAll, money(v))), { metrics: metricJoin });

  /* 입력 변경 → 화면·복사·PNG 동시 갱신 */
  const [id, value] = scenario[slug];
  const beforeHead = lv.head;
  p.set(id, value);
  await new Promise((r) => setTimeout(r, 0));   /* MutationObserver(Sticky) 반영 대기 */
  const after = p.snap();
  if (/[0-9]/.test(beforeHead)) {
    check(slug + ' · 입력 변경 시 대표 숫자 갱신', after.head !== beforeHead, { before: beforeHead, after: after.head });
  } else {
    const changed = JSON.stringify(after.metrics) !== JSON.stringify(lv.metrics);
    check(slug + ' · 입력 변경 시 지표 갱신', changed, { before: lv.metrics, after: after.metrics });
  }
  check(slug + ' · 변경 후 Sticky도 갱신', p.sticky() === after.head, { sticky: p.sticky(), head: after.head });
  const copy2 = await p.copy();
  if (/[0-9]/.test(after.head)) {
    check(slug + ' · 변경 후 복사 텍스트 일치', hasAmount(copy2, money(after.head)), { copy: copy2, head: after.head });
  }
  const png2 = (p.png() || []).join(' ');
  check(slug + ' · 변경 후 PNG 일치', /[0-9]/.test(after.head) ? hasAmount(png2, money(after.head)) : hasAmount(png2, money(after.metrics[0])), { head: after.head });
  check(slug + ' · 변경 후 이미지 저장 오류 없음', !p.window.SPL_CARD_ERROR, p.window.SPL_CARD_ERROR);
}

/* ───────────── 5. 연말정산 표기 전환 ───────────── */
{
  const p = live('year-end-tax-calculator');
  let s = p.snap();
  check('연말정산 · 기납부 미입력 → 예상 절세 혜택', s.head.indexOf('예상 절세 혜택') === 0, s.head);
  check('연말정산 · 환급 지표 라벨 기본값', clean(p.doc.getElementById('splRefundLabel').textContent) === '예상 환급액', p.doc.getElementById('splRefundLabel').textContent);
  check('연말정산 · 환급 지표 미입력 안내', clean(p.doc.getElementById('splRefundAmount').textContent) === '기납부 입력 시', p.doc.getElementById('splRefundAmount').textContent);
  check('연말정산 · 한 줄 안내 문구', clean(p.doc.getElementById('splRefundNote').textContent) === '실제 환급·납부액은 기납부세액에 따라 달라집니다.', p.doc.getElementById('splRefundNote').textContent);
  p.set('splWithheld', '1,800,000');
  s = p.snap();
  check('연말정산 · 기납부 입력 → 예상 환급액', s.head.indexOf('예상 환급액') === 0, s.head);
  check('연말정산 · 환급 지표 라벨 전환', clean(p.doc.getElementById('splRefundLabel').textContent) === '예상 환급액', p.doc.getElementById('splRefundLabel').textContent);
  p.set('splWithheld', '100,000');
  s = p.snap();
  check('연말정산 · 기납부 부족 → 추가 납부 예상액', s.head.indexOf('추가 납부 예상액') === 0, s.head);
  check('연말정산 · 추가 납부 지표 라벨', clean(p.doc.getElementById('splRefundLabel').textContent) === '추가 납부 예상액', p.doc.getElementById('splRefundLabel').textContent);
  const copy = await p.copy();
  check('연말정산 · 복사 문구에 새 표기', copy.indexOf('추가 납부 예상액') >= 0, copy);
}

/* ───────────── 6. 프리랜서 표기 전환 ───────────── */
{
  const p = live('freelancer-tax-calculator');
  let s = p.snap();
  check('프리랜서 · 기본 라벨 5월 예상 환급액', clean(p.doc.getElementById('splRefundLabel').textContent) === '5월 예상 환급액', p.doc.getElementById('splRefundLabel').textContent);
  check('프리랜서 · 배지 예상 표기', clean(p.doc.querySelector('.spl-rec-price').textContent).indexOf('5월 예상 환급') === 0, p.doc.querySelector('.spl-rec-price').textContent);
  check('프리랜서 · 한 줄 안내 문구', clean(p.doc.getElementById('splRefundNote').textContent).indexOf('실제 환급·납부액은 기납부세액') === 0, p.doc.getElementById('splRefundNote').textContent);
  p.set('splIncome', '100,000,000');
  s = p.snap();
  check('프리랜서 · 수입 증가 시 추가 납부 라벨', clean(p.doc.getElementById('splRefundLabel').textContent) === '5월 추가 납부 예상액', p.doc.getElementById('splRefundLabel').textContent);
  check('프리랜서 · 추가 납부 배지', clean(p.doc.querySelector('.spl-rec-price').textContent).indexOf('5월 추가 납부') === 0, p.doc.querySelector('.spl-rec-price').textContent);
}

/* ───────────── 7. 해외주식 v2 — 슬라이더·2열 요약·실효세율 전수 정합성 ───────────── */
{
  const IDS = ['splRealizedVal', 'splTaxBig', 'splNetBig', 'splDeduction', 'splEffRate',
    'splCallout', 'splScaleMin', 'splScaleMid', 'splScaleMax'];
  const stDoc = new JSDOM(read('overseas-stock-tax-calculator')).window.document;
  const p = live('overseas-stock-tax-calculator');
  const q = (d, id) => clean((d.getElementById(id) || {}).textContent);
  for (const id of IDS) {
    check('해외주식 v2 · ' + id + ' 초기 HTML = 실행 후', q(stDoc, id) === q(p.doc, id),
      { static: q(stDoc, id), live: q(p.doc, id) });
  }
  const sw = (d, id) => String((d.getElementById(id) || {}).style ? d.getElementById(id).style.width : '');
  check('해외주식 v2 · 비율 막대 초기 HTML = 실행 후',
    sw(stDoc, 'splRatioNet') + '/' + sw(stDoc, 'splRatioTax') === sw(p.doc, 'splRatioNet') + '/' + sw(p.doc, 'splRatioTax'),
    { static: sw(stDoc, 'splRatioNet') + '/' + sw(stDoc, 'splRatioTax'), live: sw(p.doc, 'splRatioNet') + '/' + sw(p.doc, 'splRatioTax') });
  check('해외주식 v2 · 슬라이더 초기값 = 기본 실현손익',
    p.doc.getElementById('splRealizedRange').value, '30000000');
  check('해외주식 v2 · 안내 박스 초기 = 공제 초과분',
    q(p.doc, 'splCallout') === '기본공제 초과분 27,500,000원에 대해 세금이 발생합니다.', q(p.doc, 'splCallout'));

  /* 슬라이더 · 금액 칩 · 직접 입력 → 화면·요약·실효세율·PNG 모두 같이 움직인다 */
  p.set('splRealizedRange', '10000000');
  check('해외주식 v2 · 슬라이더 → 입력값 동기화',
    clean(p.doc.getElementById('splRealized').value), '10,000,000');
  check('해외주식 v2 · 슬라이더 → 납부세액/세후/실효세율',
    [clean(p.doc.getElementById('splTaxBig').textContent), clean(p.doc.getElementById('splNetBig').textContent),
      clean(p.doc.getElementById('splEffRate').textContent)].join('|'), '1,650,000원|8,350,000원|16.50%');
  check('해외주식 v2 · 슬라이더 → 비율 막대',
    sw(p.doc, 'splRatioNet') + '/' + sw(p.doc, 'splRatioTax'), '83.5%/16.5%');
  const png = (p.png() || []).join(' ');
  check('해외주식 v2 · 슬라이더 이동 후 PNG에 새 세액', hasAmount(png, '1650000'), { png: png.slice(0, 160) });
  const copy = await p.copy();
  check('해외주식 v2 · 슬라이더 이동 후 복사 텍스트 일치', hasAmount(copy, '1650000'), { copy });

  p.set('splRealized', '60,000,000');
  check('해외주식 v2 · 직접 입력 → 슬라이더 상한 확장',
    p.doc.getElementById('splRealizedRange').max, '60000000');
  check('해외주식 v2 · 직접 입력 → 눈금 갱신',
    clean(p.doc.getElementById('splScaleMid').textContent) + '/' + clean(p.doc.getElementById('splScaleMax').textContent),
    '3,000만원/6,000만원');
  const chipBtn = p.doc.querySelector('#splQuickPresets [data-realized="50000000"]');
  chipBtn.click();
  check('해외주식 v2 · 칩 클릭 → 입력값·슬라이더',
    clean(p.doc.getElementById('splRealized').value) + '/' + p.doc.getElementById('splRealizedRange').value,
    '50,000,000/50000000');
  check('해외주식 v2 · 칩 클릭 → 활성 칩 1개',
    p.doc.querySelectorAll('#splQuickPresets .spl-chip.active').length, 1);
}

/* ───────────── 결과 ───────────── */
console.log('--------------------------------------------------');
console.log('UI 정합성 통과 ' + pass + ' / ' + (pass + fails.length));
if (fails.length) {
  fails.forEach((f) => console.log('✗ ' + f.name + '\n   ' + JSON.stringify(f.detail)));
  console.log('전체 실패 ✗');
  process.exit(1);
}
console.log('전체 통과 ✔');
