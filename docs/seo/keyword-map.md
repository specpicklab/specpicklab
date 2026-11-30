# 더실속 페이지별 타깃 키워드 맵 (V1.5)

- 확인일: 2026-11-30
- 원칙: **계산기 URL = 도구·행동형 의도**(계산기·비교 계산), **가이드 URL = 정보·비교형 롱테일**(방법·조건·절차·사례·총정리). 한 페이지에 주 키워드 하나, 주 키워드는 페이지 간 중복 금지.
- 이 표는 `docs/seo/keyword-map.json`에서 자동 생성되며, `tests/seo.test.mjs`가 주 키워드 중복 0건과 계산기/가이드 의도 분리를 검사한다.
- 같은 주제의 계산기↔가이드는 서로 연결한다(계산기 결과 → 해석 가이드, 가이드 본문 → 계산기).

| URL | 유형 | 의도 | 주 키워드 | 보조 키워드 | 연결 |
| --- | --- | --- | --- | --- | --- |
| `/404` | static | support | 404 페이지 |  | — |
| `/about` | static | brand | 더실속 소개 | 생활 경제 계산기, 운영 원칙 | — |
| `/contact` | static | support | 문의하기 | 계산기 오류, 제휴 문의 | — |
| `/glossary` | static | info | 생활경제 용어사전 | 공시지원금, 목록통관, 세액공제 | — |
| `/guides/2027-salary-insurance-changes` | guide | info | 4대보험 요율 | 최저임금 10,700원, 장기요양 13.90%, 확정 미확정 | 계산기 salary-2027-calculator |
| `/guides/2027-salary-take-home-table` | guide | info | 2027년 연봉별 실수령액 | 2026년 대비 차액, 4대보험 요율 | 계산기 salary-2027-calculator |
| `/guides/2027-youth-tax-benefits-guide` | guide | info | 청년·세금·교통 혜택 | 청년미래적금, 월세 세액공제, 근로장려금 | 계산기 kpass-transit-calculator |
| `/guides/ai-subscription-audit` | guide | info | AI 유료 구독 정리 기준 | 중복 구독, 해지 판단 | 계산기 ai-roi-calculator |
| `/guides/ai-subscription-cost-cutting` | guide | info | AI 구독료 반값 | 연간 결제, 무료 티어 | 계산기 ai-roi-calculator |
| `/guides/electricity-saving-cashback` | guide | info | 누진세 3구간 | 에너지캐시백, 400kWh 절벽 | 계산기 ac-electricity-calculator |
| `/guides/freelancer-may-tax-refund` | guide | info | 5월 종합소득세 환급 | 원천징수 3.3%, 경비율, 장부 신고 | 계산기 freelancer-tax-calculator |
| `/guides/hometax-simple-expense-refund` | guide | info | 단순경비율 대상자 | 홈택스 환급 신청, 업종코드 | 계산기 freelancer-tax-calculator |
| `/guides/mvno-self-activation-penalty` | guide | info | 알뜰폰 셀프 개통 | 위약금 조회, 개통 실패 | 계산기 mvno-phone-tco-calculator |
| `/guides/mvno-switching-checklist` | guide | info | 알뜰폰 갈아타기 체크리스트 | 유심 eSIM, 번호이동, 위약금 | 계산기 mvno-phone-tco-calculator |
| `/guides/overseas-shopping-duty-free` | guide | info | 목록통관 | 일반통관, 면세 한도, 합산과세 | 계산기 overseas-tax-calculator |
| `/guides/pccc-customs-clearance-cases` | guide | info | 개인통관고유부호 | 관부가세 사례, 재발급 | 계산기 overseas-tax-calculator |
| `/guides/pension-irp-tax-credit-2026` | guide | info | 연금저축·IRP 세액공제 | 600만 900만 한도, 12월 31일 | 계산기 year-end-tax-calculator |
| `/guides/rent-tax-credit-card-ratio-2026` | guide | info | 월세 세액공제 | 17% 15%, 카드 황금비율 | 계산기 year-end-tax-calculator |
| `/guides/seasonal-electricity-tier-guide` | guide | info | 전기요금 누진세 피하는 세팅법 | 하계 300·450kWh, 전기난방 가스 비교 | 계산기 ac-electricity-calculator |
| `/guides/selfbuy-mvno-vs-carrier-tco-24` | guide | info | 자급제 알뜰폰 vs 통신사 약정 | 지원금 판단식, 기간할인 함정 | 계산기 mvno-phone-tco-calculator |
| `/guides/year-end-tax-refund-checklist` | guide | info | 연말정산 환급 체크리스트 | 12월 31일 마감, 카드 25% | 계산기 year-end-tax-calculator |
| `/` | static | brand | 연봉·연말정산·통신비·전기요금 계산기 | 더실속, 생활비 계산기, 연말정산 환급 | — |
| `/privacy` | static | legal | 개인정보처리방침 | 수집 항목, 보관 기간 | — |
| `/terms` | static | legal | 이용약관 | 계산 결과 책임, 저작권 | — |
| `/tools/ac-electricity-calculator` | calculator | tool | 전기요금 누진세 계산기 | 에어컨 전기세, 주택용 저압, 누진구간 | 가이드 electricity-saving-cashback |
| `/tools/ai-roi-calculator` | calculator | tool | AI 구독 본전 계산기 | ChatGPT Plus, Claude Pro, Gemini Advanced | 가이드 ai-subscription-audit |
| `/tools/freelancer-tax-calculator` | calculator | tool | 프리랜서 3.3% 실수령액 계산기 | 종합소득세 환급, 단순경비율, 지역가입자 건강보험 | 가이드 freelancer-may-tax-refund |
| `/tools/kpass-transit-calculator` | calculator | tool | K-패스 교통비 환급 계산기 | 모두의카드, 대중교통 소득공제 폐지 | 가이드 2027-youth-tax-benefits-guide |
| `/tools/mvno-phone-tco-calculator` | calculator | tool | 알뜰폰 24개월 총지출 계산기 | 자급제, 공시지원금, 선택약정 | 가이드 selfbuy-mvno-vs-carrier-tco-24 |
| `/tools/overseas-stock-tax-calculator` | calculator | tool | 해외주식 양도소득세 계산기 | 250만 원 공제, 손익통산, 22% | — |
| `/tools/overseas-tax-calculator` | calculator | tool | 해외직구 관부가세 계산기 | 목록통관, 면세 한도 $150, 합산과세 | 가이드 overseas-shopping-duty-free |
| `/tools/salary-2027-calculator` | calculator | tool | 2027년 연봉 실수령액 계산기 | 4대보험 인상, 국민연금 5.0%, 월급 실수령액 | 가이드 2027-salary-take-home-table |
| `/tools/year-end-tax-calculator` | calculator | tool | 연말정산 환급 계산기 | 월세 세액공제, 신용카드 소득공제, 연금저축 IRP | 가이드 year-end-tax-refund-checklist |
