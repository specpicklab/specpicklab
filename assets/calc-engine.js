/*!
 * 더실속(TheSilsok) 계산 엔진 — V1.2
 * ------------------------------------------------------------------
 * UI와 완전히 분리된 순수 계산 함수 모음.
 *   - Node:  const engine = require('./calc-engine.js')
 *   - 브라우저: <script src="/assets/policy-data.js">, <script src="/assets/calc-engine.js">
 *              window.TheSilsokEngine
 * DOM·window·fetch에 의존하지 않으므로 같은 입력이면 Node와 브라우저에서 같은 값이 나옵니다.
 * 정책 수치는 assets/policy-data.js 에서만 읽습니다.
 */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) {
    module.exports = factory(require('./policy-data.js'));
  } else {
    root.TheSilsokEngine = factory(root.TheSilsokPolicy);
  }
})(typeof self !== 'undefined' ? self : this, function (P) {
  'use strict';

  if (!P) { throw new Error('policy-data.js를 먼저 불러와야 합니다.'); }

  /* ───────────────────────────── 공통 유틸 ───────────────────────────── */
  function num(value, fallback) {
    var n = typeof value === 'number' ? value : Number(String(value == null ? '' : value).replace(/[,\s]/g, ''));
    return isFinite(n) ? n : (fallback == null ? 0 : fallback);
  }
  function clamp(n, lo, hi) {
    n = num(n, lo);
    if (n < lo) { return lo; }
    if (hi != null && n > hi) { return hi; }
    return n;
  }
  /** n을 unit 단위로 내림(부동소수 오차 보정). */
  function floorTo(n, unit) {
    if (!unit || unit <= 0) { return Math.floor(n); }
    return Math.floor(n / unit + 1e-9) * unit;
  }
  function roundWon(n) { return Math.round(n + 1e-9); }
  function roundTo(n, unit) { return Math.round(n / unit + 1e-9) * unit; }
  function pv(entry) { return entry && typeof entry === 'object' && 'value' in entry ? entry.value : entry; }

  function formatNum(n) {
    var v = Math.round(Math.abs(num(n)));
    var s = String(v), out = '', c = 0;
    for (var i = s.length - 1; i >= 0; i--) {
      out = s.charAt(i) + out;
      c++;
      if (c % 3 === 0 && i > 0) { out = ',' + out; }
    }
    return (num(n) < 0 ? '-' : '') + out;
  }
  function formatWon(n) { return formatNum(n) + '원'; }
  function formatPct(rate, digits) {
    var d = digits == null ? 1 : digits;
    return (Math.round(num(rate) * 100 * Math.pow(10, d)) / Math.pow(10, d)).toFixed(d).replace(/\.0+$/, '') + '%';
  }

  /* ───────────────────────────── 세금 공통 ───────────────────────────── */
  function progressiveTax(base, brackets) {
    var b = clamp(base, 0, null);
    for (var i = 0; i < brackets.length; i++) {
      if (brackets[i].limit == null || b <= brackets[i].limit) {
        return Math.max(0, roundWon(b * brackets[i].rate - brackets[i].progressive));
      }
    }
    return 0;
  }
  function wageDeduction(gross) {
    var table = P.yearEndTax.wageDeduction;
    var g = clamp(gross, 0, null);
    for (var i = 0; i < table.length; i++) {
      var row = table[i];
      if (row.limit == null || g <= row.limit) {
        var d = row.base + (g - (i === 0 ? 0 : table[i - 1].limit)) * row.rate;
        if (row.cap) { d = Math.min(d, row.cap); }
        return Math.max(0, d);
      }
    }
    return 0;
  }
  function marginalRate(base, brackets) {
    var b = clamp(base, 0, null);
    for (var i = 0; i < brackets.length; i++) {
      if (brackets[i].limit == null || b <= brackets[i].limit) { return brackets[i].rate; }
    }
    return 0.45;
  }
  function sourceList(entries) {
    var seen = {}, out = [];
    entries.forEach(function (e) {
      if (!e || !e.source) { return; }
      if (seen[e.source]) { return; }
      seen[e.source] = true;
      out.push({
        source: e.source,
        lastVerifiedAt: e.lastVerifiedAt || P.meta.lastVerifiedAt,
        verificationStatus: e.verificationStatus || 'unverified',
        policyStatus: e.policyStatus || 'effective',
        effectiveFrom: e.effectiveFrom || null,
        effectiveTo: e.effectiveTo || null,
        note: e.note || ''
      });
    });
    return out;
  }

  /* ═════════════════════════════ 1. 연말정산 ═════════════════════════════ */
  /**
   * @param {object} inp
   *  gross 총급여, rentMonthly, rentMonths, card, check, market, transit, culture,
   *  pensionSavings, irp, dependents(본인 외 부양가족), kids(0~2+),
   *  withheld(기납부 소득세, 없으면 null)
   */
  function yearEndTax(inp) {
    inp = inp || {};
    var T = P.yearEndTax;
    var gross = clamp(inp.gross, 0, 300000000);
    var rentMonthly = clamp(inp.rentMonthly, 0, 10000000);
    var rentMonths = clamp(inp.rentMonths, 0, 12);
    var card = clamp(inp.card, 0, 500000000);
    var check = clamp(inp.check, 0, 500000000);
    var market = clamp(inp.market, 0, 500000000);
    var transit = clamp(inp.transit, 0, 500000000);
    var culture = clamp(inp.culture, 0, 500000000);
    var pensionSavings = clamp(inp.pensionSavings, 0, 100000000);
    var irp = clamp(inp.irp, 0, 100000000);
    var dependents = clamp(inp.dependents == null ? 0 : inp.dependents, 0, 10);
    var kids = clamp(inp.kids == null ? 0 : inp.kids, 0, 5);
    var withheld = inp.withheld == null || inp.withheld === '' ? null : clamp(inp.withheld, 0, 200000000);

    var warnings = [];
    var notes = [];

    /* ① 소득공제: 근로소득공제 · 기본공제 · 국민연금보험료공제 */
    var wageDed = wageDeduction(gross);
    var basicDed = pv(T.basicDeduction) * (1 + dependents);
    var penBaseMonth = clamp(gross / 12, pv(T.employeePension['2026'].value ? pv(P.salary['2026'].pensionMin) : 410000), pv(P.salary['2026'].pensionMax));
    var pensionDed = floorTo(penBaseMonth, 1000) * pv(P.salary['2026'].pensionRate) * 12;
    var incomeBase = Math.max(0, gross - wageDed - basicDed - pensionDed);

    /* ② 신용카드 등 소득공제 — 최저사용금액은 공제율 낮은 결제수단부터 채운다 */
    var minUse = gross * pv(T.card.minimumUseRate);
    var cultureEligible = gross <= 70000000;
    var pools = [
      { key: 'credit', label: '신용카드', amount: card, rate: pv(T.card.creditRate) },
      { key: 'debit', label: '체크카드·현금영수증', amount: check, rate: pv(T.card.debitRate) },
      { key: 'culture', label: '문화체육', amount: cultureEligible ? culture : 0, rate: pv(T.card.cultureRate) },
      { key: 'market', label: '전통시장', amount: market, rate: pv(T.card.marketRate) },
      { key: 'transit', label: '대중교통', amount: transit, rate: pv(T.card.transitRate) }
    ];
    var remaining = minUse;
    pools.forEach(function (p) {
      var used = Math.min(p.amount, remaining);
      p.filledForMinimum = used;
      p.counted = p.amount - used;
      remaining = Math.max(0, remaining - used);
    });
    var totalSpend = card + check + market + transit + (cultureEligible ? culture : 0);
    var overMinimum = Math.max(0, totalSpend - minUse);
    if (remaining > 0) {
      pools.forEach(function (p) { p.counted = 0; });
    }
    var rawCardDed = pools.reduce(function (s, p) { return s + p.counted * p.rate; }, 0);
    rawCardDed = floorTo(rawCardDed, 1);

    var baseCap = gross <= 70000000 ? pv(T.card.baseCap.low) : pv(T.card.baseCap.high);
    var perChild = gross <= 70000000 ? pv(T.card.additionalCapPerChild.low) : pv(T.card.additionalCapPerChild.high);
    var cap = baseCap + Math.min(kids, 2) * perChild;
    var extraCap = gross <= 70000000 ? pv(T.card.extraCap.low) : pv(T.card.extraCap.high);
    var extraDedRaw = pools.reduce(function (s, p) {
      if (p.key === 'market' || p.key === 'transit' || (p.key === 'culture' && cultureEligible)) {
        return s + p.counted * p.rate;
      }
      return s;
    }, 0);
    var cardDed = Math.min(rawCardDed, cap) + Math.min(Math.max(0, rawCardDed - cap), Math.min(extraCap, extraDedRaw));
    cardDed = floorTo(cardDed, 1);

    /* ③ 과세표준·산출세액 */
    var taxBase = Math.max(0, incomeBase - cardDed);
    var grossTax = progressiveTax(taxBase, T.brackets);
    var marginal = marginalRate(taxBase, T.brackets);

    /* ④ 세액공제: 월세 · 연금저축/IRP · 표준 */
    var rentPaid = rentMonthly * rentMonths;
    var rentEligible = gross > 0 && gross <= pv(T.rent.grossLimit);
    var rentRate = gross <= 55000000 ? pv(T.rent.rateHigh) : pv(T.rent.rateBasic);
    var rentBase = rentEligible ? Math.min(rentPaid, pv(T.rent.annualCap)) : 0;
    var rentCredit = Math.round(rentBase * rentRate);

    var savingsCap = pv(T.pension.savingsCap);
    var combinedCap = pv(T.pension.combinedCap);
    var pensionBaseSavings = Math.min(pensionSavings, savingsCap);
    var pensionBaseIrp = Math.min(irp, Math.max(0, combinedCap - pensionBaseSavings));
    var pensionBase = pensionBaseSavings + pensionBaseIrp;
    var pensionRate = gross <= 55000000 ? pv(T.pension.rateHigh) : pv(T.pension.rateBasic);
    var pensionCredit = Math.round(pensionBase * pensionRate);

    var standardCredit = rentCredit > 0 ? 0 : pv(T.standardTaxCredit);

    var creditRequested = rentCredit + pensionCredit + standardCredit;
    var creditApplied = Math.min(creditRequested, grossTax);
    var creditLimited = creditRequested - creditApplied;
    var decided = Math.max(0, grossTax - creditApplied);
    var localTax = floorTo(decided * pv(T.localIncomeTaxRate), 10);

    /* ⑤ 절세액(지방소득세 포함) — 세액공제는 1.1배, 카드 소득공제는 한계세율×1.1 */
    var ratio = creditRequested > 0 ? creditApplied / creditRequested : 0;
    var rentSaving = Math.round(rentCredit * 1.1 * ratio);
    var pensionSaving = Math.round(pensionCredit * 1.1 * ratio);
    var standardSaving = Math.round(standardCredit * 1.1 * ratio);
    var cardSaving = Math.round(cardDed * marginal * 1.1);
    var totalSaving = rentSaving + pensionSaving + standardSaving + cardSaving;

    /* ⑥ 환급/추납 — 기납부세액이 있어야 확정 */
    var refund = null, refundIncome = null, refundLocal = null;
    if (withheld != null) {
      refundIncome = withheld - decided;
      refundLocal = floorTo(withheld * 0.1, 10) - localTax;
      refund = refundIncome + refundLocal;
    }

    if (!rentEligible && rentPaid > 0) {
      warnings.push('총급여가 8,000만 원을 넘어 월세 세액공제 대상이 아닙니다(0원). 월세는 총급여 8,000만 원 이하·무주택 세대주 요건이 있어야 인정됩니다.');
    }
    if (rentEligible && rentPaid > pv(T.rent.annualCap)) {
      warnings.push('월세 납입액이 연 1,000만 원을 넘어 한도까지만 반영했습니다.');
    }
    if (remaining > 0) {
      warnings.push('카드 사용액 합계가 최저사용금액(총급여 25% = ' + formatWon(minUse) + ')에 ' + formatWon(remaining) + ' 부족해 카드 소득공제가 0원입니다.');
    } else if (rawCardDed > cap) {
      warnings.push('카드 소득공제 계산액이 기본 한도(' + formatWon(cap) + ')를 넘어 한도까지만 반영했습니다. 전통시장·대중교통' + (cultureEligible ? '·문화체육' : '') + '분은 추가 한도(' + formatWon(extraCap) + ') 안에서 더 인정됩니다.');
    }
    if (pensionSavings > savingsCap) {
      warnings.push('연금저축 납입액은 600만 원까지만 공제됩니다. 초과분은 IRP와 합산 한도(900만 원) 안에서만 인정됩니다.');
    }
    if (pensionSavings + irp > combinedCap) {
      warnings.push('연금저축·IRP 합산 납입액이 900만 원을 넘어 합산 한도까지만 반영했습니다.');
    }
    if (creditLimited > 0) {
      warnings.push('세액공제 요청액이 산출세액보다 커서 ' + formatWon(creditLimited) + '은 반영되지 않았습니다. 세액공제는 낼 세금 한도 안에서만 받을 수 있습니다.');
    }
    if (withheld == null) {
      notes.push('기납부세액을 입력하지 않아 "환급액"이 아니라 조건부 예상 절세액으로 표시합니다.');
    } else {
      notes.push('환급액 = (기납부 소득세 + 지방소득세) − (결정세액 + 지방소득세). 회사 원천징수 방식에 따라 실제 환급은 달라집니다.');
    }
    notes.push('카드 소득공제 절세액은 다른 소득공제를 반영한 한계세율(' + formatPct(marginal * 1.1) + ', 지방세 포함) 가정입니다.');

    var lines = [
      { label: '총급여', value: gross, kind: 'base' },
      { label: '근로소득공제', value: -wageDed, kind: 'deduct' },
      { label: '기본공제 (본인+부양 ' + dependents + '명)', value: -basicDed, kind: 'deduct' },
      { label: '국민연금보험료공제', value: -pensionDed, kind: 'deduct' },
      { label: '카드 소득공제 (최저사용 ' + formatWon(minUse) + ' 초과분)', value: -cardDed, kind: 'deduct' },
      { label: '과세표준', value: taxBase, kind: 'subtotal' },
      { label: '산출세액 (한계세율 ' + formatPct(marginal) + ')', value: grossTax, kind: 'base' },
      { label: '월세 세액공제 (' + formatPct(rentRate) + ')', value: rentCredit, kind: 'credit' },
      { label: '연금저축·IRP 세액공제 (' + formatPct(pensionRate) + ')', value: pensionCredit, kind: 'credit' },
      { label: '표준세액공제', value: standardCredit, kind: 'credit' },
      { label: '결정세액 (소득세)', value: decided, kind: 'total' },
      { label: '개인지방소득세 (10%)', value: localTax, kind: 'base' }
    ];
    if (refund != null) {
      lines.push({ label: '기납부 소득세', value: withheld, kind: 'base' });
      lines.push({ label: '환급(+) / 추납(−)', value: refund, kind: 'total' });
    }

    return {
      inputs: { gross: gross, rentMonthly: rentMonthly, rentMonths: rentMonths, card: card, check: check, market: market, transit: transit, culture: culture, pensionSavings: pensionSavings, irp: irp, dependents: dependents, kids: kids, withheld: withheld },
      wageDeduction: wageDed, basicDeduction: basicDed, pensionDeduction: pensionDed,
      incomeBase: incomeBase, minUse: minUse, totalSpend: totalSpend, overMinimum: overMinimum,
      cardPools: pools, rawCardDed: rawCardDed, cardCap: cap, cardExtraCap: extraCap, cardDeduction: cardDed,
      cardSaving: cardSaving, taxBase: taxBase, marginalRate: marginal, grossTax: grossTax,
      rentEligible: rentEligible, rentRate: rentRate, rentPaid: rentPaid, rentBase: rentBase, rentCredit: rentCredit,
      pensionBase: pensionBase, pensionSavingsUsed: pensionBaseSavings, pensionIrpUsed: pensionBaseIrp,
      pensionRate: pensionRate, pensionCredit: pensionCredit, standardCredit: standardCredit,
      creditRequested: creditRequested, creditApplied: creditApplied, creditLimited: creditLimited,
      decided: decided, localTax: localTax,
      rentSaving: rentSaving, pensionSaving: pensionSaving, standardSaving: standardSaving, totalSaving: totalSaving,
      refund: refund, refundIncome: refundIncome, refundLocal: refundLocal,
      status: withheld == null ? 'conditional' : 'settled',
      warnings: warnings, notes: notes, lines: lines,
      sources: sourceList([
        T.card.minimumUseRate, T.card.creditRate, T.card.baseCap.low, T.card.extraCap.low,
        T.rent.grossLimit, T.rent.rateHigh, T.rent.annualCap,
        T.pension.savingsCap, T.pension.combinedCap, T.pension.rateHigh,
        T.standardTaxCredit, T.employeePension['2026'], P.salary['2026'].pensionMin, P.salary['2026'].pensionMax
      ])
    };
  }

  /* ═════════════════════════════ 2. 연봉 실수령액 ═════════════════════════════ */
  /**
   * @param {object} inp annual, year(2026|2027), meal, car, otherNonTaxable,
   *   dependents(본인 포함 인원), kids(자녀 수), employmentPlan(2027 고용보험 정부안 반영)
   */
  function salary(inp) {
    inp = inp || {};
    var year = String(inp.year) === '2027' ? '2027' : '2026';
    var R = P.salary[year];
    var S = P.salary;
    var annual = clamp(inp.annual, 0, 2000000000);
    var meal = clamp(inp.meal, 0, 2000000);
    var car = clamp(inp.car, 0, 2000000);
    var other = clamp(inp.otherNonTaxable, 0, 50000000);
    var dependents = clamp(inp.dependents == null ? 1 : inp.dependents, 1, 11);
    var kids = clamp(inp.kids == null ? 0 : inp.kids, 0, 6);
    var employmentPlan = !!inp.employmentPlan;

    var monthlyGross = annual / 12;
    var mealFree = Math.min(meal, pv(S.nonTaxable.meal));
    var carFree = Math.min(car, pv(S.nonTaxable.car));
    var nonTaxable = mealFree + carFree + other;
    var taxableMonthly = Math.max(0, monthlyGross - nonTaxable);

    var pensionMin = pv(R.pensionMin), pensionMax = pv(R.pensionMax);
    var pensionBase = clamp(floorTo(taxableMonthly, 1000), pensionMin, pensionMax);
    var pension = taxableMonthly > 0 ? floorTo(pensionBase * pv(R.pensionRate), 10) : 0;
    var health = taxableMonthly > 0 ? clamp(floorTo(taxableMonthly * pv(R.healthRate), 10), pv(R.healthMin), pv(R.healthMax)) : 0;
    var ltc = taxableMonthly > 0 ? floorTo(health * pv(R.ltcRate), 10) : 0;
    var employmentRate = year === '2027'
      ? (employmentPlan ? pv(R.employmentRate) : pv(R.employmentRateConfirmed || S['2026'].employmentRate))
      : pv(R.employmentRate);
    var employment = taxableMonthly > 0 ? floorTo(taxableMonthly * employmentRate, 10) : 0;
    var insurance = pension + health + ltc + employment;

    /* 연간 소득세 */
    var wageDed = wageDeduction(annual);
    var basic = pv(P.yearEndTax.basicDeduction) * dependents;
    var taxBase = Math.max(0, annual - wageDed - basic - pension * 12);
    var grossTax = progressiveTax(taxBase, P.yearEndTax.brackets);

    var capRow = P.salary.laborTaxCredit.caps.filter(function (c) { return c.grossLimit == null || annual <= c.grossLimit; })[0];
    var creditRaw = grossTax <= pv(S.laborTaxCredit.threshold)
      ? grossTax * pv(S.laborTaxCredit.rateLow)
      : grossTax * pv(S.laborTaxCredit.rateHigh) - 0;
    if (grossTax > pv(S.laborTaxCredit.threshold)) {
      creditRaw = pv(S.laborTaxCredit.threshold) * pv(S.laborTaxCredit.rateLow) + (grossTax - pv(S.laborTaxCredit.threshold)) * pv(S.laborTaxCredit.rateHigh);
    }
    var laborCredit = Math.min(creditRaw, capRow ? capRow.cap : 0);

    var childCredit = 0;
    if (kids >= 1) { childCredit += pv(S.childTaxCredit.first); }
    if (kids >= 2) { childCredit += pv(S.childTaxCredit.second); }
    if (kids >= 3) { childCredit += pv(S.childTaxCredit.thirdPlus) * (kids - 2); }

    var standardCredit = pv(P.yearEndTax.standardTaxCredit);
    var creditTotal = Math.min(laborCredit + childCredit + standardCredit, grossTax);
    var decided = Math.max(0, grossTax - creditTotal);
    var local = floorTo(decided * pv(P.yearEndTax.localIncomeTaxRate), 10);
    var monthlyTax = floorTo((decided + local) / 12, 10);

    var net = monthlyGross - insurance - monthlyTax;
    var takeHomeRate = monthlyGross > 0 ? net / monthlyGross : 0;

    var warnings = [], notes = [];
    if (year === '2027') {
      if (!employmentPlan) {
        notes.push('2027년 고용보험은 현행 확정 요율 0.9%로 계산했습니다. 1.0%는 정부안(시행령 개정 전)입니다.');
      } else {
        notes.push('2027년 고용보험 1.0%는 고용노동부 정부안을 반영한 값입니다(시행령 개정 전).');
      }
      notes.push('2027년 건강보험 7.19% 동결은 건강보험정책심의위원회 의결(2026.9.8), 장기요양 13.90%는 장기요양위원회 의결(2026.10.30)로 확정 발표된 값입니다.');
    }
    if (taxableMonthly > pensionMax) {
      warnings.push('월 보수가 국민연금 기준소득월액 상한(' + formatWon(pensionMax) + ')을 넘어, 연금 보험료는 상한까지만 부과됩니다.');
    }
    if (taxableMonthly * pv(R.healthRate) > pv(R.healthMax)) {
      warnings.push('건강보험료가 보수월액 상한에 걸려 근로자 부담 ' + formatWon(pv(R.healthMax)) + '으로 계산했습니다.');
    }
    if (annual > 0 && annual < 26835600) {
      warnings.push('2027년 최저임금 월 환산액(2,236,300원, 주 40시간)보다 낮은 연봉입니다. 최저임금법 위반 여부를 확인하세요.');
    }
    notes.push('소득세는 근로소득공제·기본공제·국민연금보험료공제·근로소득세액공제·자녀세액공제·표준세액공제만 반영한 연간 결정세액을 12로 나눈 근사치입니다. 실제 원천징수는 근로소득 간이세액표(80·100·120% 선택)에 따라 달라집니다.');

    var lines = [
      { label: '월 세전급여', value: monthlyGross, kind: 'base' },
      { label: '비과세 (식대 ' + formatWon(mealFree) + ' + 자가운전 ' + formatWon(carFree) + ' + 기타)', value: -nonTaxable, kind: 'deduct' },
      { label: '국민연금 (' + formatPct(pv(R.pensionRate), 2) + ')', value: -pension, kind: 'deduct', status: R.pensionRate.policyStatus },
      { label: '건강보험 (' + formatPct(pv(R.healthRate), 3) + ')', value: -health, kind: 'deduct', status: R.healthRate.policyStatus },
      { label: '장기요양 (건보료의 ' + formatPct(pv(R.ltcRate), 2) + ')', value: -ltc, kind: 'deduct', status: R.ltcRate.policyStatus },
      { label: '고용보험 (' + formatPct(employmentRate, 2) + (year === '2027' && employmentPlan ? ' 정부안' : '') + ')', value: -employment, kind: 'deduct', status: year === '2027' && employmentPlan ? 'proposed' : 'effective' },
      { label: '소득세 (월할)', value: -monthlyTax, kind: 'deduct' },
      { label: '월 실수령액', value: net, kind: 'total' }
    ];

    return {
      year: Number(year), inputs: { annual: annual, meal: meal, car: car, otherNonTaxable: other, dependents: dependents, kids: kids, employmentPlan: employmentPlan },
      monthlyGross: monthlyGross, nonTaxable: nonTaxable, taxableMonthly: taxableMonthly,
      pensionBase: pensionBase, pension: pension, health: health, ltc: ltc, employment: employment, employmentRate: employmentRate,
      insurance: insurance, annualPension: pension * 12, wageDeduction: wageDed, basicDeduction: basic,
      taxBase: taxBase, grossTax: grossTax, laborCredit: laborCredit, childCredit: childCredit,
      standardCredit: standardCredit, decided: decided, localTax: local, monthlyTax: monthlyTax,
      net: net, annualNet: net * 12, takeHomeRate: takeHomeRate,
      lines: lines, warnings: warnings, notes: notes,
      sources: sourceList([R.pensionRate, R.healthRate, R.ltcRate, R.employmentRate, R.pensionMin, R.pensionMax, S.nonTaxable.meal, S.laborTaxCredit.threshold])
    };
  }

  /* ═════════════════════════════ 3. 전기요금 ═════════════════════════════ */
  function electricityBill(kwh, customer, season) {
    var E = P.electricity;
    var rate = customer === 'high' ? E.high : E.low;
    var tiers = E.tiers[season] || E.tiers.other;
    var k = clamp(kwh, 0, 100000);
    if (k <= 0) {
      return { kwh: 0, tier: 0, base: 0, energy: 0, climate: 0, fuel: 0, subtotal: 0, vat: 0, fund: 0, total: 0, superuser: 0, segments: [] };
    }
    var tier = k <= tiers[0] ? 0 : (k <= tiers[1] ? 1 : 2);
    var k1 = Math.min(k, tiers[0]);
    var k2 = Math.max(0, Math.min(k, tiers[1]) - tiers[0]);
    var k3 = Math.max(0, k - tiers[1]);
    var energyRaw = k1 * pv(rate.energy[0]) + k2 * pv(rate.energy[1]) + k3 * pv(rate.energy[2]);
    var superKwh = 0;
    if ((season === 'summer' || season === 'winter') && k > pv(E.superuserThreshold)) {
      superKwh = k - pv(E.superuserThreshold);
      energyRaw = k1 * pv(rate.energy[0]) + k2 * pv(rate.energy[1]) + k3 * pv(rate.energy[2]) - superKwh * pv(rate.energy[2]) + superKwh * pv(E.superuser);
    }
    var energy = floorTo(energyRaw, 1);
    var climate = floorTo(k * pv(E.climate), 1);
    var fuel = floorTo(k * pv(E.fuel), 1);
    var base = pv(rate.base[tier]);
    var subtotal = base + energy + climate + fuel;
    var vat = roundWon(subtotal * pv(E.vatRate));
    var fund = floorTo(subtotal * pv(E.fundRate), 10);
    var total = floorTo(subtotal + vat + fund, 10);
    return {
      kwh: k, tier: tier, base: base, energy: energy, climate: climate, fuel: fuel,
      superuserKwh: superKwh, superuserCharge: floorTo(superKwh * pv(E.superuser), 1),
      subtotal: subtotal, vat: vat, fund: fund, total: total,
      segments: [
        { key: 't1', kwh: k1, value: floorTo(k1 * pv(rate.energy[0]), 1) },
        { key: 't2', kwh: k2, value: floorTo(k2 * pv(rate.energy[1]), 1) },
        { key: 't3', kwh: k3, value: floorTo(k3 * pv(rate.energy[2]), 1) }
      ]
    };
  }

  /**
   * @param {object} inp customer('low'|'high'), season('other'|'summer'|'winter'),
   *   usage(가구 총 사용량), otherUsage(가구 내 다른 사용량, 기본 0),
   *   watt, hours, days
   */
  function electricity(inp) {
    inp = inp || {};
    var customer = inp.customer === 'high' ? 'high' : 'low';
    var season = ['summer', 'winter', 'other'].indexOf(inp.season) >= 0 ? inp.season : 'other';
    var usage = clamp(inp.usage, 0, 20000);
    var otherUsage = clamp(inp.otherUsage, 0, 20000);
    var watt = clamp(inp.watt, 0, 20000);
    var hours = clamp(inp.hours, 0, 24);
    var days = clamp(inp.days, 0, 31);
    var baseUsage = usage + otherUsage;
    var added = watt * hours * days / 1000;
    var before = electricityBill(baseUsage, customer, season);
    var after = electricityBill(baseUsage + added, customer, season);
    var diff = after.total - before.total;
    var perKwh = added > 0 ? diff / added : 0;
    var marginal = electricityBill(baseUsage + 1, customer, season).total - electricityBill(baseUsage, customer, season).total;
    var tiers = P.electricity.tiers[season] || P.electricity.tiers.other;
    var nextLimit = after.tier === 0 ? tiers[0] : (after.tier === 1 ? tiers[1] : null);

    var warnings = [], notes = [];
    if (added <= 0) {
      warnings.push('추가 가전의 소비전력과 사용 시간을 입력하면 실제 추가 전기요금이 계산됩니다.');
    } else if (after.tier > before.tier) {
      warnings.push('이 가전을 쓰면 ' + (before.tier + 1) + '단계에서 ' + (after.tier + 1) + '단계로 올라갑니다. 기본요금이 ' + formatWon(before.base) + '에서 ' + formatWon(after.base) + '으로 오르고, 넘긴 몫에는 1kWh당 ' + pv((customer === 'high' ? P.electricity.high : P.electricity.low).energy[after.tier]) + '원이 적용됩니다.');
    } else if (after.tier === 2) {
      warnings.push('이미 3단계 구간입니다. 지금 1kWh를 더 쓸 때의 실제 비용은 약 ' + formatWon(marginal) + '입니다.');
    } else if (nextLimit) {
      warnings.push('다음 누진 구간(' + nextLimit + 'kWh)까지 ' + Math.max(0, Math.round(nextLimit - (baseUsage + added))) + 'kWh 여유가 있습니다.');
    }
    notes.push('부가세는 전기요금계의 10%를 원 미만 4사5입, 전력산업기반기금은 2.7%를 10원 미만 절사, 청구액은 10원 미만 절사로 계산합니다.');
    if (season === 'winter') {
      notes.push('동계(12~2월)에는 하계와 같은 200/400kWh 구간이 적용되고, 1,000kWh 초과분에는 슈퍼유저 요금(736.2원/kWh)이 붙습니다.');
    }
    if (season === 'summer') {
      notes.push('하계(7~8월)에는 구간이 300/450kWh로 넓어지고, 1,000kWh 초과분에는 슈퍼유저 요금이 붙습니다.');
    }
    notes.push('연료비조정단가는 2026년 4분기 +5.0원/kWh 기준입니다. 2027년 1분기 단가는 아직 발표되지 않았습니다.');

    return {
      inputs: { customer: customer, season: season, usage: usage, otherUsage: otherUsage, watt: watt, hours: hours, days: days },
      baseUsage: baseUsage, added: added, before: before, after: after, diff: diff,
      perKwh: perKwh, marginal: marginal, nextLimit: nextLimit,
      warnings: warnings, notes: notes,
      sources: sourceList([P.electricity.low.base[0], P.electricity.low.energy[0], P.electricity.high.energy[0], P.electricity.superuser, P.electricity.climate, P.electricity.fuel, P.electricity.fundRate, P.electricity.vatRate])
    };
  }

  /* ═════════════════════════ 4. 알뜰폰·단말기 TCO ═════════════════════════ */
  function mvno(inp) {
    inp = inp || {};
    var M = P.mvno;
    var months = clamp(inp.months == null ? 24 : inp.months, 1, 60);
    var devicePrice = clamp(inp.devicePrice, 0, 5000000);
    var discountRate = clamp(inp.discountRate, 0, 50) / 100;
    var installment = !!inp.installment;
    var installmentMonths = clamp(inp.installmentMonths == null ? 24 : inp.installmentMonths, 1, 60);
    var installmentRate = clamp(inp.installmentRate == null ? pv(M.installmentRate) * 100 : inp.installmentRate, 0, 30) / 100;
    var usimFee = clamp(inp.usimFee == null ? 0 : inp.usimFee, 0, 100000);
    var promoFee = clamp(inp.promoFee, 0, 500000);
    var promoMonths = clamp(inp.promoMonths, 0, 60);
    var regularFee = clamp(inp.regularFee, 0, 500000);
    var carrierFee = clamp(inp.carrierFee, 0, 500000);
    var subsidyMode = inp.subsidyMode === 'select' ? 'select' : 'public';
    var subsidy = clamp(inp.subsidy, 0, 3000000);
    var bundleDiscount = clamp(inp.bundleDiscount, 0, 200000);
    var mvnoPenalty = clamp(inp.mvnoPenalty, 0, 2000000);
    var mvnoCommit = clamp(inp.mvnoCommit, 0, 60);

    var selfDevice = devicePrice * (1 - discountRate);
    var interest = installment ? selfDevice * installmentRate / 12 * (installmentMonths + 1) / 2 : 0;
    var promoApplied = Math.min(promoMonths, months);
    var mvnoFees = promoFee * promoApplied + regularFee * (months - promoApplied);
    var selfTotal = selfDevice + interest + usimFee + mvnoFees - bundleDiscount * months;

    var selectDiscount = subsidyMode === 'select' ? carrierFee * pv(M.selectDiscount) : 0;
    var carrierMonthly = carrierFee - selectDiscount;
    var carrierDevice = Math.max(0, devicePrice - (subsidyMode === 'public' ? subsidy : 0));
    var carrierTotal = carrierDevice + carrierMonthly * months;

    var penalty = months < mvnoCommit ? mvnoPenalty : 0;
    selfTotal += penalty;

    var saving = carrierTotal - selfTotal;
    var monthlySaving = saving / months;

    /* 손익분기: 누적 지출이 처음으로 자급제+알뜰폰이 작아지는 달 */
    var breakeven = 0, cumSelf = selfDevice + interest + usimFee, cumCarrier = carrierDevice;
    for (var m = 1; m <= 60; m++) {
      var fSelf = (m <= promoMonths ? promoFee : regularFee) - bundleDiscount;
      cumSelf += fSelf;
      cumCarrier += carrierMonthly;
      if (!breakeven && cumSelf <= cumCarrier) { breakeven = m; }
    }

    var periods = [12, 24, 36].map(function (n) {
      var promoN = Math.min(promoMonths, n);
      var selfN = selfDevice + interest + usimFee + promoFee * promoN + regularFee * (n - promoN) - bundleDiscount * n;
      var carrierN = carrierDevice + carrierMonthly * n;
      return { months: n, self: selfN, carrier: carrierN, diff: carrierN - selfN };
    });

    var warnings = [], notes = [];
    if (discountRate > 0) {
      notes.push('자급제 할인율 ' + formatPct(discountRate) + '는 판매점·카드 즉시할인을 반영한 값입니다. 실제 결제가와 다르면 직접 수정하세요.');
    }
    if (installment && interest > 0) {
      notes.push('할부이자는 연 ' + formatPct(installmentRate) + ', ' + installmentMonths + '개월 원금균등 상환 가정으로 ' + formatWon(interest) + '입니다. 카드 무이자 할부라면 할부이자를 0으로 두세요.');
    }
    notes.push('모든 요금은 부가세 포함 청구액으로 계산합니다(부가세를 따로 더하지 않음).');
    if (promoMonths > 0 && promoMonths < months) {
      notes.push('프로모션 ' + promoMonths + '개월 종료 후 월 요금이 ' + formatWon(promoFee) + '에서 ' + formatWon(regularFee) + '으로 바뀝니다.');
    }
    if (mvnoCommit > 0) {
      notes.push('알뜰폰 의무 유지기간 ' + mvnoCommit + '개월. 사용 개월(' + months + ')이 이보다 짧으면 위약금 ' + formatWon(mvnoPenalty) + '이 붙습니다.');
    }
    if (saving < 0) {
      warnings.push('이 조건에서는 자급제+알뜰폰 총지출이 통신사 약정보다 ' + formatWon(Math.abs(saving)) + ' 더 큽니다. 프로모션 종료 후 요금과 할부이자를 확인하세요.');
    }
    if (subsidyMode === 'select') {
      notes.push('통신사 선택약정 25% 할인은 요금제 월정액에 적용되고, 단말기 지원금은 받지 않는 조건입니다.');
    }

    return {
      inputs: inp, months: months, selfDevice: selfDevice, interest: interest, usimFee: usimFee,
      mvnoFees: mvnoFees, bundleDiscount: bundleDiscount, penalty: penalty, selfTotal: selfTotal,
      carrierDevice: carrierDevice, carrierMonthly: carrierMonthly, selectDiscount: selectDiscount, carrierTotal: carrierTotal,
      saving: saving, monthlySaving: monthlySaving, breakeven: breakeven, periods: periods,
      warnings: warnings, notes: notes,
      sources: sourceList([M.installmentRate, M.selectDiscount, M.vatIncluded, P.yearEndTax.card.creditRate])
        .filter(function (s) { return s.source.indexOf('조세특례') < 0; })
    };
  }

  /* ═════════════════════════════ 5. AI 구독 ROI ═════════════════════════════ */
  function aiRoi(inp) {
    inp = inp || {};
    var A = P.aiRoi;
    var currency = inp.currency === 'KRW' ? 'KRW' : 'USD';
    var priceInput = clamp(inp.price == null ? 20 : inp.price, 0, 3000000);
    var exchangeRate = clamp(inp.exchangeRate == null ? pv(A.exchangeRate) : inp.exchangeRate, 500, 5000);
    var includeVat = !!inp.includeVat;
    var overseasFee = clamp(inp.overseasFee == null ? (currency === 'USD' ? pv(A.overseasFee) * 100 : 0) : inp.overseasFee, 0, 15) / 100;
    var weeklyHours = clamp(inp.weeklyHours, 0, 80);
    var hourlyWage = clamp(inp.hourlyWage, 0, 1000000);
    var cashSaving = clamp(inp.cashSaving, 0, 10000000);

    var baseKrw = currency === 'USD' ? priceInput * exchangeRate : priceInput;
    var vat = includeVat ? baseKrw * pv(A.vatRate) : 0;
    var fee = currency === 'KRW' ? 0 : (baseKrw + vat) * overseasFee;
    var monthlyCost = baseKrw + vat + fee;

    var productivityValue = weeklyHours * pv(A.weeksPerMonth) * hourlyWage;
    var netCash = cashSaving - monthlyCost;
    var netTotal = productivityValue + cashSaving - monthlyCost;
    var roi = monthlyCost > 0 ? netTotal / monthlyCost : 0;
    var paybackDays = productivityValue > 0 ? Math.max(0.1, monthlyCost / (productivityValue / 30)) : null;
    var bepHours = hourlyWage > 0 ? monthlyCost / (pv(A.weeksPerMonth) * hourlyWage) : null;
    var bepCash = cashSaving > 0 ? monthlyCost - cashSaving : null;

    var warnings = [], notes = [];
    notes.push('"추정 생산성 가치"는 아낀 시간 × 내 시급으로 환산한 기회비용입니다. 통장에 실제로 들어오는 돈이 아닙니다.');
    notes.push('"실제 현금 절감"은 해지·대체로 줄어든 월 지출만 계산합니다.');
    if (netCash < 0) {
      warnings.push('현금 기준으로는 월 ' + formatWon(Math.abs(netCash)) + ' 손해입니다. 생산성 가치를 빼고 보면 본전을 넘지 못합니다.');
    }
    if (bepHours != null) {
      notes.push('본전 조건: 월 ' + bepHours.toFixed(1) + '시간 이상을 아껴야 생산성 가치만으로 구독료를 회수합니다.');
    }
    if (includeVat) {
      notes.push('국내 결제 기준 부가세 10%를 포함했습니다. 해외 카드 결제 수수료 ' + formatPct(overseasFee) + '도 반영했습니다.');
    }

    return {
      inputs: inp, currency: currency, priceInput: priceInput, exchangeRate: exchangeRate,
      baseKrw: baseKrw, vat: vat, fee: fee, monthlyCost: monthlyCost,
      productivityValue: productivityValue, cashSaving: cashSaving, netCash: netCash, netTotal: netTotal,
      roi: roi, paybackDays: paybackDays, bepHours: bepHours, bepCash: bepCash,
      annualCost: monthlyCost * 12, annualNet: netTotal * 12,
      warnings: warnings, notes: notes,
      sources: sourceList([A.exchangeRate, A.vatRate, A.overseasFee, A.weeksPerMonth])
    };
  }

  /* ═════════════════════════════ 6. 프리랜서 세금 ═════════════════════════════ */
  function freelancer(inp) {
    inp = inp || {};
    var F = P.freelancer;
    var income = clamp(inp.income, 0, 2000000000);
    var priorYearIncome = clamp(inp.priorYearIncome, 0, 2000000000);
    var baseRate = clamp(inp.baseRate == null ? pv(F.expense.defaultBaseRate) * 100 : inp.baseRate, 0, 100) / 100;
    var overRate = clamp(inp.overRate == null ? pv(F.expense.defaultOverRate) * 100 : inp.overRate, 0, 100) / 100;
    var standardRate = clamp(inp.standardRate == null ? pv(F.expense.defaultStandardRate) * 100 : inp.standardRate, 0, 100) / 100;
    var mainExpenses = clamp(inp.mainExpenses, 0, 2000000000);
    var actualExpenses = clamp(inp.actualExpenses, 0, 2000000000);
    var dependents = clamp(inp.dependents == null ? 0 : inp.dependents, 0, 10);
    var useLedger = !!inp.useLedger;
    var includeHealth = inp.includeHealth !== false;

    var overThreshold = pv(F.expense.overThreshold);
    var simpleExpense = income <= overThreshold
      ? income * baseRate
      : overThreshold * baseRate + (income - overThreshold) * overRate;
    simpleExpense = roundWon(simpleExpense);
    var simpleIncome = Math.max(0, income - simpleExpense);

    var standardExpense = roundWon(mainExpenses + income * standardRate);
    var standardIncome = Math.max(0, income - standardExpense);

    /* 단순경비율 자격: 인적용역 직전연도 3,600만 미만 + 해당연도 7,500만 미만 */
    var eligibleSimple = priorYearIncome < pv(F.expense.simpleEligibility) && income < pv(F.expense.simpleEligibilityYear);
    var method = useLedger ? 'ledger' : (eligibleSimple ? 'simple' : 'standard');
    var businessIncome = method === 'ledger' ? Math.max(0, income - actualExpenses)
      : (method === 'simple' ? simpleIncome : standardIncome);

    var pensionBaseMonth = clamp(floorTo(businessIncome / 12, 1000), pv(F.pension.min), pv(F.pension.max));
    var pension = floorTo(pensionBaseMonth * pv(F.pension.regionRate), 10) * 12;
    var health = includeHealth ? businessIncome * pv(F.health.regionRate) : 0;
    var ltc = includeHealth ? health * pv(F.health.ltcRate) : 0;

    var basic = pv(P.yearEndTax.basicDeduction) * (1 + dependents);
    var taxBase = Math.max(0, businessIncome - pension - basic);
    var grossTax = progressiveTax(taxBase, P.yearEndTax.brackets);
    var standardCredit = pv(P.yearEndTax.standardTaxCredit);
    var decided = Math.max(0, grossTax - Math.min(standardCredit, grossTax));
    var local = floorTo(decided * pv(P.yearEndTax.localIncomeTaxRate), 10);

    var prepaidIncome = income * pv(F.withholding.income);
    var prepaidLocal = income * pv(F.withholding.local);
    var prepaid = prepaidIncome + prepaidLocal;
    var settled = decided + local;
    var refund = prepaid - settled;
    var burden = settled + pension + health + ltc;
    var net = income - burden;

    var warnings = [], notes = [];
    if (!eligibleSimple && !useLedger) {
      warnings.push('단순경비율 자격(인적용역 직전연도 ' + formatWon(pv(F.expense.simpleEligibility)) + ' 미만, 해당연도 ' + formatWon(pv(F.expense.simpleEligibilityYear)) + ' 미만)을 넘어 기준경비율로 계산했습니다.');
    }
    if (useLedger && actualExpenses > 0) {
      notes.push('장부(실제 경비) 방식으로 계산했습니다. 추계보다 소득금액이 작으면 장부 신고가 유리합니다.');
    }
    notes.push('기준경비율 방식은 주요경비(매입·임차료·인건비) 증빙 ' + formatWon(mainExpenses) + '을 반영했습니다. 증빙이 없으면 소득금액이 커집니다.');
    notes.push('국민연금은 지역가입자 기준(전액 본인 9.5%)으로 계산했습니다.');
    if (includeHealth) {
      notes.push('건강보험료는 지역가입자 소득분(소득 × 7.19%)만 근사했습니다. 실제로는 재산·자동차 부과점수와 정산이 붙습니다.');
    }
    notes.push('경비율은 업종코드별 고시값입니다. 기본값은 인적용역 예시이며, 신고 전 홈택스에서 본인 업종코드의 고시값을 확인하세요.');

    var methods = [
      { key: 'simple', label: '단순경비율', expense: simpleExpense, income: simpleIncome, eligible: eligibleSimple },
      { key: 'standard', label: '기준경비율', expense: standardExpense, income: standardIncome, eligible: true },
      { key: 'ledger', label: '장부(실제 경비)', expense: actualExpenses, income: Math.max(0, income - actualExpenses), eligible: true }
    ];

    return {
      inputs: { income: income, priorYearIncome: priorYearIncome, dependents: dependents, useLedger: useLedger },
      method: method, eligibleSimple: eligibleSimple,
      simpleExpense: simpleExpense, simpleIncome: simpleIncome,
      standardExpense: standardExpense, standardIncome: standardIncome,
      actualExpenses: actualExpenses, ledgerIncome: Math.max(0, income - actualExpenses),
      methods: methods,
      businessIncome: businessIncome, pension: pension, health: health, ltc: ltc,
      basicDeduction: basic, taxBase: taxBase, grossTax: grossTax, decided: decided, localTax: local,
      prepaid: prepaid, prepaidIncome: prepaidIncome, prepaidLocal: prepaidLocal,
      refund: refund, settled: settled, burden: burden, net: net,
      effectiveRate: income > 0 ? settled / income : 0,
      warnings: warnings, notes: notes,
      sources: sourceList([F.withholding.income, F.expense.overThreshold, F.expense.simpleEligibility, F.pension.regionRate, F.health.regionRate, F.expense.defaultBaseRate])
    };
  }

  /* ═══════════════════════════ 7. 해외직구 관부가세 ═══════════════════════════ */
  function overseas(inp) {
    inp = inp || {};
    var O = P.overseas;
    var origin = inp.origin === 'US' ? 'US' : 'other';
    var itemKey = O.items[inp.item] ? inp.item : 'general';
    var item = O.items[itemKey];
    var dutyRate = inp.dutyRate == null ? (item.rate ? pv(item.rate) : 0.08) : clamp(inp.dutyRate, 0, 100) / 100;
    var goods = clamp(inp.goods, 0, 10000000);
    var localShip = clamp(inp.localShip, 0, 1000000);
    var intlShip = clamp(inp.intlShip, 0, 1000000);
    var insurance = clamp(inp.insurance, 0, 1000000);
    var customsFx = clamp(inp.customsFx == null ? pv(O.customsFx) : inp.customsFx, 100, 10000);
    var cardFx = clamp(inp.cardFx == null ? customsFx : inp.cardFx, 100, 10000);
    var cardFeeRate = clamp(inp.cardFee, 0, 10) / 100;

    var goodsValue = goods + localShip; /* 물품가격: 발송국 내 세금·내륙운임 포함 */
    var usLimit = pv(O.listLimitUS);
    var generalLimit = pv(O.listLimit);
    var itemListEligible = item.listEligible !== false;
    var limit = origin === 'US' && itemListEligible ? usLimit : generalLimit;
    var listEligible = itemListEligible && goodsValue <= limit;

    var taxableFreight = clamp(inp.taxableFreight == null ? intlShip + insurance : inp.taxableFreight, 0, 2000000);
    var dutiable = !listEligible;
    var taxableKrw = dutiable ? (goodsValue + taxableFreight) * customsFx : 0;
    var duty = dutiable ? roundWon(taxableKrw * dutyRate) : 0;
    var vat = dutiable ? roundWon((taxableKrw + duty) * pv(O.vatRate)) : 0;
    var customsTotal = duty + vat;

    var goodsKrwCard = (goodsValue + intlShip + insurance) * cardFx;
    var cardFee = goodsKrwCard * cardFeeRate;
    var cardTotal = goodsKrwCard + cardFee;
    var totalCost = cardTotal + customsTotal;
    var effectiveRate = goodsKrwCard > 0 ? customsTotal / goodsKrwCard : 0;
    var limitGap = limit - goodsValue;

    var warnings = [], notes = [];
    if (dutiable && goodsValue > limit) {
      warnings.push('물품가격 ' + formatNum(goodsValue) + '달러가 면세 기준 ' + limit + '달러를 넘어, 초과분이 아니라 총과세가격 전체에 관세·부가세가 붙습니다.');
    }
    if (!itemListEligible) {
      warnings.push('이 품목은 목록통관 배제 품목이라 미국발이거나 200달러 이하여도 일반통관(150달러 기준)으로 처리됩니다.');
    }
    notes.push('과세가격은 (물품가격 + 국제 배송비·보험료) × 과세환율로 계산합니다. 실제 세액은 수입신고일의 과세환율과 HS별 세율로 정해집니다.');
    notes.push('카드 결제 금액은 카드 환율(' + formatNum(cardFx) + '원/USD)과 해외결제 수수료 ' + formatPct(cardFeeRate) + '로 따로 계산했습니다.');
    notes.push('목록통관: 미국발 200달러·그 외 150달러 이하(목록통관 배제 품목 제외). 일반통관: 150달러 초과 시 총과세가격 과세.');
    if (limitGap > 0 && !dutiable) {
      notes.push('면세 한도까지 ' + formatNum(limitGap) + '달러 여유가 있습니다. 같은 날 같은 공급자에게 나눠 사면 합산과세될 수 있습니다.');
    }

    return {
      inputs: inp, origin: origin, itemKey: itemKey, itemListEligible: itemListEligible,
      goodsValue: goodsValue, limit: limit, listEligible: listEligible, clearance: listEligible ? '목록통관' : (goodsValue + taxableFreight <= pv(O.simplifiedLimit) ? '간이수입신고' : '일반수입신고'),
      dutyRate: dutyRate, taxableFreight: taxableFreight, taxableKrw: taxableKrw,
      duty: duty, vat: vat, customsTotal: customsTotal,
      goodsKrwCard: goodsKrwCard, cardFee: cardFee, cardTotal: cardTotal, totalCost: totalCost,
      effectiveRate: effectiveRate, limitGap: limitGap, customsFx: customsFx, cardFx: cardFx,
      warnings: warnings, notes: notes,
      sources: sourceList([O.listLimit, O.listLimitUS, O.vatRate, O.customsFx, item.rate])
    };
  }

  /* ═══════════════════════ 8. K-패스·모두의카드 ═══════════════════════ */
  function kpass(inp) {
    inp = inp || {};
    var K = P.kpass;
    var spend = clamp(inp.spend, 0, 2000000);
    var highFareSpend = clamp(inp.highFareSpend, 0, 2000000);
    var rides = clamp(inp.rides, 0, 400);
    var type = K.rates[inp.type] ? inp.type : 'general';
    var area = K.thresholds[inp.area] ? inp.area : 'metro';
    var flex = !!inp.flex;
    var flexShare = inp.flexShare == null ? (flex ? 1 : 0) : clamp(inp.flexShare, 0, 1);
    var grossSalary = clamp(inp.grossSalary, 0, 300000000);

    var totalSpend = spend + highFareSpend;
    var baseRate = pv(K.rates[type]);
    var rate = baseRate + pv(K.flexBonus) * flexShare;
    var group = (type === 'general') ? 'general' : (type === 'multi3' || type === 'lowIncome' ? 'multi3' : 'youth');
    var thresholdRow = K.thresholds[area][group];
    var flatGeneral = Math.max(0, spend - thresholdRow[0]);
    var flatPlus = Math.max(0, totalSpend - thresholdRow[1]);
    var rateRefund = totalSpend * rate;
    var eligible = rides >= pv(K.minRides);
    var flatRefund = Math.max(flatGeneral, flatPlus);
    var refund = eligible ? Math.max(rateRefund, flatRefund) : 0;
    var method = !eligible ? 'none' : (flatRefund > rateRefund ? (flatPlus >= flatGeneral ? 'flat-plus' : 'flat-general') : 'rate');
    var annual = refund * 12;
    var breakeven = rate < 1 ? thresholdRow[0] / (1 - rate) : null;

    /* 소득공제(대중교통 40%) — 2026년 사용분 */
    var transitAnnual = totalSpend * 12;
    var taxCreditBase = transitAnnual * pv(K.transitTaxCredit);
    var taxBase = Math.max(0, grossSalary - wageDeduction(grossSalary) - pv(P.yearEndTax.basicDeduction) - Math.min(Math.max(grossSalary / 12, 410000), 6590000) * 0.0475 * 12);
    var marginal = marginalRate(taxBase, P.yearEndTax.brackets);

    var warnings = [], notes = [];
    if (!eligible) {
      warnings.push('월 대중교통 ' + pv(K.minRides) + '회 이상이어야 환급됩니다(현재 ' + rides + '회). 가입 첫 달은 예외입니다.');
    }
    notes.push('정률형(기본형)과 정액형(모두의카드 일반형·플러스형) 중 가장 큰 금액이 매달 자동 적용됩니다.');
    notes.push('일반형은 1회 3,000원 미만 수단, 플러스형은 3,000원 이상 수단까지 포함합니다. 기준금액은 ' + K.thresholdMeta.filter(function (m) { return m.name === area; })[0].label + ' 기준입니다.');
    notes.push('KTX·SRT·고속·시외버스·공항버스는 환급 대상에서 제외됩니다.');
    if (flexShare > 0) {
      notes.push('시차출퇴근 시간(5:30~6:30, 9:00~10:00, 16:00~17:00, 19:00~20:00) 승차분에 +30%p를 ' + Math.round(flexShare * 100) + '% 반영했습니다.');
    }
    if (method === 'flat-plus' || method === 'flat-general') {
      notes.push('정액형이 유리합니다. 기준금액 ' + formatWon(method === 'flat-plus' ? thresholdRow[1] : thresholdRow[0]) + '을 넘는 금액이 전액 환급됩니다.');
    }
    notes.push('소득공제는 2026년 사용분 대중교통 40% 기준 추정입니다. 2027년 사용분부터 우대 폐지가 정부안으로 발표되어 있습니다(국회 미의결).');

    return {
      inputs: inp, type: type, area: area, rate: rate, baseRate: baseRate, flex: flex, flexShare: flexShare,
      totalSpend: totalSpend, spend: spend, highFareSpend: highFareSpend,
      rateRefund: rateRefund, flatGeneral: flatGeneral, flatPlus: flatPlus, flatRefund: flatRefund,
      refund: refund, annual: annual, eligible: eligible, method: method,
      thresholdGeneral: thresholdRow[0], thresholdPlus: thresholdRow[1], breakeven: breakeven,
      transitAnnual: transitAnnual, taxCreditBase: taxCreditBase, marginalRate: marginal,
      taxSaving: Math.round(taxCreditBase * marginal * 1.1),
      warnings: warnings, notes: notes,
      sources: sourceList([K.minRides, K.rates[type], K.transitTaxCredit])
    };
  }

  /* ═══════════════════ 9. 해외주식 양도소득세 ═══════════════════ */
  /**
   * @param {object} inp
   *  mode('simple'|'detailed'), realized(간편 입력 실현손익), sales, cost, expenses(상세 입력),
   *  extraGain(연말 추가 매도 손익, 손실은 음수)
   */
  function overseasStock(inp) {
    inp = inp || {};
    var O = P.overseasStock;
    var LIMIT = 100000000000;
    var mode = inp.mode === 'detailed' ? 'detailed' : 'simple';
    var sales = clamp(inp.sales, 0, LIMIT);
    var cost = clamp(inp.cost, 0, LIMIT);
    var expenses = clamp(inp.expenses, 0, LIMIT);
    var simpleRealized = clamp(inp.realized, -LIMIT, LIMIT);
    var realized = roundWon(mode === 'detailed' ? sales - cost - expenses : simpleRealized);
    var deduction = pv(O.basicDeduction);
    var incomeRate = pv(O.incomeTaxRate);
    var localRate = pv(O.localIncomeTaxRate);
    var extra = clamp(inp.extraGain, -LIMIT, LIMIT);

    /* 과세표준 = max(0, 실현손익 − 250만). 양도소득세 20%, 지방소득세는 소득세의 10%.
       원 미만은 절사하고, 지방소득세를 소득세액의 10%로 따로 계산해 합산합니다. */
    function calc(pl) {
      var profit = roundWon(pl);
      var base = Math.max(0, profit - deduction);
      var incomeTax = floorTo(base * incomeRate, 1);
      var localTax = floorTo(incomeTax * localRate, 1);
      return {
        profit: profit, taxBase: base, incomeTax: incomeTax, localTax: localTax,
        totalTax: incomeTax + localTax, noTax: incomeTax + localTax === 0,
        /* 세후 실현수익 = 실현손익 − 총 예상 납부세액 (요약 카드 표시용) */
        netAfterTax: profit - incomeTax - localTax
      };
    }

    var before = calc(realized);
    var after = calc(realized + extra);
    var saving = before.totalTax - after.totalTax;
    var usedDeduction = Math.min(deduction, Math.max(0, realized));
    var gapToDeduction = Math.max(0, deduction - realized);
    var effectiveRate = realized > 0 ? before.totalTax / realized : 0;

    var warnings = [], notes = [];
    if (mode === 'detailed' && realized < 0) {
      warnings.push('총 취득금액과 필요경비가 매도금액보다 커서 실현손실 ' + formatWon(Math.abs(realized)) + '입니다. 같은 해 이익이 난 종목이 있으면 손익통산으로 세금을 줄일 수 있습니다.');
    }
    if (before.noTax && realized > 0) {
      warnings.push('실현손익 ' + formatWon(realized) + '이 기본공제 250만 원 이하라 납부할 세금이 없습니다. 기본공제는 국내 대주주·비상장 주식과 합산해 1년에 한 번만 적용되고, 쓰지 않은 금액은 이월되지 않습니다.');
    }
    if (realized < 0) {
      warnings.push('올해 해외주식은 순손실 ' + formatWon(Math.abs(realized)) + '입니다. 양도소득세 손실은 다음 해로 이월되지 않으니, 같은 해에 이익이 난 종목이 있으면 12월 결제일 전에 함께 통산하세요.');
    }
    if (extra < 0 && saving > 0) {
      warnings.push('추가로 ' + formatWon(Math.abs(extra)) + ' 손실을 실현하면 예상 세액이 ' + formatWon(saving) + ' 줄어 ' + formatWon(after.totalTax) + '이 됩니다.');
    } else if (extra < 0 && saving === 0) {
      warnings.push('추가 손실 ' + formatWon(Math.abs(extra)) + '을 반영해도 이미 과세표준이 0원이라 줄어들 세금이 없습니다. 남은 기본공제는 이월되지 않습니다.');
    } else if (extra > 0) {
      warnings.push('추가 이익 ' + formatWon(extra) + '을 실현하면 예상 세액이 ' + formatWon(Math.abs(saving)) + ' 늘어납니다.');
    }
    notes.push('해외주식 양도소득은 금액과 관계없이 20% 단일 세율입니다. 과세표준 3억 원 초과 25%는 국내 대주주 주식에만 적용됩니다.');
    notes.push('양도차익은 결제일의 기준환율로 원화 환산하고, 매매수수료·제세금은 필요경비로 뺍니다. 증권사별 취득가 산정 방식(이동평균법·선입선출법)에 따라 금액이 달라질 수 있습니다.');
    notes.push('신고는 판 다음 해 5월 1일~31일 확정신고 한 번입니다(예정신고 없음). 증권사 무료 대행 또는 홈택스·손택스에서 신고합니다.');
    notes.push('손실은 같은 해 이익과만 통산되고 다음 해로 이월되지 않습니다. 국내 대주주·비상장 주식 손익이 있으면 합산해 기본공제 250만 원을 한 번만 적용합니다.');
    if (extra !== 0) {
      notes.push('시뮬레이션은 같은 해 해외주식 손익만 반영합니다. 실제 신고에서는 다른 증권사·국내 과세대상 주식 손익을 모두 합쳐야 합니다.');
    }

    var lines = [];
    if (mode === 'detailed') {
      lines.push({ label: '총 매도금액(원화 환산)', value: sales, kind: 'base' });
      lines.push({ label: '총 취득금액', value: -cost, kind: 'deduct' });
      lines.push({ label: '필요경비(수수료·제세금)', value: -expenses, kind: 'deduct' });
    }
    lines.push({ label: '올해 해외주식 실현손익', value: realized, kind: mode === 'detailed' ? 'subtotal' : 'base' });
    lines.push({ label: '기본공제 (연 250만 원)', value: -usedDeduction, kind: 'deduct' });
    lines.push({ label: '과세표준', value: before.taxBase, kind: 'subtotal' });
    lines.push({ label: '양도소득세 (20%)', value: before.incomeTax, kind: 'base' });
    lines.push({ label: '개인지방소득세 (소득세의 10%)', value: before.localTax, kind: 'base' });
    lines.push({ label: '총 예상 납부세액', value: before.totalTax, kind: 'total' });

    return {
      mode: mode,
      inputs: { mode: mode, realized: simpleRealized, sales: sales, cost: cost, expenses: expenses, extraGain: extra },
      realized: realized, sales: sales, cost: cost, expenses: expenses,
      deduction: deduction, usedDeduction: usedDeduction, gapToDeduction: gapToDeduction,
      taxBase: before.taxBase, incomeRate: incomeRate, localRate: localRate,
      incomeTax: before.incomeTax, localTax: before.localTax, totalTax: before.totalTax,
      noTax: before.noTax, effectiveRate: effectiveRate,
      netAfterTax: before.netAfterTax, excess: Math.max(0, realized - deduction),
      extra: extra, after: after, saving: saving,
      warnings: warnings, notes: notes, lines: lines,
      sources: sourceList([
        O.basicDeduction, O.incomeTaxRate, O.localIncomeTaxRate, O.filingPeriod,
        O.lossCarryforward, O.giftSpouseDeduction, O.giftCarryoverYears, O.costMethod
      ])
    };
  }

  return {
    version: P.meta.version,
    policy: P,
    utils: {
      num: num, clamp: clamp, floorTo: floorTo, roundWon: roundWon, roundTo: roundTo,
      formatNum: formatNum, formatWon: formatWon, formatPct: formatPct,
      progressiveTax: progressiveTax, wageDeduction: wageDeduction, marginalRate: marginalRate,
      sourceList: sourceList
    },
    yearEndTax: yearEndTax,
    salary: salary,
    electricity: electricity,
    electricityBill: electricityBill,
    mvno: mvno,
    aiRoi: aiRoi,
    freelancer: freelancer,
    overseas: overseas,
    kpass: kpass,
    overseasStock: overseasStock
  };
});
