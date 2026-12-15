(() => {
  'use strict';
  const id = 'G-XKG9ZVGLJZ';
  const path = document.currentScript.dataset.page;
  if (location.origin !== 'https://hyunan.kr' || !path || !path.startsWith('/')) return;
  const settings = document.getElementById('analytics-settings');
  const choiceKey = 'hyunan.stats.v1';
  const lifetime = 90 * 86400;
  const privacy = !!settings;
  let enabled = false;
  let loaded = false;
  function choice() {
    try {
      const pref = JSON.parse(localStorage.getItem(choiceKey));
      if (pref && pref.until > Date.now() && typeof pref.yes === 'boolean') return pref.yes;
    } catch {}
    return null;
  }
  function source() {
    try {
      const u = new URL(document.referrer);
      if (u.origin === location.origin) return location.origin + '/';
      // Never include private referrer paths, parameters or identifiers.
      if (/(^|\.)(google\.(com|co\.kr)|naver\.com|bing\.com|daum\.net|youtube\.com|instagram\.com|facebook\.com|kakao\.com|t\.co|chatgpt\.com)$/.test(u.hostname)) return u.origin + '/';
    } catch {}
    return '';
  }
  function gtag() { window.dataLayer.push(arguments); }
  function start() {
    if (privacy || loaded) return;
    loaded = enabled = true;
    window.dataLayer = window.dataLayer || [];
    gtag('consent','default',{analytics_storage:'granted', ad_storage:'denied', ad_user_data:'denied', ad_personalization:'denied'});
    gtag('js', new Date());
    gtag('config', id, {
      page_location: location.origin + path,
      page_referrer: source(),
      page_title: document.title,
      allow_google_signals: false,
      allow_ad_personalization_signals: false,
      cookie_expires: lifetime, cookie_update: false, cookie_flags: 'SameSite=Lax;Secure'
    });
    const tag = document.createElement('script');
    tag.async = true;
    tag.referrerPolicy = 'no-referrer';
    tag.src = 'https://www.googletagmanager.com/gtag/js?id=' + id;
    document.head.append(tag);
  }
  function clearCookies() {
    for (const key of ['_ga','_ga_' + id.slice(2)]) {
      for (const domain of ['', '; Domain=hyunan.kr']) document.cookie = key + '=; Max-Age=0; Path=/' + domain;
    }
  }
  function report(name, placement) {
    if (enabled) gtag('event',name,{send_to:id, contact_position:placement, transport_type:'beacon'});
  }
  // Only constant labels and the static, published page URL are used.
  function place(el) {
    for (const [selector, value] of [['.floating-consult','floating'],['.quick-intake','bottom'],['.intake-modal','modal'],['.mobile-sheet','menu'],['.home-hero','hero'],['footer','footer'],['.closing-consult','closing'],['.guide-cta','guide']]) {
      if (el.closest(selector)) return value;
    }
    return 'content';
  }
  let opener = 'content';
  document.addEventListener('click', e => {
    if (!enabled) return;
    const el = e.target.closest('a, [data-intake-open]');
    if (!el) return;
    if (el.hasAttribute('data-intake-open')) {
      // The intake button's own handler prevents default and opens the modal.
      // Observe the resulting state on bubble, after the button has run.
      if (document.getElementById('intakeModal')?.classList.contains('open')) {
        opener = place(el);
        report('consult_open', opener);
      }
      return;
    }
    if (e.defaultPrevented) return;
    if (el.protocol === 'tel:') report('phone_click',place(el));
    else if (el.hostname === 'm.place.naver.com' && el.pathname === '/place/2054503954/ticket') report('naver_booking_click',place(el));
    else if (el.hostname === 'docs.google.com' && el.pathname.endsWith('/viewform')) report('consult_form_link',place(el));
    else if (el.origin === location.origin && el.pathname === '/contact/') report('consult_page_click',place(el));
  });
  // Native validation happens before submit. The independent Forms sheet confirms receipt.
  document.getElementById('intakeForm')?.addEventListener('submit', event => {
    if (!event.defaultPrevented) report('consult_submit',opener);
  });
  const panel = settings || document.createElement('aside');
  const status = () => choice() === true ? '허용' : choice() === false ? '거부' : '미선택';
  function options() {
    panel.className = privacy ? 'stats-preference' : 'stats-prompt';
    panel.setAttribute('aria-label', '방문 통계 쿠키 설정');
    panel.setAttribute('data-nosnippet','');
    panel.innerHTML = privacy ? '<span role="status"></span>' :
      '<span>방문 통계에 쿠키를 사용할까요? <a href="/privacy/#analytics" target="_blank" rel="noopener">자세히</a></span>';
    if (privacy) panel.firstChild.textContent = '현재 설정 · ' + status();
    for (const yes of [false,true]) {
      const button = document.createElement('button');
      button.type = 'button';
      button.textContent = yes ? '허용' : '거부';
      button.addEventListener('click', () => {
        let saved = true;
        try {
          localStorage.setItem(choiceKey, JSON.stringify({yes, until:Date.now()+lifetime*1000}));
        } catch { saved = false; }
        if (yes) start(); else clearCookies();
        if (!privacy) panel.remove();
        else panel.firstChild.textContent = saved ? '현재 설정 · ' + status() : '브라우저에서 설정을 저장할 수 없습니다.';
      });
      panel.append(button);
    }
    if (!privacy) document.body.append(panel);
  }
  function sync() {
    const pref = choice();
    if (privacy) { options(); return; }
    if (pref !== null) panel.remove();
    if (pref !== true && loaded) {
      enabled = false;
      window['ga-disable-' + id] = true;
      clearCookies();
    } else if (pref === true) {
      window['ga-disable-' + id] = false;
      enabled = true;
      start();
    }
    if (pref === null && !panel.isConnected) options();
  }
  window.addEventListener('storage',event=>{ if (!event.key || event.key===choiceKey) sync(); });
  window.addEventListener('pageshow',event=>{ if (event.persisted) sync(); });
  sync();
})();
