/* 맨 위로(↑) 플로팅 버튼 — 더실속 전 페이지 공통
 * · 스크롤을 THRESHOLD 이상 내렸을 때만 부드럽게 나타난다(visibility+opacity 전환)
 * · 클릭하면 페이지 최상단으로 부드럽게 스크롤한다(모션 최소화 설정이면 즉시 이동)
 * · 계산기 하단 고정 요약 바를 가리지 않도록 위치는 CSS(site.css)가 정한다
 * · 접근성: 숨김 상태는 aria-hidden=true·tabindex=-1, 보이면 초점을 받을 수 있다
 */
(function () {
  if (document.getElementById('to-top')) { return; }

  var btn = document.createElement('button');
  btn.type = 'button';
  btn.id = 'to-top';
  btn.className = 'to-top';
  btn.setAttribute('aria-label', '맨 위로 이동');
  btn.setAttribute('aria-hidden', 'true');
  btn.tabIndex = -1;
  btn.innerHTML = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1"'
    + ' stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false">'
    + '<path d="M12 19.5V5"/><path d="m5.5 11.5 6.5-6.5 6.5 6.5"/></svg>';

  var THRESHOLD = 480;
  var ticking = false;
  var on = false;

  function sync() {
    ticking = false;
    var next = (window.pageYOffset || document.documentElement.scrollTop || 0) > THRESHOLD;
    if (next === on) { return; }
    on = next;
    btn.classList.toggle('is-on', on);
    btn.setAttribute('aria-hidden', on ? 'false' : 'true');
    btn.tabIndex = on ? 0 : -1;
  }

  function requestSync() {
    if (ticking) { return; }
    ticking = true;
    if (window.requestAnimationFrame) { window.requestAnimationFrame(sync); } else { setTimeout(sync, 16); }
  }

  btn.addEventListener('click', function () {
    var reduce = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    window.scrollTo({ top: 0, behavior: reduce ? 'auto' : 'smooth' });
    /* 모션 최소화·구형 브라우저에서도 확실히 올라가게 한다 */
    if (reduce) { btn.blur(); }
  });

  window.addEventListener('scroll', requestSync, { passive: true });
  window.addEventListener('resize', requestSync, { passive: true });

  document.body.appendChild(btn);
  sync();
})();
