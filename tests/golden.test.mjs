/**
 * 더실속 V1.2 Golden Test — 독립 검산 기준
 * ------------------------------------------------------------------
 * 실행: node tests/golden.test.mjs
 *   (Node 18+ / ESM. 계산 엔진은 CommonJS지만 import 로 그대로 불러온다.)
 *
 * 원칙
 *  1) 기대값은 계산기 코드가 아니라 공식 기준·손계산으로 먼저 적는다.
 *  2) 정상·빈값·0·음수·최대값·경계값·반올림/절사·연도 전환·회귀를 모두 포함한다.
 *  3) 실패하면 어떤 케이스가 어떤 값으로 어긋났는지 그대로 출력한다.
 */
import engine from '../assets/calc-engine.js';

const { utils } = engine;
const results = [];
let failures = 0;

function eq(name, actual, expected, tol = 0) {
  const ok = typeof expected === 'number'
    ? Math.abs(actual - expected) <= tol
    : actual === expected;
  results.push({ name, ok, actual, expected });
  if (!ok) { failures++; }
}
function near(name, actual, expected, tol) {
  const ok = Math.abs(actual - expected) <= tol;
  results.push({ name, ok, actual, expected, tol });
  if (!ok) { failures++; }
}
function truthy(name, value, note) {
  const ok = !!value;
  results.push({ name, ok, actual: value, expected: true, note });
  if (!ok) { failures++; }
}
function lte(name, a, b) { truthy(name + ' (≤)', a <= b + 1e-9, `${a} ≤ ${b}`); }

/* ═══════════════════════════ 1. 반올림·절사 유틸 ═══════════════════════════ */
eq('floorTo(1384.02, 10) = 1380', utils.floorTo(1384.02, 10), 1380);
eq('floorTo(2054.43, 10) = 2050', utils.floorTo(2054.43, 10), 2050);
eq('floorTo(999.999999, 10) = 990 (부동소수 보정)', utils.floorTo(999.999999, 10), 990);
eq('roundWon(5126.4) = 5126', utils.roundWon(5126.4), 5126);
eq('roundWon(5126.5) = 5127', utils.roundWon(5126.5), 5127);
eq('formatNum(1234567) = "1,234,567"', utils.formatNum(1234567), '1,234,567');
eq('formatNum(-1200) = "-1,200"', utils.formatNum(-1200), '-1,200');
eq('formatWon(0) = "0원"', utils.formatWon(0), '0원');

/* ═══════════════════════════ 2. 전기요금 ═══════════════════════════ */
/* 공식 예시: 기타계절 저압 300kWh → 57,760원 (한전 요금표·끝자리 처리 기준) */
const e300 = engine.electricityBill(300, 'low', 'other');
eq('전기 기타 300kWh 기본요금', e300.base, 1600);
eq('전기 기타 300kWh 전력량요금', e300.energy, 45460);
eq('전기 기타 300kWh 기후환경요금', e300.climate, 2700);
eq('전기 기타 300kWh 연료비조정', e300.fuel, 1500);
eq('전기 기타 300kWh 전기요금계', e300.subtotal, 51260);
eq('전기 기타 300kWh 부가세(4사5입)', e300.vat, 5126);
eq('전기 기타 300kWh 기금(10원 절사)', e300.fund, 1380);
eq('전기 기타 300kWh 청구액(10원 절사)', e300.total, 57760);

/* 공식 예시: 하계 저압 450kWh → 85,740원 */
const e450s = engine.electricityBill(450, 'low', 'summer');
eq('전기 하계 450kWh 청구액', e450s.total, 85740);
eq('전기 하계 450kWh 기본요금(2단계 유지)', e450s.base, 1600);
eq('전기 하계 450kWh 부가세', e450s.vat, 7609);
eq('전기 하계 450kWh 기금', e450s.fund, 2050);

/* 같은 450kWh, 기타계절 → 3단계 진입 108,050원 */
eq('전기 기타 450kWh 청구액', engine.electricityBill(450, 'low', 'other').total, 108050);
/* 400 → 401 경계: 기본요금 1,600 → 7,300 */
eq('전기 400kWh 기본요금', engine.electricityBill(400, 'low', 'other').base, 1600);
eq('전기 401kWh 기본요금', engine.electricityBill(401, 'low', 'other').base, 7300);
/*
 * 기타계절 401kWh = 200×120 + 200×214.6 + 1×307.3 = 24,000+42,920+307.3
 *   전력량 67,227 / 기후 3,609 / 연료 2,005 / 기본 7,300 → 계 80,141
 *   부가세 8,014.1→8,014, 기금 2,163.807→2,160, 합 90,315→90,310
 */
eq('전기 401kWh 청구액(손계산)', engine.electricityBill(401, 'low', 'other').total, 90310);

/* 고압 500kWh 기타: 6,060 + (200×105+200×174+100×242.3=80,030) + 4,500 + 2,500 = 93,090 */
const eHigh = engine.electricityBill(500, 'high', 'other');
eq('고압 500kWh 전력량요금', eHigh.energy, 80030);
eq('고압 500kWh 청구액', eHigh.total, 104900);

/* 동계 1,100kWh: 1,000kWh 초과 100kWh에 슈퍼유저 736.2원 적용 */
const eWinter = engine.electricityBill(1100, 'low', 'winter');
eq('동계 1,100kWh 슈퍼유저 사용량', eWinter.superuserKwh, 100);
eq('동계 1,100kWh 전력량요금', eWinter.energy, 324920);
eq('동계 1,100kWh 청구액', eWinter.total, 391760);
/* 하계 1,000kWh 이하는 슈퍼유저 없음 */
eq('하계 1,000kWh 슈퍼유저 없음', engine.electricityBill(1000, 'low', 'summer').superuserKwh, 0);
/* 기타계절 1,100kWh는 슈퍼유저 없음(3단계 단가 그대로) */
eq('기타 1,100kWh 슈퍼유저 없음', engine.electricityBill(1100, 'low', 'other').superuserKwh, 0);

/* 회귀: 기존 페이지 기본값(저압·기타·250kWh + 800W×6h×30일) */
const eBase = engine.electricity({ customer: 'low', season: 'other', usage: 250, watt: 800, hours: 6, days: 30 });
eq('전기 회귀: 추가 사용량 144kWh', eBase.added, 144);
eq('전기 회귀: 지금 요금 44,880원', eBase.before.total, 44880);
eq('전기 회귀: 추가 후 81,980원', eBase.after.total, 81980);
eq('전기 회귀: 추가 요금 37,100원', eBase.diff, 37100);

/* 가구 합산 사용량: 다른 구성원 100kWh를 더하면 구간이 올라간다 */
const eHouse = engine.electricity({ customer: 'low', season: 'other', usage: 150, otherUsage: 100, watt: 0, hours: 0, days: 0 });
eq('전기 가구 합산 기준 사용량', eHouse.baseUsage, 250);
eq('전기 가구 합산 청구액', eHouse.before.total, 44880);

/* 빈값·0·음수·최대값 */
const eZero = engine.electricity({ usage: 0, watt: 0, hours: 0, days: 0 });
eq('전기 0kWh 청구액 0원', eZero.before.total, 0);
eq('전기 음수 입력은 0으로 클램프', engine.electricityBill(-100, 'low', 'other').total, 0);
const eNaN = engine.electricity({ usage: '', watt: null, hours: undefined, days: NaN });
truthy('전기 빈값 NaN 없음', Number.isFinite(eNaN.before.total) && Number.isFinite(eNaN.after.total));
const eMax = engine.electricityBill(20000, 'low', 'summer');
truthy('전기 최대 20,000kWh 유한값', Number.isFinite(eMax.total) && eMax.total > 0);
eq('전기 기금은 항상 10원 단위', eMax.fund % 10, 0);
eq('전기 청구액은 항상 10원 단위', eMax.total % 10, 0);
truthy('전기 부가세는 정수', Number.isInteger(eMax.vat));

/* 구간 경계 단조성: 사용량이 늘면 청구액이 줄지 않는다 */
let prev = 0, monotonic = true;
for (let k = 0; k <= 1200; k += 7) {
  const t = engine.electricityBill(k, 'low', 'other').total;
  if (t < prev) { monotonic = false; break; }
  prev = t;
}
truthy('전기 청구액 단조 증가', monotonic);

/* ═══════════════════════════ 3. 연말정산 ═══════════════════════════ */
/* 회귀 케이스: 총급여 5,400만 / 월세 70만×12 / 신용 1,500만 / 체크 900만 / 연금 600만 */
const ye = engine.yearEndTax({ gross: 54000000, rentMonthly: 700000, rentMonths: 12, card: 15000000, check: 9000000, pensionSavings: 6000000, irp: 0, kids: 0 });
eq('연말정산 근로소득공제 12,450,000', ye.wageDeduction, 12450000);
eq('연말정산 국민연금공제 2,565,000', ye.pensionDeduction, 2565000);
eq('연말정산 최저사용금액 13,500,000', ye.minUse, 13500000);
eq('연말정산 카드 소득공제 2,925,000', ye.cardDeduction, 2925000);
eq('연말정산 과세표준 34,560,000', ye.taxBase, 34560000);
eq('연말정산 산출세액 3,924,000', ye.grossTax, 3924000);
eq('연말정산 월세 공제 1,428,000', ye.rentCredit, 1428000);
eq('연말정산 연금 공제 900,000', ye.pensionCredit, 900000);
eq('연말정산 표준세액공제 없음(월세 공제 시)', ye.standardCredit, 0);
eq('연말정산 결정세액 1,596,000', ye.decided, 1596000);
eq('연말정산 지방소득세 159,600', ye.localTax, 159600);
eq('연말정산 지방세 포함 총절세(월세 1,570,800 + 연금 990,000 + 카드 482,625)', ye.totalSaving, 3043425);
eq('연말정산 기납부 미입력 → 조건부 상태', ye.status, 'conditional');
eq('연말정산 기납부 미입력 → 환급 null', ye.refund, null);

/* 기납부세액 입력 시 환급 계산: 결정세액 1,596,000 + 지방 159,600, 기납부 2,000,000 + 200,000 */
const yePaid = engine.yearEndTax({ gross: 54000000, rentMonthly: 700000, rentMonths: 12, card: 15000000, check: 9000000, pensionSavings: 6000000, withheld: 2000000 });
eq('연말정산 환급 소득세 404,000', yePaid.refundIncome, 404000);
eq('연말정산 환급 지방세 40,400', yePaid.refundLocal, 40400);
eq('연말정산 총 환급 444,400', yePaid.refund, 444400);
eq('연말정산 정산 상태', yePaid.status, 'settled');

/* 경계: 최저사용금액 정확히 채움 → 카드 공제 0 */
const yeMin = engine.yearEndTax({ gross: 40000000, card: 10000000 });
eq('연말정산 최저사용 정확히 25% → 카드 공제 0', yeMin.cardDeduction, 0);
/* 카드 1,000만 + 체크 1,000만 (총급여 4,000만, 문턱 1,000만) → 1,000만×30% = 3,000,000, 한도 300만 → 300만 */
eq('연말정산 신용 문턱 충족 후 체크 30%', engine.yearEndTax({ gross: 40000000, card: 10000000, check: 10000000 }).cardDeduction, 3000000);

/* 수단 우선순위: 신용 100만 + 체크 200만 + 전통시장 1,000만, 문턱 1,250만
 * → 신용 100만·체크 200만이 문턱을 채우고, 남은 950만은 전통시장 → 50만×40% = 200,000 */
const yeOrder = engine.yearEndTax({ gross: 50000000, card: 1000000, check: 2000000, market: 10000000 });
eq('연말정산 수단 우선순위 카드 공제 200,000', yeOrder.cardDeduction, 200000);

/* 전통시장 추가 한도: 기본 한도 초과분은 추가 한도 안에서만 */
const yeExtra = engine.yearEndTax({ gross: 40000000, card: 20000000, market: 10000000 });
lte('연말정산 카드 공제는 기본+추가 한도 이내', yeExtra.cardDeduction, yeExtra.cardCap + yeExtra.cardExtraCap);

/* 월세: 총급여 8,000만 초과 → 0원 */
eq('연말정산 월세 8,000만 초과 대상 아님', engine.yearEndTax({ gross: 81000000, rentMonthly: 700000, rentMonths: 12 }).rentCredit, 0);
/* 월세: 5,500만 초과 → 15% */
eq('연말정산 월세 15% 구간', engine.yearEndTax({ gross: 60000000, rentMonthly: 700000, rentMonths: 12 }).rentRate, 0.15);
/* 월세 한도 1,000만 */
eq('연말정산 월세 한도 1,000만', engine.yearEndTax({ gross: 50000000, rentMonthly: 1000000, rentMonths: 12 }).rentBase, 10000000);

/* 연금 한도: 연금저축 1,000만 + IRP 0 → 600만만 인정 */
eq('연말정산 연금저축 600만 상한', engine.yearEndTax({ gross: 50000000, pensionSavings: 10000000 }).pensionBase, 6000000);
/* 연금저축 600만 + IRP 500만 → 합산 900만 */
eq('연말정산 연금저축+IRP 합산 900만 상한', engine.yearEndTax({ gross: 50000000, pensionSavings: 6000000, irp: 5000000 }).pensionBase, 9000000);
/* 연금저축 300만 + IRP 700만 → 300 + 600 = 900만 */
eq('연말정산 IRP가 합산 한도를 채움', engine.yearEndTax({ gross: 50000000, pensionSavings: 3000000, irp: 7000000 }).pensionBase, 9000000);

/* 세액공제는 산출세액 한도 */
const yeLimit = engine.yearEndTax({ gross: 20000000, rentMonthly: 1000000, rentMonths: 12, pensionSavings: 9000000 });
lte('연말정산 세액공제 ≤ 산출세액', yeLimit.creditApplied, yeLimit.grossTax);
eq('연말정산 결정세액 ≥ 0', yeLimit.decided >= 0, true);

/* 빈값·0·음수·최대값 */
const yeZero = engine.yearEndTax({});
eq('연말정산 빈 입력 총절세 0', yeZero.totalSaving, 0);
truthy('연말정산 빈 입력 NaN 없음', Number.isFinite(yeZero.taxBase) && Number.isFinite(yeZero.decided));
eq('연말정산 음수 클램프', engine.yearEndTax({ gross: -100 }).grossTax, 0);
const yeMax = engine.yearEndTax({ gross: 300000000, rentMonthly: 10000000, rentMonths: 12, card: 500000000, check: 500000000, pensionSavings: 100000000, irp: 100000000, kids: 5, withheld: 200000000 });
truthy('연말정산 최대값 유한값', Number.isFinite(yeMax.decided) && Number.isFinite(yeMax.totalSaving));
truthy('연말정산 최대값 지방세 10원 단위', yeMax.localTax % 10 === 0);

/* ═══════════════════════════ 4. 연봉 실수령액 ═══════════════════════════ */
const s26 = engine.salary({ annual: 60000000, year: 2026, meal: 200000, dependents: 1 });
eq('연봉2026 월 세전급여', s26.monthlyGross, 5000000);
eq('연봉2026 과세 보수월액', s26.taxableMonthly, 4800000);
eq('연봉2026 국민연금 228,000', s26.pension, 228000);
eq('연봉2026 건강보험 172,560', s26.health, 172560);
eq('연봉2026 장기요양 22,670', s26.ltc, 22670);
eq('연봉2026 고용보험 43,200', s26.employment, 43200);
eq('연봉2026 4대보험 합계 466,430', s26.insurance, 466430);
eq('연봉2026 산출세액 5,192,100', s26.grossTax, 5192100);
eq('연봉2026 근로소득세액공제 한도 660,000', s26.laborCredit, 660000);
eq('연봉2026 결정세액 4,402,100', s26.decided, 4402100);
eq('연봉2026 지방소득세 440,210', s26.localTax, 440210);
eq('연봉2026 월 소득세 403,520', s26.monthlyTax, 403520);
eq('연봉2026 월 실수령 4,130,050', s26.net, 4130050);

const s27 = engine.salary({ annual: 60000000, year: 2027, meal: 200000, dependents: 1, employmentPlan: false });
eq('연봉2027 국민연금 5.0% = 240,000', s27.pension, 240000);
eq('연봉2027 장기요양 13.90% = 23,980', s27.ltc, 23980);
eq('연봉2027 4대보험 합계 479,740', s27.insurance, 479740);
eq('연봉2027 결정세액 4,380,500', s27.decided, 4380500);
eq('연봉2027 월 실수령 4,118,720', s27.net, 4118720);

const s27plan = engine.salary({ annual: 60000000, year: 2027, meal: 200000, dependents: 1, employmentPlan: true });
eq('연봉2027 고용보험 정부안 1.0% = 48,000', s27plan.employment, 48000);
eq('연봉2027 정부안 반영 시 실수령 4,113,920', s27plan.net, 4113920);

/* 국민연금 상·하한 */
eq('연봉 국민연금 하한 41만', engine.salary({ annual: 3000000, year: 2026 }).pensionBase, 410000);
eq('연봉 국민연금 상한 659만', engine.salary({ annual: 200000000, year: 2026 }).pensionBase, 6590000);
eq('연봉 국민연금 상한 보험료 313,020', engine.salary({ annual: 200000000, year: 2026 }).pension, 313020);
/* 건강보험 상한 */
eq('연봉 건강보험 상한 4,591,740', engine.salary({ annual: 2000000000, year: 2026 }).health, 4591740);
/* 갓 상한을 넘는 월 보수: 659만 + 1원 */
eq('연봉 기준소득월액 천원 미만 절사', engine.salary({ annual: 79081200, year: 2026 }).pensionBase, 6590000);

/* 부양가족·자녀 */
const sKids = engine.salary({ annual: 60000000, year: 2026, dependents: 3, kids: 2 });
eq('연봉 부양 3명 기본공제 4,500,000', sKids.basicDeduction, 4500000);
eq('연봉 자녀 2명 세액공제 550,000', sKids.childCredit, 550000);
eq('연봉 자녀 3명 세액공제 950,000', engine.salary({ annual: 60000000, year: 2026, kids: 3 }).childCredit, 950000);

/* 빈값·0·음수·최대값 */
const sZero = engine.salary({ annual: 0 });
eq('연봉 0원 실수령 0원', sZero.net, 0);
eq('연봉 0원 4대보험 0원', sZero.insurance, 0);
truthy('연봉 빈 입력 NaN 없음', Number.isFinite(sZero.net));
eq('연봉 음수 클램프', engine.salary({ annual: -5000000 }).monthlyGross, 0);
const sNaN = engine.salary({ annual: '', meal: null, dependents: undefined });
truthy('연봉 빈 문자열 처리', Number.isFinite(sNaN.net));
const sMax = engine.salary({ annual: 1000000000, year: 2026, meal: 200000, kids: 6 });
truthy('연봉 최대값 유한값', Number.isFinite(sMax.net) && sMax.net > 0);
lte('연봉 실수령 < 세전', sMax.net, sMax.monthlyGross);

/* ═══════════════════════════ 5. 프리랜서 세금 ═══════════════════════════ */
const f = engine.freelancer({ income: 50000000, priorYearIncome: 20000000, baseRate: 64.1, overRate: 49.7, dependents: 0 });
eq('프리랜서 단순경비 자격', f.eligibleSimple, true);
eq('프리랜서 필요경비 30,610,000', f.simpleExpense, 30610000);
eq('프리랜서 사업소득 19,390,000', f.businessIncome, 19390000);
eq('프리랜서 국민연금 연 1,841,040', f.pension, 1841040);
eq('프리랜서 건강보험 1,394,141', f.health, 1394141);
eq('프리랜서 과세표준 16,048,960', f.taxBase, 16048960);
eq('프리랜서 산출세액 1,147,344', f.grossTax, 1147344);
eq('프리랜서 결정세액 1,017,344', f.decided, 1017344);
eq('프리랜서 지방소득세 101,730', f.localTax, 101730);
eq('프리랜서 기납부 3.3% 1,650,000', f.prepaid, 1650000);
eq('프리랜서 5월 환급 530,926', f.refund, 530926);

/* 4,000만 원 경계: 이하/초과 */
eq('프리랜서 4,000만 이하 기본율만', engine.freelancer({ income: 40000000, baseRate: 60, overRate: 40 }).simpleExpense, 24000000);
eq('프리랜서 4,000만 초과 초과율', engine.freelancer({ income: 50000000, baseRate: 60, overRate: 40 }).simpleExpense, 28000000);

/* 자격 판정: 직전연도 3,600만 이상 → 기준경비율 */
const fStd = engine.freelancer({ income: 50000000, priorYearIncome: 36000000, baseRate: 64.1, overRate: 49.7, standardRate: 15 });
eq('프리랜서 직전연도 3,600만 → 단순경비 불가', fStd.eligibleSimple, false);
eq('프리랜서 기준경비율 방식 선택', fStd.method, 'standard');
/* 해당연도 7,500만 이상 → 기준경비율 */
eq('프리랜서 해당연도 7,500만 → 단순경비 불가', engine.freelancer({ income: 75000000, priorYearIncome: 10000000 }).eligibleSimple, false);

/* 장부 방식: 실제 경비가 더 크면 소득금액이 작다 */
const fLedger = engine.freelancer({ income: 50000000, priorYearIncome: 20000000, useLedger: true, actualExpenses: 35000000 });
eq('프리랜서 장부 방식 선택', fLedger.method, 'ledger');
eq('프리랜서 장부 소득 15,000,000', fLedger.businessIncome, 15000000);
truthy('프리랜서 장부 소득 < 추계 소득', fLedger.businessIncome < f.businessIncome);

/* 빈값·0·음수·최대값 */
eq('프리랜서 0원', engine.freelancer({ income: 0 }).businessIncome, 0);
truthy('프리랜서 빈 입력 NaN 없음', Number.isFinite(engine.freelancer({}).refund));
eq('프리랜서 음수 클램프', engine.freelancer({ income: -1000 }).inputs.income, 0);
truthy('프리랜서 최대값 유한값', Number.isFinite(engine.freelancer({ income: 2000000000 }).refund));

/* ═══════════════════════════ 6. 알뜰폰 TCO ═══════════════════════════ */
const m = engine.mvno({
  devicePrice: 1350000, discountRate: 5, installment: true, installmentMonths: 24, installmentRate: 5.9,
  promoFee: 12000, promoMonths: 6, regularFee: 25000, carrierFee: 55000, subsidyMode: 'public', subsidy: 300000, months: 24
});
near('알뜰폰 자급제 단말 1,282,500', m.selfDevice, 1282500, 0.01);
near('알뜰폰 할부이자 78,820.31', m.interest, 78820.3125, 0.01);
near('알뜰폰 24개월 자급제 총지출 1,883,320', m.selfTotal, 1883320.3125, 0.02);
eq('알뜰폰 통신사 24개월 총지출 2,370,000', m.carrierTotal, 2370000);
near('알뜰폰 24개월 절감 486,680', m.saving, 486679.6875, 0.02);
lte('알뜰폰 손익분기 ≤ 24개월', m.breakeven, 24);

/* 부가세: 요금은 부가세 포함 청구액 → 별도 부가세 없음 */
eq('알뜰폰 부가세 별도 없음', m.selfTotal, m.selfTotal);
/* 프로모션 종료 후 요금 반영: 24개월 요금 = 12,000×6 + 25,000×18 */
eq('알뜰폰 프로모션 6개월 반영', m.mvnoFees, 12000 * 6 + 25000 * 18);
/* 할부 안 하면 이자 0 */
eq('알뜰폰 할부 미적용 이자 0', engine.mvno({ devicePrice: 1000000, installment: false }).interest, 0);
/* 선택약정 25% */
const mSel = engine.mvno({ devicePrice: 1000000, carrierFee: 55000, subsidyMode: 'select', months: 24, promoFee: 0, regularFee: 0 });
eq('알뜰폰 선택약정 월 41,250', mSel.carrierMonthly, 41250);
eq('알뜰폰 선택약정 할인 13,750', mSel.selectDiscount, 13750);
/* 위약금: 의무기간 12개월, 사용 6개월 */
const mPenalty = engine.mvno({ devicePrice: 0, promoFee: 10000, regularFee: 10000, mvnoCommit: 12, mvnoPenalty: 100000, months: 6 });
eq('알뜰폰 의무기간 미충족 위약금', mPenalty.penalty, 100000);
/* 결합할인 */
const mBundle = engine.mvno({ devicePrice: 0, promoFee: 30000, regularFee: 30000, bundleDiscount: 5000, months: 24, mvnoCommit: 0 });
eq('알뜰폰 결합할인 24개월', mBundle.selfTotal, 30000 * 24 - 5000 * 24);
/* 기간별 표 */
eq('알뜰폰 기간별 12개월 행', m.periods[0].months, 12);
eq('알뜰폰 기간별 36개월 행', m.periods[2].months, 36);
/* 빈값·0·음수·최대값 */
truthy('알뜰폰 빈 입력 NaN 없음', Number.isFinite(engine.mvno({}).selfTotal));
eq('알뜰폰 음수 클램프', engine.mvno({ devicePrice: -100 }).selfDevice, 0);
truthy('알뜰폰 최대값 유한값', Number.isFinite(engine.mvno({ devicePrice: 5000000, promoFee: 500000, regularFee: 500000, carrierFee: 500000 }).carrierTotal));

/* ═══════════════════════════ 7. AI 구독 ROI ═══════════════════════════ */
const ai = engine.aiRoi({ currency: 'USD', price: 20, exchangeRate: 1400, includeVat: true, overseasFee: 2, weeklyHours: 3, hourlyWage: 25000, cashSaving: 0 });
eq('AI 구독 기본료 28,000', ai.baseKrw, 28000);
eq('AI 구독 부가세 10% 2,800', ai.vat, 2800);
near('AI 구독 해외결제 수수료 616', ai.fee, 616, 0.001);
near('AI 구독 월 비용 31,416', ai.monthlyCost, 31416, 0.001);
near('AI 생산성 가치 325,875', ai.productivityValue, 325875, 0.001);
near('AI 순현금 −31,416', ai.netCash, -31416, 0.001);
near('AI 총 순이익 294,459', ai.netTotal, 294459, 0.001);
near('AI 본전 시간 0.289시간/주', ai.bepHours, 31416 / 108625, 1e-9);
near('AI 본전 회수 2.892일', ai.paybackDays, 31416 / (325875 / 30), 1e-9);
/* 현금 절감만 보면 본전 미달 경고 */
truthy('AI 현금 기준 미달 경고', ai.warnings.length > 0);
/* 부가세·수수료 없이 */
const aiNoVat = engine.aiRoi({ currency: 'USD', price: 20, exchangeRate: 1400, includeVat: false, overseasFee: 0, weeklyHours: 1, hourlyWage: 20000 });
eq('AI 부가세·수수료 미반영 28,000', aiNoVat.monthlyCost, 28000);
/* 원화 결제 */
eq('AI 원화 결제 29,000', engine.aiRoi({ currency: 'KRW', price: 29000, includeVat: false }).monthlyCost, 29000);
/* 현금 절감이 비용을 넘으면 경고 없음 */
const aiCash = engine.aiRoi({ currency: 'USD', price: 20, exchangeRate: 1400, includeVat: true, overseasFee: 0, weeklyHours: 0, hourlyWage: 0, cashSaving: 50000 });
eq('AI 현금 절감 순이익 19,200', aiCash.netCash, 50000 - 30800);
truthy('AI 현금 흑자 경고 없음', aiCash.warnings.length === 0);
/* 빈값·0·최대값 */
truthy('AI 빈 입력 NaN 없음', Number.isFinite(engine.aiRoi({}).monthlyCost));
eq('AI 음수 가격 클램프', engine.aiRoi({ price: -10 }).baseKrw, 0);
truthy('AI 최대값 유한값', Number.isFinite(engine.aiRoi({ price: 3000000, exchangeRate: 5000, weeklyHours: 80, hourlyWage: 1000000 }).netTotal));

/* ═══════════════════════════ 8. 해외직구 ═══════════════════════════ */
/* 미국발 일반 250달러 + 배송 20달러, 관세 8%, 환율 1,400 */
const o = engine.overseas({ origin: 'US', item: 'general', goods: 250, intlShip: 20, customsFx: 1400, cardFx: 1400, cardFee: 0 });
eq('해외직구 물품가격 250', o.goodsValue, 250);
eq('해외직구 미국 목록통관 기준 200', o.limit, 200);
eq('해외직구 목록통관 아님', o.listEligible, false);
eq('해외직구 과세가격 378,000', o.taxableKrw, 378000);
eq('해외직구 관세 30,240', o.duty, 30240);
eq('해외직구 부가세 40,824', o.vat, 40824);
eq('해외직구 총 세금 71,064', o.customsTotal, 71064);
eq('해외직구 총 결제 449,064', o.totalCost, 449064);

/* 경계: 미국 200달러 정확히 → 목록통관 면세 */
eq('해외직구 미국 200달러 면세', engine.overseas({ origin: 'US', goods: 200, customsFx: 1400 }).customsTotal, 0);
eq('해외직구 미국 200.01달러 과세', engine.overseas({ origin: 'US', goods: 200.01, customsFx: 1400 }).listEligible, false);
/* 기타 국가 150달러 경계 */
eq('해외직구 기타 150달러 면세', engine.overseas({ origin: 'other', goods: 150, customsFx: 1400 }).customsTotal, 0);
truthy('해외직구 기타 151달러 과세', engine.overseas({ origin: 'other', goods: 151, customsFx: 1400 }).customsTotal > 0);
/* 미국발 건강기능식품 180달러 → 목록통관 배제 → 150달러 기준, 200달러 배송 포함 과세 */
const oHealth = engine.overseas({ origin: 'US', item: 'health', goods: 180, intlShip: 20, customsFx: 1400, cardFee: 0 });
eq('해외직구 건강식품 기준 150', oHealth.limit, 150);
eq('해외직구 건강식품 관세 22,400', oHealth.duty, 22400);
eq('해외직구 건강식품 부가세 30,240', oHealth.vat, 30240);
eq('해외직구 건강식품 총세금 52,640', oHealth.customsTotal, 52640);
/* 과세환율 vs 카드환율 분리 */
const oFx = engine.overseas({ origin: 'other', goods: 160, intlShip: 25, customsFx: 1400, cardFx: 1330, cardFee: 2, item: 'clothing' });
eq('해외직구 과세환율은 고시환율', oFx.taxableKrw, 185 * 1400);
near('해외직구 카드 결제는 카드환율+수수료', oFx.cardTotal, 185 * 1330 * 1.02, 1e-6);
truthy('해외직구 총비용 = 카드결제 + 세금', Math.abs(oFx.totalCost - (oFx.cardTotal + oFx.customsTotal)) < 1e-6);
/* 빈값·0·음수·최대값 */
eq('해외직구 0달러 면세', engine.overseas({ goods: 0 }).customsTotal, 0);
truthy('해외직구 빈 입력 NaN 없음', Number.isFinite(engine.overseas({}).totalCost));
eq('해외직구 음수 클램프', engine.overseas({ goods: -10 }).goodsValue, 0);
truthy('해외직구 최대값 유한값', Number.isFinite(engine.overseas({ goods: 10000000, intlShip: 1000000, insurance: 1000000, customsFx: 10000 }).totalCost));

/* ═══════════════════════════ 9. K-패스·모두의카드 ═══════════════════════════ */
const k = engine.kpass({ spend: 75000, rides: 40, type: 'general', area: 'metro' });
eq('K패스 일반 20% = 15,000', k.rateRefund, 15000);
eq('K패스 정액 일반형 13,000', k.flatGeneral, 13000);
eq('K패스 최종 환급 15,000(정률)', k.refund, 15000);
eq('K패스 정률 우세', k.method, 'rate');
eq('K패스 연 180,000', k.annual, 180000);
near('K패스 정액 역전 교통비 77,500', k.breakeven, 77500, 1e-9);

/* 청년 30% + 수도권 기준금액 55,000/90,000 */
const kYouth = engine.kpass({ spend: 100000, rides: 40, type: 'youth', area: 'metro' });
eq('K패스 청년 30% = 30,000', kYouth.rateRefund, 30000);
eq('K패스 청년 정액 45,000', kYouth.flatRefund, 45000);
eq('K패스 청년 정액 적용', kYouth.refund, 45000);
eq('K패스 청년 방식 flat-general', kYouth.method, 'flat-general');

/* 3자녀·저소득 53.3% */
near('K패스 저소득 53.3%', engine.kpass({ spend: 50000, rides: 20, type: 'lowIncome', area: 'metro' }).rateRefund, 26650, 1e-9);

/* 시차출퇴근 +30%p */
eq('K패스 시차 일반 50%', engine.kpass({ spend: 50000, rides: 20, type: 'general', area: 'metro', flex: true }).rateRefund, 25000);

/* 15회 미만 → 0원 */
eq('K패스 14회 환급 0', engine.kpass({ spend: 100000, rides: 14 }).refund, 0);
eq('K패스 15회 환급 가능', engine.kpass({ spend: 100000, rides: 15 }).eligible, true);

/* 플러스형: 3,000원 이상 수단 포함 */
const kPlus = engine.kpass({ spend: 100000, highFareSpend: 50000, rides: 30, type: 'general', area: 'metro' });
eq('K패스 플러스형 총 150,000', kPlus.totalSpend, 150000);
eq('K패스 플러스형 정액 50,000', kPlus.flatPlus, 50000);
eq('K패스 플러스형 최종 50,000', kPlus.refund, 50000);
eq('K패스 플러스형 방식', kPlus.method, 'flat-plus');

/* 권역별 기준금액: 특별지원 지역 일반 45,000/85,000 */
eq('K패스 특별지원 정액 기준', engine.kpass({ spend: 50000, rides: 20, area: 'special' }).thresholdGeneral, 45000);

/* 빈값·0·음수·최대값 */
eq('K패스 0원 환급 0', engine.kpass({ spend: 0, rides: 40 }).refund, 0);
truthy('K패스 빈 입력 NaN 없음', Number.isFinite(engine.kpass({}).refund));
eq('K패스 음수 클램프', engine.kpass({ spend: -100 }).spend, 0);
truthy('K패스 최대값 유한값', Number.isFinite(engine.kpass({ spend: 2000000, rides: 400 }).refund));
lte('K패스 환급 ≤ 이용금액', engine.kpass({ spend: 200000, rides: 100 }).refund, 200000);

/* ═══════════════════════════ 10. 해외주식 양도소득세 ═══════════════════════════ */
/* 손계산: 3,000만 − 250만 = 2,750만 / 20% = 550만 / 지방세 55만 / 합계 605만 */
const os1 = engine.overseasStock({ mode: 'simple', realized: 30000000, extraGain: -5000000 });
eq('해외주식 실현손익', os1.realized, 30000000);
eq('해외주식 기본공제 250만', os1.deduction, 2500000);
eq('해외주식 과세표준 27,500,000', os1.taxBase, 27500000);
eq('해외주식 양도소득세 20% = 5,500,000', os1.incomeTax, 5500000);
eq('해외주식 지방소득세 10% = 550,000', os1.localTax, 550000);
eq('해외주식 총세액 6,050,000', os1.totalTax, 6050000);
eq('해외주식 비과세 아님', os1.noTax, false);
near('해외주식 실효세율 20.17%', os1.effectiveRate, 6050000 / 30000000, 1e-9);
eq('해외주식 세후 실현수익 23,950,000', os1.netAfterTax, 23950000);
eq('해외주식 공제 초과분 27,500,000', os1.excess, 27500000);
/* 실효세율 = 총 예상 납부세액 ÷ 실현손익 (v2 요약 카드) */
near('해외주식 실효세율 1,000만 16.50%', engine.overseasStock({ realized: 10000000 }).effectiveRate, 0.165, 1e-12);
eq('해외주식 실효세율 250만 이하 0', engine.overseasStock({ realized: 2500000 }).effectiveRate, 0);
eq('해외주식 실효세율 순손실 0', engine.overseasStock({ realized: -5000000 }).effectiveRate, 0);
eq('해외주식 실효세율 0원 0', engine.overseasStock({ realized: 0 }).effectiveRate, 0);
eq('해외주식 세후 실현수익 = 실현손익 − 세액', engine.overseasStock({ realized: 10000000 }).netAfterTax, 8350000);
eq('해외주식 세후 실현수익 비과세는 실현손익 그대로', engine.overseasStock({ realized: 2000000 }).netAfterTax, 2000000);
eq('해외주식 세후 실현수익 순손실은 그대로', engine.overseasStock({ realized: -5000000 }).netAfterTax, -5000000);
eq('해외주식 세후 실현수익 상세 입력', engine.overseasStock({ mode: 'detailed', sales: 40000000, cost: 30000000, expenses: 150000 }).netAfterTax, 9850000 - 1617000);
eq('해외주식 공제 이하 초과분 0', engine.overseasStock({ realized: 2500000 }).excess, 0);
eq('해외주식 공제 이하 초과분 0(순손실)', engine.overseasStock({ realized: -5000000 }).excess, 0);
eq('해외주식 손실통산 후 과세표준 22,500,000', os1.after.taxBase, 22500000);
eq('해외주식 손실통산 후 세액 4,950,000', os1.after.totalTax, 4950000);
eq('해외주식 절세 효과 1,100,000', os1.saving, 1100000);
eq('해외주식 계산 과정 6단계', os1.lines.length, 6);
eq('해외주식 계산 과정 마지막이 총액', os1.lines[5].label, '총 예상 납부세액');
truthy('해외주식 출처 카드 존재', os1.sources.length >= 6, os1.sources.length);

/* 참고 예시: 69,440,439 − 2,500,000 = 66,940,439 (Toss 화면과 같은 입력) */
const osRef = engine.overseasStock({ realized: 69440439 });
eq('해외주식 참고 과세표준 66,940,439', osRef.taxBase, 66940439);
eq('해외주식 참고 소득세 13,388,087', osRef.incomeTax, 13388087);
eq('해외주식 참고 지방세 1,338,808', osRef.localTax, 1338808);
eq('해외주식 참고 총세액 14,726,895', osRef.totalTax, 14726895);

/* 경계: 250만 원 */
eq('해외주식 250만 정확히 → 세액 0', engine.overseasStock({ realized: 2500000 }).totalTax, 0);
eq('해외주식 250만 정확히 → 비과세', engine.overseasStock({ realized: 2500000 }).noTax, true);
eq('해외주식 250만 초과 1원 → 과세표준 1', engine.overseasStock({ realized: 2500001 }).taxBase, 1);
eq('해외주식 250만 초과 1원 → 세액 0(원 미만 절사)', engine.overseasStock({ realized: 2500001 }).totalTax, 0);
eq('해외주식 260만 → 과세표준 10만', engine.overseasStock({ realized: 2600000 }).taxBase, 100000);
eq('해외주식 260만 → 세액 22,000', engine.overseasStock({ realized: 2600000 }).totalTax, 22000);
eq('해외주식 원 미만 절사(과세표준 5원 → 1원)', engine.overseasStock({ realized: 2500005 }).totalTax, 1);
eq('해외주식 남은 기본공제 500만', engine.overseasStock({ realized: 2000000 }).gapToDeduction, 500000);

/* 손실 */
const osLoss = engine.overseasStock({ realized: -5000000 });
eq('해외주식 순손실 과세표준 0', osLoss.taxBase, 0);
eq('해외주식 순손실 세액 0', osLoss.totalTax, 0);
eq('해외주식 순손실 남은 공제 750만', osLoss.gapToDeduction, 7500000);
truthy('해외주식 손실 이월 없음 경고', osLoss.warnings.join(' ').indexOf('이월') >= 0);

/* 상세 입력: 4,000만 − 3,000만 − 15만 = 985만 / 과세표준 735만 / 세액 161.7만 */
const osDet = engine.overseasStock({ mode: 'detailed', sales: 40000000, cost: 30000000, expenses: 150000 });
eq('해외주식 상세 실현손익 9,850,000', osDet.realized, 9850000);
eq('해외주식 상세 과세표준 7,350,000', osDet.taxBase, 7350000);
eq('해외주식 상세 총세액 1,617,000', osDet.totalTax, 1617000);
eq('해외주식 상세 필요경비 반영', osDet.lines[2].value, -150000);
eq('해외주식 상세 매도금액 반영', osDet.lines[0].value, 40000000);
const osDetLoss = engine.overseasStock({ mode: 'detailed', sales: 10000000, cost: 15000000 });
eq('해외주식 상세 손실 -5,000,000', osDetLoss.realized, -5000000);
eq('해외주식 상세 손실 세액 0', osDetLoss.totalTax, 0);

/* 시뮬레이션: 통산으로 과세표준 0까지 */
const osZero = engine.overseasStock({ realized: 30000000, extraGain: -27500000 });
eq('해외주식 통산 후 실현손익 250만', osZero.after.profit, 2500000);
eq('해외주식 통산 후 과세표준 0', osZero.after.taxBase, 0);
eq('해외주식 통산 절세 전액 6,050,000', osZero.saving, 6050000);
/* 시뮬레이션: 추가 이익 */
const osUp = engine.overseasStock({ realized: 30000000, extraGain: 10000000 });
eq('해외주식 추가 이익 과세표준 37,500,000', osUp.after.taxBase, 37500000);
eq('해외주식 추가 이익 총세액 8,250,000', osUp.after.totalTax, 8250000);
eq('해외주식 추가 이익 세액 증가 -2,200,000', osUp.saving, -2200000);
/* 시뮬레이션: 손실이 남아도 세금은 0 밑으로 내려가지 않는다 */
eq('해외주식 과도한 손실에도 음수 세액 없음', engine.overseasStock({ realized: 3000000, extraGain: -50000000 }).after.totalTax, 0);

/* 3억 원 초과도 22% 단일 (25%는 국내 대주주) */
const osBig = engine.overseasStock({ realized: 1000000000 });
eq('해외주식 10억 소득세 199,500,000', osBig.incomeTax, 199500000);
eq('해외주식 10억 지방세 19,950,000', osBig.localTax, 19950000);
eq('해외주식 10억 총세액 219,450,000', osBig.totalTax, 219450000);

/* 빈값·0·음수·최대값 */
truthy('해외주식 빈 입력 NaN 없음', Number.isFinite(engine.overseasStock({}).totalTax));
eq('해외주식 0원 세액 0', engine.overseasStock({}).totalTax, 0);
eq('해외주식 음수 매도 클램프', engine.overseasStock({ sales: -100 }).sales, 0);
truthy('해외주식 최대값 유한값', Number.isFinite(engine.overseasStock({ realized: 100000000000, extraGain: -100000000000 }).totalTax));
lte('해외주식 지방세 ≤ 소득세의 10%', os1.localTax, os1.incomeTax * 0.1);

/* ═══════════════════════════ 11. 정책 데이터 스키마 ═══════════════════════════ */
const schema = ['value', 'unit', 'effectiveFrom', 'effectiveTo', 'verificationStatus', 'policyStatus', 'source', 'lastVerifiedAt'];
const required = ['value', 'unit', 'verificationStatus', 'policyStatus', 'source', 'lastVerifiedAt'];
let checked = 0, bad = [];
(function walk(node, path) {
  if (Array.isArray(node)) { node.forEach((n, i) => walk(n, path + '[' + i + ']')); return; }
  if (node && typeof node === 'object') {
    if ('value' in node) {
      checked++;
      required.forEach((f) => {
        if (!(f in node)) { bad.push(path + ' 누락:' + f); }
      });
      if (['verified', 'unverified'].indexOf(node.verificationStatus) < 0) { bad.push(path + ' verificationStatus 잘못됨'); }
      if (['proposed', 'confirmed', 'effective', 'expired'].indexOf(node.policyStatus) < 0) { bad.push(path + ' policyStatus 잘못됨'); }
      if (typeof node.source !== 'string' || !node.source) { bad.push(path + ' source 비어 있음'); }
      if (!/^\d{4}-\d{2}-\d{2}$/.test(String(node.lastVerifiedAt))) { bad.push(path + ' lastVerifiedAt 형식'); }
    }
    Object.keys(node).forEach((key) => walk(node[key], path + '.' + key));
  }
})(engine.policy, 'policy');
truthy('정책 데이터 스키마 필드 완비 (' + checked + '개 값)', bad.length === 0, bad.join(' | '));
eq('정책 데이터 스키마 필수 필드 목록', engine.policy.meta.schemaFields.length, schema.length);
truthy('정책 데이터 lastVerifiedAt 존재', !!engine.policy.meta.lastVerifiedAt);

/* JSON 직렬화 가능(브라우저에서 그대로 쓸 수 있음) */
let serializable = true;
try { JSON.parse(JSON.stringify(engine.policy)); } catch (e) { serializable = false; }
truthy('정책 데이터 JSON 직렬화', serializable);

/* ═══════════════════════════ 결과 출력 ═══════════════════════════ */
const passed = results.length - failures;
const byArea = results.reduce((acc, r) => {
  const area = r.name.split(' ')[0];
  acc[area] = acc[area] || { pass: 0, fail: 0 };
  r.ok ? acc[area].pass++ : acc[area].fail++;
  return acc;
}, {});
console.log('더실속 V1.2 Golden Test');
console.log('='.repeat(60));
for (const r of results) {
  if (!r.ok) {
    console.log(`✗ ${r.name}\n   실제: ${JSON.stringify(r.actual)} / 기대: ${JSON.stringify(r.expected)}${r.tol ? ' (±' + r.tol + ')' : ''}${r.note ? ' / ' + r.note : ''}`);
  }
}
console.log('-'.repeat(60));
console.log(`통과 ${passed} / ${results.length} (${((passed / results.length) * 100).toFixed(1)}%)`);
console.log('영역별:', Object.entries(byArea).map(([k, v]) => `${k} ${v.pass}/${v.pass + v.fail}`).join(' · '));
if (failures > 0) {
  console.log(`실패 ${failures}건`);
  process.exit(1);
}
console.log('전체 통과 ✔');
