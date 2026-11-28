/*!
 * 더실속(TheSilsok) 계산기 공통 UI — V1.2
 * 천 단위 콤마 · 결과 막대 · 공유(개인정보 보호) · 다음 행동 · 출처·검증 표시
 * 외부 라이브러리 없이 순수 DOM만 사용합니다.
 */
(function (root) {
  'use strict';

  var TS = root.TheSilsokEngine;
  if (!TS) { throw new Error('calc-engine.js를 먼저 불러와야 합니다.'); }
  var U = TS.utils;

  function $(id) { return document.getElementById(id); }
  function q(sel, scope) { return (scope || document).querySelector(sel); }
  function qa(sel, scope) { return Array.prototype.slice.call((scope || document).querySelectorAll(sel)); }
  function esc(s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }
  function setText(id, text) { var el = $(id); if (el) { el.textContent = text; } }
  function setHtml(id, html) { var el = $(id); if (el) { el.innerHTML = html; } }
  function show(id, on) { var el = $(id); if (el) { el.hidden = !on; } }
  /** 금액을 읽기 쉬운 단위로 축약한다. 5,400만 원 / 7만 5,000원 / 1억 2,000만 원 */
  function shortWon(n) {
    var v = Math.abs(U.num(n));
    var sign = U.num(n) < 0 ? '-' : '';
    if (v >= 100000000) {
      var eok = Math.floor(v / 100000000);
      var man = Math.round((v % 100000000) / 10000);
      return sign + eok + '억' + (man > 0 ? '\u00A0' + U.formatNum(man) + '만' : '') + '\u00A0원';
    }
    if (v >= 10000) {
      var man2 = v / 10000;
      if (Math.abs(man2 - Math.round(man2)) < 1e-9) { return sign + U.formatNum(man2) + '만\u00A0원'; }
    }
    return U.formatWon(U.num(n));
  }
  /** shortWon 결과를 줄바꿈되지 않는 조각으로 감싼 HTML. setHtml과 함께 쓴다. */
  function shortWonHtml(n) { return '<span class="spl-nowrap">' + esc(shortWon(n)) + '</span>'; }

  /* ─────────────── 천 단위 콤마 입력 ─────────────── */
  function onlyDigits(s) { return String(s == null ? '' : s).replace(/[^\d]/g, ''); }
  function formatCommaValue(el) {
    var raw = el.value;
    if (raw === '' || raw === '-') { return; }
    var neg = raw.charAt(0) === '-';
    var digits = onlyDigits(raw).replace(/^0+(?=\d)/, '');
    if (digits === '') { el.value = neg ? '-' : ''; return; }
    var out = U.formatNum(Number(digits));
    el.value = (neg ? '-' : '') + out;
  }
  function fieldValue(el) {
    if (!el) { return 0; }
    return U.num(el.value);
  }
  function bindComma(els) {
    els.forEach(function (el) {
      if (!el || el.dataset.commaBound) { return; }
      el.dataset.commaBound = '1';
      el.setAttribute('inputmode', 'numeric');
      el.setAttribute('autocomplete', 'off');
      formatCommaValue(el);
      el.addEventListener('input', function () { formatCommaValue(el); });
      el.addEventListener('blur', function () { formatCommaValue(el); });
    });
  }
  function setValue(el, n) {
    if (!el) { return; }
    el.value = el.dataset.comma != null || el.type === 'text' ? U.formatNum(n) : String(n);
  }

  /* ─────────────── 결과 막대 그래프 ─────────────── */
  function bars(containerId, rows) {
    var box = $(containerId);
    if (!box) { return; }
    var max = 1;
    rows.forEach(function (r) { max = Math.max(max, r.total || 0); });
    box.innerHTML = rows.map(function (r) {
      var segs = (r.segments || []).filter(function (s) { return s.value > 0; }).map(function (s) {
        var w = max > 0 ? Math.min(100, (s.value / max) * 100) : 0;
        return '<div class="spl-bar-seg ' + esc(s.cls || '') + '" style="width:' + w.toFixed(2) + '%" title="' + esc(s.name || '') + ' · ' + U.formatWon(s.value) + '"></div>';
      }).join('');
      return '<div class="spl-bar"><div class="spl-bar-top"><span>' + esc(r.label) + '</span>'
        + '<b class="' + esc(r.cls || '') + '">' + U.formatWon(r.total) + '</b></div>'
        + '<div class="spl-bar-track">' + segs + '</div></div>';
    }).join('');
  }

  /* ─────────────── 다음 행동 카드 ─────────────── */
  function next(cfg) {
    var box = $('splNext');
    if (!box) { return; }
    if (cfg.slot) {
      box.setAttribute('data-next-action', cfg.slot);
      box.setAttribute('data-affiliate-slot', cfg.slot);
    }
    setText('splNextTag', cfg.tag || '');
    setText('splNextTitle', cfg.title || '');
    setText('splNextDesc', cfg.desc || '');
    setHtml('splNextList', (cfg.tips || []).map(function (t) { return '<li>' + t + '</li>'; }).join(''));
    setHtml('splNextLinks', (cfg.links || []).map(function (l) {
      return '<a class="spl-next-link" href="' + esc(l[1]) + '">' + esc(l[0]) + ' →</a>';
    }).join(''));
  }

  /* ─────────────── 공유 (민감 정보 URL 노출 금지) ─────────────── */
  var SAFE_PARAMS = ['c', 's', 't', 'a', 'ty', 'ar', 'flex', 'p', 'y', 'o', 'i', 'cu', 'mode'];
  function baseUrl() { return location.origin.replace(/\/$/, '') + location.pathname; }
  function shareUrl(params) {
    var p = new URLSearchParams();
    Object.keys(params || {}).forEach(function (k) {
      if (SAFE_PARAMS.indexOf(k) < 0) { return; }
      var v = params[k];
      if (v == null || v === '') { return; }
      p.set(k, String(v));
    });
    var qs = p.toString();
    return baseUrl() + (qs ? '?' + qs : '');
  }
  function param(key, allowed) {
    var p = new URLSearchParams(location.search);
    var v = p.get(key);
    if (v == null) { return null; }
    if (allowed && allowed.indexOf(v) < 0) { return null; }
    return v;
  }
  function flash(btn, label) {
    if (!btn) { return; }
    if (!btn.getAttribute('data-label')) { btn.setAttribute('data-label', btn.textContent); }
    btn.textContent = label;
    btn.classList.add('done');
    clearTimeout(btn.__timer);
    btn.__timer = setTimeout(function () {
      btn.textContent = btn.getAttribute('data-label');
      btn.classList.remove('done');
    }, 2000);
  }
  function copy(text, btn, label) {
    function ok() { flash(btn, label || '✓ 복사됨'); }
    function fallback() {
      try {
        var ta = document.createElement('textarea');
        ta.value = text;
        ta.setAttribute('readonly', '');
        ta.style.position = 'fixed';
        ta.style.top = '-1000px';
        document.body.appendChild(ta);
        ta.select();
        var done = document.execCommand('copy');
        document.body.removeChild(ta);
        if (done) { ok(); } else { window.prompt('아래 내용을 복사하세요', text); }
      } catch (e) { window.prompt('아래 내용을 복사하세요', text); }
    }
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(text).then(ok, fallback);
    } else { fallback(); }
  }
  function showShareRow(url, note) {
    var row = $('splShareRow');
    if (!row) { return; }
    row.hidden = false;
    row.innerHTML = (note ? '<span class="spl-share-note">' + esc(note) + '</span> ' : '')
      + '공유 링크: <a href="' + esc(url) + '">' + esc(url) + '</a>';
  }
  /** 결과 복사·링크 복사 버튼을 연결한다. getText/shareParams는 매 클릭마다 최신 값을 돌려준다. */
  function bindShare(getText, getParams, note) {
    var copyBtn = $('splCopyResult');
    var linkBtn = $('splCopyLink');
    if (copyBtn) { copyBtn.addEventListener('click', function () { copy(getText(), copyBtn); }); }
    if (linkBtn) {
      linkBtn.addEventListener('click', function () {
        var url = shareUrl(getParams());
        showShareRow(url, note || '입력한 금액은 링크에 담지 않습니다.');
        copy(url, linkBtn, '✓ 링크 복사됨');
        if (history.replaceState) {
          try { history.replaceState(null, '', url.replace(location.origin, '')); } catch (e) {}
        }
      });
    }
  }

  /* ─────────────── 공식 출처 · 검증 상태 ─────────────── */
  var STATUS_LABEL = { effective: '시행 중', confirmed: '확정', proposed: '정부안', expired: '종료' };
  function statusLabel(s) { return STATUS_LABEL[s] || s; }
  function statusPill(s) {
    var label = statusLabel(s);
    var cls = s === 'proposed' ? 'warn' : (s === 'expired' ? 'off' : 'ok');
    return '<span class="spl-pill ' + cls + '">' + esc(label) + '</span>';
  }
  function renderSources(containerId, sources, meta, appliedYear) {
    var box = $(containerId);
    if (!box) { return; }
    var last = meta && meta.lastVerifiedAt ? meta.lastVerifiedAt : (sources[0] && sources[0].lastVerifiedAt);
    var rows = (sources || []).map(function (s) {
      var badge = s.verificationStatus === 'verified'
        ? '<span class="spl-pill ok">공식 확인</span>'
        : '<span class="spl-pill warn">추정·미확인</span>';
      var when = appliedYear || '2026년';
      var from = s.effectiveFrom ? ' · 시행 ' + String(s.effectiveFrom) : '';
      var to = s.effectiveTo ? '~' + String(s.effectiveTo) : '';
      return '<li>' + badge + ' ' + esc(s.source)
        + (s.policyStatus ? ' ' + statusPill(s.policyStatus) : '')
        + '<span class="spl-src-note">적용 ' + esc(when) + from + to + ' · 최종 검증 ' + esc(s.lastVerifiedAt || last) + '</span>'
        + (s.note ? '<span class="spl-src-note">' + esc(s.note) + '</span>' : '')
        + '</li>';
    }).join('');
    box.innerHTML = '<div class="spl-src-head">적용연도 <b>' + esc(appliedYear || '2026년') + '</b> · 최종 검증일 <b>' + esc(last) + '</b> · 값이 <b>추정·미확인</b>인 항목은 공식 원문 확인 전 참고용입니다.</div>'
      + '<ul class="spl-src-list">' + rows + '</ul>';
  }
  function renderNotes(containerId, notes) {
    var box = $(containerId);
    if (!box) { return; }
    box.innerHTML = (notes || []).map(function (n) { return '<li>' + n + '</li>'; }).join('');
  }
  function renderStatuses(containerId, statuses) {
    var box = $(containerId);
    if (!box) { return; }
    box.innerHTML = statuses.map(function (s) {
      return '<div class="spl-stat"><b>' + esc(s.label) + '</b><span>' + esc(s.value) + '</span>' + statusPill(s.status) + '</div>';
    }).join('');
  }

  /* ─────────────── 금액 요약 그리드 ─────────────── */
  function stats(containerId, items) {
    var box = $(containerId);
    if (!box) { return; }
    box.innerHTML = items.map(function (it) {
      return '<div class="spl-tax-box"><b>' + esc(it.label) + '</b><span>' + esc(it.value) + '</span>'
        + (it.note ? '<em class="spl-tax-note">' + esc(it.note) + '</em>' : '') + '</div>';
    }).join('');
  }

  /* ─────────────── 공통 초기화 ─────────────── */
  function initMeta() {
    var meta = $('splVerify');
    if (meta) {
      meta.textContent = '계산 엔진 v' + TS.version + ' · 정책 데이터 최종 검증일 ' + TS.policy.meta.lastVerifiedAt;
    }
  }
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', initMeta);
  } else { initMeta(); }

  root.TSUI = {
    $: $, q: q, qa: qa, esc: esc, setText: setText, setHtml: setHtml, show: show,
    formatNum: U.formatNum, formatWon: U.formatWon, formatPct: U.formatPct, shortWon: shortWon, shortWonHtml: shortWonHtml,
    bindComma: bindComma, fieldValue: fieldValue, setValue: setValue,
    bars: bars, next: next, stats: stats,
    copy: copy, shareUrl: shareUrl, param: param, bindShare: bindShare, showShareRow: showShareRow,
    renderSources: renderSources, renderNotes: renderNotes, renderStatuses: renderStatuses,
    statusPill: statusPill
  };
})(typeof self !== 'undefined' ? self : this);
