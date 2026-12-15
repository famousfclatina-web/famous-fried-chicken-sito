/**
 * App Famous: schede (Home, Menu, Ordina, Offerte, Card), foglio dal basso e portale ordini con Qromo.
 * Dati: window.FFC_MENU (Qromo), window.FFC_ALLERGENS, window.FFC_APP (app-config.js). Logica: window.FFCLogic.
 */
(function (root) {
  'use strict';

  const M = root.FFC_MENU;
  const A = root.FFC_ALLERGENS || { allergeni: [], prodotti: [] };
  const C = root.FFC_APP;
  const L = root.FFCLogic;
  const esc = L.escapeHtml;
  const ASSET_BASE = '../';
  const TABS = ['home', 'menu', 'ordina', 'offerte', 'card'];
  const BANNER_EVERY_MS = 5000;
  const PORTAL_SLOW_MS = 12000;
  const BUILD = '14';

  const $ = (sel, el = document) => el.querySelector(sel);
  const $$ = (sel, el = document) => [...el.querySelectorAll(sel)];

  const ICON = {
    chili: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M15.2 7.2c3 .3 4.8 3 4.1 6.5-.9 4.4-5.7 8-12.1 8.6-1 .1-1.3-.9-.5-1.5 3.9-2.7 5.1-6 5.6-9.2.4-2.8 1.3-4.6 2.9-4.4z" fill="currentColor"/><path d="M15.4 7.3c-.1-1.8.9-3.4 2.8-4" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/></svg>',
    plus: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 5v14M5 12h14" stroke="currentColor" stroke-width="3" stroke-linecap="round"/></svg>',
  };

  // ---------- Utilità ----------

  function asset(path) {
    return path ? ASSET_BASE + path : ASSET_BASE + 'assets/img/brand/mascot.png';
  }

  function spice(level) {
    if (!level) return '';
    return `<span class="spice" role="img" aria-label="Piccante ${level} su 4">${ICON.chili.repeat(level)}</span>`;
  }

  function isVeg(item) {
    return (item.tags || []).includes('vegetariano');
  }

  function allergensFor(item) {
    const name = item.name.trim().toLowerCase();
    const row = A.prodotti.find((p) => p.prodotto.trim().toLowerCase() === name);
    if (!row) return null;
    const names = new Map(A.allergeni.map((a) => [a.id, a.nome]));
    return { list: row.allergeni.map((id) => names.get(id) || id), others: row.altri || [] };
  }

  function categoryOf(item) {
    return M.categories.find((c) => c.items.some((i) => i.id === item.id));
  }

  // ---------- Stato aperto / chiuso ----------

  function statusTexts() {
    const s = L.openStatus(M.business.hours, L.romeNow(new Date()));
    if (s.open) return { open: true, short: `Aperto · fino alle ${s.until}`, long: `Siamo aperti fino alle ${s.until}. Ordina ora e ritira quando vuoi.` };
    if (!s.next) return { open: false, short: 'Chiuso', long: 'Al momento siamo chiusi.' };
    const today = L.romeNow(new Date()).day === s.nextDay;
    const when = today ? `oggi alle ${L.displayTime(s.next)}` : `${L.dayName(s.nextDay).toLowerCase()} alle ${L.displayTime(s.next)}`;
    return { open: false, short: `Chiuso · apre ${today ? 'alle ' + L.displayTime(s.next) : L.dayName(s.nextDay).slice(0, 3).toLowerCase()}`, long: `Ora siamo chiusi: riapriamo ${when}. Puoi già sfogliare il menu.` };
  }

  function renderStatus() {
    const s = statusTexts();
    $$('[data-status]').forEach((el) => {
      el.textContent = s.open ? 'Aperto' : 'Chiuso';
      el.title = s.short;
      el.classList.toggle('is-open', s.open);
    });
    $$('[data-status-long]').forEach((el) => { el.textContent = s.long; });
  }

  // ---------- Home ----------

  function bannerAction(action) {
    if (action === 'order') return '#/ordina';
    if (action.startsWith('menu:')) return '#/menu/' + action.slice(5);
    if (action.startsWith('tab:')) return '#/' + action.slice(4);
    return action;
  }

  function renderBanners() {
    const wrap = $('[data-banners]');
    wrap.innerHTML = C.banners.map((b, i) => `
      <a class="banner banner--${esc(b.tone)}" href="${esc(bannerAction(b.action))}" aria-label="${esc(b.title)}: ${esc(b.text)}" data-banner="${i}">
        <img class="banner__img" src="${esc(b.image)}" alt="" ${i ? 'loading="lazy"' : ''} width="900" height="1200">
        <div class="banner__text">
          <p class="banner__kicker">${esc(b.kicker)}</p>
          <p class="display banner__title">${esc(b.title)}</p>
          <p class="script banner__script">${esc(b.script)}</p>
          <p class="banner__sub">${esc(b.text)}</p>
        </div>
      </a>`).join('');
    const dots = $('[data-banner-dots]');
    dots.innerHTML = C.banners.map(() => '<i></i>').join('');

    let current = 0;
    const setDot = (i) => $$('i', dots).forEach((d, j) => d.classList.toggle('is-on', i === j));
    setDot(0);
    wrap.addEventListener('scroll', () => {
      current = Math.round(wrap.scrollLeft / wrap.clientWidth);
      setDot(current);
    }, { passive: true });

    // Avanza da solo, ma si ferma se l'utente tocca il carosello
    let paused = false;
    wrap.addEventListener('pointerdown', () => { paused = true; }, { once: true });
    if (!matchMedia('(prefers-reduced-motion: reduce)').matches) {
      setInterval(() => {
        if (paused || document.hidden || currentTab() !== 'home') return;
        current = (current + 1) % C.banners.length;
        wrap.scrollTo({ left: current * wrap.clientWidth, behavior: 'smooth' });
      }, BANNER_EVERY_MS);
    }
  }

  function miniCard(item) {
    return `
      <button class="mini" type="button" data-item="${item.id}">
        <img src="${esc(asset(item.image))}" alt="" loading="lazy" width="320" height="320">
        <span class="mini__name">${esc(item.name)}</span>
      </button>`;
  }

  function renderHome() {
    renderBanners();
    const best = M.bestSellers.map((id) => L.findItem(M, id)).filter(Boolean);
    $('[data-bestsellers]').innerHTML = best.map(miniCard).join('');
    $('[data-address]').textContent = M.business.address.full.replace(', Italia', '');
    $('[data-hours]').innerHTML = L.hoursSummary(M.business.hours)
      .map((h) => `<li><span>${esc(h.label)}</span><span>${esc(h.time)}</span></li>`).join('');
  }

  // ---------- Menu ----------

  function itemRow(item) {
    const out = item.available === false;
    return `
      <button class="item${out ? ' is-out' : ''}" type="button" data-item="${item.id}">
        <span class="item__text">
          <span class="item__name">${esc(item.name)} ${spice(item.spice)}</span>
          ${item.description ? `<span class="item__desc">${esc(item.description)}</span>` : ''}
          <span class="item__meta">
            ${M.bestSellers.includes(item.id) ? '<span class="tag tag--star">★ Più ordinato</span>' : ''}
            ${isVeg(item) ? '<span class="tag tag--veg">Vegetariano</span>' : ''}
            ${out ? '<span class="tag tag--out">Esaurito</span>' : ''}
          </span>
        </span>
        <span class="item__photo">
          <img src="${esc(asset(item.image))}" alt="" loading="lazy" width="320" height="320">
          <span class="item__plus">${ICON.plus}</span>
        </span>
      </button>`;
  }

  function renderMenu() {
    $('[data-cats]').innerHTML = M.categories.map((c) => `
      <a class="cat" href="#/menu/${esc(c.slug)}" data-cat="${esc(c.slug)}">${esc(c.name)}</a>`).join('');
    $('[data-menu]').innerHTML = M.categories.map((c) => `
      <section class="menu-sec" id="cat-${esc(c.slug)}" data-sec="${esc(c.slug)}">
        <h2 class="display menu-sec__title">${esc(c.name)}</h2>
        ${c.items.map(itemRow).join('')}
      </section>`).join('');

    // Chip della categoria visibile, come nelle app dei fast food
    const chips = new Map($$('[data-cat]').map((a) => [a.dataset.cat, a]));
    const spy = new IntersectionObserver((entries) => {
      entries.filter((e) => e.isIntersecting).forEach((e) => {
        chips.forEach((a, slug) => a.classList.toggle('is-on', slug === e.target.dataset.sec));
        const chip = chips.get(e.target.dataset.sec);
        if (chip) chip.scrollIntoView({ block: 'nearest', inline: 'center', behavior: 'smooth' });
      });
    }, { root: $('.screens'), rootMargin: '-35% 0px -60% 0px' });
    $$('[data-sec]').forEach((s) => spy.observe(s));
  }

  function scrollToCategory(slug) {
    const sec = document.getElementById('cat-' + slug);
    if (!sec) return;
    const screens = $('.screens');
    const offset = $('[data-cats]').offsetHeight + 8;
    screens.scrollTo({ top: sec.offsetTop - offset, behavior: 'smooth' });
  }

  // ---------- Foglio dal basso ----------

  let lastFocus = null;

  // Foglio dal basso: si mostra, il browser lo disegna fuori schermo, POI parte l'animazione (niente scatti).
  let sheetTimer = 0;
  function openSheet(html, opts = {}) {
    const sheet = $('[data-sheet]');
    const body = $('[data-sheet-body]');
    const panel = $('.sheet__panel');
    clearTimeout(sheetTimer);
    panel.classList.toggle('sheet__panel--tall', !!opts.tall);
    if (!sheet.hidden && sheet.classList.contains('is-open')) {
      // già aperto: cambio contenuto con una dissolvenza breve
      body.classList.add('is-swapping');
      sheetTimer = setTimeout(() => {
        body.innerHTML = html; body.scrollTop = 0;
        body.classList.remove('is-swapping');
      }, 120);
      return;
    }
    lastFocus = document.activeElement;
    body.innerHTML = html; body.scrollTop = 0;
    body.classList.remove('is-swapping');
    sheet.hidden = false;
    void panel.offsetHeight;                 // forza il disegno nella posizione di partenza
    requestAnimationFrame(() => {
      sheet.classList.add('is-open');
      $('.sheet__close').focus({ preventScroll: true });
    });
  }

  function setSheetBody(html) {
    const body = $('[data-sheet-body]');
    body.innerHTML = html;
  }

  function closeSheet() {
    const sheet = $('[data-sheet]');
    if (sheet.hidden || !sheet.classList.contains('is-open')) return;
    clearTimeout(sheetTimer);
    sheet.classList.remove('is-open');
    sheetTimer = setTimeout(() => { sheet.hidden = true; $('[data-sheet-body]').innerHTML = ''; }, 380);
    if (lastFocus) lastFocus.focus({ preventScroll: true });
  }

  function itemSheet(item) {
    const all = allergensFor(item);
    const cat = categoryOf(item);
    const options = (item.options || []).filter((g) => g.choices.length)
      .map((g) => `<li><strong>${esc(g.name)}</strong> ${g.choices.slice(0, 6).map((c) => esc(c.name)).join(', ')}${g.choices.length > 6 ? '…' : ''}</li>`).join('');
    openSheet(`
      <div class="pd">
        <img class="pd__img" src="${esc(asset(item.image))}" alt="${esc(item.name)}" width="640" height="640">
        ${cat ? `<p class="kicker">${esc(cat.name)}</p>` : ''}
        <h2 id="sheet-title" class="display pd__name">${esc(item.name)} ${spice(item.spice)}</h2>
        ${item.description ? `<p class="pd__desc">${esc(item.description)}</p>` : ''}
        ${options ? `<div class="pd__box"><p class="pd__label">Puoi personalizzarlo</p><ul class="pd__opts" role="list">${options}</ul></div>` : ''}
        <div class="pd__box">
          <p class="pd__label">Allergeni</p>
          ${all ? (all.list.length ? `<ul class="allergen-tags" role="list">${all.list.map((a) => `<li>${esc(a)}</li>`).join('')}</ul>` : '<p>Nessun allergene.</p>') : '<p>Chiedi al personale.</p>'}
          ${all && all.others.length ? `<p class="pd__small">Può contenere: ${all.others.map(esc).join(', ')}</p>` : ''}
        </div>
        ${item.available === false
          ? '<p class="pd__out">Al momento è esaurito.</p>'
          : '<button class="btn pd__cta" type="button" data-start-order="ritiro">Ordinalo ora</button>'}
      </div>`);
  }

  function allergensSheet() {
    const names = new Map(A.allergeni.map((a) => [a.id, a.nome]));
    const groups = new Map();
    A.prodotti.forEach((p) => {
      if (!groups.has(p.categoria)) groups.set(p.categoria, []);
      groups.get(p.categoria).push(p);
    });
    openSheet(`
      <h2 id="sheet-title" class="display sheet__title">Info <span class="script">allergeni</span></h2>
      ${[...groups].map(([cat, list]) => `
        <h3 class="al-cat">${esc(cat)}</h3>
        <ul class="al-list" role="list">
          ${list.map((p) => `<li><span>${esc(p.prodotto)}</span><span>${p.allergeni.length ? p.allergeni.map((id) => esc(names.get(id) || id)).join(', ') : 'Nessuno'}</span></li>`).join('')}
        </ul>`).join('')}
      <p class="pd__small">${esc(A.fonte || '')}</p>`);
  }

  // ---------- Offerte: Famous Days (una al giorno, esce alle 12:00 ora italiana) ----------

  function romeClock(date = new Date()) {
    const parts = new Intl.DateTimeFormat('en-GB', {
      timeZone: 'Europe/Rome', year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit', hourCycle: 'h23',
    }).formatToParts(date);
    const get = (t) => Number((parts.find((p) => p.type === t) || {}).value);
    return { y: get('year'), m: get('month'), d: get('day'), min: get('hour') * 60 + get('minute') };
  }

  const toMin = (hhmm) => { const [h, m] = hhmm.split(':').map(Number); return h * 60 + m; };

  // Stato di oggi: live (offerta uscita), soon (esce più tardi), before (non ancora iniziati), over (finiti)
  function famousDaysState() {
    const F = C.famousDays;
    const now = romeClock();
    const first = F.days[0].day; const last = F.days[F.days.length - 1].day;
    const ym = now.y * 100 + now.m; const fym = F.year * 100 + F.month;
    if (ym < fym || (ym === fym && now.d < first)) return { kind: 'before', startDay: first };
    if (ym > fym || now.d > last) return { kind: 'over' };
    const offer = F.days.find((o) => o.day === now.d);
    if (!offer) return { kind: 'over' };
    const hour = (F.specialHour && F.specialHour[offer.day]) || F.hour;
    if (now.min < toMin(hour)) return { kind: 'soon', hour, wait: toMin(hour) - now.min };
    return { kind: 'live', offer: dealData(offer) };
  }

  function dealData(o) {
    const item = L.findItem(M, o.item) || {};
    const full = o.full && item.price > o.price ? item.price : null;
    return { ...o, image: asset(item.image), full, off: full ? Math.round((1 - o.price / full) * 100) : 0 };
  }

  const waitText = (min) => (min >= 60 ? `tra ${Math.floor(min / 60)} h ${min % 60} min` : `tra ${min} min`);
  let offersKey = '';

  function renderOffers() {
    const st = famousDaysState();
    const key = st.kind + (st.offer ? st.offer.day : '') + (st.wait || '');
    if (key === offersKey) return;
    offersKey = key;
    const F = C.famousDays;
    let html;
    if (st.kind === 'live') {
      const o = st.offer;
      html = `
      <button class="deal deal--today" type="button" data-offer="today">
        <span class="deal__photo">
          <img src="${esc(o.image)}" alt="" width="320" height="320">
          <span class="deal__badge">${o.off ? `−${o.off}%` : 'Solo oggi'}</span>
        </span>
        <span class="deal__body">
          <span class="deal__kicker">${o.emoji} Offerta di oggi</span>
          <span class="deal__title">${esc(o.title)}</span>
          <span class="deal__price"><b>${L.formatPrice(o.price)}</b>${o.full ? ` <s>${L.formatPrice(o.full)}</s>` : ''}</span>
          <span class="deal__valid">${esc(F.rule)}</span>
          <span class="deal__cta">Usa l'offerta</span>
        </span>
      </button>`;
    } else if (st.kind === 'soon') {
      html = `
      <div class="deal-wait">
        <p class="deal-wait__clock">${esc(st.hour)}</p>
        <p class="deal-wait__title">L'offerta di oggi esce alle ${esc(st.hour)}</p>
        <p class="deal-wait__text">Torna qui ${waitText(st.wait)}: ogni giorno un prezzo da urlo, solo per quel giorno.</p>
      </div>`;
    } else if (st.kind === 'before') {
      html = `
      <div class="deal-wait">
        <p class="deal-wait__clock">${st.startDay}/${F.month}</p>
        <p class="deal-wait__title">I Famous Days partono il ${st.startDay} dicembre</p>
        <p class="deal-wait__text">Ogni giorno alle ${esc(F.hour)} una nuova offerta, solo per quel giorno.</p>
      </div>`;
    } else {
      html = `
      <div class="deal-wait">
        <p class="deal-wait__clock">🎄</p>
        <p class="deal-wait__title">I Famous Days sono finiti</p>
        <p class="deal-wait__text">Tieni la Famous Card nel Wallet: le prossime offerte arrivano lì con una notifica.</p>
      </div>`;
    }
    html += `
      <div class="deal-how">
        <p class="deal-how__title">Come si usa</p>
        <ol>
          <li>Ogni giorno alle ${esc(F.hour)} trovi qui l'offerta, e ti arriva la notifica se hai la card nel Wallet.</li>
          <li>Vieni da Famous in Via Oberdan: l'offerta vale solo in negozio, per quel giorno.</li>
          <li>In cassa fai scansionare la tua <strong>Famous Card</strong> o <strong>Student Card</strong>.</li>
        </ol>
        <a class="btn btn--small" href="#/card">Prendi la card gratis</a>
      </div>`;
    $('[data-offers]').innerHTML = html;
    renderToday(st);
  }

  // Offerta del giorno anche in Home (in cima) e pallino sulla scheda Offerte finché non la vedi
  const SEEN_KEY = 'famous.offerta.vista';
  const todayKey = () => { const n = romeClock(); return `${n.y}-${n.m}-${n.d}`; };

  function renderToday(st) {
    const box = $('[data-today]');
    if (st.kind === 'live') {
      const o = st.offer;
      box.innerHTML = `
        <button class="today__card" type="button" data-offer="today">
          <img class="today__img" src="${esc(o.image)}" alt="" width="160" height="160">
          <span class="today__text">
            <span class="today__kicker">${o.emoji} Offerta di oggi</span>
            <span class="today__title">${esc(o.title)}</span>
            <span class="today__price"><b>${L.formatPrice(o.price)}</b>${o.full ? ` <s>${L.formatPrice(o.full)}</s>` : ''}<em>Solo oggi</em></span>
          </span>
          <svg class="today__go" viewBox="0 0 24 24" aria-hidden="true"><path d="M9 5l7 7-7 7" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/></svg>
        </button>`;
      box.hidden = false;
    } else if (st.kind === 'soon') {
      box.innerHTML = `
        <a class="today__soon" href="#/offerte">
          <span class="today__clock">${esc(st.hour)}</span>
          <span><b>L'offerta di oggi esce alle ${esc(st.hour)}</b><small>Famous Days · ${waitText(st.wait)}</small></span>
        </a>`;
      box.hidden = false;
    } else {
      box.hidden = true;
      box.innerHTML = '';
    }
    $('[data-offer-badge]').hidden = !(st.kind === 'live' && localStorage.getItem(SEEN_KEY) !== todayKey());
  }

  function markOfferSeen() {
    try { localStorage.setItem(SEEN_KEY, todayKey()); } catch (e) { /* modalità privata */ }
    $('[data-offer-badge]').hidden = true;
  }

  function offerSheet() {
    const st = famousDaysState();
    if (st.kind !== 'live') return;
    markOfferSeen();
    const o = st.offer;
    openSheet(`
      <div class="deal-sheet">
        <div class="deal-sheet__photo"><img src="${esc(o.image)}" alt="" width="640" height="640"></div>
        <p class="deal__kicker">${o.emoji} Solo per oggi · Famous Days</p>
        <h2 id="sheet-title" class="display deal-sheet__title">${esc(o.title)}</h2>
        <p class="deal-sheet__price"><b>${L.formatPrice(o.price)}</b>${o.full ? ` <s>${L.formatPrice(o.full)}</s>` : ''}</p>
        <div class="deal-code">
          <p class="deal-code__label">Come averla</p>
          <p class="deal-code__value deal-code__value--small">Mostra la card in cassa</p>
          <p class="deal-code__valid">Fai scansionare la Famous Card o la Student Card. ${esc(C.famousDays.rule)}</p>
        </div>
        <a class="btn" data-link="famousCard" href="${esc(C.links.famousCard)}" target="_blank" rel="noopener">Apri o prendi la Famous Card</a>
      </div>`);
  }

  // ---------- Pagine del sito dentro l'app (Lavora con noi, Apri il tuo Famous, Privacy) ----------
  // Il contenuto arriva dalla pagina del sito, così resta sempre uguale. I moduli partono senza uscire dall'app.

  const pageCache = {};
  function loadPage(key) {
    if (!pageCache[key]) {
      const url = C.links[key];
      pageCache[key] = fetch(url, { cache: 'no-cache' })
        .then((res) => { if (!res.ok) throw new Error(res.status); return res.text(); })
        .then((text) => {
          const card = new DOMParser().parseFromString(text, 'text/html').querySelector('.f-card');
          if (!card) throw new Error('vuota');
          const title = card.querySelector('.f-title');
          if (title) { title.id = 'sheet-title'; title.classList.add('sheet__title'); }
          // link interni del sito: la privacy si apre nel foglio, il resto fuori
          card.querySelectorAll('a[href]').forEach((a) => {
            const href = a.getAttribute('href');
            if (/privacy\/?$/.test(href)) { a.removeAttribute('href'); a.removeAttribute('target'); a.setAttribute('role', 'button'); a.dataset.openPage = 'privacy'; a.tabIndex = 0; }
            else if (!/^(https?:|mailto:|tel:)/.test(href)) a.href = new URL(href, new URL(url, location.href)).href;
          });
          const form = card.querySelector('form.f-form');
          if (form) form.dataset.appForm = '';
          return card.innerHTML;
        })
        .catch((err) => { delete pageCache[key]; throw err; });
    }
    return pageCache[key];
  }

  // Precarica le pagine quando si apre la scheda Card, così il foglio si apre già pieno
  function prefetchPages() {
    ['lavoraConNoi', 'apriIlTuoFamous', 'privacy'].forEach((k) => loadPage(k).catch(() => {}));
  }

  async function openPage(key) {
    let ready = null;
    const p = loadPage(key).then((h) => { ready = h; return h; });
    await Promise.race([p.catch(() => {}), new Promise((r) => setTimeout(r, 60))]);
    if (ready) { openSheet(`<div class="page-sheet">${ready}</div>`, { tall: true }); return; }
    openSheet('<div class="page-sheet"><p class="page-sheet__loading">Un attimo…</p></div>', { tall: true });
    try {
      const html = await p;
      setSheetBody(`<div class="page-sheet page-sheet--in">${html}</div>`);
    } catch (err) {
      setSheetBody(`<div class="page-sheet"><p class="display sheet__title">Niente <span class="script">rete</span></p>
        <p>Non riusciamo ad aprire la pagina. Controlla la connessione e riprova.</p>
        <button class="btn" type="button" data-open-page="${esc(key)}">Riprova</button></div>`);
    }
  }

  async function sendForm(form) {
    const btn = form.querySelector('[type=submit]');
    const data = Object.fromEntries(new FormData(form));
    if (data._honey) return;                    // compilato solo dai bot
    delete data._next; delete data._honey;
    btn.disabled = true; btn.textContent = 'Invio…';
    try {
      const res = await fetch(form.action.replace('formsubmit.co/', 'formsubmit.co/ajax/'), {
        method: 'POST', headers: { 'Content-Type': 'application/json', Accept: 'application/json' }, body: JSON.stringify(data),
      });
      const out = await res.json().catch(() => ({}));
      if (!res.ok || String(out.success) === 'false') throw new Error(out.message || res.status);
      setSheetBody(`<div class="page-sheet page-sheet--done">
        <img src="../assets/img/brand/mascot.png" alt="" width="120" height="120">
        <p class="display sheet__title" id="sheet-title">Grazie, <span class="script">ricevuto!</span></p>
        <p>La tua richiesta è arrivata al locale: ti ricontattiamo noi il prima possibile.</p>
        <button class="btn" type="button" data-sheet-close>Chiudi</button></div>`);
    } catch (err) {
      btn.disabled = false; btn.textContent = 'Invia la richiesta';
      let msg = form.querySelector('.page-sheet__error');
      if (!msg) { msg = document.createElement('p'); msg.className = 'page-sheet__error'; btn.after(msg); }
      msg.textContent = navigator.onLine ? 'Invio non riuscito. Riprova tra poco.' : 'Sei offline: collegati a internet e riprova.';
    }
  }

  // ---------- Minimappa delle sedi ----------

  // Italia stilizzata: [lon, lat] dei punti di costa principali (penisola, Sicilia, Sardegna)
  const ITALY = [
    [[7.5, 43.8], [8.9, 44.4], [9.8, 44.1], [10.3, 43.5], [10.5, 42.9], [11.2, 42.4], [11.8, 42.1], [12.6, 41.45], [13.6, 41.2],
      [14.25, 40.85], [14.75, 40.65], [15.6, 40.07], [15.9, 38.68], [15.65, 38.1], [16.06, 37.93], [16.55, 38.68], [17.13, 39.08],
      [16.5, 39.75], [17.23, 40.47], [17.98, 40.05], [18.36, 39.8], [18.49, 40.15], [17.95, 40.64], [16.87, 41.12], [15.9, 41.62],
      [16.18, 41.88], [15.0, 42.0], [14.21, 42.46], [13.5, 43.62], [12.57, 44.06], [12.28, 44.42], [12.28, 45.22], [12.33, 45.44],
      [13.1, 45.75], [13.77, 45.65], [13.7, 46.5], [12.4, 47.0], [11.5, 47.0], [10.4, 46.6], [9.3, 46.5], [9.0, 45.83], [8.4, 46.4],
      [8.2, 46.1], [7.0, 45.9], [6.7, 45.1], [7.0, 44.2]],
    [[15.55, 38.19], [15.24, 38.22], [13.36, 38.12], [12.5, 38.02], [12.43, 37.8], [12.59, 37.65], [13.58, 37.28], [14.25, 37.06],
      [15.09, 36.71], [15.29, 37.07], [15.09, 37.5], [15.29, 37.85]],
    [[9.2, 41.25], [9.6, 41.0], [9.7, 40.4], [9.65, 39.5], [9.1, 39.2], [8.4, 39.0], [8.4, 39.9], [8.4, 40.6], [8.2, 40.95], [8.6, 41.05]],
  ];
  const MAP = { w: 320, h: 380, lon0: 6.3, lat0: 47.3, k: 25.5 };

  function project(lon, lat) {
    return [(lon - MAP.lon0) * MAP.k, (MAP.lat0 - lat) * MAP.k * 1.33];
  }

  function italySvg(sedi) {
    const shapes = ITALY.map((poly) => `<path d="M${poly.map(([lo, la]) => project(lo, la).map((n) => n.toFixed(1)).join(' ')).join(' L')} Z"/>`).join('');
    const pins = sedi.map((p) => {
      const [x, y] = project(p.lon, p.lat);
      return `<g class="map-pin" transform="translate(${x.toFixed(1)} ${y.toFixed(1)})">
        <circle class="map-pin__pulse" r="10"/>
        <path d="M0 0c-6-8-10-12-10-17a10 10 0 0120 0c0 5-4 9-10 17z" transform="translate(0 0)"/>
        <circle cx="0" cy="-17" r="3.6" fill="#fffbf3"/>
        <text x="14" y="-12">${esc(p.city)}</text>
      </g>`;
    }).join('');
    return `<svg class="map-svg" viewBox="0 0 ${MAP.w} ${MAP.h}" role="img" aria-label="Mappa delle sedi Famous in Italia">
      <g class="map-shadow" transform="translate(5 5)">${shapes}</g>
      <g class="map-land">${shapes}</g>
      ${pins}
    </svg>`;
  }

  function openMap() {
    const sedi = C.sedi || [];
    const single = sedi.length === 1;
    openSheet(`
      <h2 id="sheet-title" class="display sheet__title">Le sedi <span class="script">Famous</span></h2>
      ${single
        ? `<a class="map-box" href="${esc(sedi[0].maps)}" target="_blank" rel="noopener" aria-label="Apri ${esc(sedi[0].city)} su Google Maps">${italySvg(sedi)}</a>`
        : `<button class="map-box" type="button" data-map-list>${italySvg(sedi)}</button>`}
      <p class="map-hint">${single ? 'Tocca la mappa per le indicazioni su Google Maps.' : 'Tocca la mappa e scegli la sede.'}</p>
      <ul class="sedi" data-sedi role="list" ${single ? '' : 'hidden'}>
        ${sedi.map((p) => `<li><a href="${esc(p.maps)}" target="_blank" rel="noopener">
          <span class="sedi__pin" aria-hidden="true"></span>
          <span><b>Famous ${esc(p.city)}</b><small>${esc(p.address)}</small></span>
          <span class="sedi__go">Indicazioni</span></a></li>`).join('')}
      </ul>`);
  }

  // ---------- Portale ordini (Qromo dentro l'app) ----------

  let portalFrame = null;
  let slowTimer = null;

  function portalStarted() {
    return Boolean(portalFrame);
  }

  function startOrder(mode) {
    closeSheet();
    if (mode === 'consegna') {
      // Deliveroo non si lascia mostrare dentro un'altra pagina: si apre a parte
      root.open(C.links.deliveroo, '_blank', 'noopener');
      return;
    }
    showPortal();
    if (location.hash !== '#/ordina') location.hash = '#/ordina';
  }

  function showPortal() {
    const portal = $('[data-portal]');
    $('[data-order-start]').hidden = true;
    portal.hidden = false;
    $('[data-portal-mode]').textContent = 'Ritiro in negozio';
    if (!portalFrame) loadPortal();
    $('[data-order-badge]').hidden = !portalFrame;
  }

  function showFallback(offline) {
    $('[data-portal-loading]').hidden = true;
    $('[data-portal-fallback]').hidden = false;
    $('[data-fallback-title]').innerHTML = offline ? 'Sei <span class="script">offline</span>' : 'Il menu ci mette <span class="script">un po\'</span>';
    $('[data-fallback-text]').textContent = offline
      ? 'Per ordinare serve la connessione. Il menu lo puoi sfogliare anche così.'
      : 'Se non vedi il menu, apri l\'ordine a schermo intero: carrello e pagamento sono gli stessi.';
  }

  function loadPortal() {
    const box = $('.portal__frame');
    if (portalFrame) portalFrame.remove();
    portalFrame = null;
    $('[data-portal-help]').hidden = !isIOS();
    if (!root.navigator.onLine) {
      showFallback(true);
      return;
    }
    $('[data-portal-loading]').hidden = false;
    $('[data-portal-fallback]').hidden = true;

    portalFrame = document.createElement('iframe');
    portalFrame.className = 'portal__iframe';
    portalFrame.title = 'Ordine Famous Fried Chicken su Qromo';
    portalFrame.allow = 'payment *; geolocation *; clipboard-write';
    portalFrame.referrerPolicy = 'strict-origin-when-cross-origin';
    portalFrame.src = C.links.orderUrl;
    portalFrame.addEventListener('load', () => {
      clearTimeout(slowTimer);
      $('[data-portal-loading]').hidden = true;
      $('[data-portal-fallback]').hidden = true;
    });
    box.appendChild(portalFrame);

    clearTimeout(slowTimer);
    slowTimer = setTimeout(() => showFallback(false), PORTAL_SLOW_MS);
  }

  function hidePortal() {
    $('[data-portal]').hidden = true;
    $('[data-order-start]').hidden = false;
    renderResume();
  }

  // "Riprendi l'ordine" sulla scelta modalità, se il portale è già aperto
  function renderResume() {
    let btn = $('[data-resume]');
    if (!portalStarted()) { if (btn) btn.remove(); return; }
    if (btn) return;
    btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'btn btn--yellow resume';
    btn.dataset.resume = '';
    btn.textContent = 'Riprendi il tuo ordine';
    $('.order-start__modes').before(btn);
  }

  // ---------- Installazione (webapp) ----------

  const INSTALL_DISMISSED = 'ffc-install-dismissed';
  let installPrompt = null;

  function isStandalone() {
    return matchMedia('(display-mode: standalone)').matches || root.navigator.standalone === true;
  }

  function isIOS() {
    const ua = root.navigator.userAgent;
    return /iPhone|iPad|iPod/.test(ua) || (ua.includes('Macintosh') && root.navigator.maxTouchPoints > 1);
  }

  function canInstall() {
    return !isStandalone() && (Boolean(installPrompt) || isIOS());
  }

  function renderInstall() {
    const dismissed = root.localStorage.getItem(INSTALL_DISMISSED) === '1';
    $('[data-install]').hidden = !canInstall() || dismissed;
    $('[data-install-row]').hidden = !canInstall();
  }

  async function install() {
    if (installPrompt) {
      installPrompt.prompt();
      const choice = await installPrompt.userChoice;
      if (choice.outcome === 'accepted') installPrompt = null;
      renderInstall();
      return;
    }
    // Safari su iPhone non ha un pulsante "Installa": si spiega come fare
    openSheet(`
      <h2 id="sheet-title" class="display sheet__title">Famous sulla <span class="script">Home</span></h2>
      <ol class="ios-steps">
        <li><span class="ios-steps__n">1</span><span>Tocca <strong>Condividi</strong>
          <svg viewBox="0 0 24 24" aria-label="icona Condividi"><path d="M12 3v12M7 8l5-5 5 5M5 12v8h14v-8" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/></svg>
          nella barra di Safari.</span></li>
        <li><span class="ios-steps__n">2</span><span>Scorri e scegli <strong>Aggiungi alla schermata Home</strong>.</span></li>
        <li><span class="ios-steps__n">3</span><span>Tocca <strong>Aggiungi</strong>: trovi Famous tra le tue app.</span></li>
      </ol>
      <p class="pd__small">Funziona da Safari. Se hai aperto questa pagina da Instagram o WhatsApp, prima aprila in Safari.</p>`);
  }

  // ---------- Schermata di installazione (browser del telefono) ----------

  const ICONS_GATE = {
    share: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 3v12M7 8l5-5 5 5M5 12v8h14v-8" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/></svg>',
    addHome: '<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="4" y="4" width="16" height="16" rx="4" fill="none" stroke="currentColor" stroke-width="2"/><path d="M12 8v8M8 12h8" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg>',
    dots: '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="5" cy="12" r="2" fill="currentColor"/><circle cx="12" cy="12" r="2" fill="currentColor"/><circle cx="19" cy="12" r="2" fill="currentColor"/></svg>',
    dotsV: '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="5" r="2" fill="currentColor"/><circle cx="12" cy="12" r="2" fill="currentColor"/><circle cx="12" cy="19" r="2" fill="currentColor"/></svg>',
  };

  function isAndroid() {
    return /Android/i.test(root.navigator.userAgent);
  }

  // Browser interni di Instagram, Facebook, TikTok…: da lì non si può aggiungere alla Home
  function isInAppBrowser() {
    return /Instagram|FBAN|FBAV|FB_IAB|TikTok|musical_ly|BytedanceWebview|Line\/|Snapchat/i.test(root.navigator.userAgent);
  }

  function shouldGate() {
    return !isStandalone() && (isIOS() || isAndroid());
  }

  function gateSteps() {
    const steps = [];
    if (isInAppBrowser()) {
      steps.push(`Tocca ${ICONS_GATE.dots} in alto e scegli <strong>Apri nel browser</strong>${isIOS() ? ' (Safari)' : ''}.`);
    }
    if (isIOS()) {
      steps.push(`Tocca <strong>Condividi</strong> ${ICONS_GATE.share} nella barra di Safari. Se non lo vedi, tocca prima ${ICONS_GATE.dots}.`);
      steps.push(`Scorri e scegli <strong>Aggiungi alla schermata Home</strong> ${ICONS_GATE.addHome}.`);
      steps.push('Tocca <strong>Aggiungi</strong> in alto a destra.');
    } else {
      steps.push(`Tocca ${ICONS_GATE.dotsV} in alto a destra in Chrome.`);
      steps.push('Scegli <strong>Installa app</strong> oppure <strong>Aggiungi a schermata Home</strong>.');
      steps.push('Conferma con <strong>Installa</strong>.');
    }
    steps.push('Apri <strong>Famous App</strong> dalla schermata Home.');
    return steps;
  }

  function renderGate() {
    const gate = $('[data-gate]');
    $('[data-gate-steps]').innerHTML = gateSteps()
      .map((s, i) => `<li><span class="gate__n">${i + 1}</span><span>${s}</span></li>`).join('');
    $('[data-gate-install]').hidden = !installPrompt;
    $('[data-gate-note]').textContent = installPrompt
      ? 'Oppure segui questi passaggi:'
      : 'Si installa gratis, senza App Store, e occupa pochissimo spazio.';
    if (installPrompt) $('[data-gate-steps]').before($('[data-gate-note]'));
    gate.hidden = false;
    document.documentElement.classList.add('is-gated');
  }

  function setupInstall() {
    root.addEventListener('beforeinstallprompt', (e) => {
      e.preventDefault();
      installPrompt = e;
      renderInstall();
      if (shouldGate()) renderGate();
    });
    if (shouldGate()) renderGate();
    root.addEventListener('appinstalled', () => { installPrompt = null; renderInstall(); });
    renderInstall();
  }

  function registerServiceWorker() {
    const secure = location.protocol === 'https:' || location.hostname === 'localhost' || location.hostname === '127.0.0.1';
    if (!('serviceWorker' in root.navigator) || !secure) return;
    root.addEventListener('load', () => { root.navigator.serviceWorker.register('sw.js').catch(() => {}); });
  }

  // ---------- Navigazione ----------

  function currentTab() {
    const name = (location.hash.replace(/^#\/?/, '').split('/')[0]) || 'home';
    return TABS.includes(name) ? name : 'home';
  }

  function route() {
    const parts = location.hash.replace(/^#\/?/, '').split('/');
    const tab = currentTab();
    $$('[data-screen]').forEach((s) => { s.hidden = s.dataset.screen !== tab; });
    $$('[data-tab]').forEach((t) => {
      const on = t.dataset.tab === tab;
      t.classList.toggle('is-on', on);
      if (on) t.setAttribute('aria-current', 'page'); else t.removeAttribute('aria-current');
    });
    document.body.dataset.tab = tab;
    const screens = $('.screens');
    if (tab === 'menu' && parts[1]) {
      requestAnimationFrame(() => scrollToCategory(parts[1]));
    } else {
      screens.scrollTop = 0;
    }
    closeSheet();
    if (tab === 'card') setTimeout(prefetchPages, 400);
    if (tab === 'offerte' && famousDaysState().kind === 'live') markOfferSeen();
  }

  function bindLinks() {
    const links = { ...C.links, maps: M.business.mapsUrl };
    $$('[data-link]').forEach((a) => { a.href = links[a.dataset.link] || '#'; });
    $$('[data-portal-external]').forEach((a) => { a.href = C.links.orderUrl; });
    $('[data-company]').textContent = `${M.business.company} · P. IVA ${M.business.vat}`;
  }

  function bindEvents() {
    document.addEventListener('submit', (e) => {
      const form = e.target.closest('[data-app-form]');
      if (!form) return;
      e.preventDefault();
      sendForm(form);
    });
    document.addEventListener('click', (e) => {
      const t = e.target.closest('[data-item],[data-offer],[data-start-order],[data-open-allergens],[data-open-map],[data-map-list],[data-open-page],[data-sheet-close],[data-portal-close],[data-portal-reload],[data-resume]');
      if (!t) return;
      if (t.dataset.item) itemSheet(L.findItem(M, t.dataset.item));
      else if (t.dataset.offer) offerSheet();
      else if (t.dataset.startOrder) startOrder(t.dataset.startOrder);
      else if (t.hasAttribute('data-open-allergens')) allergensSheet();
      else if (t.hasAttribute('data-open-map')) openMap();
      else if (t.dataset.openPage) openPage(t.dataset.openPage);
      else if (t.hasAttribute('data-map-list')) $('[data-sedi]').hidden = false;
      else if (t.hasAttribute('data-sheet-close')) closeSheet();
      else if (t.hasAttribute('data-portal-close')) hidePortal();
      else if (t.hasAttribute('data-portal-reload')) loadPortal();
      else if (t.hasAttribute('data-resume')) showPortal();
    });
    document.addEventListener('click', (e) => {
      if (e.target.closest('[data-install-go],[data-gate-install]')) install();
      if (e.target.closest('[data-install-dismiss]')) {
        root.localStorage.setItem(INSTALL_DISMISSED, '1');
        renderInstall();
      }
    });
    document.addEventListener('keydown', (e) => { if (e.key === 'Escape') closeSheet(); });
    root.addEventListener('hashchange', route);
    setInterval(renderStatus, 60000);
  }

  function init() {
    bindLinks();
    renderStatus();
    renderHome();
    renderMenu();
    renderOffers();
    setInterval(renderOffers, 30 * 1000);   // alle 12:00 l'offerta compare da sola
    bindEvents();
    setupInstall();
    registerServiceWorker();
    route();
  }

  init();
})(window);
