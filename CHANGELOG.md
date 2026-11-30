# 변경 이력

더실속(thesilsok.com) 소스 변경 이력입니다. 배포는 Cloudflare Pages `thesilsok` 프로젝트에 wrangler(Pages:Edit 임시 토큰)로 직접 업로드하는 방식이며, Git 푸시로 자동 배포되지 않습니다.

## V1.5 (Preview 전용) — 2026-11-30 (구글·네이버 SEO 고도화 — 검색 의도 분리·2027 시즌 정합성)

브랜치 `v1.5-seo-2027` · **Preview만** `seo-preview.thesilsok.pages.dev`(전 페이지 `noindex, nofollow` + `X-Robots-Tag`) · Production/`thesilsok.com` 무변경. 상세: `docs/seo/audit-2026-11-30.md`

### P0 기술 SEO
- **계산기 8종 → 9종** 홈 Title 정정(v1.4 해외주식 계산기 누락).
- H1 텍스트 붙음 정리(`<br>` 앞 공백) — 해외직구·프리랜서·알뜰폰 계산기 등. 홈 H1·용어사전 H1 포함.
- 검색 결과 사이트 이름: `WebSite.name` `더실속 (TheSilsok)` → **`더실속`**, 기존 표기는 `alternateName`으로 이동.
- sitemap `lastmod` 2026-11-30 갱신(URL 증감 없음). 미리보기 빌드에서 `docs/` 제외.

### P1 의도 분리
- 계산기 9종 Title/H1을 **도구·행동형**(`~계산기`)으로, 가이드 17편 Title을 **정보형**(`~방법·조건·절차·사례·총정리`)으로 분리. 계산기↔가이드 Title 키워드 중복 0.
- `docs/seo/keyword-map.md`·`keyword-map.json`(33페이지 주·보조 키워드·의도·상호 연결) 신설, `tests/seo.test.mjs` 「검색 의도 분리」 41건으로 강제.
- GSC·네이버 CSV는 저장소에 없어 순위를 추정하지 않음 → `docs/seo/README.md`에 드롭 경로(`docs/seo/gsc-queries.csv`)와 분석 순서 문서화.

### P2 2027 시즌
- **월세 세액공제 한도 1,200만 → 1,400만 원**(2026.11.30 국회 조세소위 의결, 본회의 전 = **미확정** 표기) 반영. 2026년 귀속은 현행 1,000만 원 유지.
- "2026년 귀속 vs 2027년 적용 vs 세제개편안(미확정)" 연도 기준 안내 블록을 계산기 2종·가이드 2편에 삽입, 기준일 `2026년 11월 30일 (확인일 2026-11-30)`.
- 가이드 13편 '같이 보면 좋은' 카드에 짝 계산기 카드 추가(양방향 링크).

### 테스트
Golden **288/288** · jsdom **110/110** · UI **196/196** · SEO **775/775**(+78) · GA4 **60/60** = **1,429/1,429**
미리보기 감사 `docs/seo/audit.mjs --expect-noindex` 23/23, Playwright 모바일 32페이지 콘솔 오류 0·깨진 링크 0.

## V1.4.1 (Preview 전용) — 2026-11-30 (해외주식 양도세 계산기 v2 UI — 슬라이더·2열 요약·실효세율)

브랜치 `v1.4-overseas-tax` · **Preview 재배포만** `v1-4-preview.thesilsok.pages.dev` · Production/`thesilsok.com` 무변경. 사용자 UI 레퍼런스 `IMG_1448`을 사이트 라이트 테마로 옮겨 반영.

### 입력 — 슬라이더 + 프리셋 칩 + 직접 입력 3자 동기화
- 실현손익 카드에 **범위 슬라이더**(`#splRealizedRange`, 기본 0원~3,000만 원, 10만 원 단위)와 **눈금 3개**(0원 / 가운데 / 최대)를 추가. 슬라이더를 움직이면 금액 입력값·결과·목록 칩이 동시에 바뀐다.
- 금액 칩을 **0원·250만·500만·1,000만·2,000만·3,000만·5,000만** 7종으로 재구성하고, 직접 입력한 값과 일치하는 칩만 활성 표시(양방향).
- 직접 입력이 3,000만 원을 넘으면 슬라이더 상한을 **1,000만 원 단위로 자동 확장**(예: 6,000만 → 상한 6,000만, 눈금 3,000만/6,000만), 3,000만 이하로 돌아오면 기본 상한 복귀.
- 기존 상단 `⚡ 실현손익 빠른 선택` 카드는 입력 카드 안으로 합쳐 중복을 없앴다(데스크톱 2열에서 입력 칸이 한 열을 그대로 사용).

### 결과 — 2열 요약 · 비율 막대 · 실효세율 · 안내 박스
- 대표 숫자 아래에 **예상 납부세액**(코럴 `#D9663F`)과 **세후 실현수익**(브랜드 그린 `#087F60`)을 나란히 큰 숫자로 표시. 세후 실현수익 = 실현손익 − 총 예상 납부세액.
- 그 아래 **누적 비율 막대**(세후 수익 그린 + 납부세액 코럴)와 범례 점(`● 세후 수익` / `● 납부세액`). 막대 비율은 납부세액 비율을 2자리로 반올림하고 나머지를 세후 수익으로 배분해 합이 100%가 되게 했다.
- **기본공제 250만 원**·**실효세율 XX.XX%**(= 총 예상 납부세액 ÷ 실현손익 × 100, 250만 원 이하·순손실·0원은 `0.00%`) 행을 추가.
- 안내 박스: `기본공제 초과분 N원에 대해 세금이 발생합니다.` / 250만 원 이하 `기본공제 250만 원 이하라 납부할 세금이 없습니다.` / 순손실 `올해는 순손실이라 납부할 세금이 없습니다. 손실은 같은 해 이익과만 통산됩니다.` (비과세는 그린 박스).
- 계산은 전부 엔진에서: `overseasStock`에 `netAfterTax`(세후 실현수익)·`excess`(공제 초과분) 필드 추가 — 화면·복사·PNG가 같은 값을 참조한다.

### 유지
간편↔상세(매도·취득·경비) 전환, 20%+2% 내역, 연내 손익통산 시뮬레이션, 이동평균/선입선출 가이드, 5월 신고, FAQ·JSON-LD, GA4 개인정보 보호형 계측, 라이트 테마·가로 넘침 0px(390/1280).

### 테스트
- Golden **288/288** · jsdom **110/110** · UI 정합성 **196/196** · SEO **697/697** · GA4 **60/60** = **1,351/1,351**
- 신규 Golden 12건: 실효세율(1,000만 16.50%, 250만 이하 0, 순손실 0, 0원 0), 세후 실현수익, 공제 초과분
- 신규 jsdom 43건: 슬라이더↔칩↔직접 입력 동기화, 상한 자동 확장·복귀, 비율 막대, 비과세·순손실 안내
- UI 정합성 21건: 초기 HTML = 실행 후(요약 9개 요소 + 막대 폭), 슬라이더 이동 후 복사·PNG 동시 갱신
- SEO 10건: 슬라이더 접근성(aria-label·aria-valuetext), 칩 7종, 2열 요약·범례, 중복 id 없음
- GA4 2건: 슬라이더 입력도 값이 아닌 입력 개수만 전송

## V1.4 (Preview 전용) — 2026-11-30 (해외주식 양도소득세 계산기 · 손익통산 시뮬레이터)

브랜치 `v1.4-overseas-tax` · **Preview 배포만** `v1-4-preview.thesilsok.pages.dev` (noindex 주입) · Production/`thesilsok.com` 무변경

### 신규 계산기 #9 — `/tools/overseas-stock-tax-calculator`
- **간편 입력**: 올해(2026년 귀속) 해외주식 실현손익(원, 손실은 −). **상세 입력**: 총 매도금액 − 총 취득금액 − 필요경비(수수료·제세금) 자동 합산. 전환 시 실현손익이 이어지도록 값 동기화.
- **계산**: 기본공제 250만 원 자동 적용, 과세표준 = max(0, 실현손익 − 250만). 양도소득세 20% + 개인지방소득세(소득세의 10%) = 22%, 원 미만 절사. 250만 원 이하·순손실은 **비과세(납부할 세금 없음)**로 표시.
- **손익통산 시뮬레이션**: 연말 추가 매도 예상 손익(기본 −500만 원)을 넣으면 **변경 전 vs 변경 후** 실현손익·과세표준·총세액·**줄어든/늘어난 세금**을 즉시 비교. 과세표준이 0원이 되면 남은 공제는 이월되지 않는다고 안내.
- **콘텐츠**: 이동평균법 vs 선입선출법(증권사별 차이, 손익 50만 원 차이 예시), 배우자 증여(6억 원 공제·2025.1.1 이후 증여분 1년 이월과세), 5월 확정신고(증권사 대행·홈택스) 6단계, FAQ 5문항.
- **SEO**: `WebApplication`·`BreadcrumbList`·`FAQPage` JSON-LD, canonical·OG·Twitter·og:image:alt, sitemap 31→**32 URL**(lastmod 2026-11-30), 홈 계산기 타일·혜택 카드·상황별 큐레이션·전 페이지 Footer 계산기 목록에 추가.
- **계측**: `assets/analytics.js` CALCULATORS에 `overseas-stock-tax` 추가(기존 개인정보 보호형 화이트리스트 그대로, 금액·손익은 전송하지 않음).
- **정책 데이터**: `policy-data.js` v1.4.0 `overseasStock` 섹션(기본공제·세율·지방세·신고기간·손실 이월 없음·증여 공제·이월과세·취득가 산정) — 각 값에 소득세법·지방소득세법·국세청 안내 출처와 검증일(2026-11-30) 표기.

### 테스트
- Golden **276/276** · jsdom 시나리오 **67/67** · UI 정합성 **175/175** · SEO **687/687** · GA4 **58/58** = **1,263/1,263**
- 신규 Golden 52건: 250만 원 경계(2,500,000 / 2,500,001 / 2,500,005), 순손실, 상세 입력, 통산 0원화·추가 이익, 3억 원 초과 20% 단일, 빈값·최대값
- 신규 jsdom 13건: 간편/상세 전환, 비과세 표시, 참고 예시(69,440,439 → 14,726,895), 통산 절세
- UI 정합성: 초기 HTML = 엔진 출력, Sticky, 복사, PNG 카드, 입력 변경 동시 갱신(9번째 계산기 포함)

## Phase 1 (운영 반영) — 2026-11-29 (패밀리 Footer 링크 + 이미지 사이트맵)

브랜치 `phase1-family-footer`를 `main`에 병합해 **Production(`thesilsok.com`)**에 반영.

### 패밀리 Footer 링크 (운영)
- 32개 HTML Footer에 `Silsok+ 실속플러스 → https://silsokplus.com` (`data-family-link="silsokplus"`, Preview의 `noindex` 메타·헤더는 dist에만 있어 운영 HTML에는 없음)
- `assets/analytics.js` v1.3.1 `family_link_click` 화이트리스트 이벤트

### 이미지 사이트맵 (Google 이미지 검색)
- `sitemap.xml`: `xmlns:image="http://www.google.com/schemas/sitemap-image/1.1"` 선언 + 31개 `<url>` 전부에 `<image:image><image:loc>https://thesilsok.com/og-image.png</image:loc><image:title>…</image:title></image:image>` 추가(제목은 각 페이지 og:title 기준, ' | 더실속' 접미 제거)
- SEO 672/672 유지(<loc> 31건, lastmod 31건 그대로)

### 운영 설정
- Cloudflare Scrape Shield **Email Address Obfuscation OFF** — 원본 HTML에 `contact@thesilsok.com` 평문 노출

## Phase 1 (Preview 전용) — 2026-11-29 (패밀리 Footer 링크 · family_link_click 계측)

브랜치: `phase1-family-footer` · **Preview 배포만** `family-preview.thesilsok.pages.dev` (Production/`thesilsok.com` 무변경)

### 패밀리 사이트 링크
- 32개 HTML 전체 Footer(`footer.site-foot`) `sf-note`와 `sf-copy` 사이에 한 줄 텍스트 링크 추가 — `Silsok+ 실속플러스` + `일상에 실속을 더하다.` + `→`, `https://silsokplus.com` (`target="_blank" rel="noopener noreferrer" data-family-link="silsokplus"`)
- `assets/site.css`: `.sf-family` 규칙 추가(기존 에메랄드 `--brand` 토큰만 사용, 새 색·폰트 없음, 360/390/1280에서 줄바꿈·겉침 0)

### GA4 계측(기존 개인정보 보호형 모듈 재사용)
- `assets/analytics.js` v1.3.1: 화이트리스트에 `family_link_click {from_site, to_site, placement}` 추가 — 값은 상수(`thesilsok`/`silsokplus`/`footer`)만 허용, 사용자 입력·URL 파라미터·문구는 전송하지 않음. GA4 ID가 비어 있으면 기존과 동일하게 안전 noop
- `tests/analytics.test.mjs`: 이벤트 7종·상수 화이트리스트·jsdom 클릭 3건 추가 (57/57 통과)

### Preview 빌드
- `tests/build-preview.mjs`: dist에만 `_headers`(`X-Robots-Tag: noindex, nofollow`)를 생성 — 저장소 원본에는 `_headers`가 없어 운영 수집에 영향 없음

검증: Golden 224/224 · jsdom 47/47 · SEO 672/672 · UI 157/157 · analytics 57/57 · Preview 360/390/1280 Footer 겉침·잘림·가로넘침 0

## V1.2.3 — 2026-11-29 (운영 명의 '더실속 운영팀' + contact@thesilsok.com · Cloudflare Email Routing)

### 공개 명의 전환
- 사이트 전 페이지 푸터·소개·문의·개인정보처리방침·용어사전·`rss.xml`(`managingEditor`·`webMaster`)에서 개인 실명 `이정현`과 개인 메일 `halo5913@naver.com`을 제거하고 **`더실속 운영팀` / `contact@thesilsok.com`**으로 교체
- `about.html`의 원가분석 실무 관점 설명은 "원가분석 실무 경력을 가진 운영팀"으로 익명·팀 표현 유지, 소제목 `운영자 및 문의` → `운영팀 및 문의`
- JSON-LD `author`·`publisher`는 이미 `Organization`(더실속) 표기여서 변경 없음

### 메일
- `thesilsok.com` Cloudflare Email Routing 활성화: MX 3종(`route1~3.mx.cloudflare.net`), SPF(`v=spf1 include:_spf.mx.cloudflare.net ~all`), DKIM(`cf2024-1._domainkey`) 레코드 반영
- Destination `beyond5913@gmail.com` 인증 + Routing rule `contact@thesilsok.com` → `beyond5913@gmail.com` 활성화(무료 플랜)

## V1.2.2 — 2026-11-29 (V1.2 + 로고 시스템 v2 통합 · thesilsok.com 정식 운영 배포)

브랜치: `release/v1.2-logo` (`v1.2-dev` `fc6b637` + `logo-silsok-update` `59e338f` 병합) · Production: Cloudflare Pages `thesilsok`(`--branch=main`) · 도메인 `https://thesilsok.com`
테스트: Golden 224/224 · jsdom 47/47 · UI 정합성 157/157 · 27페이지 × 5뷰포트(360·390·430·768·1280) 로고 로드·가로 넘침 0 · 콘솔 오류 0
검증: 운영 HTML 29개 중 `noindex` 0건(`404.html`의 `noindex, follow` 1건만 유지) · `robots.txt` `Disallow: /` 없음(`Yeti`·`Yeti-Mobile` `Allow: /` 유지)

### 통합 내용
- V1.2 계산엔진(`policy-data.js`·`calc-engine.js`·`calc-ui.js`·`calc-ui.css`) + 계산기 8종·가이드 6편·CALCULATION_SPEC·ROADMAP
- 로고 시스템 v2(`logo-primary`·`logo-dark`·`logo-compact`·`logo-ko` SVG, `favicon.svg`·`favicon.ico`·`apple-touch-icon.png`·`icon-192/512.png`·`site.webmanifest`·`og-image.png`, `?v=logo20261129` 캐시 버스팅) 전 페이지 헤더·푸터 적용
- 병합 충돌 해소: `CHANGELOG.md`(양쪽 기록 모두 보존), `tools/freelancer-tax-calculator.html`·`tools/year-end-tax-calculator.html`(V1.2 메타 문구 + 로고 캐시 버스팅 `?v=logo20261129` 동시 반영)
- 임시 Preview 배포(`v1-2-preview`·`logo-preview` 등) 삭제로 검색 중복 제거

## V1.2.1 — 2026-11-29 (V1.2 최종 정합성 마무리 · Preview 배포 / 운영 미배포)

브랜치: `v1.2-dev`(`e6b5938`) · Preview: `v1-2-preview.thesilsok.pages.dev`(`noindex, nofollow` 주입, 최종 배포 `cabc6a70` · 선행 배포 `821748aa`·`968ae7ef`·`96a00717`·`4a880db6`) · 운영 `thesilsok.com` 무변경
Preview 빌드: `node tests/build-preview.mjs` → 새 HTML 29경로 전부 noindex + `robots.txt` 전체 차단(저장소 원본에는 noindex 없음)
테스트: Golden 224/224 · jsdom 시나리오 47/47 · UI 정합성 157/157

### P0-1 단일 진실 공급원(초기 HTML = 엔진 출력)
- 8개 계산기의 **초기 정적 HTML 대표 숫자·기준 캡션·배지·지표 4개·다음 행동 태그/제목/설명**을 기본 입력값의 엔진 출력과 일치시킴(불일치 21건 → 0건)
  - 연말정산 `2,900,625원 환급 예상` → `예상 절세 혜택 3,043,425원`(구 값은 지방세 기준이 섞인 V1.1 계산)
  - 연봉 `2,859,245원`(4,000만 기준) → 기본값 6,000만의 `4,118,720원`, 배지·연 차이·표의 4개 행
  - 프리랜서 `3,654,780 / 465,100` → `3,655,195 / 530,926`, 알뜰폰 `550,942 / 1,884,802 / 2,435,744 / 6개월` → `486,680 / 1,883,320 / 2,370,000 / 8개월`, AI `322,500 / 294,500 / 2.6일` → `325,875 / 294,459 / 2.9일`
- 기준 캡션 금액을 `5,400만 원` 형태로 축약하고 줄바꿈되지 않게 고정(`UI.shortWon`)
- PNG 카드가 값 없는 지표(`기납부 입력 시`)를 그리지 않도록 정리

### P0-2 절세·환급 표기 통일
- **연말정산**: 기납부세액 미입력 → 대표 숫자·지표 모두 **`예상 절세 혜택`**, 입력 시 → **`예상 환급액` / `추가 납부 예상액`**으로 라벨·값·배지·Sticky·복사·PNG 자동 전환
- 결과 카드 아래 한 줄 안내 추가: *"실제 환급·납부액은 기납부세액에 따라 달라집니다"*
- **프리랜서**: 기납부(3.3%) 자동 산정 구조에 맞춰 **`5월 예상 환급액` / `5월 추가 납부 예상액`**으로 표기하고 같은 한 줄 안내를 붙임(배지·지표·다음 행동·복사 문구)
- 결과 카드 위 경고문을 한 문장으로 줄이고, 자세한 가정은 아래 '적용 기준 및 제외 항목'으로 이동

### P0-3 구버전 문구·수치 동기화 (계산기·가이드 13편·메인·FAQ·SEO)
- 연말정산 계산기·가이드 표의 합계를 **지방소득세 포함** 단일 기준으로 통일(1,344,750 → 1,456,950 / 2,900,625 → 3,043,425 / 1,661,625 → 1,769,625 / 2,556,000 → 2,706,000, 9,000만 원 행 1,782,000 → 1,529,000)
- 프리랜서 표(3,000·5,000·7,000·1억)와 홈택스 가이드 표(2,000·3,000·5,000·8,000만) 엔진 재계산, 7,500만 원 이상은 **단순경비율 자격 초과 → 기준경비율 15% 예시값**임을 표에 명시
- 알뜰폰 표 3종, 연봉 4대보험 표(14,170/14,990, 116,500/115,270), `표준세액공제 7만 원` → `13만 원`(2곳), `추납` → `추가 납부` 표기
- 메타 설명의 `<strong>` 태그 제거 및 `조건부 예상 절세액` → `예상 절세 혜택` 정리

### P1 적용 기준·미고시·출처 표시
- 결과 카드 바로 아래 영역 이름을 **`적용 기준 및 제외 항목`**으로 통일(8개 계산기)
- 페이지별 가정 추가: 연봉(간이세액표 대신 연간 결정세액÷12), 프리랜서(업종경비율 예시·지역가입자 건보 소득분만), 관부가세(관세율 예시), 전기(2026 4분기 연료비 고시·2027 1분기 미발표), 연봉(2027.7 국민연금 상·하한 미고시)
- 공식 출처 카드에 **적용연도·시행일·최종 검증일**을 항목마다 표시(`renderSources(…, appliedYear)`)

### 테스트
- 신규 `tests/ui-consistency.test.mjs` — 정적 HTML=엔진, Sticky, 복사, PNG, 입력 변경 동시 갱신, 표기 전환 **157건**
- `tests/dom.test.mjs` — 기존 jsdom 시나리오 47건을 저장소로 편입
- 실행: `node tests/golden.test.mjs` · `node tests/dom.test.mjs` · `node tests/ui-consistency.test.mjs`

### 변경 파일
- 수정: `tools/*.html` 8종, `assets/calc-ui.js`·`calc-ui.css`·`calc-engine.js`(출처 항목에 시행일 전달), `guides/*.html` 6편(2027 연봉·프리랜서 5월 환급·홈택스 단순경비율·알뜰폰 2편·연말정산 체크리스트), `index.html`·`about.html`·`404.html`, `CALCULATION_SPEC.md`
- 신규: `tests/ui-consistency.test.mjs`, `tests/dom.test.mjs`, `tests/build-preview.mjs`(noindex 주입 Preview 빌드)

## V1.2 — 2026-11-28 (Preview만 배포 / 운영 미배포)

브랜치: `v1.2-dev` · Preview: `v1-2-preview.thesilsok.pages.dev`(`noindex, nofollow` 주입)
정책 데이터 최종 검증일: 2026-11-28 · Golden Test 224/224 통과

### 계산 엔진 분리
- `assets/policy-data.js` 신설 — 8개 계산기 정책 수치를 `value`·`unit`·`effectiveFrom/To`·`verificationStatus`·`policyStatus`·`source`·`lastVerifiedAt` 스키마로 통합(공식 확인값과 추정값 구분)
- `assets/calc-engine.js` 신설 — DOM 비의존 순수 계산 함수. Node와 브라우저에서 동일 결과
- `assets/calc-ui.js`·`assets/calc-ui.css` 신설 — 천 단위 콤마 입력, CSS 막대차트, 출처·검증일 표시, 개인정보 보호 공유링크
- `tests/golden.test.mjs` 신설 — 독립 검산 224케이스(정상·빈값·0·음수·최대값·경계·반올림·연도 전환·회귀)
- `CALCULATION_SPEC.md`·`ROADMAP.md` 신설

### 계산 정확성(P0)
- **연말정산**: 조건부 예상 절세 / 실제 환급·추납(기납부세액 입력 시) / 결정세액 분리, 지방소득세 10% 일관 적용, 연금저축 600만·IRP 합산 900만 한도 검증, 전통시장·대중교통·문화체육 공제(40·40·30%)와 추가 한도, 세액공제 산출세액 한도 적용
- **연봉 실수령**: 2026/2027 요율표 분리(국민연금 4.75→5.0%, 건보 3.595% 동결, 장기요양 13.14→13.90%, 고용보험 0.9→1.0% 정부안 라벨), 국민연금 41만~659만·건강보험 상·하한, 자가운전보조금·자녀세액공제 추가
- **전기요금**: 동계(12~2월) 구간·1,000kWh 초과 슈퍼유저 요금 추가, 부가세 4사5입·기금 2.7% 10원 절사·청구액 10원 절사 명시, 가구 합산 사용량 입력
- **알뜰폰**: 부가세 포함 일관 처리, 할부이자 연 5.9% 원금균등, 유심비·결합할인·의무기간 위약금, 12/24/36개월 총지출·손익분기
- **AI 구독**: 환율·부가세·해외결제 수수료, 추정 생산성 가치와 실제 현금 절감 분리, 본전에 필요한 주당 시간 표시
- **프리랜서**: 3.3% 기납부 vs 결정세액, 단순경비율 자격(직전 3,600만/해당 7,500만) 안내, 기준경비율·장부 3방식 비교, 지역가입자 건보·연금 가정 분리
- **해외직구**: 미국 200/기타 150·목록통관 배제 품목, 과세환율과 카드환율 분리, 과세운임 입력, 부가세 포함 총비용
- **K-패스**: 유형 6종·권역 4구분, 정률 vs 정액(일반형·플러스형) 자동 비교, 15회 조건, 시차출퇴근 +30%p, KTX/SRT 제외

### UX·개인정보
- 금액 입력 천 단위 콤마 자동 포맷(`type="text" inputmode="numeric"`), 상세 설정 `<details>` 접기, 데스크톱 2열(입력 좌·결과 우)
- 결과에 공식 출처·최종 검증일·정책 상태(확정/정부안/추정) 표시, 포함·제외 항목 갱신
- 공유 링크에서 금액·소득 파라미터 제거(비민감 값만 허용)

### 변경 파일
- 신규: `assets/policy-data.js`, `assets/calc-engine.js`, `assets/calc-ui.js`, `assets/calc-ui.css`, `tests/golden.test.mjs`, `CALCULATION_SPEC.md`, `ROADMAP.md`
- 수정: `tools/*.html` 8종(계산 로직·입력·결과·출처 블록)
- 유지: 로고·파비콘·브랜드 컬러·28개 URL·가이드 13편·sitemap·robots

## 로고 시스템 v2 — 2026-11-29 (Preview만 배포 / 운영 미배포)

브랜치: `logo-silsok-update` (base: `main` = `1bb285e`, V1.1 운영 코드) · Preview: `https://logo-preview.thesilsok.pages.dev` (배포 `a02fa097`, 47파일, `noindex, nofollow` 메타 + `X-Robots-Tag` 헤더 + `robots.txt` Disallow 주입)
독립 작업: `v1.2-dev`(V1.2 계산기 고도화)와 소스가 겹치지 않도록 운영 기준 `main`에서 분기했습니다. 계산 로직·가이드 13편·운영 URL·컬러 시스템·공식 서비스명 `더실속`은 변경하지 않았습니다.

### 새 로고 시스템 (전부 순수 벡터)
- `assets/logo-primary.svg` — 메인 가로형. 둥근 사각(스쿼클) 계산기 심볼(액정 바 · 2×2 키패드 · 라운드 체크 · 우하단 사선 에메랄드 레이어) + `Silsok.` 다크(Forest `#142E28`) 워드마크 + 에메랄드(Accent `#00BF84`) 마침표
- `assets/logo-dark.svg` — 다크 배경용 반전형. 흰색 `Silsok.` 워드마크, 동일 심볼·Accent 마침표
- `assets/logo-compact.svg` — 사선 레이어·그라디언트를 뺀 단색 Primary `#087F60` 플랫 심볼(16/24/32/48/64px 최적화)
- `assets/logo-ko.svg` — 한글 보조 로고(심볼 + `더실속.`), 소개 페이지 전용
- 워드마크는 폰트 텍스트가 아니라 **글리프 윤곽선을 `<path>`로 변환**해 임베드 → 폰트 미설치 기기에서도 동일하게 렌더링. 래스터 이미지·Base64 임베드 없음
- 접근성: 각 SVG에 `<title aria-label="더실속">`, 사용처 `<img alt="더실속">`

### 파비콘 · PWA · OG
- `favicon.svg`(16px 그리드에 맞춘 굵기 보정) · `favicon.ico`(16/32/48 멀티사이즈) · `apple-touch-icon.png`(180×180, Mint 배경) · `assets/icon-192.png` · `assets/icon-512.png` · `site.webmanifest` 신설
- `og-image.png`(1200×630) 새 로고로 재제작
- 캐시 버스팅 `?v=logo20261129` — 아이콘·로고·OG 이미지 전부 교체(구 로고 캐시 혼재 방지)

### 적용 범위
- 28개 HTML 전 페이지 Header·Footer 로고 교체(헤더 38px / ≤768px 30px / ≤400px 27px, 헤더 높이 64px)
- 푸터 브랜드 영역 `Silsok.` + `더실속` 병기, 소개 페이지 상단에 한글 보조 로고 추가
- `assets/site.css` 헤더·푸터 로고 규칙 갱신(구 27px 체크 아이콘 규칙 제거, about 페이지 `nav-links a` 16px margin 잔재 정리)

### 검증 (Chromium 실측)
- 로컬 빌드: 28개 페이지 × 5뷰포트(360·390·430·768·1280) = **140개 조합 전부 통과** — 가로 넘침(`scrollWidth-clientWidth`) 0, 메뉴 줄바꿈·잘림 없음, 로고 정상 로드, 콘솔 오류 0
- 320px 추가 확인: 헤더 로고 103px + 메뉴 178px, 겹침·넘침 없음 (about 페이지의 구 `margin-left:16px` 메뉴 규칙이 남아 360px에서 7px 넘치던 문제를 `site.css`에서 정리)
- Preview 라이브: 동일 140개 조합 재검증 전부 통과, 28개 페이지 전부 `noindex, nofollow`(메타·헤더) 확인, SVG·ICO·PNG·webmanifest 전부 HTTP 200
- 운영 무변경: `thesilsok.com` 200, 프로덕션 배포 `c973bce3` 그대로

## V1.1 — 2026-11-28

프로덕션 배포: `c973bce3-2b64-4489-8d12-c259bc303d6f` (https://c973bce3.thesilsok.pages.dev, 23:15 KST, 36파일)
코드 기준: `1bc0b99`

### 디자인
- 토스·핀다 스타일 브랜드 리뉴얼: 민트(`#E7F5EE`)·에메랄드(`#087F60`) 팔레트, Pretendard, 스마트 체크 SVG 로고와 `/favicon.svg`, 전 페이지 공통 헤더·푸터, 메인 히어로·계산기 8종 타일·혜택 배너·가이드 아코디언 재구성 (`94973a7`)
- 계산기 결과 표 가로 스크롤, 가이드 첫 아코디언 열림, 데스크톱 히어로 스케일, TCO 표기 통일 (`9d0082f`)
- 헤더 마크업 전 페이지 100% 동일화, 총지출 비교 표기 1곳 정리 (`1bc0b99`)

### 신뢰성 수정
- 알뜰폰 계산기 부가세 모순 해결: 입력 안내·하단 고지·제외 목록을 "부가세 포함 청구액을 그대로 반영, 별도 부가세 없음"으로 통일
- 자급제 할인율·카드 즉시할인 문구 명확화
- 쉬운 한국어 우선 표기: `TCO → 총지출 비교(TCO)`, `ROI → 본전 계산(ROI)`
- 계산기 8종 결과 아래 포함/제외 항목 박스 추가
- 소개 페이지에 계산 검증 기준 6항목·최신 업데이트 기준일 표기

## V1.0 — 2026-11-28

### 초기 오픈
- 계산기 3·4·5호(알뜰폰 총지출 비교, 프리랜서 3.3% 환급, 해외직구 관부가세)와 메인·사이트맵 구성 (`4e3f7d3`)
- 계산기 프리셋 5종, 결과 복사·공유 링크, 비교 막대 차트, 결과 맞춤 다음 행동 가이드 (`b7901ff` `6c83779` `8a87662` `a0bfe59`)
- 380px 이하 화면의 결과 표·지표 넘침 수정 (`ea758c9`)

### 브랜드·도메인
- `더실속 (TheSilsok)` 브랜드로 전환 (`6cfc5d4`)
- canonical·OG·sitemap 기준 URL을 `https://thesilsok.com`으로 전환 (`719c593`)
- `404.html` 추가로 없는 경로가 HTTP 404 반환 (`ed87b27`)

### 콘텐츠
- 실속 절약 가이드 5편, 상황별 절약 큐레이션 4종·절감액 배지 (`8e064d7` `61c86f6`)
- 결과 이미지 저장(canvas PNG) 5종, 심화 가이드 5편, sitemap 20 URL (`16a1729` `516aa28`)
- 연말정산 환급 계산기(6호), 연말정산 가이드, 생활경제 용어사전 허브, sitemap 23 URL (`5f1b6f2` `442714a` `883acf1` `0e3e8a4`)
- RSS 2.0 피드·IndexNow 키 파일·전 페이지 RSS 링크 (`c1b35f8`)
- 네이버 서치어드바이저 사이트 소유확인 (`162356a`)
- 2027 개편안 계산기 2종(연봉 실수령, K-패스/모두의카드)과 가이드 2편 — 계산기 8종·가이드 13편, sitemap 27 URL (`90c6462` `8a49103` `b4f750a`)

### 모바일 UX
- 스티키 실시간 요약 바, 퀵 금액 칩, 1줄 스와이프 네비, 44px 터치, 결과 공유, OG 썸네일(1200×630) (`8d533a7`)
- 모바일 상단 네비 줄바꿈으로 인한 가로 넘침 제거와 가로 넘침 방지 가드 (`d837ed5` `8888c54` `a9e9d23`)

## 프리뷰 운영 원칙

1. 프리뷰는 Cloudflare Access(Preview access → Restrict previews) 또는 `noindex`로 검색 노출을 막는다.
2. 프리뷰는 branch alias(`<branch>.thesilsok.pages.dev`)만 쓰고 운영 도메인에 연결하지 않는다.
3. 운영 도메인의 canonical·sitemap·robots 기준 URL은 `https://thesilsok.com`으로 유지한다.
4. 삭제는 Preview에만 하고, Production은 이전 버전을 남겨 롤백 가능 상태를 유지한다.
