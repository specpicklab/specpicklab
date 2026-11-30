/*!
 * 더실속(TheSilsok) 정책 데이터 — V1.2
 * ------------------------------------------------------------------
 * 모든 수치는 코드가 아니라 이 파일에서만 관리합니다.
 * 스키마(필수): value, unit, effectiveFrom, effectiveTo,
 *              verificationStatus("verified"|"unverified"),
 *              policyStatus("proposed"|"confirmed"|"effective"|"expired"),
 *              source, lastVerifiedAt
 *
 * - verificationStatus: 공식 기관 원문(법령·고시·공단 안내)에서 값을 확인했으면 verified,
 *   추정·보도·2차 자료에 의존하거나 계산 가정이면 unverified.
 * - policyStatus: proposed(정부안·심의 중) / confirmed(확정 발표) /
 *   effective(시행 중) / expired(종료).
 * - source: 공식 출처 이름과 URL(확인 가능한 경우).
 * - lastVerifiedAt: 이 저장소에서 마지막으로 대조한 날짜(YYYY-MM-DD).
 *
 * Node(테스트)와 브라우저(계산기)에서 동일한 객체를 사용합니다.
 */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) {
    module.exports = factory();
  } else {
    root.TheSilsokPolicy = factory();
  }
})(typeof self !== 'undefined' ? self : this, function () {
  'use strict';

  var VERIFIED_AT = '2026-11-28';

  /** 정책 값 하나를 스키마에 맞춰 만든다. */
  function v(value, unit, opt) {
    opt = opt || {};
    return {
      value: value,
      unit: unit,
      effectiveFrom: opt.from || null,
      effectiveTo: opt.to || null,
      verificationStatus: opt.verify || 'unverified',
      policyStatus: opt.status || 'effective',
      source: opt.source || '',
      lastVerifiedAt: opt.at || VERIFIED_AT,
      note: opt.note || ''
    };
  }

  var SRC = {
    ntsYearEnd: '국세청 연말정산 종합 안내 (https://www.nts.go.kr/nts/cm/cntnts/cntntsView.do?cntntsId=7794)',
    ntsRent: '국세청 연말정산 종합 안내 — 월세액 세액공제 (https://www.nts.go.kr/nts/cm/cntnts/cntntsView.do?cntntsId=239025)',
    ntsCard: '조세특례제한법 제126조의2 · 국세청 연말정산 종합 안내(신용카드 등 소득공제)',
    lawIncomeTax: '소득세법 제47조(근로소득공제)·제55조(세율)·제59조(근로소득세액공제)',
    lawPension: '소득세법 시행령 · 소득·세액공제신고서 작성방법(연금계좌 한도 600만/900만)',
    kepcoTariff: '한국전력 사이버지점 전기요금표 — 주택용 전력(저압·고압) (https://cyber.kepco.co.kr/ckepco/front/jsp/CY/E/E/CYEEHP00101.jsp)',
    kepcoClimate: '한국전력 사이버지점 주요 전기요금제도 — 기후환경요금',
    kepcoFuel: '한국전력 2026년 4분기 연료비조정단가 산정내역(2026.9.21 공지)',
    kepcoCalc: '한국전력 사이버지점 전기요금계산기 — 청구액 계산방법(끝자리 처리)',
    fundLaw: '전기사업법 시행령 제36조(전력산업기반기금 2.7%)',
    vatLaw: '부가가치세법 제30조(세율 10%)',
    fourInsure: '4대사회보험 정보연계센터 모의계산(2026년 기준) (https://m.4insure.or.kr/pbiz/ntcn/inscSmlCalcMobView.do)',
    mohw: '보건복지부 국민연금 정책 — 기준소득월액 41만~659만 원(2026.7~2027.6)',
    moel: '고용노동부 고용보험 제도개편 방안(2026.9.1 발표, 2027년 실업급여 2.0% — 정부안)',
    molitKpass: '국토교통부·한국교통안전공단 K-패스(모두의카드) 안내 (https://main.kotsa.or.kr/portal/contents.do?menuCode=01080300)',
    mpbKpass: '기획예산처·국토교통부 2026년 모두의 카드(K-패스) 사업계획',
    customsLimit: '관세청 해외직구물품 예상세액 조회 — 자가사용물품 면세기준',
    customsGuide: '관세청 「해외 직구 통관 길라잡이」 · 수입통관 사무처리에 관한 고시',
    customsFx: '관세청 주간 고시환율(2026-11-22~11-28, USD 1,333.88원)',
    ntsExpense: '국세청 기장의무·경비율 판단기준 · 2025년 귀속 기준(단순)경비율(국세청고시 제2026-14호)',
    ntsExpenseLaw: '소득세법 시행령 제143조(추계신고)·제208조(간편장부대상자)',
    ntsHealth: '보건복지부 건강보험정책심의위원회 2026.9.8 의결 · 장기요양위원회 2026.10.30 의결',
    lawOverseasStock: '소득세법 제94조 제1항 제3호 다목(국외주식 양도소득) · 같은 법 시행령 제157조의3',
    lawStockRate: '소득세법 제104조 제1항 제12호(국외주식 20%, 중소기업 주식 10%)',
    lawStockDeduction: '소득세법 제103조(양도소득 기본공제 연 250만 원)',
    lawStockLoss: '소득세법 제102조(양도소득금액 — 같은 과세기간 손익통산, 이월공제 없음)',
    lawLocalTax: '지방소득세법 제103조의3(소득세액의 10%)',
    ntsOverseasStock: '국세청 「2026년 신고안내 해외주식과 세금(개인투자자용)」(2026.5) · 세액계산요령(주식등 양도소득세)',
    lawStockFiling: '소득세법 제105조·제110조(다음 해 5월 1일~31일 확정신고, 예정신고 없음)',
    lawStockCarryover: '소득세법 제97조의2(증여받은 주식 1년 내 양도 시 이월과세) · 부칙(법률 제20615호) 제8조',
    lawGiftDeduction: '상속세 및 증여세법 제53조(배우자 증여재산공제 10년 합산 6억 원)',
    ntsCostMethod: '소득세법 시행령 제162조 제5항(선입선출 원칙) · 소득세법 제39조 제5항(이동평균법) · 국세청 서면-2022-국제세원-0764(2022.4.15)'
  };

  var data = {
    meta: {
      version: '1.4.0',
      lastVerifiedAt: VERIFIED_AT,
      schemaFields: ['value', 'unit', 'effectiveFrom', 'effectiveTo', 'verificationStatus', 'policyStatus', 'source', 'lastVerifiedAt'],
      disclaimer: '정책 수치는 시행일·고시에 따라 달라집니다. 확인되지 않은 값은 verificationStatus="unverified"로 표시합니다.'
    },

    /* ───────────────────────────── 연말정산 ───────────────────────────── */
    yearEndTax: {
      basicDeduction: v(1500000, '원/명', { verify: 'verified', status: 'effective', source: SRC.lawIncomeTax }),
      standardTaxCredit: v(130000, '원', { verify: 'verified', status: 'effective', source: SRC.lawIncomeTax }),
      localIncomeTaxRate: v(0.1, '배율', { verify: 'verified', status: 'effective', source: '지방소득세법 제103조의3(소득세액의 10%)' }),
      card: {
        minimumUseRate: v(0.25, '총급여 대비', { verify: 'verified', status: 'effective', source: SRC.ntsCard }),
        creditRate: v(0.15, '사용액 대비', { verify: 'verified', status: 'effective', source: SRC.ntsCard }),
        debitRate: v(0.30, '사용액 대비', { verify: 'verified', status: 'effective', source: SRC.ntsCard }),
        marketRate: v(0.40, '사용액 대비', { verify: 'verified', status: 'effective', source: SRC.ntsCard }),
        transitRate: v(0.40, '사용액 대비', { verify: 'verified', status: 'effective', source: SRC.ntsCard, note: '2026년 사용분까지 40%. 2027년 사용분부터 우대 폐지 정부안(국회 미의결).' }),
        cultureRate: v(0.30, '사용액 대비', { verify: 'verified', status: 'effective', source: SRC.ntsCard, note: '총급여 7,000만 원 이하만 적용' }),
        baseCap: {
          low: v(3000000, '원', { verify: 'verified', status: 'effective', source: SRC.ntsCard, note: '총급여 7,000만 원 이하' }),
          high: v(2500000, '원', { verify: 'verified', status: 'effective', source: SRC.ntsCard, note: '총급여 7,000만 원 초과' })
        },
        additionalCapPerChild: {
          low: v(500000, '원/명', { verify: 'verified', status: 'effective', source: SRC.ntsCard, note: '7,000만 원 이하: 1명 350만·2명 이상 400만' }),
          high: v(250000, '원/명', { verify: 'verified', status: 'effective', source: SRC.ntsCard, note: '7,000만 원 초과: 1명 275만·2명 이상 300만' })
        },
        extraCap: {
          low: v(3000000, '원', { verify: 'verified', status: 'effective', source: SRC.ntsCard, note: '전통시장·대중교통 + (7,000만 원 이하) 문화체육' }),
          high: v(2000000, '원', { verify: 'verified', status: 'effective', source: SRC.ntsCard })
        }
      },
      rent: {
        grossLimit: v(80000000, '원', { verify: 'verified', status: 'effective', source: SRC.ntsRent }),
        incomeLimit: v(45000000, '원', { verify: 'verified', status: 'effective', source: SRC.ntsRent, note: '총급여 5,500만 원 이하 17% 적용 요건(종합소득금액 4,500만 원 이하)' }),
        rateHigh: v(0.17, '월세액 대비', { verify: 'verified', status: 'effective', source: SRC.ntsRent }),
        rateBasic: v(0.15, '월세액 대비', { verify: 'verified', status: 'effective', source: SRC.ntsRent }),
        annualCap: v(10000000, '원', { verify: 'verified', status: 'effective', source: SRC.ntsRent }),
        minHouseArea: v(85, '㎡', { verify: 'verified', status: 'effective', source: SRC.ntsRent, note: '국민주택규모 이하 또는 기준시가 4억 원 이하' })
      },
      pension: {
        savingsCap: v(6000000, '원', { verify: 'verified', status: 'effective', source: SRC.lawPension }),
        combinedCap: v(9000000, '원', { verify: 'verified', status: 'effective', source: SRC.lawPension }),
        rateHigh: v(0.15, '납입액 대비', { verify: 'verified', status: 'effective', source: SRC.lawPension, note: '총급여 5,500만 원 이하(소득세 기준)' }),
        rateBasic: v(0.12, '납입액 대비', { verify: 'verified', status: 'effective', source: SRC.lawPension })
      },
      brackets: [
        { limit: 14000000, rate: 0.06, progressive: 0 },
        { limit: 50000000, rate: 0.15, progressive: 1260000 },
        { limit: 88000000, rate: 0.24, progressive: 5760000 },
        { limit: 150000000, rate: 0.35, progressive: 15440000 },
        { limit: 300000000, rate: 0.38, progressive: 19940000 },
        { limit: 500000000, rate: 0.40, progressive: 25940000 },
        { limit: 1000000000, rate: 0.42, progressive: 35940000 },
        { limit: null, rate: 0.45, progressive: 65940000 }
      ],
      wageDeduction: [
        { limit: 5000000, rate: 0.7, base: 0 },
        { limit: 15000000, rate: 0.4, base: 3500000 },
        { limit: 45000000, rate: 0.15, base: 7500000 },
        { limit: 100000000, rate: 0.05, base: 12000000 },
        { limit: null, rate: 0.02, base: 14750000, cap: 20000000 }
      ],
      employeePension: {
        2026: v(0.0475, '근로자 부담', { from: '2026-01-01', verify: 'verified', status: 'effective', source: SRC.fourInsure }),
        2027: v(0.05, '근로자 부담', { from: '2027-01-01', verify: 'verified', status: 'confirmed', source: '국민연금법 개정(2025.3) — 2026년 9.5% → 2027년 10.0%' })
      }
    },

    /* ─────────────────────────── 연봉 실수령액 ─────────────────────────── */
    salary: {
      2026: {
        pensionRate: v(0.0475, '근로자 부담', { from: '2026-01-01', verify: 'verified', status: 'effective', source: SRC.fourInsure }),
        healthRate: v(0.03595, '근로자 부담', { from: '2026-01-01', verify: 'verified', status: 'effective', source: SRC.fourInsure }),
        ltcRate: v(0.1314, '건강보험료 대비', { from: '2026-01-01', verify: 'verified', status: 'effective', source: SRC.fourInsure }),
        employmentRate: v(0.009, '근로자 부담', { from: '2026-01-01', verify: 'verified', status: 'effective', source: SRC.fourInsure }),
        pensionMin: v(410000, '원/월', { from: '2026-07-01', to: '2027-06-30', verify: 'verified', status: 'effective', source: SRC.mohw }),
        pensionMax: v(6590000, '원/월', { from: '2026-07-01', to: '2027-06-30', verify: 'verified', status: 'effective', source: SRC.mohw }),
        healthMin: v(10080, '원/월(근로자)', { verify: 'verified', status: 'effective', source: SRC.fourInsure, note: '보수월액보험료 노사 합산 하한 20,160원의 절반' }),
        healthMax: v(4591740, '원/월(근로자)', { verify: 'verified', status: 'effective', source: SRC.fourInsure, note: '노사 합산 상한 9,183,480원의 절반' })
      },
      2027: {
        pensionRate: v(0.05, '근로자 부담', { from: '2027-01-01', verify: 'verified', status: 'confirmed', source: '국민연금법 개정(2025.3) — 2027년 총 10.0%' }),
        healthRate: v(0.03595, '근로자 부담', { from: '2027-01-01', verify: 'verified', status: 'confirmed', source: SRC.ntsHealth, note: '건강보험정책심의위원회 2026.9.8 7.19% 동결 의결' }),
        ltcRate: v(0.1390, '건강보험료 대비', { from: '2027-01-01', verify: 'verified', status: 'confirmed', source: SRC.ntsHealth, note: '장기요양위원회 2026.10.30 의결(0.9994%p). 시행령 개정 절차 남음' }),
        employmentRate: v(0.010, '근로자 부담', { from: '2027-01-01', verify: 'verified', status: 'proposed', source: SRC.moel, note: '2027년 실업급여 2.0% 정부안 — 시행령 개정 전' }),
        employmentRateConfirmed: v(0.009, '근로자 부담', { from: '2027-01-01', verify: 'verified', status: 'effective', source: SRC.moel, note: '현행 확정 요율(정부안 미반영)' }),
        pensionMin: v(410000, '원/월', { from: '2026-07-01', to: '2027-06-30', verify: 'verified', status: 'effective', source: SRC.mohw, note: '2027년 7월부터는 미고시 — 계산기는 2026.7~2027.6 기준 유지' }),
        pensionMax: v(6590000, '원/월', { from: '2026-07-01', to: '2027-06-30', verify: 'verified', status: 'effective', source: SRC.mohw, note: '2027년 7월부터는 미고시' }),
        healthMin: v(10080, '원/월(근로자)', { verify: 'unverified', status: 'effective', source: SRC.fourInsure, note: '보수월액 하한 고시는 2027년분 미확인 — 2026년 값 유지' }),
        healthMax: v(4591740, '원/월(근로자)', { verify: 'unverified', status: 'effective', source: SRC.fourInsure, note: '보수월액 상한 고시는 2027년분 미확인 — 2026년 값 유지' })
      },
      nonTaxable: {
        meal: v(200000, '원/월', { verify: 'verified', status: 'effective', source: '소득세법 시행령 제17조의2 · 소득세법 제12조', note: '식대 비과세 한도(월 20만 원)' }),
        car: v(200000, '원/월', { verify: 'verified', status: 'effective', source: '소득세법 시행령 제17조의2', note: '자가운전보조금 비과세 한도(월 20만 원)' })
      },
      laborTaxCredit: {
        threshold: v(1300000, '산출세액', { verify: 'verified', status: 'effective', source: SRC.lawIncomeTax }),
        rateLow: v(0.55, '배율', { verify: 'verified', status: 'effective', source: SRC.lawIncomeTax }),
        rateHigh: v(0.30, '배율', { verify: 'verified', status: 'effective', source: SRC.lawIncomeTax }),
        caps: [
          { grossLimit: 33000000, cap: 740000 },
          { grossLimit: 70000000, cap: 660000 },
          { grossLimit: 120000000, cap: 500000 },
          { grossLimit: null, cap: 200000 }
        ]
      },
      childTaxCredit: {
        first: v(250000, '원/명', { verify: 'verified', status: 'effective', source: SRC.lawIncomeTax }),
        second: v(300000, '원/명', { verify: 'verified', status: 'effective', source: SRC.lawIncomeTax, note: '2명째 30만 원(2명 합계 55만 원)' }),
        thirdPlus: v(400000, '원/명', { verify: 'verified', status: 'effective', source: SRC.lawIncomeTax })
      },
      withholdingNote: {
        value: 'annual_div_12',
        unit: '근사',
        verificationStatus: 'unverified',
        policyStatus: 'effective',
        source: '국세청 근로소득 간이세액표(2026) — 표 전체를 옮기지 않고 연간 결정세액÷12로 근사',
        lastVerifiedAt: VERIFIED_AT
      }
    },

    /* ───────────────────────────── 전기요금 ───────────────────────────── */
    electricity: {
      low: {
        base: [
          v(910, '원/호', { verify: 'verified', status: 'effective', source: SRC.kepcoTariff }),
          v(1600, '원/호', { verify: 'verified', status: 'effective', source: SRC.kepcoTariff }),
          v(7300, '원/호', { verify: 'verified', status: 'effective', source: SRC.kepcoTariff })
        ],
        energy: [
          v(120.0, '원/kWh', { verify: 'verified', status: 'effective', source: SRC.kepcoTariff }),
          v(214.6, '원/kWh', { verify: 'verified', status: 'effective', source: SRC.kepcoTariff }),
          v(307.3, '원/kWh', { verify: 'verified', status: 'effective', source: SRC.kepcoTariff })
        ]
      },
      high: {
        base: [
          v(730, '원/호', { verify: 'verified', status: 'effective', source: SRC.kepcoTariff }),
          v(1260, '원/호', { verify: 'verified', status: 'effective', source: SRC.kepcoTariff }),
          v(6060, '원/호', { verify: 'verified', status: 'effective', source: SRC.kepcoTariff })
        ],
        energy: [
          v(105.0, '원/kWh', { verify: 'verified', status: 'effective', source: SRC.kepcoTariff }),
          v(174.0, '원/kWh', { verify: 'verified', status: 'effective', source: SRC.kepcoTariff }),
          v(242.3, '원/kWh', { verify: 'verified', status: 'effective', source: SRC.kepcoTariff })
        ]
      },
      superuser: v(736.2, '원/kWh', { verify: 'verified', status: 'effective', source: SRC.kepcoTariff, note: '하계(7~8월)·동계(12~2월) 1,000kWh 초과분' }),
      superuserThreshold: v(1000, 'kWh', { verify: 'verified', status: 'effective', source: SRC.kepcoTariff }),
      tiers: {
        other: [200, 400],
        summer: [300, 450],
        winter: [200, 400]
      },
      climate: v(9.0, '원/kWh', { verify: 'verified', status: 'effective', source: SRC.kepcoClimate, note: '2023.1부터 적용 단가' }),
      fuel: v(5.0, '원/kWh', { from: '2026-10-01', to: '2026-12-31', verify: 'verified', status: 'effective', source: SRC.kepcoFuel, note: '2026년 4분기 +5.0원(상한 적용). 2027년 1분기 단가는 미발표' }),
      vatRate: v(0.10, '전기요금계 대비', { verify: 'verified', status: 'effective', source: SRC.vatLaw }),
      fundRate: v(0.027, '전기요금계 대비', { from: '2025-07-01', verify: 'verified', status: 'effective', source: SRC.fundLaw }),
      rounding: {
        energy: v('floor_won', '원 미만 절사', { verify: 'verified', status: 'effective', source: SRC.kepcoCalc }),
        vat: v('round_won', '원 미만 4사5입', { verify: 'verified', status: 'effective', source: SRC.kepcoCalc }),
        fund: v('floor_10', '10원 미만 절사', { verify: 'verified', status: 'effective', source: SRC.kepcoCalc }),
        total: v('floor_10', '10원 미만 절사', { verify: 'verified', status: 'effective', source: SRC.kepcoCalc })
      }
    },

    /* ────────────────────────── 알뜰폰·단말기 TCO ────────────────────────── */
    mvno: {
      vatIncluded: v(true, 'bool', { verify: 'verified', status: 'effective', source: '이동통신요금은 부가가치세 포함 금액으로 고지', note: '입력 요금은 부가세 포함 청구액으로 처리하며 부가세를 다시 더하지 않음' }),
      installmentRate: v(0.059, '연이율', { verify: 'unverified', status: 'effective', source: '카드·캐피털 무이자/유이자 할부 안내(제공사별 상이)', note: '기본값 연 5.9%. 실제 적용 금리는 판매점·카드사 조건 확인 필요' }),
      installmentMonths: v(24, '개월', { verify: 'unverified', status: 'effective', source: '통상 24개월 할부' }),
      selectDiscount: v(0.25, '요금제 대비', { verify: 'verified', status: 'effective', source: '전기통신사업법 시행령 · 선택약정할인 25%' }),
      usimFee: v(8800, '원', { verify: 'unverified', status: 'effective', source: '통신사·알뜰폰 유심 판매가(3,000~8,800원)', note: '기본값은 상단 8,800원' })
    },

    /* ─────────────────────────── AI 구독 ROI ─────────────────────────── */
    aiRoi: {
      exchangeRate: v(1400, '원/USD', { verify: 'unverified', status: 'effective', source: '2026-11-28 기준 참고 환율(1,400원)', note: '실제 결제 환율은 카드사 매매기준율에 따라 다름' }),
      vatRate: v(0.10, '구독료 대비', { verify: 'verified', status: 'effective', source: '부가가치세법 제30조 · 국외 디지털 서비스 국내 과세', note: '국내 결제 시 부가세가 붙는 경우 10%' }),
      overseasFee: v(0.02, '결제액 대비', { verify: 'unverified', status: 'effective', source: '카드사 해외결제 수수료 안내(보통 1~2%)', note: '기본값 2%' }),
      weeksPerMonth: v(4.345, '주/월', { verify: 'verified', status: 'effective', source: '365÷7÷12' }),
      plans: {
        chatgpt: v(20, 'USD/월', { verify: 'unverified', status: 'effective', source: 'OpenAI 공식 요금 페이지(2026-11 확인)', note: '세금·수수료 별도' }),
        claude: v(20, 'USD/월', { verify: 'unverified', status: 'effective', source: 'Anthropic 공식 요금 페이지(2026-11 확인)' }),
        gemini: v(29000, '원/월', { verify: 'unverified', status: 'effective', source: 'Google One AI Premium 국내 요금(2026-11 확인)', note: '2TB 저장공간 포함' })
      }
    },

    /* ─────────────────────────── 프리랜서 세금 ─────────────────────────── */
    freelancer: {
      withholding: {
        income: v(0.03, '수입 대비', { verify: 'verified', status: 'effective', source: '소득세법 제129조(원천징수세율 3%)' }),
        local: v(0.003, '수입 대비', { verify: 'verified', status: 'effective', source: '지방소득세법(소득세액의 10%)' })
      },
      expense: {
        overThreshold: v(40000000, '원', { verify: 'verified', status: 'effective', source: SRC.ntsExpense, note: '인적용역 단순경비율 기본율/초과율 구분 기준' }),
        simpleEligibility: v(36000000, '원/직전연도', { verify: 'verified', status: 'effective', source: SRC.ntsExpenseLaw, note: '인적용역(94xx) 직전연도 수입금액 기준' }),
        simpleEligibilityYear: v(75000000, '원/해당연도', { verify: 'verified', status: 'effective', source: SRC.ntsExpenseLaw }),
        defaultBaseRate: v(0.641, '수입 대비', { verify: 'unverified', status: 'effective', source: '국세청 기준(단순)경비율 고시 — 업종코드별 상이', note: '인적용역 기본율 예시값. 반드시 본인 업종코드 고시값 확인' }),
        defaultOverRate: v(0.497, '수입 대비', { verify: 'unverified', status: 'effective', source: '국세청 기준(단순)경비율 고시 — 업종코드별 상이', note: '4,000만 원 초과분 예시값' }),
        defaultStandardRate: v(0.15, '수입 대비', { verify: 'unverified', status: 'effective', source: '국세청 고시 — 업종코드별 상이', note: '기준경비율 예시값' }),
        multiplierSimple: v(2.8, '배', { verify: 'verified', status: 'effective', source: '소득세법 시행규칙 제67조', note: '간편장부대상자 배율(2027년 귀속까지)' })
      },
      pension: {
        regionRate: v(0.095, '전액 본인', { from: '2026-01-01', verify: 'verified', status: 'effective', source: SRC.mohw }),
        min: v(410000, '원/월', { verify: 'verified', status: 'effective', source: SRC.mohw }),
        max: v(6590000, '원/월', { verify: 'verified', status: 'effective', source: SRC.mohw })
      },
      health: {
        regionRate: v(0.0719, '소득 대비', { verify: 'unverified', status: 'effective', source: '지역가입자 보험료는 소득+재산 부과점수로 산정', note: '소득분만 7.19%로 근사. 재산·정산 요소 미반영' }),
        ltcRate: v(0.1314, '건강보험료 대비', { verify: 'unverified', status: 'effective', source: SRC.fourInsure, note: '지역가입자 장기요양은 건보료에 비례' })
      },
      brackets: 'see:yearEndTax.brackets'
    },

    /* ─────────────────────────── 해외직구 관부가세 ─────────────────────────── */
    overseas: {
      listLimit: v(150, 'USD 물품가격', { verify: 'verified', status: 'effective', source: SRC.customsLimit }),
      listLimitUS: v(200, 'USD 물품가격', { verify: 'verified', status: 'effective', source: SRC.customsLimit, note: '미국발 목록통관 기준. 목록통관 배제 품목은 150달러' }),
      simplifiedLimit: v(2000, 'USD', { verify: 'verified', status: 'effective', source: SRC.customsLimit }),
      vatRate: v(0.10, '과세가격+관세 대비', { verify: 'verified', status: 'effective', source: '부가가치세법 제29조(수입재화)' }),
      customsFx: v(1333.88, '원/USD', { from: '2026-11-22', to: '2026-11-28', verify: 'verified', status: 'effective', source: SRC.customsFx, note: '관세청 주간 고시환율. 수입신고일 환율 적용' }),
      items: {
        general: { rate: v(0.08, '관세율', { verify: 'unverified', status: 'effective', source: '관세율표 HS별 상이', note: '일반 물품 예시 8%' }), listEligible: true },
        clothing: { rate: v(0.13, '관세율', { verify: 'unverified', status: 'effective', source: '관세율표 HS별 상이', note: '의류 예시 13%' }), listEligible: true },
        electronics: { rate: v(0.00, '관세율', { verify: 'unverified', status: 'effective', source: '관세율표 HS별 상이', note: '전자제품 예시 0%' }), listEligible: true },
        cosmetics: { rate: v(0.08, '관세율', { verify: 'unverified', status: 'effective', source: '관세율표 HS별 상이', note: '일반 화장품 예시 8%' }), listEligible: true },
        health: { rate: v(0.08, '관세율', { verify: 'unverified', status: 'effective', source: '관세율표 HS별 상이', note: '건강기능식품은 목록통관 배제 → 150달러 기준' }), listEligible: false },
        custom: { rate: null, listEligible: true }
      }
    },

    /* ─────────────────────── 해외주식 양도소득세 ─────────────────────── */
    overseasStock: {
      basicDeduction: v(2500000, '원/연', { verify: 'verified', status: 'effective', source: SRC.lawStockDeduction, at: '2026-11-30', note: '국내 대주주·비상장 주식과 합산해 1인당 1년에 한 번. 쓰지 않은 공제는 이월되지 않음' }),
      incomeTaxRate: v(0.20, '과세표준 대비', { verify: 'verified', status: 'effective', source: SRC.lawStockRate, at: '2026-11-30', note: '국외주식(중소기업 외) 단일 20%. 과세표준 3억 원 초과 25%는 국내 대주주 주식에만 적용' }),
      smeTaxRate: v(0.10, '과세표준 대비', { verify: 'verified', status: 'effective', source: SRC.lawStockRate, at: '2026-11-30', note: '외국법인이 발행한 중소기업 주식. 일반 해외상장주식에는 적용되지 않아 계산기에서 제외' }),
      localIncomeTaxRate: v(0.10, '소득세액 대비', { verify: 'verified', status: 'effective', source: SRC.lawLocalTax, at: '2026-11-30', note: '양도소득세의 10% = 과세표준의 2%' }),
      filingPeriod: v('5월 1일~31일', '다음 해 확정신고', { verify: 'verified', status: 'effective', source: SRC.lawStockFiling, at: '2026-11-30', note: '예정신고 없음. 신고와 납부 기한이 같음' }),
      lossCarryforward: v(false, 'bool', { verify: 'verified', status: 'effective', source: SRC.lawStockLoss, at: '2026-11-30', note: '같은 해 손익만 통산. 손실·남은 기본공제 모두 다음 해로 이월되지 않음' }),
      giftSpouseDeduction: v(600000000, '10년 합산', { verify: 'verified', status: 'effective', source: SRC.lawGiftDeduction, at: '2026-11-30', note: '배우자 증여재산공제. 증여세 신고기한은 증여받은 달의 말일부터 3개월' }),
      giftCarryoverYears: v(1, '년', { from: '2025-01-01', verify: 'verified', status: 'effective', source: SRC.lawStockCarryover, at: '2026-11-30', note: '2025.1.1 이후 증여받은 주식을 1년 내 양도하면 증여자 취득가액으로 계산(이월과세). 이월과세 세액이 더 적으면 적용 배제' }),
      costMethod: v('broker', '증권사 계산 기준', { verify: 'verified', status: 'effective', source: SRC.ntsCostMethod, at: '2026-11-30', note: '원칙은 선입선출. 증권사가 기업회계기준에 따라 과세연도별로 계속 적용하는 이동평균법도 인정' })
    },

    /* ─────────────────────────── K-패스·모두의카드 ─────────────────────────── */
    kpass: {
      minRides: v(15, '회/월', { verify: 'verified', status: 'effective', source: SRC.molitKpass }),
      rates: {
        general: v(0.20, '이용금액 대비', { verify: 'verified', status: 'effective', source: SRC.molitKpass }),
        youth: v(0.30, '이용금액 대비', { verify: 'verified', status: 'effective', source: SRC.molitKpass, note: '만 19~34세' }),
        senior: v(0.30, '이용금액 대비', { verify: 'verified', status: 'effective', source: SRC.mpbKpass, note: '65세 이상' }),
        multi2: v(0.30, '이용금액 대비', { verify: 'verified', status: 'effective', source: SRC.molitKpass }),
        multi3: v(0.50, '이용금액 대비', { verify: 'verified', status: 'effective', source: SRC.molitKpass }),
        lowIncome: v(0.533, '이용금액 대비', { verify: 'verified', status: 'effective', source: SRC.molitKpass })
      },
      flexBonus: v(0.30, 'p', { verify: 'verified', status: 'effective', source: SRC.molitKpass, note: '시차출퇴근 시간 승차 시 환급률 +30%p' }),
      thresholds: {
        metro: { general: [62000, 100000], youth: [55000, 90000], multi3: [45000, 80000] },
        nonmetro: { general: [55000, 95000], youth: [50000, 85000], multi3: [40000, 75000] },
        preferred: { general: [50000, 90000], youth: [45000, 80000], multi3: [35000, 70000] },
        special: { general: [45000, 85000], youth: [40000, 75000], multi3: [30000, 65000] }
      },
      thresholdMeta: [
        { name: 'metro', label: '수도권', source: SRC.molitKpass },
        { name: 'nonmetro', label: '일반 지방권', source: SRC.molitKpass },
        { name: 'preferred', label: '우대지원 지역', source: SRC.molitKpass },
        { name: 'special', label: '특별지원 지역', source: SRC.molitKpass }
      ],
      excluded: v('KTX·SRT·고속·시외버스·공항버스', '수단', { verify: 'verified', status: 'effective', source: SRC.molitKpass }),
      transitTaxCredit: v(0.40, '대중교통 사용분', { verify: 'verified', status: 'effective', source: SRC.ntsCard, note: '2026년 사용분 40%. 2027년 사용분부터 폐지 정부안' })
    }
  };

  return data;
});
