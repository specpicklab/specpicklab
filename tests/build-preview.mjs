/**
 * Preview 배포용 dist 빌드 — noindex 주입은 이 단계에서만 일어난다.
 * ------------------------------------------------------------------
 * 실행: node tests/build-preview.mjs [출력폴더]
 *   기본 출력: ./.preview-dist  (Git에 커밋하지 않는다)
 *
 * - 저장소 원본(HTML·JS·CSS)에는 noindex 메타가 없다(404.html의 기존 noindex, follow 제외).
 * - 이 스크립트가 만든 폴더에만 <meta name="robots" content="noindex, nofollow">와
 *   전체 차단 robots.txt가 들어간다. Cloudflare Pages 업로드는 이 폴더로만 한다.
 * - Production(main) 배포는 저장소 원본을 그대로 올리므로 noindex가 붙지 않는다.
 */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const SRC = path.resolve(HERE, '..');
const OUT = path.resolve(process.argv[2] || path.join(SRC, '.preview-dist'));
const SKIP = new Set(['.git', '.github', 'tests', 'node_modules', 'dist', '.preview-dist', 'docs', 'CALCULATION_SPEC.md', 'CHANGELOG.md', 'ROADMAP.md', 'SEO_AUDIT_V1.3.md']);
const NOINDEX = '<meta name="robots" content="noindex, nofollow">';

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
    if (entry.name.endsWith('.html')) {
      let html = fs.readFileSync(s, 'utf8');
      if (/<meta name="robots"[^>]*>/.test(html)) {
        html = html.replace(/<meta name="robots"[^>]*>/, NOINDEX);
      } else if (html.indexOf('</head>') >= 0) {
        html = html.replace('</head>', NOINDEX + '\n</head>');
      } else {
        html = NOINDEX + html;
      }
      fs.writeFileSync(d, html);
    } else {
      fs.copyFileSync(s, d);
    }
  }
}
copyDir(SRC, OUT);

fs.writeFileSync(path.join(OUT, 'robots.txt'), 'User-agent: *\nDisallow: /\n');

/* Preview에만 응답 헤더 noindex를 건다(저장소 원본에는 _headers가 없다 → 운영 무영향). */
fs.writeFileSync(path.join(OUT, '_headers'), '/*\n  X-Robots-Tag: noindex, nofollow\n');

const files = [];
(function walk(dir) {
  for (const e of fs.readdirSync(dir, { withFileTypes: true })) {
    const p = path.join(dir, e.name);
    if (e.isDirectory()) { walk(p); } else { files.push(path.relative(OUT, p)); }
  }
})(OUT);
const html = files.filter((f) => f.endsWith('.html'));
const missing = html.filter((f) => fs.readFileSync(path.join(OUT, f), 'utf8').indexOf(NOINDEX) < 0);
console.log(`파일 ${files.length} · HTML ${html.length} · noindex 누락 ${missing.length}`);
if (missing.length) { console.log(missing.join('\n')); process.exit(1); }
