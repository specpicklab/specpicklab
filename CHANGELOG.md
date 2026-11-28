# 변경 이력

더실속(thesilsok.com) 소스 변경 이력입니다. 배포는 Cloudflare Pages `thesilsok` 프로젝트에 대시보드에서 파일을 직접 업로드하는 방식이며, Git 푸시로 자동 배포되지 않습니다.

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
