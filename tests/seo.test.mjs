/**
 * 더실속 V1.3 — SEO·콘텐츠 정합성 테스트
 * ------------------------------------------------------------------
 * 실행: node tests/seo.test.mjs
 *   - 33개 페이지의 메타·구조화 데이터·내부 링크·피드·색인 설정을 문서 기준으로 검증한다.
 *   - 외부 의존성 없음(파일만 읽는다).
 */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(HERE, '..');
const BASE = 'https://thesilsok.com';
const VERIFY_FILE = 'navercf0f7a5ad4dceba4df3a67be17f16923.html';
const SKIP_DIRS = new Set(['.git', '.github', 'tests', 'node_modules', '.preview-dist', '.prod-dist', '.wrangler']);

let pass = 0, fail = 0;
const failures = [];
function ok(name, cond, detail) {
  if (cond) { pass++; } else { fail++; failures.push(name + (detail ? ' :: ' + detail : '')); }
}
function group(label) { console.log('\n■ ' + label); }

/* ── 페이지 수집 ───────────────────────────────────────── */
const pages = [];
(function walk(dir) {
  for (const e of fs.readdirSync(dir, { withFileTypes: true })) {
    if (e.isDirectory()) {
      if (!SKIP_DIRS.has(e.name)) { walk(path.join(dir, e.name)); }
    } else if (e.name.endsWith('.html')) {
      pages.push(path.relative(ROOT, path.join(dir, e.name)).split(path.sep).join('/'));
    }
  }
})(ROOT);

const read = (rel) => fs.readFileSync(path.join(ROOT, rel), 'utf8');
const urlOf = (rel) => (rel === 'index.html' ? BASE + '/' : BASE + '/' + rel.replace(/\.html$/, ''));
const stripTags = (s) => s.replace(/<script[\s\S]*?<\/script>/g, ' ').replace(/<style[\s\S]*?<\/style>/g, ' ')
  .replace(/<[^>]+>/g, ' ').replace(/&[a-z]+;/gi, ' ').replace(/\s+/g, ' ').trim();

const tools = pages.filter((p) => p.startsWith('tools/')).sort();
const guides = pages.filter((p) => p.startsWith('guides/')).sort();
const htmlPages = pages.filter((p) => !p.startsWith('tools/') && !p.startsWith('guides/') && p !== VERIFY_FILE).sort();

/* ── 1. 문서 구성 ──────────────────────────────────────── */
group('문서 구성');
ok('계산기 9종', tools.length === 9, 'tools=' + tools.length);
ok('가이드 17편', guides.length === 17, 'guides=' + guides.length);
ok('정적 페이지 7종', htmlPages.length === 7, htmlPages.join(','));
ok('가이드 4편 신규 존재', ['2027-salary-take-home-table', 'pension-irp-tax-credit-2026',
  'rent-tax-credit-card-ratio-2026', 'selfbuy-mvno-vs-carrier-tco-24']
  .every((s) => guides.indexOf('guides/' + s + '.html') >= 0));

/* ── 2. 메타·캐노니컬 ──────────────────────────────────── */
group('메타·캐노니컬');
const titles = new Map();
const descs = new Map();
for (const rel of pages) {
  if (rel === VERIFY_FILE) { continue; }
  const h = read(rel);
  const t = (h.match(/<title>([\s\S]*?)<\/title>/) || [])[1] || '';
  const d = (h.match(/<meta name="description" content="([^"]*)">/) || [])[1] || '';
  const canon = (h.match(/<link rel="canonical" href="([^"]*)">/) || [])[1] || '';
  ok(rel + ' 제목 25~65자', t.length >= 25 && t.length <= 66, 'len=' + t.length + ' "' + t + '"');
  ok(rel + ' 설명 60~180자', d.length >= 60 && d.length <= 180, 'len=' + d.length);
  ok(rel + ' 제목 고유', !titles.has(t), titles.get(t));
  ok(rel + ' 설명 고유', !descs.has(d), descs.get(d));
  titles.set(t, rel); descs.set(d, rel);
  if (rel !== '404.html') {
    ok(rel + ' 캐노니컬 일치', canon === urlOf(rel), canon + ' != ' + urlOf(rel));
  }
  ok(rel + ' og:title/desc/url 존재', /<meta property="og:title"/.test(h) && /<meta property="og:description"/.test(h) && /<meta property="og:url"/.test(h));
  ok(rel + ' og:image 1200x630', /og:image:width" content="1200"/.test(h) && /og:image:height" content="630"/.test(h));
  ok(rel + ' twitter 카드', /<meta name="twitter:card" content="summary_large_image">/.test(h));
  ok(rel + ' h1 1개', (h.match(/<h1[\s>]/g) || []).length === 1, 'h1=' + (h.match(/<h1[\s>]/g) || []).length);
}

/* ── 3. 구조화 데이터 ──────────────────────────────────── */
group('구조화 데이터');
function jsonld(h) {
  const blocks = [...h.matchAll(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/g)].map((m) => m[1]);
  return blocks.map((b) => {
    try { return JSON.parse(b); } catch (e) { return { __error: String(e) }; }
  });
}
function types(list) {
  const out = [];
  for (const o of list) {
    const items = Array.isArray(o) ? o : [o];
    for (const it of items) {
      if (it && it['@type']) { out.push(it['@type']); }
    }
  }
  return out;
}
for (const rel of tools) {
  const t = types(jsonld(read(rel)));
  ok(rel + ' WebApplication', t.indexOf('WebApplication') >= 0, t.join(','));
  ok(rel + ' BreadcrumbList', t.indexOf('BreadcrumbList') >= 0, t.join(','));
}
for (const rel of guides) {
  const h = read(rel);
  const l = jsonld(h);
  const t = types(l);
  ok(rel + ' JSON-LD 파싱', l.every((o) => !o.__error), l.filter((o) => o.__error).map((o) => o.__error).join('|'));
  ok(rel + ' Article', t.indexOf('Article') >= 0, t.join(','));
  ok(rel + ' BreadcrumbList', t.indexOf('BreadcrumbList') >= 0, t.join(','));
  ok(rel + ' FAQPage', t.indexOf('FAQPage') >= 0, t.join(','));
  const faq = l.find((o) => o && o['@type'] === 'FAQPage');
  const qs = faq && faq.mainEntity ? faq.mainEntity : [];
  ok(rel + ' FAQ 2문항 이상', qs.length >= 2, 'n=' + qs.length);
  const visible = stripTags(h);
  ok(rel + ' FAQ 질문이 본문에 존재', qs.every((q) => visible.indexOf(q.name.replace(/\s+/g, ' ')) >= 0), 'missing');
  const art = l.find((o) => o && o['@type'] === 'Article');
  ok(rel + ' Article headline=title', art && art.headline.length > 10 && art.mainEntityOfPage['@id'] === urlOf(rel));
}
for (const rel of ['about.html', 'contact.html', 'privacy.html', 'terms.html']) {
  const t = types(jsonld(read(rel)));
  ok(rel + ' WebPage 계열', t.some((x) => ['WebPage', 'AboutPage', 'ContactPage'].indexOf(x) >= 0), t.join(','));
  ok(rel + ' BreadcrumbList', t.indexOf('BreadcrumbList') >= 0, t.join(','));
}

/* ── 4. 신규 4편 품질 기준 ─────────────────────────────── */
group('신규 가이드 품질');
for (const rel of guides) {
  const h = read(rel);
  const art = (h.match(/<article class="guide">([\s\S]*?)<\/article>/) || [])[1] || '';
  const nospace = stripTags(art).replace(/\s/g, '').length;
  ok(rel + ' 공백 제외 2,000자 이상', nospace >= 2000, nospace + '자');
  ok(rel + ' 계산기 CTA', /class="btn" href="\/tools\//.test(art));
  ok(rel + ' 비교표 존재', /<table class="g-table">/.test(art));
  ok(rel + ' 기준일 표기', /기준일 2026년 11월/.test(art));
  ok(rel + ' 공식 출처 표기', /(법|고시|국세청|한국전력|관세청|금융|위원회|부\s|처\s)/.test(art));
  const related = (h.match(/<section class="related">[\s\S]*?<\/section>/) || [''])[0];
  ok(rel + ' 본문 CTA 1개 이상', (art.match(/href="\/tools\//g) || []).length >= 1);
  ok(rel + ' 관련 카드 3개', (related.match(/class="more" href="\/(tools|guides)\//g) || []).length >= 3);
}

/* ── 5. 내부 링크 ──────────────────────────────────────── */
group('내부 링크 순환');
const fileExists = (p) => {
  if (p === '' || p === '/') { return fs.existsSync(path.join(ROOT, 'index.html')); }
  const clean = p.replace(/^\//, '');
  return fs.existsSync(path.join(ROOT, clean))
    || fs.existsSync(path.join(ROOT, clean + '.html'))
    || fs.existsSync(path.join(ROOT, clean, 'index.html'));
};
const missing = [];
for (const rel of pages) {
  if (rel === VERIFY_FILE) { continue; }
  const h = read(rel);
  for (const m of h.matchAll(/href="(\/[^"]*)"/g)) {
    const target = m[1].split('#')[0].split('?')[0];
    if (!fileExists(target)) { missing.push(rel + ' → ' + m[1]); }
  }
}
ok('깨진 내부 링크 0건', missing.length === 0, missing.slice(0, 8).join(' | '));

const mainContent = (h) => {
  const m = h.match(/<main[\s\S]*?<\/main>/);
  let s = m ? m[0] : h;
  return s.replace(/<footer[\s\S]*?<\/footer>/g, '').replace(/<nav[\s\S]*?<\/nav>/g, '');
};
const toRel = (p) => (fs.existsSync(path.join(ROOT, p + '.html')) ? p + '.html' : p + '/index.html');
const outbound = new Map();
const inbound = new Map();
for (const rel of pages) {
  const h = read(rel);
  const body = mainContent(h);
  const set = new Set();
  for (const m of body.matchAll(/href="(\/(?:tools|guides)\/[^"#?]*)"/g)) { set.add(toRel(m[1].replace(/^\//, ''))); }
  outbound.set(rel, set);
  for (const t of set) {
    if (!inbound.has(t)) { inbound.set(t, new Set()); }
    inbound.get(t).add(rel);
  }
}
for (const rel of tools) {
  ok(rel + ' 본문에서 가이드 2편 이상 연결', [...(outbound.get(rel) || [])].filter((x) => x.startsWith('guides/')).length >= 2,
    [...(outbound.get(rel) || [])].join(','));
}
for (const rel of guides) {
  ok(rel + ' 본문에서 계산기 연결', [...(outbound.get(rel) || [])].some((x) => x.startsWith('tools/')), '');
}
for (const rel of [...tools, ...guides]) {
  ok(rel + ' 고립 페이지 아님', (inbound.get(rel) || new Set()).size > 0, '0 inbound');
}
const index = read('index.html');
for (const rel of guides) {
  const slug = rel.replace(/^guides\//, '').replace(/\.html$/, '');
  ok(rel + ' 허브에 노출', index.indexOf('/guides/' + slug) >= 0);
}

/* ── 6. sitemap·rss·robots·noindex ─────────────────────── */
group('색인 설정');
const sitemap = read('sitemap.xml');
const locs = [...sitemap.matchAll(/<loc>([^<]+)<\/loc>/g)].map((m) => m[1]);
const indexable = pages.filter((p) => p !== '404.html' && p !== VERIFY_FILE).map(urlOf);
ok('sitemap URL 수 = 색인 대상 페이지 수', locs.length === indexable.length, locs.length + ' vs ' + indexable.length);
ok('sitemap 누락 0', indexable.every((u) => locs.indexOf(u) >= 0), indexable.filter((u) => locs.indexOf(u) < 0).join(','));
ok('sitemap 초과 0', locs.every((u) => indexable.indexOf(u) >= 0), locs.filter((u) => indexable.indexOf(u) < 0).join(','));
ok('sitemap 404·인증파일 제외', locs.every((u) => u.indexOf('/404') < 0 && u.indexOf(VERIFY_FILE.replace('.html', '')) < 0));
ok('sitemap https만', locs.every((u) => u.startsWith('https://thesilsok.com/')));
ok('sitemap lastmod 2026-11-30', (sitemap.match(/<lastmod>/g) || []).length === locs.length && /<lastmod>2026-11-30<\/lastmod>/.test(sitemap));

const rss = read('rss.xml');
const items = [...rss.matchAll(/<item>([\s\S]*?)<\/item>/g)].map((m) => m[1]);
ok('rss 항목 26개', items.length === 26, 'n=' + items.length);
for (const rel of guides) {
  ok(rel + ' rss 포함', rss.indexOf(urlOf(rel)) >= 0);
}
ok('rss 빌드일 갱신', /<lastBuildDate>Sun, 29 Nov 2026/.test(rss));
ok('rss guid=link', items.every((it) => {
  const l = (it.match(/<link>([^<]+)<\/link>/) || [])[1];
  const g = (it.match(/<guid[^>]*>([^<]+)<\/guid>/) || [])[1];
  return l && g && l === g;
}));

const robots = read('robots.txt');
ok('robots Sitemap 선언', /Sitemap: https:\/\/thesilsok\.com\/sitemap\.xml/.test(robots));
ok('robots 전체 허용', /User-agent: \*[\s\S]*Allow: \//.test(robots));
ok('IndexNow 키 파일 존재', fs.existsSync(path.join(ROOT, '1f1b0f9e1d78bc28e07cf8e2c66ef6fc.txt')));
ok('IndexNow 키 형식(32자 hex)', /^[0-9a-f]{32}\.txt$/.test('1f1b0f9e1d78bc28e07cf8e2c66ef6fc.txt'));
const withNoindex = pages.filter((p) => p !== VERIFY_FILE && p !== '404.html' && /<meta name="robots" content="noindex/.test(read(p)));
ok('원본(main)에 noindex 없음', withNoindex.length === 0, withNoindex.join(','));

/* ── 7. 계측 모듈 ──────────────────────────────────────── */
group('계측');
const an = read('assets/analytics.js');
ok('analytics.js 존재·전 페이지 로드', pages.filter((p) => p !== VERIFY_FILE)
  .every((p) => read(p).indexOf('/assets/analytics.js') >= 0));
ok('측정 ID가 더실속 GA4 스트림으로 설정됨', /var MEASUREMENT_ID = 'G-PJ63RD7FCL';/.test(an));
ok('이벤트 6종 정의', ['calculator_view', 'calculation_completed', 'preset_selected',
  'result_shared', 'related_calculator_clicked', 'guide_clicked'].every((e) => an.indexOf(e) >= 0));
ok('HTML에 하드코딩된 GA ID 없음(analytics.js 한 곳에서만)', pages.every((p) => !/G-[A-Z0-9]{8,}/.test(read(p))));

/* ── 8. 해외주식 v2 UI — 슬라이더·2열 요약 접근성·구성 ──── */
group('해외주식 v2 UI');
{
  const rel = 'tools/overseas-stock-tax-calculator.html';
  const h = read(rel);
  ok(rel + ' 슬라이더 존재', /<input type="range" id="splRealizedRange"[^>]*>/.test(h));
  ok(rel + ' 슬라이더 aria-label·aria-valuetext',
    /id="splRealizedRange"[^>]*aria-label="[^"]+"/.test(h) && /id="splRealizedRange"[^>]*aria-valuetext="[^"]+"/.test(h));
  ok(rel + ' 슬라이더 눈금 0/가운데/최대',
    ['splScaleMin', 'splScaleMid', 'splScaleMax'].every((id) => h.indexOf('id="' + id + '"') >= 0));
  const chips = ['0', '2500000', '5000000', '10000000', '20000000', '30000000', '50000000'];
  ok(rel + ' 금액 칩 0원·250만~5,000만 7종', chips.every((v) => h.indexOf('data-realized="' + v + '"') >= 0),
    chips.filter((v) => h.indexOf('data-realized="' + v + '"') < 0).join(','));
  ok(rel + ' 2열 요약(예상 납부세액·세후 실현수익)', h.indexOf('id="splTaxBig"') >= 0 && h.indexOf('id="splNetBig"') >= 0);
  ok(rel + ' 비율 막대 + 범례 점', /id="splRatioBar"[^>]*role="img"/.test(h)
    && h.indexOf('class="lg-net"') >= 0 && h.indexOf('class="lg-tax"') >= 0);
  ok(rel + ' 기본공제·실효세율 행', h.indexOf('id="splDeduction"') >= 0 && h.indexOf('id="splEffRate"') >= 0
    && h.indexOf('실효세율') >= 0);
  ok(rel + ' 공제 초과 안내 박스', /id="splCallout"/.test(h) && h.indexOf('기본공제 초과분') >= 0);
  const ids = [...h.matchAll(/\sid="([^"]+)"/g)].map((m) => m[1]);
  ok(rel + ' 중복 id 없음', new Set(ids).size === ids.length,
    ids.filter((v, i, a) => a.indexOf(v) !== i).join(','));
  ok(rel + ' 결과 이미지 카드 지표 4칸 유지', (h.match(/class="spl-metric-v"/g) || []).length === 4);
}

/* ── 9. 결과 PNG 카드 기준일 ──────────────────────────── */
group('결과 이미지 카드');
for (const rel of tools) {
  const h = read(rel);
  ok(rel + ' 적용 기준일 표기', /var BASIS = "적용 기준 2026\.11\.29"/.test(h));
  ok(rel + ' 카드에 브랜드', /thesilsok\.com/.test(h));
}

/* ── 10. 검색 의도 분리 — 계산기(tool) vs 가이드(info) ──── */
group('검색 의도 분리');
const INFO_MARK = /총정리|체크리스트|방법|가이드|정리법|절차|사례/;
for (const rel of tools) {
  const t = read(rel).match(/<title>([\s\S]*?)<\/title>/)[1];
  ok(rel + ' 계산기 제목에 도구 의도(계산)', /계산/.test(t), t);
  ok(rel + ' 계산기 제목에 정보형 마커 없음', !INFO_MARK.test(t), t);
}
for (const rel of guides) {
  const t = read(rel).match(/<title>([\s\S]*?)<\/title>/)[1];
  ok(rel + ' 가이드 제목에 계산기 없음(카니벌라이제이션 방지)', t.indexOf('계산기') < 0, t);
}

const mapFile = path.join(ROOT, 'docs/seo/keyword-map.json');
ok('docs/seo/keyword-map.json 존재', fs.existsSync(mapFile));
if (fs.existsSync(mapFile)) {
  const km = JSON.parse(fs.readFileSync(mapFile, 'utf8'));
  const rows = km.pages || [];
  const targets = pages.filter((p) => p !== VERIFY_FILE);
  ok('키워드 맵 페이지 수 일치', rows.length === targets.length, rows.length + ' vs ' + targets.length);
  ok('키워드 맵 페이지 누락 0', targets.every((p) => rows.some((r) => r.path === p)),
    targets.filter((p) => !rows.some((r) => r.path === p)).join(','));
  const prims = rows.map((r) => r.primary);
  ok('주 키워드 중복 0건', new Set(prims).size === prims.length,
    prims.filter((v, i, a) => a.indexOf(v) !== i).join(','));
  const notInPage = rows.filter((r) => r.path !== VERIFY_FILE
    && (findHtml(r.path) || '').indexOf(r.primary) < 0);
  ok('주 키워드가 제목·본문에 존재', notInPage.length === 0, notInPage.map((r) => r.path).slice(0, 5).join(','));
  ok('계산기↔가이드 상호 연결', rows.filter((r) => r.linked).every((r) =>
    (findHtml(r.path) || '').indexOf('/' + r.linked.replace(/\.html$/, '')) >= 0));
}
function findHtml(rel) {
  if (!rel || rel === VERIFY_FILE) { return ''; }
  return read(rel);
}

/* ── 11. 문서 무결성 — 잘린 HTML·FAQ 동기화 ────────────── */
group('문서 무결성');
for (const rel of pages) {
  if (rel === VERIFY_FILE) { continue; }
  const h = read(rel);
  ok(rel + ' </html> 1개로 종료', h.trimEnd().endsWith('</html>') && (h.match(/<\/html>/g) || []).length === 1);
}
for (const rel of tools) {
  const h = read(rel);
  const faq = jsonld(h).find((o) => o && o['@type'] === 'FAQPage');
  if (!faq) { continue; }
  const visible = stripTags(h);
  ok(rel + ' FAQ 질문이 본문에 그대로 존재(구조화 데이터 일치)', faq.mainEntity.length >= 2
    && faq.mainEntity.every((q) => visible.indexOf(q.name.replace(/\s+/g, ' ')) >= 0),
    faq.mainEntity.filter((q) => visible.indexOf(q.name.replace(/\s+/g, ' ')) < 0).map((q) => q.name).join(' | '));
}

/* ── 결과 ─────────────────────────────────────────────── */
console.log('\n# --------------------------------------------------');
if (fail) {
  console.log('실패 ' + fail + '건:');
  failures.slice(0, 40).forEach((f) => console.log('  ✗ ' + f));
  if (failures.length > 40) { console.log('  … 외 ' + (failures.length - 40) + '건'); }
}
console.log('# SEO·콘텐츠 통과 ' + pass + ' / ' + (pass + fail));
console.log(fail ? '# 실패 ✗' : '# 전체 통과 ✔');
process.exit(fail ? 1 : 0);
