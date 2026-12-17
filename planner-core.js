/* Shared by index.html and plan.html: API calls, itinerary rendering, PDF export, share links. */
var FMPlanner = (function () {
  var API = 'https://fifamap-ai.customercareblackaiser.workers.dev/api/';
  var ERRORS = {
    free_limit: 'You have used today\'s free messages.',
    ip_limit: 'Too many requests from this network today. Please try again tomorrow.',
    pass_limit: 'You have reached today\'s limit for this pass. It resets tomorrow.',
    partner_limit: 'This planner has reached its limit for today. Please try again tomorrow.',
    busy: 'The planner is very busy today. Please try again tomorrow.',
    not_paid: 'That payment has not completed yet.',
  };
  var store = {
    get: function (k) { try { return JSON.parse(localStorage.getItem('fm_' + k)); } catch (e) { return null; } },
    set: function (k, v) { try { localStorage.setItem('fm_' + k, JSON.stringify(v)); } catch (e) {} },
    del: function (k) { try { localStorage.removeItem('fm_' + k); } catch (e) {} }
  };
  function esc(s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }
  async function call(path, body) {
    var r;
    try {
      r = await fetch(API + path, body ? { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(body) } : {});
    } catch (e) { throw Object.assign(new Error('The planner could not be reached. Please try again.'), { code: 'offline' }); }
    var data = await r.json().catch(function () { return {}; });
    if (!r.ok) throw Object.assign(new Error(ERRORS[data.error] || 'The planner is unavailable right now. Please try again in a minute.'), { code: data.error });
    return data;
  }
  function visitor() {
    var v = store.get('visitor');
    if (!v) { v = crypto.randomUUID(); store.set('visitor', v); }
    return v;
  }
  /* Passes: {kind, exp, pass, sid}. Monthly passes are short-lived and renew themselves here. */
  async function unlock(sessionId) {
    var p = await call('unlock', { sessionId: sessionId });
    p.sid = sessionId;
    store.set('pass', p);
    return p;
  }
  async function currentPass() {
    var p = store.get('pass');
    if (!p) return null;
    if (p.exp > Date.now() + 36e5) return p;
    try { return await unlock(p.sid); } catch (e) {
      if (e.code === 'offline') return p.exp > Date.now() ? p : null;
      store.del('pass');
      return null;
    }
  }
  async function plan(opts) {
    var p = await currentPass();
    return call('plan', Object.assign({ visitor: visitor(), pass: p && p.pass }, opts));
  }
  function dayLabel(date, lang) {
    if (!date) return '';
    return new Date(date + 'T12:00:00').toLocaleDateString(lang || 'en', { weekday: 'short', day: 'numeric', month: 'short' });
  }
  function daysHtml(days, lang) {
    var unchecked = false;
    var html = days.map(function (d) {
      return '<section class="fm-day' + (d.locked ? ' fm-locked' : '') + '"><h3>' +
        esc([dayLabel(d.date, lang), d.city].filter(Boolean).join(' · ')) +
        (d.locked ? ' <span class="fm-tag">Included in your tour</span>' : '') + '</h3>' +
        (d.title ? '<p class="fm-title">' + esc(d.title) + '</p>' : '') + '<ul>' +
        d.items.map(function (i) {
          var flag = i.place && !i.inGuide; if (flag) unchecked = true;
          return '<li>' + (i.time ? '<b>' + esc(i.time) + '</b> ' : '') + esc(i.text) + (flag ? ' *' : '') + '</li>';
        }).join('') + '</ul></section>';
    }).join('');
    return html + (unchecked ? '<p class="fm-note">* Suggested by AI and not in our city guide. Check that it is open before you go.</p>' : '');
  }
  var CSS = '.fm-day{border-left:3px solid var(--fm,#c8102e);padding:.2rem 0 .2rem .9rem;margin:1rem 0;break-inside:avoid}' +
    '.fm-day h3{font-size:1rem;margin:0}.fm-title{margin:.2rem 0;font-weight:600}.fm-day ul{margin:.3rem 0;padding-left:1.1rem}.fm-day li{margin:.25rem 0}' +
    '.fm-locked{background:rgba(127,127,127,.12)}.fm-tag{font-size:.72rem;font-weight:600;border:1px solid currentColor;border-radius:99px;padding:.05rem .5rem;white-space:nowrap}' +
    '.fm-note{font-size:.8rem;opacity:.8}';
  function print(thePlan, brand, lang) {
    var w = window.open('', '_blank');
    if (!w) throw new Error('Please allow pop-ups to save your PDF.');
    var name = brand ? brand.name : 'FIFAMap.org';
    var color = brand ? brand.color : '#c8102e';
    w.document.write('<!DOCTYPE html><html lang="' + esc(lang || 'en') + '"' + (lang === 'ar' ? ' dir="rtl"' : '') + '><head><meta charset="utf-8"><title>' + esc(name) + ' itinerary</title><style>' +
      'body{font-family:Arial,sans-serif;max-width:700px;margin:2rem auto;padding:0 1rem;color:#1a1a2e;line-height:1.5;--fm:' + esc(color) + '}' +
      'header{border-bottom:3px solid var(--fm);padding-bottom:.8rem}header img{max-height:56px;max-width:220px}h1{font-size:1.4rem;margin:.4rem 0 0}' +
      'footer{margin-top:2rem;font-size:.8rem;color:#555}' + CSS + '</style></head><body><header>' +
      (brand && brand.logo ? '<img src="' + esc(brand.logo) + '" alt="' + esc(name) + '">' : '') + '<h1>' + esc(name) + ' itinerary</h1></header>' +
      daysHtml(thePlan.days, lang) + '<footer>' + esc(brand ? (brand.email || brand.name) : 'FIFAMap.org is an independent fan-planning site and is not affiliated with FIFA.') +
      '</footer></body></html>');
    w.document.close();
    w.onload = function () { w.print(); };
    setTimeout(function () { w.print(); }, 1200);
  }
  async function share(thePlan, partner) {
    var r = await call('trips', { plan: thePlan, partner: partner });
    return location.origin + '/plan.html?trip=' + r.id;
  }
  var st = document.createElement('style'); st.textContent = CSS; document.head.appendChild(st);
  return { call: call, plan: plan, unlock: unlock, currentPass: currentPass, daysHtml: daysHtml, print: print, share: share, esc: esc, store: store };
})();
