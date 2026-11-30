/**
 * 더실속 기술 SEO 감사 — 프로덕션/프리뷰 공용
 * ------------------------------------------------------------
 * 실행:
 *   node docs/seo/audit.mjs https://thesilsok.com
 *   node docs/seo/audit.mjs https://seo-preview.thesilsok.pages.dev --expect-noindex
 *
 * --expect-noindex 를 주면 "모든 페이지가 색인 차단되어 있어야 한다"로 판정이 뒤집힌다.
 * 결과는 표준출력으로 요약되고, 위반이 있으면 종료코드 1.
 */
const base = (process.argv[2] || 'https://thesilsok.com').replace(/\/$/, '');
const expectNoindex = process.argv.includes('--expect-noindex');
const UA = 'SilsokSEOAudit/1.5 (+https://thesilsok.com/about)';

let fail = 0, pass = 0;
const bad = [];
function ok(name, cond, detail = '') {
  if (cond) { pass++; } else { fail++; bad.push(`${name}${detail ? ' :: ' + detail : ''}`); }
}
async function get(path) {
  const res = await fetch(base + path, { headers: { 'user-agent': UA }, redirect: 'follow' });
  const body = await res.text();
  return { status: res.status, url: res.url, headers: res.headers, body };
}

const meta = (h, re) => (h.match(re) || [])[1];
const clean = (s) => (s || '').replace(/<[^>]+>/g, ' ').replace(/&amp;/g, '&').replace(/\s+/g, ' ').trim();

/* 1. robots.txt */
const robots = await get('/robots.txt');
ok('robots.txt 200', robots.status === 200, String(robots.status));
if (!expectNoindex) {
  ok('robots Sitemap 선언', /Sitemap: https:\/\/thesilsok\.com\/sitemap\.xml/.test(robots.body));
}
if (expectNoindex) {
  ok('preview robots 전체 차단', /Disallow: \/$/.test(robots.body.trim()), robots.body.trim().slice(0, 80));
} else {
  ok('production robots 전체 허용', /User-agent: \*[\s\S]*Allow: \//.test(robots.body));
}

/* 2. sitemap.xml */
const sm = await get('/sitemap.xml');
ok('sitemap.xml 200', sm.status === 200, String(sm.status));
const locs = [...sm.body.matchAll(/<loc>([^<]+)<\/loc>/g)].map((m) => m[1]);
const imgLocs = [...sm.body.matchAll(/<image:loc>([^<]+)<\/image:loc>/g)].map((m) => m[1]);
ok('sitemap URL 32개(색인 대상 전 페이지)', locs.length === 32, 'n=' + locs.length);
ok('sitemap https·운영 도메인만', locs.every((u) => u.startsWith('https://thesilsok.com/')));
ok('sitemap 404·인증파일 제외', locs.every((u) => !/\/404|navercf/.test(u)));
ok('sitemap lastmod 전부 존재', (sm.body.match(/<lastmod>/g) || []).length === locs.length);

/* 3. 페이지별 색인·캐노니컬·중복 검사 */
const titles = new Map(), descs = new Map(), h1s = new Map();
const broken = [], canonBad = [], indexBad = [], noindexOnProd = [];
for (const url of locs) {
  const path = url.replace('https://thesilsok.com', '') || '/';
  const r = await get(path);
  if (r.status !== 200) { broken.push(`${path} ${r.status}`); continue; }
  const h = r.body;
  const title = clean(meta(h, /<title>([\s\S]*?)<\/title>/));
  const desc = clean(meta(h, /<meta name="description" content="([^"]*)">/));
  const h1 = clean(meta(h, /<h1[^>]*>([\s\S]*?)<\/h1>/));
  const canon = meta(h, /<link rel="canonical" href="([^"]*)">/);
  const robotsMeta = meta(h, /<meta name="robots" content="([^"]*)">/);
  const xrobots = r.headers.get('x-robots-tag');
  if (canon !== url) { canonBad.push(`${path} → ${canon}`); }
  if (titles.has(title)) { titles.get(title).push(path); } else { titles.set(title, [path]); }
  if (descs.has(desc)) { descs.get(desc).push(path); } else { descs.set(desc, [path]); }
  if (h1s.has(h1)) { h1s.get(h1).push(path); } else { h1s.set(h1, [path]); }
  const blocked = /noindex/i.test(robotsMeta || '') || /noindex/i.test(xrobots || '');
  if (expectNoindex && !blocked) { indexBad.push(path); }
  if (!expectNoindex && blocked) { noindexOnProd.push(path); }
}
ok('sitemap 전 URL HTTP 200', broken.length === 0, broken.slice(0, 5).join(', '));
ok('canonical = 요청 URL (전 페이지)', canonBad.length === 0, canonBad.slice(0, 5).join(', '));
if (expectNoindex) {
  ok('preview 전 페이지 noindex(메타 또는 X-Robots-Tag)', indexBad.length === 0, indexBad.slice(0, 5).join(', '));
  ok('preview X-Robots-Tag 헤더 적용', /noindex/i.test((await get('/')).headers.get('x-robots-tag') || ''));
} else {
  ok('production에 noindex 0건', noindexOnProd.length === 0, noindexOnProd.slice(0, 5).join(', '));
  ok('production X-Robots-Tag 없음', !(await get('/')).headers.get('x-robots-tag'));
}
const dup = (m) => [...m.entries()].filter(([, v]) => v.length > 1);
ok('Title 중복 0건', dup(titles).length === 0, dup(titles).map(([k, v]) => v.join('|')).slice(0, 3).join(' ; '));
ok('Meta Description 중복 0건', dup(descs).length === 0, dup(descs).map(([k, v]) => v.join('|')).slice(0, 3).join(' ; '));
ok('H1 중복 0건', dup(h1s).length === 0, dup(h1s).map(([k, v]) => v.join('|')).slice(0, 3).join(' ; '));

/* 4. 파비콘·아이콘·사이트 이름 */
for (const [p, type] of [['/favicon.ico', 'image/'], ['/favicon.svg', 'image/svg'], ['/apple-touch-icon.png', 'image/'], ['/og-image.png', 'image/png'], ['/site.webmanifest', 'manifest']]) {
  const r = await get(p);
  const ct = r.headers.get('content-type') || '';
  ok(`${p} 200·타입`, r.status === 200 && ct.includes(type), `${r.status} ${ct}`);
}
const home = await get('/');
const icons = [...home.body.matchAll(/<link[^>]+rel="(?:icon|apple-touch-icon|manifest)"[^>]*>/g)].map((m) => m[0]);
ok('홈 파비콘 링크 4종 이상', icons.length >= 4, icons.length + '개');
const webSite = [...home.body.matchAll(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/g)]
  .map((m) => { try { return JSON.parse(m[1]); } catch { return {}; } })
  .find((o) => o['@type'] === 'WebSite');
ok('홈 WebSite 구조화 데이터', !!webSite);
ok('검색 결과 사이트 이름 = 더실속', webSite && webSite.name === '더실속', webSite && webSite.name);
ok('og:site_name = 더실속', /<meta property="og:site_name" content="더실속">/.test(home.body));

console.log(`\n# ${base} — 통과 ${pass} / 실패 ${fail}`);
if (fail) { bad.forEach((b) => console.log('  ✗ ' + b)); }
process.exit(fail ? 1 : 0);
