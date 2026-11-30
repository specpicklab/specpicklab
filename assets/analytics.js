/*!
 * 더실속(TheSilsok) GA4 계측 — V1.3 (개인정보 보호형)
 * ==================================================================
 * 원칙
 *  1) 화이트리스트 방식. 아래 EVENTS 에 정의한 이벤트·파라미터 외에는
 *     어떤 값도 외부로 나가지 않는다(기본 차단).
 *  2) 연봉·소득·세금·월세·기기값·지출 같은 민감 입력값은 파라미터 이름과
 *     값 양쪽에서 걸러낸다. 4자리 이상 숫자(금액)는 이름이 허용돼도 버린다.
 *  3) URL 쿼리스트링은 읽지 않는다. 페이지 식별은 경로(pathname)만 쓴다.
 *     page_view 도 origin+pathname 으로만 보내고, 모든 이벤트의 기본
 *     page_location 도 같은 값으로 덮어써 쿼리스트링(검색어·utm 등)이
 *     GA4 로 나가지 않게 한다.
 *  4) GA4 측정 ID가 비어 있으면 네트워크 요청을 전혀 만들지 않는다(안전 비활성).
 *     MEASUREMENT_ID 에 "G-XXXXXXXXXX" 형식을 넣는 순간부터 동작한다.
 *     현재 값: G-PJ63RD7FCL (더실속, GA4 계정 "실속 패밀리 (더실속·실속플러스)").
 *
 * 배포
 *   - 이 파일 하나만 고치면 전 페이지에 적용된다(<script src="/assets/analytics.js" defer>).
 *   - 페이지별로 다른 ID를 쓰려면 <meta name="ga4-measurement-id" content="G-..."> 를 둔다.
 *
 * 이벤트
 *   page_view                {page_location, page_title}   ← 페이지당 1회(쿼리 없음)
 *   calculator_view          {page_type, calculator}
 *   calculation_completed    {page_type, calculator, inputs_changed}
 *   preset_selected          {page_type, calculator, preset}
 *   result_shared            {page_type, calculator, method}
 *   related_calculator_clicked {page_type, calculator, target}
 *   guide_clicked            {page_type, calculator, guide}
 *   family_link_click        {from_site, to_site, placement}
 */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) {
    module.exports = factory();
  } else {
    var api = factory();
    var inst = api.create();
    root.TSAnalytics = inst;
    if (typeof document !== 'undefined') {
      if (document.readyState === 'loading') { document.addEventListener('DOMContentLoaded', inst.init); }
      else { inst.init(); }
    }
  }
})(typeof self !== 'undefined' ? self : this, function () {
  'use strict';

  /* ── 설정 ─────────────────────────────────────────────── */
  var MEASUREMENT_ID = 'G-PJ63RD7FCL'; /* 더실속 GA4 웹 스트림 — 빈 값이면 전송하지 않음 */
  var MAX_PARAM_LEN = 40;
  var MAX_QUEUE = 50;

  /* ── 허용 목록 ─────────────────────────────────────────── */
  var CALCULATORS = [
    'mvno-phone-tco', 'ac-electricity', 'ai-roi', 'freelancer-tax',
    'overseas-tax', 'year-end-tax', 'salary-2027', 'kpass-transit', 'overseas-stock-tax'
  ];
  var GUIDES = [
    'mvno-switching-checklist', 'mvno-self-activation-penalty', 'selfbuy-mvno-vs-carrier-tco-24',
    'electricity-saving-cashback', 'seasonal-electricity-tier-guide',
    'ai-subscription-audit', 'ai-subscription-cost-cutting',
    'freelancer-may-tax-refund', 'hometax-simple-expense-refund',
    'year-end-tax-refund-checklist', 'pension-irp-tax-credit-2026', 'rent-tax-credit-card-ratio-2026',
    '2027-salary-insurance-changes', '2027-salary-take-home-table', '2027-youth-tax-benefits-guide',
    'overseas-shopping-duty-free', 'pccc-customs-clearance-cases'
  ];
  var PAGE_TYPES = ['calculator', 'guide', 'hub', 'glossary', 'about', 'contact', 'legal', 'other'];

  var EVENTS = {
    calculator_view: ['page_type', 'calculator'],
    calculation_completed: ['page_type', 'calculator', 'inputs_changed'],
    preset_selected: ['page_type', 'calculator', 'preset'],
    result_shared: ['page_type', 'calculator', 'method'],
    related_calculator_clicked: ['page_type', 'calculator', 'target'],
    guide_clicked: ['page_type', 'calculator', 'guide'],
    family_link_click: ['from_site', 'to_site', 'placement']
  };

  /* 패밀리 사이트 이동은 상수 두 값만 쓴다(자유 입력 없음). */
  var FAMILY_SITES = ['thesilsok', 'silsokplus'];

  var ALLOWED_VALUES = {
    page_type: PAGE_TYPES,
    method: ['copy', 'link', 'image'],
    preset: ['a', 'b', 'c', 'd', 'default', 'reset', 'quick', 'custom', 'other'],
    calculator: CALCULATORS,
    guide: GUIDES,
    target: CALCULATORS,
    from_site: FAMILY_SITES,
    to_site: FAMILY_SITES,
    placement: ['footer']
  };

  /* 이름에 이런 단어가 들어간 파라미터는 이벤트 정의에 있어도 버린다. */
  var SENSITIVE_NAME = /(salary|income|wage|rent|tax|price|amount|fee|cost|spend|debt|loan|deposit|asset|money|won|budget|age|birth|phone|email|name|addr|device|subsid|value|query|search)/i;

  /* 위 정규식에 걸리는 단어가 들어 있지만 값이 고정 목록으로만 검증되는 키. */
  var SAFE_KEYS = { page_type: 1, calculator: 1, guide: 1, target: 1, method: 1, preset: 1, inputs_changed: 1, from_site: 1, to_site: 1, placement: 1 };

  /* 값 자체가 금액·식별번호로 보이면 버린다(4자리 이상 숫자). */
  var NUMERIC_VALUE = /^[\d,.\-+ ]+$/;

  function isSensitiveName(k) { return SENSITIVE_NAME.test(String(k)); }

  function looksLikeAmount(v) {
    var s = String(v);
    if (!NUMERIC_VALUE.test(s)) { return false; }
    var digits = s.replace(/[^\d]/g, '');
    return digits.length >= 4;
  }

  /**
   * 이벤트 이름과 파라미터를 검증해 전송 가능한 형태로만 돌려준다.
   * 허용되지 않은 이벤트면 null. 허용되지 않은 파라미터는 조용히 버린다.
   */
  function sanitize(eventName, params) {
    var allowed = EVENTS[eventName];
    if (!allowed) { return null; }
    var out = {};
    var src = params || {};
    Object.keys(src).forEach(function (k) {
      if (allowed.indexOf(k) < 0) { return; }
      if (!SAFE_KEYS[k] && isSensitiveName(k)) { return; }
      var v = src[k];
      if (v === null || v === undefined || v === '') { return; }
      var s = String(v);
      if (looksLikeAmount(s)) { return; }
      if (s.length > MAX_PARAM_LEN) { s = s.slice(0, MAX_PARAM_LEN); }
      if (ALLOWED_VALUES[k] && ALLOWED_VALUES[k].indexOf(s) < 0) { return; }
      if (k === 'inputs_changed') {
        if (!/^\d{1,2}$/.test(s)) { return; }
        var n = Number(s);
        s = String(n > 20 ? 20 : n);
      }
      out[k] = s;
    });
    return out;
  }

  /**
   * 현재 경로만으로 페이지 문맥을 만든다. location.search 는 절대 읽지 않는다.
   * @param {string} pathname 예: '/tools/salary-2027-calculator'
   */
  function pageContext(pathname) {
    var p = String(pathname || '/').split('?')[0].split('#')[0];
    var m = p.match(/^\/tools\/([a-z0-9-]+)/);
    if (m) {
      var c = m[1].replace(/-calculator$/, '');
      return {
        page_type: 'calculator',
        calculator: CALCULATORS.indexOf(c) >= 0 ? c : null
      };
    }
    m = p.match(/^\/guides\/([a-z0-9-]+)/);
    if (m) {
      return { page_type: 'guide', guide: GUIDES.indexOf(m[1]) >= 0 ? m[1] : null };
    }
    if (p === '/' || p === '' || /^\/index\.html$/.test(p)) { return { page_type: 'hub' }; }
    if (/^\/glossary/.test(p)) { return { page_type: 'glossary' }; }
    if (/^\/about/.test(p)) { return { page_type: 'about' }; }
    if (/^\/contact/.test(p)) { return { page_type: 'contact' }; }
    if (/^\/(privacy|terms)/.test(p)) { return { page_type: 'legal' }; }
    return { page_type: 'other' };
  }

  function validId(id) { return /^G-[A-Z0-9]{4,20}$/i.test(String(id || '')); }

  /**
   * 계측기 인스턴스를 만든다. 테스트에서는 가짜 root·document·id를 넣어 검증한다.
   */
  function create(env) {
    env = env || {};
    var win = env.window || (typeof window !== 'undefined' ? window : null);
    var doc = env.document || (typeof document !== 'undefined' ? document : null);
    var id = env.measurementId !== undefined ? env.measurementId : MEASUREMENT_ID;
    if (!id && doc) {
      var meta = doc.querySelector && doc.querySelector('meta[name="ga4-measurement-id"]');
      if (meta && meta.getAttribute('content')) { id = meta.getAttribute('content'); }
    }
    var queue = [];
    var sent = [];
    var loaded = false;

    function pathname() {
      if (win && win.location && win.location.pathname) { return win.location.pathname; }
      if (doc && doc.location && doc.location.pathname) { return doc.location.pathname; }
      return '/';
    }

    /** 쿼리스트링·해시를 뺀 페이지 주소. 예: https://thesilsok.com/tools/salary-2027-calculator */
    function cleanLocation() {
      var loc = (win && win.location) || (doc && doc.location) || {};
      var origin = loc.origin || (loc.protocol && loc.host ? loc.protocol + '//' + loc.host : 'https://thesilsok.com');
      return origin + String(loc.pathname || '/').split('?')[0].split('#')[0];
    }

    function pageTitle() {
      var t = (doc && doc.title) || '';
      return String(t).trim().slice(0, 100);
    }

    function loadGtag() {
      if (loaded || !validId(id) || !win || !doc) { return; }
      loaded = true;
      win.dataLayer = win.dataLayer || [];
      if (typeof win.gtag !== 'function') {
        win.gtag = function () { win.dataLayer.push(arguments); };
      }
      win.gtag('js', new Date());
      /* send_page_view:false → 자동 page_view 를 끄고 아래 sendPageView() 한 번만 보낸다.
         page_location/page_title 을 여기서 고정해, 이후 모든 이벤트의 기본값도 쿼리 없는 주소가 된다. */
      win.gtag('config', id, {
        send_page_view: false,
        anonymize_ip: true,
        page_location: cleanLocation(),
        page_title: pageTitle()
      });
      var s = doc.createElement('script');
      s.async = true;
      s.src = 'https://www.googletagmanager.com/gtag/js?id=' + encodeURIComponent(id);
      (doc.head || doc.documentElement).appendChild(s);
    }

    /** 이벤트 1건을 검증해 전송(또는 큐에 기록)한다. 반환값은 실제 전송한 파라미터. */
    function track(eventName, params) {
      var clean = sanitize(eventName, params);
      if (!clean) { return null; }
      var record = { event: eventName, params: clean };
      if (!validId(id)) {
        if (queue.length < MAX_QUEUE) { queue.push(record); }
        return clean;
      }
      loadGtag();
      if (win && typeof win.gtag === 'function') {
        win.gtag('event', eventName, clean);
        sent.push(record);
      }
      return clean;
    }

    /** page_view 1회 전송. 측정 ID가 없으면 아무 것도 하지 않는다. */
    function sendPageView() {
      if (!validId(id) || !win) { return null; }
      loadGtag();
      if (typeof win.gtag !== 'function') { return null; }
      var payload = { page_location: cleanLocation(), page_title: pageTitle() };
      win.gtag('event', 'page_view', payload);
      return payload;
    }

    /** 계산기 입력 변화 수를 20 이하 정수 문자열로 만든다. */
    function countInputs(n) { return String(Math.max(0, Math.min(20, Number(n) || 0))); }

    function init() {
      if (!doc || !doc.addEventListener) { return; }
      var ctx = pageContext(pathname());
      var base = { page_type: ctx.page_type };
      if (ctx.calculator) { base.calculator = ctx.calculator; }

      /* 페이지뷰는 페이지당 정확히 1회(자동 page_view 는 config 에서 꺼 둠) */
      sendPageView();

      if (ctx.page_type === 'calculator') {
        track('calculator_view', base);
        // 입력이 멈추면 계산 완료로 집계(값 자체는 보내지 않고 개수만 센다)
        var touched = {};
        var timer = null;
        doc.addEventListener('input', function (ev) {
          var el = ev.target;
          if (!el || !el.closest) { return; }
          if (!el.closest('.spl-calc, .spl-calc-wrap, .spl-field, form')) { return; }
          if (el.id) { touched[el.id] = 1; }
          clearTimeout(timer);
          timer = setTimeout(function () {
            var payload = { page_type: 'calculator', calculator: ctx.calculator };
            var n = countInputs(Object.keys(touched).length);
            if (n !== '0') { payload.inputs_changed = n; }
            track('calculation_completed', payload);
          }, 700);
        }, true);
        doc.addEventListener('change', function (ev) {
          var el = ev.target;
          if (!el || !el.closest) { return; }
          if (!el.closest('.spl-calc, .spl-calc-wrap, .spl-field, form')) { return; }
          if (el.id) { touched[el.id] = 1; }
        }, true);
      }

      doc.addEventListener('click', function (ev) {
        var el = ev.target;
        if (!el || !el.closest) { return; }
        var shareBtn = el.closest('#splCopyResult, #splCopyLink, #splSaveImage');
        if (shareBtn) {
          var method = shareBtn.id === 'splCopyResult' ? 'copy'
            : shareBtn.id === 'splCopyLink' ? 'link' : 'image';
          var p = { page_type: ctx.page_type, method: method };
          if (ctx.calculator) { p.calculator = ctx.calculator; }
          track('result_shared', p);
          return;
        }
        var presetBtn = el.closest('[data-preset], [data-p], .spl-presets .spl-chip');
        if (presetBtn) {
          var raw = presetBtn.getAttribute('data-preset') || presetBtn.getAttribute('data-p') || 'custom';
          var p2 = { page_type: ctx.page_type, preset: ALLOWED_VALUES.preset.indexOf(raw) >= 0 ? raw : 'custom' };
          if (ctx.calculator) { p2.calculator = ctx.calculator; }
          track('preset_selected', p2);
          return;
        }
        var family = el.closest('[data-family-link]');
        if (family) {
          // 패밀리 사이트 이동 — 상수 값만 보낸다(사용자 입력·URL 파라미터 없음)
          track('family_link_click', {
            from_site: 'thesilsok',
            to_site: 'silsokplus',
            placement: family.getAttribute('data-family-placement') || 'footer'
          });
          return;
        }
        var link = el.closest('a[href]');
        if (!link) { return; }
        var href = link.getAttribute('href') || '';
        var m = href.match(/^\/tools\/([a-z0-9-]+)/);
        if (m) {
          var slug = m[1].replace(/-calculator$/, '');
          if (CALCULATORS.indexOf(slug) >= 0) {
            var p3 = { page_type: ctx.page_type, target: slug };
            if (ctx.calculator) { p3.calculator = ctx.calculator; }
            track('related_calculator_clicked', p3);
          }
          return;
        }
        m = href.match(/^\/guides\/([a-z0-9-]+)/);
        if (m && GUIDES.indexOf(m[1]) >= 0) {
          var p4 = { page_type: ctx.page_type, guide: m[1] };
          if (ctx.calculator) { p4.calculator = ctx.calculator; }
          track('guide_clicked', p4);
        }
      }, true);
    }

    return {
      version: '1.3.1',
      measurementId: id || '',
      enabled: validId(id),
      events: Object.keys(EVENTS),
      calculators: CALCULATORS.slice(),
      guides: GUIDES.slice(),
      track: track,
      sendPageView: sendPageView,
      sanitize: sanitize,
      pageContext: pageContext,
      countInputs: countInputs,
      init: init,
      debug: function () { return { queued: queue.slice(), sent: sent.slice(), enabled: validId(id) }; }
    };
  }

  return { create: create, sanitize: sanitize, pageContext: pageContext, EVENTS: EVENTS, CALCULATORS: CALCULATORS, GUIDES: GUIDES, validId: validId };
});
