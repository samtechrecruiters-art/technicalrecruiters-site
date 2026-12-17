// Basic consent mode. Do not load Google's tag before a visitor chooses analytics.
(() => {
  'use strict';
  const id = 'G-3BC0TMYKMD';
  const key = 'technical-recruiters.analytics.v1';
  const lifetime = 180 * 86400000;
  const settings = document.getElementById('analytics-settings');
  const canonical = document.querySelector('link[rel=canonical]')?.href;
  const site = 'https://technicalrecruiters.biz';
  if (location.origin !== site || !canonical?.startsWith(site + '/') || !/^G-[A-Z0-9]+$/.test(id)) return;

  let active = false, loaded = false;
  function saved() {
    try {
      const value = JSON.parse(localStorage.getItem(key));
      if (value && value.until > Date.now() && ['yes','no'].includes(value.choice)) return value.choice;
    } catch {}
    return '';
  }
  function source() {
    const ref = window.recruitingReferral?.();
    return ['ChatGPT','Claude','Grok'].includes(ref) ? ref : '';
  }
  function referrer() {
    try {
      const url = new URL(document.referrer);
      if (/^https?:$/.test(url.protocol)) return url.origin + '/';
    } catch {}
    return '';
  }
  // Use the site's static canonical URL. Never pass form objects, link text,
  // URL fragments, raw campaign strings, search terms or contact fields.
  function tag() { window.dataLayer.push(arguments); }
  function start() {
    if (active) return;
    active = true;
    window['ga-disable-' + id] = false;
    window.dataLayer = window.dataLayer || [];
    window.gtag = tag;
    const mode = { analytics_storage:'granted', ad_storage:'denied',
      ad_personalization:'denied', ad_user_data:'denied' };
    tag('consent', loaded ? 'update' : 'default', mode);
    if (loaded) return;
    loaded = true;
    tag('js', new Date());
    const config = { page_location:canonical, page_referrer:referrer(),
      allow_google_signals:false, allow_ad_personalization_signals:false,
      cookie_expires:15552000, cookie_update:false, send_page_view:false };
    const ai = source();
    if (ai && !config.page_referrer.startsWith(site + '/')) {
      config.campaign_source = ai.toLowerCase();
      config.campaign_medium = 'referral';
    }
    tag('config', id, config);
    tag('event', 'page_view', {send_to:id, page_location:canonical,
      page_referrer:config.page_referrer, page_title:document.title});
    const script = document.createElement('script');
    script.async = true;
    script.referrerPolicy = 'origin';
    script.src = 'https://www.googletagmanager.com/gtag/js?id=' + id;
    document.head.append(script);
  }
  function stop() {
    window['ga-disable-' + id] = true;
    if (active) tag('consent','update',{analytics_storage:'denied'});
    active = false;
    for (const name of ['_ga','_ga_' + id.slice(2)]) {
      for (const domain of ['', '; Domain=technicalrecruiters.biz']) {
        document.cookie = name + '=; Max-Age=0; Path=/; Secure; SameSite=Lax' + domain;
      }
    }
  }
  const panel = settings || document.createElement('div');
  if (!settings) {
    panel.id = 'analytics-choice';
    panel.setAttribute('role','region');
    panel.setAttribute('aria-label','Optional analytics');
    panel.innerHTML = '<p>May we use Google Analytics cookies to measure visits and clicks? <a href="/privacy/">Privacy</a></p>';
    document.body.append(panel);
  }
  const buttons = document.createElement('div');
  buttons.className = 'analytics-buttons';
  buttons.innerHTML = '<button type="button" data-choice="no">Decline</button><button type="button" data-choice="yes">Allow analytics</button>';
  panel.append(buttons);
  function render(choice) {
    if (choice === 'yes') start();
    else if (choice === 'no' || active) stop();
    if (settings) {
      settings.querySelector('[role=status]').textContent = choice === 'yes'
        ? 'Analytics is enabled in this browser.' : 'Analytics is off in this browser.';
      for (const button of buttons.querySelectorAll('button')) {
        button.setAttribute('aria-pressed', String(button.dataset.choice === choice));
      }
    } else panel.hidden = Boolean(choice);
  }
  buttons.addEventListener('click', event => {
    const choice = event.target.dataset.choice;
    if (!['yes','no'].includes(choice)) return;
    try { localStorage.setItem(key, JSON.stringify({choice,until:Date.now()+lifetime})); } catch {}
    render(choice);
    if (settings && saved() !== choice) {
      settings.querySelector('[role=status]').textContent += ' Your browser could not save this choice for other pages.';
    }
  });
  window.addEventListener('storage', e => { if (e.key === key || e.key === null) render(saved()); });
  window.addEventListener('pageshow', e => { if (e.persisted) render(saved()); });

  const events = new Set(['start_search_click','employer_cta_click','candidate_cta_click','employer_form_open',
    'candidate_form_open','generate_lead','candidate_inquiry']);
  const pages = new Set(['/','/about/','/placements/','/hire/','/privacy/',
    '/hire/forward-deployed-engineers/','/hire/founding-bizops/','/hire/chief-of-staff/',
    '/hire/gtm-and-growth/','/hire/implementation-and-solutions/','/hire/software-engineers/']);
  function measure(event, page) {
    if (!active || !events.has(event)) return;
    try {
      const data = {send_to:id, page_location:canonical,
        content_group:pages.has(page) ? page : new URL(canonical).pathname};
      const ai = source();
      if (ai) data.referral_source = ai;
      tag('event',event,data);
    } catch {} // Measurement must never affect form delivery.
  }
  window.trMeasure = measure;
  document.addEventListener('click', e => {
    const link = e.target.closest?.('a[href]');
    if (!link || link.origin !== site) return;
    if (/^#company-form(\/|$)/.test(link.hash)) {
      const start = link.textContent?.trim().toLowerCase() === 'start a search';
      measure(start ? 'start_search_click' : 'employer_cta_click');
    }
    if (/^#(candidate-form|candidates)$/.test(link.hash)) measure('candidate_cta_click');
  }, true);
  render(saved());
})();
