# 더실속 V1.3 — 기술적 SEO·콘텐츠 전수 점검표

기준일 2026-11-29 · 브랜치 `v1.3-seo` · Preview `https://v1-3-preview.thesilsok.pages.dev`

## 1. 페이지별 점검 결과

| 페이지 | Title(자) | Description(자) | Canonical | 구조화 데이터(JSON-LD) | 본문 내부링크(나감/들어옴) | 본문 글자수(공백 제외) |
|---|---:|---:|---|---|---|---:|
| 홈 `/` | 40 | 143 | ✅ | WebSite, Organization, FAQPage | 25 / 0 | 2,886 |
| 계산기 `/tools/ac-electricity-calculator` | 37 | 82 | ✅ | WebApplication, BreadcrumbList | 2 / 7 | 4,895 |
| 계산기 `/tools/ai-roi-calculator` | 46 | 95 | ✅ | WebApplication, BreadcrumbList | 5 / 6 | 2,983 |
| 계산기 `/tools/freelancer-tax-calculator` | 49 | 113 | ✅ | WebApplication, BreadcrumbList | 4 / 7 | 3,609 |
| 계산기 `/tools/kpass-transit-calculator` | 52 | 167 | ✅ | BreadcrumbList, WebApplication, FAQPage | 4 / 5 | 2,560 |
| 계산기 `/tools/mvno-phone-tco-calculator` | 43 | 103 | ✅ | WebApplication, BreadcrumbList | 4 / 7 | 3,479 |
| 계산기 `/tools/overseas-tax-calculator` | 50 | 93 | ✅ | WebApplication, BreadcrumbList | 2 / 7 | 3,548 |
| 계산기 `/tools/salary-2027-calculator` | 61 | 163 | ✅ | BreadcrumbList, WebApplication, FAQPage | 4 / 5 | 2,919 |
| 계산기 `/tools/year-end-tax-calculator` | 47 | 179 | ✅ | WebApplication, FAQPage, BreadcrumbList | 3 / 9 | 3,206 |
| 가이드 `/guides/2027-salary-insurance-changes` | 46 | 135 | ✅ | Article, BreadcrumbList, FAQPage | 4 / 4 | 4,618 |
| 가이드 `/guides/2027-salary-take-home-table` | 59 | 113 | ✅ | Article, BreadcrumbList, FAQPage | 3 / 4 | 3,534 |
| 가이드 `/guides/2027-youth-tax-benefits-guide` | 66 | 122 | ✅ | Article, BreadcrumbList, FAQPage | 5 / 3 | 4,406 |
| 가이드 `/guides/ai-subscription-audit` | 63 | 83 | ✅ | Article, BreadcrumbList, FAQPage | 4 / 8 | 3,589 |
| 가이드 `/guides/ai-subscription-cost-cutting` | 61 | 90 | ✅ | Article, BreadcrumbList, FAQPage | 4 / 5 | 3,794 |
| 가이드 `/guides/electricity-saving-cashback` | 43 | 97 | ✅ | Article, BreadcrumbList, FAQPage | 4 / 7 | 4,753 |
| 가이드 `/guides/freelancer-may-tax-refund` | 45 | 85 | ✅ | Article, BreadcrumbList, FAQPage | 4 / 8 | 4,436 |
| 가이드 `/guides/hometax-simple-expense-refund` | 49 | 84 | ✅ | Article, BreadcrumbList, FAQPage | 4 / 5 | 4,600 |
| 가이드 `/guides/mvno-self-activation-penalty` | 56 | 95 | ✅ | Article, BreadcrumbList, FAQPage | 4 / 7 | 4,545 |
| 가이드 `/guides/mvno-switching-checklist` | 51 | 85 | ✅ | Article, BreadcrumbList, FAQPage | 4 / 9 | 4,240 |
| 가이드 `/guides/overseas-shopping-duty-free` | 54 | 96 | ✅ | Article, BreadcrumbList, FAQPage | 4 / 7 | 3,773 |
| 가이드 `/guides/pccc-customs-clearance-cases` | 48 | 89 | ✅ | Article, BreadcrumbList, FAQPage | 4 / 3 | 4,117 |
| 가이드 `/guides/pension-irp-tax-credit-2026` | 56 | 99 | ✅ | Article, BreadcrumbList, FAQPage | 3 / 6 | 4,117 |
| 가이드 `/guides/rent-tax-credit-card-ratio-2026` | 55 | 95 | ✅ | Article, BreadcrumbList, FAQPage | 3 / 5 | 3,446 |
| 가이드 `/guides/seasonal-electricity-tier-guide` | 43 | 100 | ✅ | Article, BreadcrumbList, FAQPage | 4 / 3 | 4,418 |
| 가이드 `/guides/selfbuy-mvno-vs-carrier-tco-24` | 58 | 99 | ✅ | Article, BreadcrumbList, FAQPage | 3 / 3 | 3,454 |
| 가이드 `/guides/year-end-tax-refund-checklist` | 54 | 113 | ✅ | Article, BreadcrumbList, FAQPage | 4 / 8 | 4,630 |
| `/glossary` | 39 | 71 | ✅ | BreadcrumbList, FAQPage | 14 / 0 | 4,723 |
| `/about` | 26 | 104 | ✅ | AboutPage, BreadcrumbList | 8 / 0 | 2,331 |
| `/contact` | 25 | 68 | ✅ | ContactPage, BreadcrumbList | 0 / 0 | 628 |
| `/privacy` | 29 | 76 | ✅ | WebPage, BreadcrumbList | 0 / 0 | 1,046 |
| `/terms` | 26 | 69 | ✅ | WebPage, BreadcrumbList | 0 / 0 | 861 |
| `/404` | 36 | 70 | ✅ | — | 8 / 0 | 99 |

## 2. 이번에 보완한 미비점

| # | 미비점(점검 결과) | 보완 내용 |
|---|---|---|
| 1 | 계산기 5종(전기·AI·프리랜서·알뜰폰·해외직구)에 구조화 데이터 없음 | `WebApplication`(FinanceApplication/UtilitiesApplication 등) 추가 |
| 2 | 계산기 8종 모두 `BreadcrumbList` 없음(3종은 기존 WebApplication만) | 8종 전부 `BreadcrumbList` 추가 |
| 3 | 가이드 13편에 `FAQPage` 없음(본문 FAQ는 있는데 마크업 미적용) | 본문 Q&A를 그대로 옮긴 `FAQPage` 13편 추가(질문·답변 텍스트 일치 검증) |
| 4 | about·contact·privacy·terms에 구조화 데이터 없음 | `AboutPage`·`ContactPage`·`WebPage` + `BreadcrumbList` |
| 5 | 계산기 3종(AI·프리랜서·알뜰폰)은 본문 정적 링크로 가이드에 연결되지 않음(JS 카드·푸터 의존) | 계산기 8종에 정적 「같이 보면 좋은 가이드」 블록(각 3개) 추가 |
| 6 | 허브·푸터가 가이드 13편 기준 | 17편 기준으로 목록·편수·배지 갱신, 세무 8편·통신 3편 |
| 7 | 신규 4편이 어디에서도 연결되지 않음 | 허브·계산기 관련 블록·기존 가이드 관련 카드·푸터·RSS에 연결 |
| 8 | `sitemap.xml` 27 URL(신규 4편 누락), lastmod 2026-11-28 | 31 URL, lastmod 2026-11-29 |
| 9 | `rss.xml` 22항목(신규 4편 누락) | 26항목, lastBuildDate 갱신 |
| 10 | IndexNow 핑 절차가 문서화되지 않음(수동·ad hoc) | `tests/indexnow-ping.mjs` 추가(기본 dry-run, 운영 외 도메인은 `--force` 필요) |
| 11 | 제목이 66~80자로 길어 검색결과에서 잘림, 브랜드 접미사 `더실속 (TheSilsok)` 중복 | 접미사를 `| 더실속`으로 통일하고 최장 5건 압축(25~66자) |
| 12 | 짧은 정적 페이지(contact·terms·privacy) 설명 60자 미만 | 고유 설명 보강(문의 창구·보관 기간·이용 조건) |
| 13 | OG 이미지 alt가 전 페이지 동일 | 페이지 제목 기반 alt, `og:type`을 가이드 article / 나머지 website로 정리 |
| 14 | 결과 PNG 저장 이미지에 저장일만 표시(적용 기준일 없음) | 카드 상단·하단에 `적용 기준 2026.11.29`, 핵심 수치 18px 강조 |
| 15 | GA4 계측 없음 | `assets/analytics.js`(화이트리스트·민감값 차단) + 단위 테스트 52건 |

## 3. 내부 링크 순환 구조

```
허브(/) → 가이드 17편 · 계산기 8종
계산기 8종 → 본문 CTA·관련 가이드 3편 → 가이드
가이드 17편 → 해당 계산기 CTA 1개 이상 → 계산기
가이드끼리 관련 카드 2~4편 (세무·통신군 내 상호 연결)
고립 페이지(본문 유입 0): 0건
```

## 4. Preview 색인 차단 분리

| 환경 | 방식 | 확인 |
|---|---|---|
| 저장소 원본(main 병합 대상) | `noindex` 메타 없음 | `tests/seo.test.mjs`가 30개 HTML 전수 검사(404 제외) |
| Preview 빌드(`.preview-dist`) | `tests/build-preview.mjs`가 `<meta name="robots" content="noindex, nofollow">` 주입 + `robots.txt` Disallow | 33개 HTML 누락 0 |
| 배포된 Preview | 메타 + Cloudflare `X-Robots-Tag: noindex` + `robots.txt` `Disallow: /` | 31개 URL 전수 확인 |


## 5. 검증 결과

| 항목 | 결과 |
|---|---|
| 단위·골든 테스트 | 224/224 |
| DOM 시나리오 | 47/47 |
| UI 정합성 | 157/157 |
| GA4 개인정보 차단 | 52/52 |
| SEO·콘텐츠 | 672/672 |
| 가로 넘침(390px/1280px) | 31페이지 × 2 = 62회 로드, 0px |
| Preview HTTP | 31/31 200 (없는 경로 404 정상) |
| 콘솔 오류 | 0 |
| GA4 네트워크 요청(측정 ID 없음) | 0 |

