/**
 * 운영(Production) 배포용 dist 빌드 — 색인 허용, 작업 문서·테스트 제외
 * ------------------------------------------------------------------
 * 실행: node tests/build-prod.mjs [출력폴더]
 *   기본 출력: ./.prod-dist  (Git에 커밋하지 않는다)
 *
 * - 저장소 원본 HTML·JS·CSS를 그대로 올린다(noindex 주입 없음). Preview 빌드(tests/build-preview.mjs)와 다르다.
 * - docs/(SEO 작업 문서)·tests/·.github/·저장소 메타 md는 제외해 https://thesilsok.com/docs/... 가 공개되지 않게 한다.
 * - Cloudflare Pages 업로드는 이 폴더로만 한다:
 *     wrangler pages deploy .prod-dist --project-name=thesilsok --branch=main
 */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const SRC = path.resolve(HERE, '..');
const OUT = path.resolve(process.argv[2] || path.join(SRC, '.prod-dist'));
const SKIP = new Set([
  '.git', '.gitignore', '.github', '.wrangler',
  'tests', 'docs', 'node_modules', 'dist', '.preview-dist', '.prod-dist',
  'CALCULATION_SPEC.md', 'CHANGELOG.md', 'ROADMAP.md', 'SEO_AUDIT_V1.3.md'
]);

fs.rmSync(OUT, { recursive: true, force: true });
fs.mkdirSync(OUT, { recursive: true });
console.log('원본:', SRC);
console.log('출력:', OUT);

function copyDir(from, to) {
  for (const entry of fs.readdirSync(from, { withFileTypes: true })) {
    if (SKIP.has(entry.name)) { continue; }
    const s = path.join(from, entry.name);
    const d = path.join(to, entry.name);
    if (entry.isDirectory()) { fs.mkdirSync(d, { recursive: true }); copyDir(s, d); continue; }
    fs.copyFileSync(s, d);
  }
}
copyDir(SRC, OUT);

const files = [];
(function walk(dir) {
  for (const e of fs.readdirSync(dir, { withFileTypes: true })) {
    const p = path.join(dir, e.name);
    if (e.isDirectory()) { walk(p); } else { files.push(path.relative(OUT, p).split(path.sep).join('/')); }
  }
})(OUT);

/* 운영 빌드 가드: 작업 문서·테스트가 섞여 들어가지 않았는지, noindex가 붙지 않았는지 확인한다. */
const leaked = files.filter((f) => f.startsWith('docs/') || f.startsWith('tests/') || f.startsWith('.github/'));
const html = files.filter((f) => f.endsWith('.html'));
/* 404.html은 원래부터 noindex, follow다(색인 대상 아님). 나머지 페이지에 noindex가 붙으면 실패. */
const noindexed = html.filter((f) => f !== '404.html'
  && /<meta name="robots"[^>]*noindex/i.test(fs.readFileSync(path.join(OUT, f), 'utf8')));
const hasHeaders = files.includes('_headers');
console.log(`파일 ${files.length} · HTML ${html.length} · 문서 누출 ${leaked.length} · noindex ${noindexed.length} · _headers ${hasHeaders ? '있음' : '없음'}`);
if (leaked.length || noindexed.length || hasHeaders) {
  if (leaked.length) { console.log('누출:', leaked.join(', ')); }
  if (noindexed.length) { console.log('noindex:', noindexed.join(', ')); }
  process.exit(1);
}
