#!/usr/bin/env node
/**
 * 더실속 IndexNow 핑 — sitemap.xml의 URL을 검색엔진에 알린다.
 * ------------------------------------------------------------------
 * 사용
 *   node tests/indexnow-ping.mjs                      # 기본: 운영 URL 목록만 출력(전송 안 함)
 *   node tests/indexnow-ping.mjs --send               # 운영(thesilsok.com)으로 실제 전송
 *   node tests/indexnow-ping.mjs --base=https://v1-3-preview.thesilsok.pages.dev --send --force
 *
 * 원칙
 *   - 기본값은 미리보기(dry-run)다. --send 없이는 네트워크 요청을 만들지 않는다.
 *   - 운영 도메인이 아닌 주소로 보내려면 --force를 함께 줘야 한다(noindex Preview를
 *     검색엔진에 알리면 색인 품질에 손해가 나므로 기본 차단).
 *   - 키는 저장소 루트의 32자 hex .txt 파일 이름을 그대로 쓴다(IndexNow 규칙).
 *
 * 마지막 실행 기록은 tests/indexnow-last.json 에 남는다(전송 결과 확인용).
 */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(HERE, '..');
const PROD = 'https://thesilsok.com';

const args = process.argv.slice(2);
const getArg = (name, def) => {
  const hit = args.find((a) => a.startsWith('--' + name + '='));
  return hit ? hit.split('=').slice(1).join('=') : def;
};
const send = args.includes('--send');
const force = args.includes('--force');
const base = (getArg('base', PROD) || PROD).replace(/\/$/, '');

const keyFile = fs.readdirSync(ROOT).find((f) => /^[0-9a-f]{32}\.txt$/.test(f));
if (!keyFile) {
  console.error('IndexNow 키 파일(32자 hex .txt)을 찾지 못했습니다.');
  process.exit(1);
}
const key = keyFile.replace(/\.txt$/, '');

const sitemap = fs.readFileSync(path.join(ROOT, 'sitemap.xml'), 'utf8');
let urls = [...sitemap.matchAll(/<loc>([^<]+)<\/loc>/g)].map((m) => m[1]);
if (base !== PROD) {
  urls = urls.map((u) => u.replace(PROD, base));
}

console.log('키 파일:', keyFile);
console.log('대상 호스트:', base);
console.log('URL 수:', urls.length);
urls.slice(0, 5).forEach((u) => console.log('  -', u));
if (urls.length > 5) { console.log('  … 외', urls.length - 5, '건'); }

if (!send) {
  console.log('\n[dry-run] 전송하지 않았습니다. 실제 전송은 --send 를 붙이세요.');
  process.exit(0);
}
if (base !== PROD && !force) {
  console.error('\n중단: 운영 도메인이 아닌 주소입니다. 정말 보내려면 --force 를 함께 주세요.');
  process.exit(2);
}

const body = {
  host: new URL(base).host,
  key,
  keyLocation: base + '/' + keyFile,
  urlList: urls
};
const res = await fetch('https://api.indexnow.org/indexnow', {
  method: 'POST',
  headers: { 'Content-Type': 'application/json; charset=utf-8' },
  body: JSON.stringify(body)
});
const text = await res.text();
const record = { at: new Date().toISOString(), host: body.host, count: urls.length, status: res.status, response: text.slice(0, 500) };
fs.writeFileSync(path.join(HERE, 'indexnow-last.json'), JSON.stringify(record, null, 2) + '\n');
console.log('\n응답:', res.status, text.slice(0, 200));
console.log('기록: tests/indexnow-last.json');
process.exit(res.ok ? 0 : 3);
