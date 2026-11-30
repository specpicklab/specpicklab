# 더실속 SEO 작업 폴더

V1.5(2026-11-30) SEO 고도화에서 만든 검색 데이터·감사 자료 자리를 여기에 둔다.

## 1. 검색 데이터(CSV) 넣는 곳

현재 저장소와 워크스페이스에는 **Google Search Console·네이버 서치어드바이저 CSV 내보내기가 없다.** (2026-11-30 확인: `/workspace/specpicklab-site`, `/workspace/downloads`, `/workspace` 전체에서 GSC/네이버 쿼리 CSV 0건)
그래서 이번 작업에서는 순위·노출을 **추정하지 않았다.** 대신 실제 데이터가 들어오면 바로 이어서 분석할 수 있게 자리와 형식을 정해 둔다.

| 파일 | 넣는 곳 | 내보내는 곳 |
| --- | --- | --- |
| `docs/seo/gsc-queries.csv` | 이 폴더 | Search Console → 실적 → 검색어 → 내보내기(CSV) |
| `docs/seo/gsc-pages.csv` | 이 폴더 | Search Console → 실적 → 페이지 → 내보내기(CSV) |
| `docs/seo/naver-queries.csv` | 이 폴더 | 네이버 서치어드바이저 → 리포트 → 검색어/유입 분석(CSV) |

- GSC CSV는 보통 `Top queries`, `Clicks`, `Impressions`, `CTR`, `Position` 머리글로 시작한다. 한 파일에 여러 기간이 섞이지 않게, 기간별로 내보낸 뒤 마지막 열에 기간을 붙이거나 파일명에 기간을 적는다(예: `gsc-queries-2026-11.csv`).
- 데이터가 들어오면: (1) 페이지별 기대 키워드와 실제 노출 키워드를 대조해 `keyword-map.md`의 주 키워드를 고치고, (2) 노출은 있는데 CTR이 낮은 페이지의 `Title`부터 손보고, (3) 두 URL이 같은 검색어로 노출되면 카니벌라이제이션으로 보고 한쪽 Title·H1을 다른 의도로 바꾼다.
- 빈 템플릿: `docs/seo/gsc-queries.csv`

## 2. 감사 스크립트

```bash
node docs/seo/audit.mjs https://thesilsok.com            # 운영: noindex 0건·중복 0건·canonical 일치 확인
node docs/seo/audit.mjs https://<preview>.pages.dev --expect-noindex   # 프리뷰: 전 페이지 색인 차단 확인
```

## 3. 이번 결과물

- `keyword-map.md` / `keyword-map.json` — 페이지별 주·보조 키워드, 의도(계산기/가이드), 상호 연결
- `audit-2026-11-30.md` — P0 기술 감사 결과와 P1·P2 변경 내역
