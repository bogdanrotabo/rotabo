// Keep official profile links separate from share actions and the token bot.
document.querySelectorAll('.rotabo-top-origin .rotabo-top-tt').forEach(tiktok => {
  if (tiktok.parentElement.querySelector('.rotabo-top-tg')) return;
  const telegram = tiktok.cloneNode(false);
  telegram.removeAttribute('id');
  telegram.className = 'rotabo-top-tg';
  telegram.href = 'https://t.me/rotabotoken';
  telegram.setAttribute('aria-label', 'Rotabo on Telegram (@rotabotoken)');
  telegram.title = '@rotabotoken';
  telegram.style.background = '#006da3';
  telegram.innerHTML = '<svg aria-hidden="true" width="14" height="14" viewBox="0 0 24 24" fill="currentColor"><path d="M21.8 3.2 2.4 10.7c-1.5.6-1.5 1.4-.3 1.8l5 1.6L18.7 7c.5-.3.9-.1.5.3L9.8 16l-.4 5 3.3-3.2 5.2 3.8c1 .5 1.7.2 2-1l3.4-15.9c.3-1.3-.4-2-1.5-1.5Z"/></svg>Telegram';
  const facebook = tiktok.cloneNode(false);
  facebook.removeAttribute('id');
  facebook.className = 'rotabo-top-fb';
  facebook.href = 'https://www.facebook.com/support.rotaboapp';
  facebook.setAttribute('aria-label', 'Rotabo App on Facebook');
  facebook.title = 'Rotabo App';
  facebook.style.background = '#145ac2';
  facebook.innerHTML = '<svg aria-hidden="true" width="14" height="14" viewBox="0 0 24 24" fill="currentColor"><path d="M14 23V13h3.4l.6-4h-4V6.5C14 5.4 14.4 5 16 5h2V1.4C17.3 1.2 16 1 14.6 1 11.4 1 9.5 3 9.5 6.3V9H6v4h3.5v10Z"/></svg>Facebook';
  const discord = tiktok.cloneNode(false);
  discord.removeAttribute('id');
  discord.className = 'rotabo-top-discord';
  discord.href = 'https://discord.gg/kKAgBZnjv';
  discord.setAttribute('aria-label', 'Discord (Rotabo)');
  discord.title = 'Rotabo';
  discord.style.background = '#4852cc';
  discord.textContent = 'Discord';
  const reddit = discord.cloneNode(false);
  reddit.className = 'rotabo-top-reddit';
  reddit.href = 'https://www.reddit.com/user/Rotabo-App/';
  reddit.setAttribute('aria-label', 'Reddit (u/Rotabo-App)');
  reddit.title = 'u/Rotabo-App';
  reddit.style.background = '#b33908';
  reddit.textContent = 'Reddit';
  tiktok.after(telegram, facebook, discord, reddit);
});

// Keep the support mailbox available across localized footers.
(() => {
  const contact = document.querySelector('footer a[href="mailto:rotaboapp@gmail.com"]');
  if (!contact || contact.parentElement.querySelector('a[href="mailto:support@rotabo.app"]')) return;
  const support = document.createElement('a');
  support.href = 'mailto:support@rotabo.app';
  support.dir = 'ltr';
  support.textContent = 'support@rotabo.app';
  if (contact.closest('.nb-contact-line')) contact.after(document.createElement('br'), support);
  else contact.after(support);
})();

(() => {
  'use strict';
  const meter = document.querySelector('[data-footer-visits]');
  if (!meter) return;
  const api = "https://caqfbpzwdgnwjoaedjrg.supabase.co/rest/v1/rpc/";
  const publicKey = "sb_publishable_yCriQMBGRcd-MNRbX4k7Tg_nR0uiqDk";
  const sessionKey = "rotabo_sid";
  const labels = {"en":["Total visitors","Online now"],"ro":["Vizitatori în total","Online acum"],"de":["Besuche insgesamt","Jetzt online"],"it":["Visitatori totali","Online ora"],"fr":["Visiteurs au total","En ligne"],"es":["Visitantes en total","En línea ahora"],"pt":["Total de visitantes","Online agora"],"zh":["访客总数","当前在线"],"ar":["إجمالي الزوار","متصلون الآن"],"ja":["累計訪問者数","現在オンライン"],"ko":["누적 방문자","현재 접속 중"],"ru":["Всего посетителей","Сейчас онлайн"],"ms":["Jumlah pelawat","Dalam talian sekarang"],"hi":["कुल आगंतुक","अभी ऑनलाइन"],"sw":["Jumla ya wageni","Wako mtandaoni"],"vi":["Tổng lượt khách","Đang trực tuyến"],"th":["ผู้เยี่ยมชมทั้งหมด","ออนไลน์ตอนนี้"],"id":["Total pengunjung","Sedang online"],"tr":["Toplam ziyaretçi","Şu an çevrimiçi"],"bn":["মোট দর্শক","এখন অনলাইনে"],"ur":["کل زائرین","ابھی آن لائن"],"bg":["Общо посетители","Онлайн сега"],"cs":["Celkem návštěvníků","Právě online"],"hr":["Ukupno posjetitelja","Trenutačno online"],"da":["Besøgende i alt","Online nu"],"et":["Külastajaid kokku","Praegu võrgus"],"fi":["Kävijöitä yhteensä","Paikalla nyt"],"el":["Σύνολο επισκεπτών","Συνδεδεμένοι τώρα"],"ga":["Cuairteoirí san iomlán","Ar líne anois"],"lv":["Apmeklētāji kopā","Pašlaik tiešsaistē"],"lt":["Iš viso lankytojų","Dabar prisijungę"],"hu":["Összes látogató","Most online"],"mt":["Viżitaturi b’kollox","Online bħalissa"],"nl":["Totaal aantal bezoekers","Nu online"],"pl":["Łącznie odwiedzających","Teraz online"],"sk":["Návštevníci celkovo","Práve online"],"sl":["Skupaj obiskovalcev","Trenutno na spletu"],"sv":["Besökare totalt","Online nu"]};
  const total = meter.querySelector('[data-foot-total]');
  const online = meter.querySelector('[data-foot-online]');   // optional
  const totalLabel = meter.querySelector('[data-foot-total-label]');
  const onlineLabel = meter.querySelector('[data-foot-online-label]');
  const request = { headers: { apikey: publicKey }, credentials: 'omit', cache: 'no-store' };
  let timer;
  let pending = false;
  let nextBeat = 0;
  let session;
  let language;
  let numbers;

  function localize() {
    const current = (document.documentElement.lang || 'en').toLowerCase().split('-')[0];
    if (language === current) return;
    language = current;
    try { numbers = new Intl.NumberFormat(current); } catch { numbers = new Intl.NumberFormat('en'); }
    const words = labels[current] || labels.en;
    totalLabel.textContent = words[0];
    if (onlineLabel) onlineLabel.textContent = words[1];
  }

  function sessionId() {
    if (session) return session;
    try { session = localStorage.getItem(sessionKey); } catch { /* Storage may be blocked. */ }
    const valid = sessionKey === 'rotabo_sid'
      ? typeof session === 'string' && session.length > 0 && session.length <= 100
      : /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(session || '');
    if (!valid) {
      session = crypto.randomUUID();
      try { localStorage.setItem(sessionKey, session); } catch { /* This tab keeps the ID. */ }
    }
    return session;
  }

  async function update() {
    if (pending || document.hidden) return;
    localize();
    pending = true;
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 6000);
    try {
      if (sessionKey && Date.now() >= nextBeat) {
        nextBeat = Date.now() + 15000;
        const beat = await fetch(api + 'site_pulse', {
          ...request, method: 'POST', headers: { ...request.headers, 'Content-Type': 'application/json' },
          body: JSON.stringify({ p_session: sessionId() }), signal: controller.signal
        }).catch(() => null);
        if (!beat?.ok) nextBeat = Date.now() + 4000;
      }
      const reply = await fetch(api + 'footer_visit_counts', { ...request, signal: controller.signal });
      if (!reply.ok) return;
      const snapshot = await reply.json();
      if (!Number.isSafeInteger(snapshot.total) || !Number.isSafeInteger(snapshot.online) ||
          snapshot.total < 0 || snapshot.online < 0) return;
      total.textContent = numbers.format(snapshot.total);
      if (online) online.textContent = numbers.format(snapshot.online);
    } catch { /* Display the last confirmed numbers while offline. */ }
    finally { clearTimeout(timeout); pending = false; }
  }

  /* One row per page view in site_visits, which is what "Total visitors"
     counts (distinct session ids). The insert lived in index.html until the
     4 Dec navigation rework dropped it, and the total froze; it lives here
     now, beside the counter it feeds, on every page that shows it. */
  function safePath() {
    // account.html receives recovery tokens in the query string: never store them.
    try {
      const u = new URL(location.href);
      ['code', 'token', 'token_hash', 'access_token', 'refresh_token', 'otp', 'secret', 'password', 'email_otp']
        .forEach(k => u.searchParams.delete(k));
      return u.pathname + u.search;
    } catch { return location.pathname; }
  }
  async function visitorCountry() {
    // Cloudflare's own trace on this origin: no third-party geo, no IP kept.
    try {
      const cached = sessionStorage.getItem('rotabo_geo');
      if (cached !== null) return cached || null;
    } catch { /* Storage may be blocked. */ }
    let code = '';
    try {
      const txt = await (await fetch('/cdn-cgi/trace', { cache: 'no-store' })).text();
      code = (/(?:^|\n)loc=([A-Z]{2})(?:\r?\n|$)/.exec(txt) || [])[1] || '';
    } catch { /* Unknown country. */ }
    try { sessionStorage.setItem('rotabo_geo', code); } catch { /* Fine. */ }
    return code || null;
  }
  async function recordVisit() {
    const country = await visitorCountry();
    fetch(api.replace('/rpc/', '/site_visits'), {
      method: 'POST', credentials: 'omit', keepalive: true,
      headers: { apikey: publicKey, 'Content-Type': 'application/json', Prefer: 'return=minimal' },
      body: JSON.stringify({ path: safePath(), referrer: document.referrer || null,
        language: navigator.language || null, session_id: sessionId(), country })
    }).catch(() => {});
  }
  if (sessionKey === 'rotabo_sid') recordVisit();

  function resume() {
    clearInterval(timer);
    if (document.hidden) return;
    nextBeat = 0;
    update();
    timer = setInterval(update, 2000);
  }
  document.addEventListener('visibilitychange', resume);
  window.addEventListener('pagehide', () => clearInterval(timer));
  window.addEventListener('pageshow', event => { if (event.persisted) resume(); });
  resume();
})();
