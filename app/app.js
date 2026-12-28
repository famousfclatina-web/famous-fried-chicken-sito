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
  const BUILD = '29';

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
    const s = L.openStatus(M.business.hours, L.romeNow(new Date()), M.business.specialHours);
    if (s.open) return { open: true, short: tr('Aperto · fino alle {t}', { t: s.until }), long: tr('Siamo aperti fino alle {t}. Ordina ora e ritira quando vuoi.', { t: s.until }) };
    if (!s.next) return { open: false, short: tr('Chiuso'), long: tr('Al momento siamo chiusi.') };
    const today = L.romeNow(new Date()).day === s.nextDay;
    const t = L.displayTime(s.next);
    const day = tr(L.dayName(s.nextDay)).toLowerCase();
    const when = today ? tr('oggi alle {t}', { t }) : tr('{day} alle {t}', { day, t });
    return { open: false, short: today ? tr('Chiuso · apre alle {t}', { t }) : tr('Chiuso · apre {day}', { day: day.slice(0, 3) }), long: tr('Ora siamo chiusi: riapriamo {when}. Puoi già sfogliare il menu.', { when }) };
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
    renderHours();
  }

  /** 7 giorni a partire da oggi, con festivi e chiusure (assets/js/hours.js). */
  function renderHours() {
    $('[data-hours]').innerHTML = L.weekHours(M.business.hours, M.business.specialHours, L.romeNow(new Date()))
      .map((d) => `<li><span>${esc(tr(L.dayName(d.day)))}${d.special ? ` ${esc(L.shortDate(d.date))}` : ''}</span><span>${d.slots.length ? esc(L.slotsText(d.slots)) : esc(tr('Chiuso'))}</span></li>`).join('');
  }

  // ---------- Menu ----------

  function itemRow(item) {
    const out = item.available === false;
    return `
      <button class="item${out ? ' is-out' : ''}" type="button" data-item="${item.id}">
        <span class="item__text">
          <span class="item__name">${esc(item.name)} ${spice(item.spice)}</span>
          ${item.description ? `<span class="item__desc">${esc(tr(item.description))}</span>` : ''}
          <span class="item__meta">
            ${M.bestSellers.includes(item.id) ? `<span class="tag tag--star">${tr('★ Più ordinato')}</span>` : ''}
            ${isVeg(item) ? '<span class="tag tag--veg">Vegetariano</span>' : ''}
            ${out ? '<span class="tag tag--out">Esaurito</span>' : ''}
          </span>
        </span>
        <span class="item__photo">
          <img src="${esc(asset(item.image))}" alt="" loading="lazy" width="320" height="320">
          <span class="item__plus">${ICON.plus}</span>
        </span>
        <span class="item__fav${isFav(item.id) ? ' is-on' : ''}" data-fav="${item.id}" role="button" tabindex="0" aria-label="Preferito" aria-pressed="${isFav(item.id)}">${HEART}</span>
      </button>`;
  }

  function renderMenu() {
    $('[data-cats]').innerHTML = M.categories.map((c) => `
      <a class="cat" href="#/menu/${esc(c.slug)}" data-cat="${esc(c.slug)}">${esc(tr(c.name))}</a>`).join('');
    $('[data-menu]').innerHTML = M.categories.map((c) => `
      <section class="menu-sec" id="cat-${esc(c.slug)}" data-sec="${esc(c.slug)}">
        <h2 class="display menu-sec__title">${esc(tr(c.name))}</h2>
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

  // ---------- Ricerca nel menu ----------
  // Cerca in nome, descrizione e categoria (anche nella lingua scelta), senza badare ad accenti e maiuscole.
  // "piccante" e "vegetariano" trovano i prodotti con quella caratteristica.
  const fold = (s) => String(s || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');
  const CAT_WORDS = {
    'Combo Menù': 'combo menu', 'Chicken Burgers': 'panino panini hamburger burger',
    'Wings': 'ali alette ala', 'Tenders Chicken': 'straccetti filetti strips', 'Extra Sides': 'contorni contorno',
    'Fries': 'patatine patate frites pommes', 'Salse DIP': 'salsa sauce', 'Birre': 'birra beer bier',
    'Bevande Analcoliche': 'bibita bibite bevanda drink drinks bere acqua',
  };
  const SPICY = 'piccante piccanti spicy hot picante epice epicee scharf';
  const CHICKEN = 'pollo chicken poulet hahnchen huhn';
  const VEG = 'vegetariano vegetariana vegetarian veggie veg vegetarien vegetarienne vegetarisch';
  let searchIndex = null;
  function buildSearchIndex() {
    const seen = new Set();
    searchIndex = [];
    M.categories.forEach((c) => c.items.forEach((item) => {
      if (seen.has(item.id)) return;
      seen.add(item.id);
      const base = fold([item.name, item.description, tr(item.description || ''), c.name, tr(c.name), CAT_WORDS[c.name] || ''].join(' '));
      searchIndex.push({ item, text: [base, /pollo|chicken|wings|tender|nugget/.test(base) && !isVeg(item) ? CHICKEN : '',
        item.spice ? SPICY : '', isVeg(item) ? VEG : ''].join(' ') });
    }));
  }
  function runSearch() {
    const input = $('[data-menu-search]');
    const q = input.value.trim();
    const box = $('[data-search-results]');
    const on = q.length > 0;
    $('[data-search-clear]').hidden = !on;
    $('[data-menu]').hidden = on;
    $('[data-cats]').hidden = on;
    box.hidden = !on;
    if (!on) { box.innerHTML = ''; return; }
    if (!searchIndex) buildSearchIndex();
    const words = fold(q).split(/\s+/).filter(Boolean);
    const found = searchIndex.filter((x) => words.every((w) => x.text.includes(w))).map((x) => x.item);
    const tip = (w) => `<button class="cat" type="button" data-search-tip="${esc(tr(w))}">${esc(tr(w))}</button>`;
    box.innerHTML = found.length
      ? `<p class="search-results__count">${found.length === 1 ? tr('1 prodotto') : tr('{n} prodotti', { n: found.length })}</p>${found.map(itemRow).join('')}`
      : `<div class="search-results__empty">
          <img src="../assets/img/brand/mascot.png" alt="" width="90" height="90">
          <p><strong>${tr('Nessun prodotto per «{q}»', { q: esc(q) })}</strong></p>
          <p>${tr('Prova con:')}</p>
          <div class="search-results__tips">${['pollo', 'piccante', 'vegetariano', 'patatine', 'salsa'].map(tip).join('')}</div>
        </div>`;
  }
  function clearSearch() {
    const input = $('[data-menu-search]');
    if (!input || !input.value) return;
    input.value = '';
    runSearch();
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
  // ---------- Lingue (come il sito delle carte: italiano, inglese, spagnolo, francese, tedesco)
  // I testi sono scritti in italiano; i18n.js ha le traduzioni (chiave = testo italiano).
  // I titoli con la parte in corsivo si traducono interi (chiave = HTML del titolo).
  const I18N = root.FFC_I18N || { langs: { it: 'Italiano' }, flags: { it: '🇮🇹' }, dict: {} };
  const LANG_KEY = 'famous.lingua';
  function lang() {
    let saved = null;
    try { saved = root.localStorage.getItem(LANG_KEY); } catch (e) { /* niente */ }
    if (saved && I18N.langs[saved]) return saved;
    const nav = (root.navigator.languages || [root.navigator.language || 'it'])
      .map((l) => String(l).slice(0, 2).toLowerCase()).find((l) => I18N.langs[l]);
    return nav || 'it';
  }
  const LANG = lang();
  // Testi dell'app + testi del menu (menu-i18n.js: descrizioni, categorie, opzioni di Qromo)
  const MENU_DICT = (root.FFC_MENU_I18N || {})[LANG];
  const DICT = (I18N.dict && I18N.dict[LANG]) ? { ...I18N.dict[LANG], ...(MENU_DICT || {}) } : null;
  const dateLocale = () => ({ it: 'it-IT', en: 'en-GB', es: 'es-ES', fr: 'fr-FR', de: 'de-DE' })[LANG] || 'it-IT';
  function tr(s, vars) {
    let out = (DICT && DICT[s]) || s;
    if (vars) out = out.replace(/\{(\w+)\}/g, (m, k) => (k in vars ? vars[k] : m));
    return out;
  }
  const norm = (h) => h.replace(/\s+/g, ' ').trim();
  const ATTRS = ['aria-label', 'placeholder', 'title'];
  function translateTree(node) {
    if (!DICT || !node) return;
    if (node.nodeType === 3) {
      const key = node.data.trim();
      if (key && DICT[key]) node.data = node.data.replace(key, DICT[key]);
      else if (key.includes(', ')) {                      // elenchi (es. allergeni): si traduce parola per parola
        const parts = key.split(', ');
        if (parts.every((x) => DICT[x])) node.data = node.data.replace(key, parts.map((x) => DICT[x]).join(', '));
      }
      return;
    }
    if (node.nodeType !== 1 || node.matches('script,style,svg,iframe,textarea')) return;
    if (node.children.length && node.querySelector(':scope > .script')) {     // titolo con il corsivo: si traduce intero
      const html = DICT[norm(node.innerHTML)];
      if (html) { node.innerHTML = html; return; }
    }
    ATTRS.forEach((a) => {
      const v = node.getAttribute(a);
      if (v && DICT[v.trim()]) node.setAttribute(a, DICT[v.trim()]);
    });
    node.childNodes.forEach(translateTree);
  }
  function startTranslating() {
    document.documentElement.lang = LANG;
    if (!DICT) return;
    translateTree(document.body);
    new MutationObserver((list) => list.forEach((m) => m.addedNodes.forEach(translateTree)))
      .observe(document.body, { childList: true, subtree: true });
  }
  function langSheet() {
    openSheet(`
      <div class="lang-sheet">
        <h2 id="sheet-title" class="display sheet__title">${tr('Lingua')}</h2>
        <ul class="lang-list" role="list">
          ${Object.keys(I18N.langs).map((l) => `
            <li><button type="button" class="lang-opt${l === LANG ? ' is-on' : ''}" data-set-lang="${l}">
              <span aria-hidden="true">${I18N.flags[l] || ''}</span> ${esc(I18N.langs[l])}</button></li>`).join('')}
        </ul>
      </div>`);
  }
  function setLang(l) {
    if (!I18N.langs[l]) return;
    try { root.localStorage.setItem(LANG_KEY, l); } catch (e) { /* niente */ }
    root.location.reload();
  }

  function openSheet(html, opts = {}) {
    const sheet = $('[data-sheet]');
    const body = $('[data-sheet-body]');
    const panel = $('.sheet__panel');
    clearTimeout(sheetTimer);
    panel.classList.toggle('sheet__panel--tall', !!opts.tall);
    panel.classList.remove('sheet__panel--famous', 'sheet__panel--student');
    if (opts.theme) panel.classList.add(`sheet__panel--${opts.theme}`);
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
      .map((g) => `<li><strong>${esc(tr(g.name))}</strong> ${g.choices.slice(0, 6).map((c) => esc(tr(c.name))).join(', ')}${g.choices.length > 6 ? '…' : ''}</li>`).join('');
    openSheet(`
      <div class="pd">
        <img class="pd__img" src="${esc(asset(item.image))}" alt="${esc(item.name)}" width="640" height="640">
        ${cat ? `<p class="kicker">${esc(cat.name)}</p>` : ''}
        <h2 id="sheet-title" class="display pd__name">${esc(item.name)} ${spice(item.spice)}</h2>
        <button class="fav-btn${isFav(item.id) ? ' is-on' : ''}" type="button" data-fav="${item.id}" data-fav-label="1" aria-pressed="${isFav(item.id)}">${HEART}<span>${isFav(item.id) ? 'Nei preferiti' : 'Aggiungi ai preferiti'}</span></button>
        ${item.description ? `<p class="pd__desc">${esc(tr(item.description))}</p>` : ''}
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

  const waitText = (min) => (min >= 60 ? tr('tra {h} h {m} min', { h: Math.floor(min / 60), m: min % 60 }) : tr('tra {m} min', { m: min }));
  let offersKey = '';

  function renderOffers() {
    const st = famousDaysState();
    if (st.kind === 'over') { renderCoupons(); return; }   // dopo i Famous Days: le offerte della Famous Card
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
        <p class="deal-wait__title">${tr("L'offerta di oggi esce alle {t}", { t: esc(st.hour) })}</p>
        <p class="deal-wait__text">${tr('Torna qui {wait}: ogni giorno un prezzo da urlo, solo per quel giorno.', { wait: waitText(st.wait) })}</p>
      </div>`;
    } else if (st.kind === 'before') {
      html = `
      <div class="deal-wait">
        <p class="deal-wait__clock">${st.startDay}/${F.month}</p>
        <p class="deal-wait__title">${tr('I Famous Days partono il {d} dicembre', { d: st.startDay })}</p>
        <p class="deal-wait__text">${tr('Ogni giorno alle {t} una nuova offerta, solo per quel giorno.', { t: esc(F.hour) })}</p>
      </div>`;
    } else {
      html = `
      <div class="deal-wait">
        <p class="deal-wait__clock">🎄</p>
        <p class="deal-wait__title">I Famous Days sono finiti</p>
        <p class="deal-wait__text">Tieni la Famous Card nel Wallet: le prossime offerte arrivano lì con una notifica.</p>
      </div>`;
    }
    html += calendarHtml(st);
    html += `
      <div class="deal-how">
        <p class="deal-how__title">Come si usa</p>
        <ol>
          <li>Ogni giorno alle ${esc(F.hour)} trovi qui l'offerta, e ti arriva la notifica se le hai attivate nell'app o hai la Famous Card nel Wallet.</li>
          <li>Vieni da Famous in Via Oberdan: l'offerta vale solo in negozio, per quel giorno.</li>
          <li>${tr('In cassa fai scansionare la tua <strong>Famous Card</strong>.')}</li>
        </ol>
        ${myCards().fidelity ? '' : `<a class="btn btn--small" data-card-frame="fidelity" href="${esc(C.links.famousCard)}">${tr('Prendi la Famous Card gratis')}</a>`}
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
          <span><b>${tr("L'offerta di oggi esce alle {t}", { t: esc(st.hour) })}</b><small>Famous Days · ${waitText(st.wait)}</small></span>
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

  // Calendario a caselle (come l'Avvento di McDonald's): giorni passati aperti, oggi in evidenza, futuri chiusi
  function calendarHtml(st) {
    const F = C.famousDays;
    const now = romeClock();
    const ym = now.y * 100 + now.m; const fym = F.year * 100 + F.month;
    const cells = F.days.map((o) => {
      let state;
      if (ym > fym || (ym === fym && now.d > o.day)) state = 'past';
      else if (ym === fym && now.d === o.day) state = st.kind === 'live' ? 'today' : 'soon';
      else state = 'closed';
      if (state === 'closed' || state === 'soon') {
        const hour = (F.specialHour && F.specialHour[o.day]) || F.hour;
        return `<li class="cal__cell cal__cell--${state}" title="${tr('Si apre il {d} dicembre alle {t}', { d: o.day, t: hour })}">
          <span class="cal__num">${o.day}</span>${state === 'soon' ? `<span class="cal__hour">${esc(hour)}</span>` : ''}</li>`;
      }
      const d = dealData(o);
      return `<li class="cal__cell cal__cell--${state}"${state === 'today' ? ' data-offer="today" role="button" tabindex="0"' : ''}>
        <span class="cal__day">${o.day}/${F.month}</span>
        <img src="${esc(d.image)}" alt="" loading="lazy" width="120" height="120">
        <span class="cal__name">${esc(o.title)}</span>
        <span class="cal__price">${L.formatPrice(o.price)}</span>
        ${state === 'today' ? '<span class="cal__flag">Oggi</span>' : ''}
      </li>`;
    }).join('');
    return `
      <section class="cal" aria-labelledby="cal-title">
        <h2 id="cal-title" class="display cal__title">Il <span class="script">calendario</span></h2>
        <p class="cal__lead">${tr('Una casella al giorno: si apre alle {t}.', { t: esc(F.hour) })}</p>
        <ol class="cal__grid" role="list">${cells}</ol>
      </section>`;
  }

  // ---------- Le offerte (da gennaio): fino a 5 offerte della Famous Card, una volta a testa ----------
  // Le crea il gestionale delle carte; in cassa basta il QR della Famous Card. In più, per il compleanno,
  // −10% sullo scontrino il giorno prima, il giorno e il giorno dopo.
  const COUPONS_SEEN = 'famous.offerte.viste';
  let coupons = null; let couponsAt = 0; let couponsBusy = null;

  function loadCoupons(force) {
    if (couponsBusy) return couponsBusy;                      // già in corso: si aspetta quella
    if (!force && coupons && Date.now() - couponsAt < 5 * 60 * 1000) return Promise.resolve();
    couponsBusy = fetchCoupons();
    return couponsBusy;
  }
  async function fetchCoupons() {
    const card = myCards().fidelity;
    try {
      coupons = await api('/offerte' + (card ? `?code=${encodeURIComponent(card.code)}` : ''));
    } catch (e) {
      if (!coupons) coupons = { offers: [], birthday: null, error: true };
    }
    couponsAt = Date.now(); couponsBusy = null;
    renderCoupons();
  }

  const dayMonth = (iso) => (iso ? `${iso.slice(8, 10)}/${iso.slice(5, 7)}` : '');
  // Foto del prodotto; se manca o non si carica più (prodotto tolto dal menu) resta l'emoji.
  const couponEmoji = (o, cls) => `<span class="${cls}__emoji" aria-hidden="true">${esc(o.emoji)}</span>`;
  const couponPic = (o, cls) => (o.photo
    ? `<img class="${cls}__photo" src="${esc(asset(o.photo))}" alt="" width="640" height="640" data-emoji="${esc(o.emoji)}">`
    : couponEmoji(o, cls));
  document.addEventListener('error', (e) => {
    const m = e.target.matches && e.target.matches('img[data-emoji]') && /^(coupon(?:-sheet)?)__photo$/.exec(e.target.className);
    if (m) e.target.outerHTML = couponEmoji({ emoji: e.target.dataset.emoji }, m[1]);
  }, true);

  const birthdayOffer = () => (myCards().fidelity && coupons && coupons.birthday && !coupons.birthday.used ? coupons.birthday : null);
  const couponsNew = () => (coupons && coupons.offers || []).filter((o) => !o.used).map((o) => o.id).join(',');

  function renderCoupons() {
    loadCoupons();
    const has = !!myCards().fidelity;
    const key = `c${has}${JSON.stringify(coupons)}${LANG}`;
    if (key === offersKey) return;
    offersKey = key;
    $('[data-offers-head]').innerHTML = tr('Le <span class="script">offerte</span>');
    $('[data-offers-lead]').textContent = 'Le offerte riservate a chi ha la Famous Card.';
    const data = coupons || { offers: [] };
    const b = birthdayOffer();
    const name = firstName();
    let html = '';
    if (b) {
      html += `
      <button class="bday" type="button" data-coupon="bday">
        <span class="bday__tag">🎂 ${name ? tr('Buon compleanno {n}!', { n: esc(name) }) : 'Buon compleanno!'}</span>
        <span class="bday__big">−${b.percent}%</span>
        <span class="bday__text">Sul tuo scontrino</span>
        <span class="bday__valid">${tr('Fino al {d} · una volta sola', { d: dayMonth(b.to) })}</span>
      </button>`;
    }
    if (!coupons) {
      html += '<p class="coupons__wait">Carico le offerte…</p>';
    } else if (data.error && !data.offers.length) {
      html += `
      <div class="deal-wait">
        <p class="deal-wait__clock">📶</p>
        <p class="deal-wait__title">Offerte non disponibili</p>
        <p class="deal-wait__text">Controlla la connessione e riprova tra poco.</p>
      </div>`;
    } else if (!data.offers.length) {
      html += `
      <div class="deal-wait">
        <p class="deal-wait__clock">🍗</p>
        <p class="deal-wait__title">Nuove offerte in arrivo</p>
        <p class="deal-wait__text">Attiva le notifiche dell'app: ti avvisiamo quando escono.</p>
      </div>`;
    } else {
      html += `<ul class="coupons" role="list">${data.offers.map((o) => `
        <li><button class="coupon${o.used ? ' coupon--used' : ''}" type="button" data-coupon="${o.id}">
          ${couponPic(o, 'coupon')}
          <span class="coupon__body">
            <span class="coupon__title">${esc(o.title)}</span>
            ${o.detail ? `<span class="coupon__detail">${esc(o.detail)}</span>` : ''}
            ${o.price ? `<span class="coupon__price"><b>${esc(o.price)}</b>${o.full ? ` <s>${esc(o.full)}</s>` : ''}</span>` : ''}
          </span>
          <span class="coupon__cta">${o.used ? '✓ Usata' : has ? 'Usa' : '🔒'}</span>
        </button></li>`).join('')}</ul>
        <p class="coupons__rule">Ogni QR vale una volta sola · solo in negozio · non cumulabili</p>`;
    }
    if (!has) {
      html += `
      <div class="coupons-lock">
        <p class="coupons-lock__title">Sblocca le offerte</p>
        <p class="coupons-lock__text">Sono per chi ha la Famous Card. È gratis e si fa in un minuto, qui nell'app.</p>
        <a class="btn btn--small" data-card-frame="fidelity" href="${esc(C.links.famousCard)}">${tr('Prendi la Famous Card gratis')}</a>
        <p class="coupons-lock__bday">🎂 E per il tuo compleanno: −10% sullo scontrino</p>
      </div>`;
    }
    html += `
      <div class="deal-how">
        <p class="deal-how__title">Come si usa</p>
        <ol>
          <li>Scegli l'offerta che vuoi e toccala: ognuna ha il suo QR.</li>
          <li>Fai scansionare il QR in cassa: l'offerta viene riconosciuta da sola.</li>
          <li>Il QR vale una volta sola, solo in negozio.</li>
          <li>Per il tuo compleanno hai il −10% sullo scontrino: il giorno prima, il giorno stesso e il giorno dopo.</li>
          <li>Offerte e sconto compleanno non si sommano: ne usi uno per volta.</li>
        </ol>
      </div>`;
    $('[data-offers]').innerHTML = html;
    // in Home: il regalo di compleanno in cima
    const box = $('[data-today]');
    if (b) {
      box.innerHTML = `
        <button class="today__card today__card--bday" type="button" data-coupon="bday">
          <span class="today__img today__img--bday" aria-hidden="true">🎂</span>
          <span class="today__text">
            <span class="today__kicker">${name ? tr('Buon compleanno {n}!', { n: esc(name) }) : 'Buon compleanno!'}</span>
            <span class="today__title">${tr('−{p}% sul tuo scontrino', { p: b.percent })}</span>
            <span class="today__price"><em>${tr('Fino al {d}', { d: dayMonth(b.to) })}</em></span>
          </span>
          <svg class="today__go" viewBox="0 0 24 24" aria-hidden="true"><path d="M9 5l7 7-7 7" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/></svg>
        </button>`;
      box.hidden = false;
    } else { box.hidden = true; box.innerHTML = ''; }
    const fresh = couponsNew();
    $('[data-offer-badge]').hidden = !(b || (fresh && localStorage.getItem(COUPONS_SEEN) !== fresh))
      || document.body.dataset.tab === 'offerte';
    if (document.body.dataset.tab === 'offerte') markCouponsSeen();
  }

  function markCouponsSeen() {
    try { localStorage.setItem(COUPONS_SEEN, couponsNew()); } catch (e) { /* modalità privata */ }
    $('[data-offer-badge]').hidden = true;
  }

  // Con il QR dell'offerta aperto: appena la cassa la registra, il foglio passa da solo a "Già usata"
  let couponWatch = 0;
  function watchCoupon(id, qr) {
    clearInterval(couponWatch);
    const until = Date.now() + 5 * 60 * 1000;
    const started = Date.now();
    couponWatch = setInterval(async () => {
      const live = $(`[data-coupon-live="${id}"]`);
      const closed = !live || !$('[data-sheet]').classList.contains('is-open');
      if ((closed && Date.now() - started > 2000) || Date.now() > until) { clearInterval(couponWatch); return; }
      if (closed || document.hidden) return;
      await loadCoupons(true);
      const o = ((coupons || {}).offers || []).find((x) => String(x.id) === String(id));
      if (o && (o.used || o.qr !== qr) && $(`[data-coupon-live="${id}"]`)) { clearInterval(couponWatch); couponSheet(id); }
    }, 4000);
  }

  function couponSheet(id) {
    const card = myCards().fidelity;
    if (!card) { cardFrameSheet('fidelity'); return; }
    const data = coupons || { offers: [] };
    let head;
    if (id === 'bday') {
      const b = birthdayOffer();
      if (!b) return;
      head = `
        <p class="coupon-sheet__emoji" aria-hidden="true">🎂</p>
        <p class="coupon-sheet__kicker">Buon compleanno!</p>
        <h2 id="sheet-title" class="display coupon-sheet__title">${tr('−{p}% sul tuo scontrino', { p: b.percent })}</h2>
        <p class="coupon-sheet__note">${tr('Valido fino al {d}, una volta sola. In più ci sono i tuoi 100 punti regalo.', { d: dayMonth(b.to) })}</p>
        <p class="coupon-sheet__note">Offerte e sconto compleanno non si sommano: ne usi uno per volta.</p>`;
    } else {
      const o = data.offers.find((x) => String(x.id) === String(id));
      if (!o) return;
      head = `
        ${couponPic(o, 'coupon-sheet')}
        <p class="coupon-sheet__kicker">${o.used ? tr('Già usata il {d}', { d: dayMonth(o.used_at) }) : 'Offerta Famous Card'}</p>
        <h2 id="sheet-title" class="display coupon-sheet__title">${esc(o.title)}</h2>
        ${o.price ? `<p class="coupon-sheet__price"><b>${esc(o.price)}</b>${o.full ? ` <s>${esc(o.full)}</s>` : ''}</p>` : ''}
        ${o.detail ? `<p class="coupon-sheet__note">${esc(o.detail)}</p>` : ''}`;
      if (o.used) {
        openSheet(`<div class="qr-sheet coupon-sheet">${head}<p class="qr-sheet__hint">Hai già usato questa offerta: guarda le altre!</p></div>`, { theme: 'famous' });
        return;
      }
    }
    const d = card.data;
    const offer = id === 'bday' ? null : data.offers.find((x) => String(x.id) === String(id));
    if (offer && !offer.qr) {      // offerte lette senza carta (appena collegata) o senza connessione: si ricaricano
      openSheet(`<div class="qr-sheet coupon-sheet">${head}<p class="qr-sheet__hint">Controlla la connessione e riprova tra poco.</p></div>`, { theme: 'famous' });
      loadCoupons(true).then(() => {
        const o = (coupons.offers || []).find((x) => String(x.id) === String(id));
        if (o && (o.qr || o.used) && $('.coupon-sheet')) couponSheet(id);
      });
      return;
    }
    if (offer) watchCoupon(id, offer.qr);
    openSheet(`
      <div class="qr-sheet coupon-sheet"${offer ? ` data-coupon-live="${esc(id)}"` : ''}>
        ${head}
        <div class="qr-sheet__code">${qrImg(offer || d)}</div>
        <p class="qr-sheet__name">${esc(`${d.firstName} ${d.lastName}`)}</p>
        <p class="qr-sheet__hint">${offer ? tr('Mostra questo QR in cassa: vale solo per questa offerta.')
          : tr('È il QR della tua Famous Card: mostralo in cassa e chiedi «{t}». La cassa vede da sola le tue offerte.', { t: esc(tr('sconto compleanno')) })}</p>
        <p class="qr-sheet__small">Ogni QR vale una volta sola · solo in negozio · non cumulabili</p>
      </div>`, { theme: 'famous' });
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
          <p class="deal-code__value deal-code__value--small">Mostra la Famous Card in cassa</p>
          <p class="deal-code__valid">${tr('Fai scansionare la Famous Card.')} ${esc(tr(C.famousDays.rule))}</p>
        </div>
        ${myCards().fidelity
          ? '<button class="btn" type="button" data-show-qr="fidelity">Mostra la tua Famous Card</button>'
          : `<a class="btn" data-card-frame="fidelity" href="${esc(C.links.famousCard)}">Prendi la Famous Card</a>`}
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

  // ---------- Le mie carte: Famous Card e Student Card collegate all'app (stessi dati del Wallet) ----------

  const CARDS_KEY = 'famous.carte';
  const KIND_LABEL = { fidelity: 'Famous Card', student: 'Student Card' };
  const store = {
    get(key, fallback) { try { return JSON.parse(localStorage.getItem(key)) ?? fallback; } catch (e) { return fallback; } },
    set(key, value) { try { localStorage.setItem(key, JSON.stringify(value)); } catch (e) { /* modalità privata */ } },
  };
  const myCards = () => store.get(CARDS_KEY, {});
  const wcardTemplates = {};

  async function api(path, opts = {}) {
    const res = await fetch(C.links.cardApi + path, {
      ...opts, headers: { 'Content-Type': 'application/json', ...(opts.headers || {}) },
    });
    const data = await res.json().catch(() => ({}));
    if (!res.ok) { const e = new Error(data.error || `Errore ${res.status}`); e.status = res.status; throw e; }
    return data;
  }

  // key = chiave dell'app per le notifiche della carta: arriva solo collegando la carta con i dati
  // o creandola/recuperandola dentro l'app (il solo codice non basta). Si tiene fuori dai dati della carta.
  function saveCard(data, key) {
    const all = myCards();
    const prev = all[data.kind];
    const k = /^[a-f0-9]{32}$/.test(key || data.key || '') ? (key || data.key) : (prev && prev.code === data.code ? prev.key || '' : '');
    const clean = { ...data }; delete clean.key;
    all[data.kind] = { code: data.code, key: k, data: clean, at: Date.now() };
    store.set(CARDS_KEY, all);
  }

  // QR della carta come immagine: dentro un'immagine il codice SVG non può eseguire niente
  function qrImg(d) {
    const svg = String(d.qr || '');
    if (!/^\s*(<\?xml[^>]*>\s*)?<svg[\s>]/i.test(svg)) return '';
    return `<img class="qr-img" src="data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}" alt="QR della carta" width="300" height="300">`;
  }

  async function refreshCards() {
    const all = myCards();
    await Promise.all(Object.keys(all).map(async (kind) => {
      try {
        saveCard(await api(`/carta/${encodeURIComponent(all[kind].code)}`));
      } catch (e) {
        if (e.status === 404) { const cur = myCards(); delete cur[kind]; store.set(CARDS_KEY, cur); }   // carta eliminata
      }
    }));
    renderCards();
    renderHello();
    renderRating();
  }

  const itDate = (iso) => (iso && /^\d{4}-\d{2}-\d{2}$/.test(iso) ? iso.split('-').reverse().join('/') : iso || '');
  const firstName = () => { const c = myCards(); return ((c.fidelity || c.student || {}).data || {}).firstName || ''; };

  function rewardEmoji(name) {
    const n = (name || '').toLowerCase();
    if (/maglietta|cappello/.test(n)) return '👕';
    if (/maxi/.test(n)) return '🍗';
    if (/combo|menu|menù/.test(n)) return '🍔';
    if (/panino|burger/.test(n)) return '🍔';
    if (/waffle|patatin|fries/.test(n)) return '🍟';
    return '🎁';
  }

  function liveCard(kind, d) {
    const famous = kind === 'fidelity';
    return `
      <div class="wcard wcard--${famous ? 'famous' : 'student'} wcard--live" data-wcard="${kind}" data-show-qr="${kind}" role="button" tabindex="0" aria-label="${tr('Mostra il QR della {card}', { card: KIND_LABEL[kind] })}">
        <span class="wcard__head">
          <img class="wcard__lockup" src="img/card-lockup-${famous ? 'famous' : 'student'}.png" alt="${KIND_LABEL[kind]}" width="640" height="200">
          <span class="wcard__field">${famous
            ? `<small>PUNTI</small><b>${Number(d.points || 0)}</b>`
            : `<small>SCONTO</small><b>${esc(String(d.discount || '20%'))}</b>`}</span>
        </span>
        <img class="wcard__strip" src="img/card-strip-${famous ? 'famous' : 'student'}.png" alt="" width="750" height="246">
        <span class="wcard__foot">
          <span class="wcard__field wcard__field--left"><small>${famous ? 'TITOLARE' : (d.validUntil ? 'VALIDA FINO AL' : 'TITOLARE')}</small>
            <b>${esc(famous || !d.validUntil ? `${d.firstName} ${d.lastName}` : itDate(d.validUntil))}</b></span>
          <button class="wcard__cta wcard__cta--qr" type="button" data-show-qr="${kind}">Mostra QR</button>
        </span>
        ${d.valid === false ? '<span class="wcard__invalid">Carta non attiva: chiedi in cassa</span>' : ''}
      </div>`;
  }

  function renderCards() {
    const all = myCards();
    ['fidelity', 'student'].forEach((kind) => {
      const el = $(`[data-wcard="${kind}"]`);
      if (!el) return;
      if (!wcardTemplates[kind]) wcardTemplates[kind] = el.outerHTML;
      el.outerHTML = all[kind] ? liveCard(kind, all[kind].data) : wcardTemplates[kind];
    });
    const f = all.fidelity && all.fidelity.data;
    const st = all.student && all.student.data;
    let html = '';
    if (f) {
      const pts = Number(f.points || 0);
      const next = f.nextPoints ? Math.min(100, Math.round((pts / f.nextPoints) * 100)) : 100;
      const nr = (f.rewards || []).find((r) => !r.ready);
      const nextTxt = nr ? `🔥 ${tr('Ti mancano {n} punti per: {name}', { n: nr.missing, name: `${rewardEmoji(nr.name)} ${tr(nr.name)}` })}` : '';
      html += `
        <section class="rewards" aria-labelledby="rewards-title">
          <div class="rewards__head">
            <h2 id="rewards-title" class="display rewards__title">I tuoi <span class="script">premi</span></h2>
            <span class="rewards__pts"><b>${pts}</b> ${tr('punti')}</span>
          </div>
          ${nextTxt ? `<div class="rewards__next"><p>${esc(nextTxt)}</p><span class="bar"><i style="width:${next}%"></i></span></div>` : ''}
          <ul class="rewards__list" role="list">
            ${(f.rewards || []).map((r) => `
              <li class="reward${r.ready ? ' is-ready' : ''}">
                <span class="reward__icon" aria-hidden="true">${rewardEmoji(r.name)}</span>
                <span class="reward__text"><b>${esc(r.name)}</b><small>${tr('{n} punti', { n: r.points })}</small></span>
                <span class="reward__state">${r.ready ? tr('Pronto: riscattalo in cassa') : tr('Mancano {n} punti', { n: r.missing })}</span>
              </li>`).join('')}
          </ul>
          ${f.message ? `<div class="card-msg"><p class="card-msg__label">Comunicazioni</p><p>${esc(f.message)}</p></div>` : ''}
          ${historyHtml(f.history)}
        </section>`;
    }
    if (st) {
      html += `
        <section class="card-info" aria-label="La tua Student Card">
          <p class="card-info__title">La tua Student Card</p>
          <dl>
            <div><dt>Titolare</dt><dd>${esc(`${st.firstName} ${st.lastName}`)}</dd></div>
            ${st.school ? `<div><dt>Istituto</dt><dd>${esc(st.school)}</dd></div>` : ''}
            ${st.studyYear ? `<div><dt>Anno di studi</dt><dd>${esc(st.studyYear)}</dd></div>` : ''}
            ${st.validUntil ? `<div><dt>Valida fino al</dt><dd>${esc(itDate(st.validUntil))}</dd></div>` : ''}
          </dl>
          ${!f && st.message ? `<div class="card-msg"><p class="card-msg__label">Comunicazioni</p><p>${esc(st.message)}</p></div>` : ''}
        </section>`;
    }
    if (f || st) {
      html += `<p class="card-extra__links">${Object.keys(all).map((k) => `
        <button type="button" data-unlink-card="${k}">${tr('Scollega la {card}', { card: KIND_LABEL[k] })}</button>`).join(' · ')}</p>`;
    }
    $('[data-card-extra]').innerHTML = html;
    const missing = ['fidelity', 'student'].filter((k) => !all[k]);
    const btn = $('[data-link-card]');
    btn.hidden = !missing.length;
    btn.innerHTML = missing.length === 2
      ? "<strong>Hai già la card?</strong> Collegala all'app per vedere punti, premi e QR"
      : `<strong>${tr('Hai anche la {card}?', { card: KIND_LABEL[missing[0]] })}</strong> ${tr("Collegala all'app")}`;
  }

  // ---------- Storico dei punti (movimenti, come il retro della carta)
  function historyHtml(list) {
    if (!list || !list.length) return '';
    const row = (h) => {
      const d = new Date(String(h.at).replace(' ', 'T'));
      const when = isNaN(d) ? '' : d.toLocaleDateString(dateLocale(), { day: 'numeric', month: 'short', year: 'numeric' });
      return `<li class="hist__row"><span class="hist__text"><b>${esc(h.reason || tr('Movimento punti'))}</b><small>${esc(when)}</small></span>
        <span class="hist__pts${h.delta < 0 ? ' is-minus' : ''}">${h.delta > 0 ? '+' : ''}${h.delta}</span></li>`;
    };
    return `
      <details class="hist">
        <summary>${tr('Storico dei punti')} <small>(${list.length})</small></summary>
        <ul class="hist__list" role="list">${list.map(row).join('')}</ul>
      </details>`;
  }

  // ---------- Iscrizione alla carta dentro l'app (la pagina della carta in un box, come l'ordine Qromo)
  const cardOrigin = () => { try { return new URL(C.links.cardApi).origin; } catch (e) { return ''; } };
  function cardFrameSheet(kind) {
    if (myCards()[kind]) { qrSheet(kind); return; }          // carta già collegata: si mostra la carta, non il modulo
    const url = new URL(C.links[kind === 'student' ? 'studentCard' : 'famousCard']);
    url.searchParams.set('lang', lang());
    openSheet(`
      <div class="cardframe">
        <h2 id="sheet-title" class="display sheet__title">${KIND_LABEL[kind]}</h2>
        <p class="cardframe__done" data-frame-done hidden></p>
        <iframe class="cardframe__iframe" src="${esc(url.href)}" title="${esc(KIND_LABEL[kind])}" allow="clipboard-write" referrerpolicy="strict-origin-when-cross-origin"></iframe>
      </div>`, { tall: true });
  }

  // La pagina della carta, finita l'iscrizione (o il recupero), avvisa l'app: la carta si collega da sola
  root.addEventListener('message', async (e) => {
    if (e.origin !== cardOrigin() || !e.data || e.data.type !== 'famous-card') return;
    const code = String(e.data.code || '').toUpperCase();
    const key = /^[a-f0-9]{32}$/.test(String(e.data.key || '')) ? e.data.key : '';
    if (!/^[A-Z0-9]{4,16}$/.test(code)) return;
    const have = Object.values(myCards()).find((c) => c.code === code);
    if (have && (have.key || !key)) return;
    try {
      const card = await api(`/carta/${encodeURIComponent(code)}`);
      saveCard(card, key);
      renderCards(); renderHello(); renderRating(); syncPush();
      const done = $('[data-frame-done]');
      if (done) { done.hidden = false; done.textContent = tr("Fatto! La carta è collegata all'app: la trovi nella scheda Card."); }
    } catch (err) { /* resta la pagina della carta: si può collegare a mano */ }
  });

  // ---------- Valutazione dopo la visita (come la pagina feedback della carta)
  const RATED_KEY = 'famous.valutate';
  function ratingTarget() {
    const all = myCards();
    const c = [all.fidelity, all.student].filter(Boolean).sort((a, b) => ((b.data.lastVisit || '') > (a.data.lastVisit || '') ? 1 : -1))[0];
    if (!c || !c.data.lastVisit) return null;
    const visit = c.data.lastVisit;
    if (c.data.lastRating && c.data.lastRating >= visit) return null;
    if ((store.get(RATED_KEY) || []).includes(visit)) return null;
    if (Date.now() - new Date(String(visit).replace(' ', 'T')).getTime() > 4 * 864e5) return null;       // vale per 4 giorni
    return { code: c.code, visit, review: c.data.reviewUrl };
  }
  function renderRating() {
    const tgt = ratingTarget();
    $$('[data-rating-box]').forEach((box) => {
      box.hidden = !tgt;
      if (!tgt) { box.innerHTML = ''; return; }
      box.innerHTML = `
        <p class="rate__title">${tr("Com'è andata la tua ultima visita?")}</p>
        <div class="rate__stars" role="group" aria-label="${tr('Valutazione')}">
          ${[1, 2, 3, 4, 5].map((n) => `<button type="button" class="rate__star" data-rate="${n}" aria-label="${n}/5">★</button>`).join('')}
        </div>
        <button class="rate__later" type="button" data-rate-skip>${tr('Non ora')}</button>`;
    });
  }
  function skipRating() { const t = ratingTarget(); if (t) markRated(t.visit); renderRating(); }
  function markRated(visit) { const v = store.get(RATED_KEY) || []; v.push(visit); store.set(RATED_KEY, v.slice(-20)); }
  async function sendRating(n, comment) {
    const tgt = ratingTarget();
    if (!tgt) return;
    try {
      await api('/valutazione', { method: 'POST', body: JSON.stringify({ code: tgt.code, rating: n, comment: comment || '' }) });
    } catch (e) { return; }
    markRated(tgt.visit);
    renderRating();
    if (n >= 4) {
      openSheet(`
        <div class="rate-sheet">
          <p class="rate-sheet__stars" aria-hidden="true">${'★'.repeat(n)}</p>
          <h2 id="sheet-title" class="display sheet__title">${tr('Grazie!')}</h2>
          <p>${tr('Ci aiuti con una recensione su Google? Bastano due righe.')}</p>
          ${tgt.review ? `<a class="btn" href="${esc(tgt.review)}" target="_blank" rel="noopener">${tr('Scrivi la recensione')}</a>` : ''}
        </div>`);
    } else {
      openSheet(`<div class="rate-sheet"><h2 id="sheet-title" class="display sheet__title">${tr('Grazie!')}</h2><p>${tr('Lo diciamo subito alla cucina: la prossima volta faremo meglio.')}</p></div>`);
    }
  }
  function ratingSheet(n) {
    if (n >= 4) { sendRating(n); return; }
    openSheet(`
      <form class="rate-sheet" data-rate-form>
        <p class="rate-sheet__stars" aria-hidden="true">${'★'.repeat(n)}<span>${'★'.repeat(5 - n)}</span></p>
        <h2 id="sheet-title" class="display sheet__title">${tr('Cosa non è andato?')}</h2>
        <input type="hidden" name="rating" value="${n}">
        <textarea class="f-input" name="comment" rows="4" maxlength="1000" placeholder="${tr("Raccontaci com'è andata (facoltativo)")}"></textarea>
        <button class="btn" type="submit">${tr('Invia')}</button>
      </form>`);
  }

  function linkCardSheet(kind) {
    const all = myCards();
    const pick = kind || (all.fidelity ? 'student' : 'fidelity');
    openSheet(`
      <form class="link-form" data-link-form novalidate>
        <h2 id="sheet-title" class="display sheet__title">Collega la tua <span class="script">card</span></h2>
        <p class="link-form__lead">Usa gli stessi dati che hai inserito quando hai fatto la carta.</p>
        <div class="seg" role="radiogroup" aria-label="Quale carta">
          ${['fidelity', 'student'].map((k) => `
            <label class="seg__opt"><input type="radio" name="kind" value="${k}" ${k === pick ? 'checked' : ''}><span>${KIND_LABEL[k]}</span></label>`).join('')}
        </div>
        <label class="f-field"><span class="f-label">Telefono</span>
          <span class="phone-row">
            <select class="f-input" name="prefix" aria-label="Prefisso">
              ${['+39', '+41', '+33', '+49', '+34', '+44', '+40', '+355', '+380', '+1'].map((p) => `<option>${p}</option>`).join('')}
            </select>
            <input class="f-input" name="phone" type="tel" inputmode="tel" autocomplete="tel-national" required>
          </span></label>
        <label class="f-field"><span class="f-label">Nome</span><input class="f-input" name="first_name" autocomplete="given-name" required></label>
        <label class="f-field"><span class="f-label">Cognome</span><input class="f-input" name="last_name" autocomplete="family-name" required></label>
        <label class="f-field"><span class="f-label">Data di nascita</span><input class="f-input" name="birth_date" type="date" autocomplete="bday" required></label>
        <p class="page-sheet__error" data-link-error role="alert"></p>
        <button class="btn" type="submit">Collega la card</button>
        <p class="f-note">Non l'hai ancora? <a data-link-new data-card-frame="${pick}" href="${esc(C.links[pick === 'student' ? 'studentCard' : 'famousCard'])}">Falla gratis in un minuto</a></p>
      </form>`);
  }

  async function submitLinkForm(form) {
    const data = Object.fromEntries(new FormData(form));
    const err = form.querySelector('[data-link-error]');
    const btn = form.querySelector('[type=submit]');
    if (!data.phone || !data.first_name || !data.last_name || !data.birth_date) {
      err.textContent = 'Compila tutti i campi.';
      return;
    }
    err.textContent = '';
    btn.disabled = true; btn.textContent = 'Un attimo…';
    try {
      const card = await api('/collega', { method: 'POST', body: JSON.stringify(data) });
      saveCard(card);
      closeSheet();
      renderCards();
      renderHello();
      syncPush();
    } catch (e) {
      err.textContent = navigator.onLine ? e.message : 'Sei offline: collegati a internet e riprova.';
      btn.disabled = false; btn.textContent = 'Collega la card';
    }
  }

  function unlinkCard(kind) {
    if (!window.confirm(tr('Scollegare la {card} da questa app? La carta resta valida e nel Wallet.', { card: KIND_LABEL[kind] }))) return;
    const all = myCards();
    delete all[kind];
    store.set(CARDS_KEY, all);
    renderCards();
    renderHello();
    syncPush();
  }

  function qrSheet(kind) {
    const c = myCards()[kind];
    if (!c) return;
    const d = c.data;
    // il QR arriva dal server delle carte: prendo solo l'elemento <svg>
    openSheet(`
      <div class="qr-sheet">
        <h2 id="sheet-title" class="display sheet__title">${KIND_LABEL[kind]}</h2>
        <div class="qr-sheet__code">${qrImg(d)}</div>
        <p class="qr-sheet__name">${esc(`${d.firstName} ${d.lastName}`)}</p>
        <p class="qr-sheet__hint">Fai scansionare questo codice in cassa${kind === 'fidelity' ? ': i punti arrivano da soli' : ''}.</p>
        <p class="qr-sheet__small">${tr('Codice card {code}', { code: esc(d.code) })}</p>
      </div>`, { theme: kind === 'fidelity' ? 'famous' : 'student' });
  }

  function renderHello() {
    const name = firstName();
    $('[data-hello]').innerHTML = name
      ? `Ciao <span class="script is-name">${esc(name)}</span>, che fame hai?`
      : 'Che fame <span class="script">hai</span> oggi?';
  }

  // ---------- Notifiche dall'app (Famous Days alle 12:00, e quelle della carta se è collegata) ----------

  const pushSupported = () => 'serviceWorker' in navigator && 'PushManager' in window && 'Notification' in window
    && (isStandalone() || !isIOS());
  const b64ToBytes = (b64) => {
    const s = atob((b64 + '='.repeat((4 - (b64.length % 4)) % 4)).replace(/-/g, '+').replace(/_/g, '/'));
    return Uint8Array.from(s, (ch) => ch.charCodeAt(0));
  };

  async function currentSub() {
    if (!pushSupported()) return null;
    const reg = await navigator.serviceWorker.ready;
    return reg.pushManager.getSubscription();
  }

  async function renderPushRow() {
    const row = $('[data-push-row]');
    if (!pushSupported()) { row.hidden = true; return; }
    row.hidden = false;
    const btn = $('[data-push-toggle]');
    const sub = await currentSub().catch(() => null);
    if (Notification.permission === 'denied') btn.textContent = 'Notifiche bloccate: attivale dalle Impostazioni';
    else btn.textContent = sub ? 'Notifiche attive · tocca per toglierle' : 'Attiva le notifiche delle offerte';
    btn.classList.toggle('is-on', !!sub);
  }

  function linkedCard() {
    const c = myCards();
    return c.fidelity || c.student || {};
  }
  const linkedCode = () => linkedCard().code || '';

  async function sendSub(sub) {
    const card = linkedCard();
    try {
      await api('/notifiche', { method: 'POST', body: JSON.stringify({ sub: sub.toJSON(), code: card.code || '', key: card.key || '' }) });
    } catch (e) {
      // carta collegata prima della chiave: restano le notifiche dell'app (offerte) finché non la ricolleghi
      if (e.status !== 403) throw e;
      await api('/notifiche', { method: 'POST', body: JSON.stringify({ sub: sub.toJSON() }) });
    }
  }

  async function togglePush() {
    const btn = $('[data-push-toggle]');
    try {
      const sub = await currentSub();
      if (sub) {
        await api('/notifiche/via', { method: 'POST', body: JSON.stringify({ endpoint: sub.endpoint }) }).catch(() => {});
        await sub.unsubscribe();
      } else {
        if (Notification.permission === 'denied') {
          openSheet(`<h2 id="sheet-title" class="display sheet__title">Notifiche <span class="script">bloccate</span></h2>
            <p>Le hai bloccate per Famous App. Su iPhone: Impostazioni → Notifiche → Famous App → Consenti notifiche.
            Su Android: tieni premuta l'icona → Info app → Notifiche.</p>`);
          return;
        }
        btn.textContent = 'Un attimo…';
        const perm = await Notification.requestPermission();
        if (perm !== 'granted') { renderPushRow(); return; }
        const { key } = await api('/notifiche/chiave');
        const reg = await navigator.serviceWorker.ready;
        const fresh = await reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: b64ToBytes(key) });
        await sendSub(fresh);
      }
    } catch (e) {
      btn.textContent = navigator.onLine ? 'Non riuscito: riprova' : 'Sei offline: riprova';
      setTimeout(renderPushRow, 2500);
      return;
    }
    renderPushRow();
  }

  // Dopo aver collegato o scollegato una carta, l'abbonamento passa alla carta giusta (o ai soli Famous Days)
  async function syncPush() {
    const sub = await currentSub().catch(() => null);
    if (sub) sendSub(sub).catch(() => {});
  }

  // ---------- Preferiti (salvati sul telefono) ----------

  const FAV_KEY = 'famous.preferiti';
  const favs = () => store.get(FAV_KEY, []);
  const isFav = (id) => favs().includes(Number(id));
  const HEART = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 20.5s-7.5-4.6-9.3-9.2C1.5 8 3.6 4.5 7.1 4.5c2 0 3.6 1.1 4.9 2.9 1.3-1.8 2.9-2.9 4.9-2.9 3.5 0 5.6 3.5 4.4 6.8-1.8 4.6-9.3 9.2-9.3 9.2z"/></svg>';

  function toggleFav(id) {
    id = Number(id);
    const list = favs();
    const i = list.indexOf(id);
    if (i >= 0) list.splice(i, 1); else list.unshift(id);
    store.set(FAV_KEY, list);
    $$(`[data-fav="${id}"]`).forEach((b) => {
      b.classList.toggle('is-on', i < 0);
      b.setAttribute('aria-pressed', String(i < 0));
      if (b.dataset.favLabel) b.lastChild.textContent = i < 0 ? 'Nei preferiti' : 'Aggiungi ai preferiti';
    });
    renderFavs();
  }

  function renderFavs() {
    const items = favs().map((id) => L.findItem(M, id)).filter(Boolean);
    $('[data-fav-block]').hidden = !items.length;
    $('[data-favs]').innerHTML = items.map(miniCard).join('');
    let sec = $('[data-sec="preferiti"]');
    let chip = $('[data-cat="preferiti"]');
    if (!items.length) { if (sec) sec.remove(); if (chip) chip.remove(); return; }
    if (!chip) {
      $('[data-cats]').insertAdjacentHTML('afterbegin', `<a class="cat cat--fav" href="#/menu/preferiti" data-cat="preferiti">${HEART} Preferiti</a>`);
    }
    const html = `<h2 class="display menu-sec__title">I tuoi <span class="script">preferiti</span></h2>${items.map(itemRow).join('')}`;
    if (sec) sec.innerHTML = html;
    else $('[data-menu]').insertAdjacentHTML('afterbegin', `<section class="menu-sec" id="cat-preferiti" data-sec="preferiti">${html}</section>`);
    if ($('[data-menu-search]').value.trim()) runSearch();     // aggiorna i cuori anche nei risultati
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
  let externalAt = 0;          // quando il cliente ha aperto l'ordine fuori dall'app (browser)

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
    $('[data-portal-done]').hidden = true;

    portalFrame = document.createElement('iframe');
    portalFrame.className = 'portal__iframe';
    portalFrame.title = 'Ordine Famous Fried Chicken su Qromo';
    portalFrame.allow = 'payment *; geolocation *; clipboard-write';
    portalFrame.referrerPolicy = 'strict-origin-when-cross-origin';
    portalFrame.src = C.links.orderUrl;
    // Qromo è una pagina sola: mentre il cliente sceglie e usa il carrello il riquadro non cambia pagina.
    // Dopo il pagamento invece passa alle sue pagine di attesa e di conferma: lì chiediamo se ha finito.
    let loads = 0;
    portalFrame.addEventListener('load', () => {
      loads += 1;
      if (loads > 1) $('[data-portal-done]').hidden = false;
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

  // Ordine finito: si chiude Qromo (il prossimo ordine riparte pulito) e si torna nell'app
  function orderDone() {
    clearTimeout(slowTimer);
    if (portalFrame) portalFrame.remove();
    portalFrame = null;
    externalAt = 0;
    $('[data-portal-done]').hidden = true;
    $('[data-order-badge]').hidden = true;
    hidePortal();
    store.set(LAST_ORDER_KEY, Date.now());
    renderPickup();
    const sede = (C.sedi || [])[0] || {};
    const card = myCards().fidelity;
    openSheet(`<div class="page-sheet page-sheet--done order-done">
      <img src="../assets/img/brand/mascot.png" alt="" width="120" height="120">
      <p class="display sheet__title" id="sheet-title">Ti aspettiamo <span class="script">da Famous</span></p>
      <p class="order-done__where">${tr('Passa a ritirarlo in {address}, {city}.', { address: esc(sede.address || ''), city: esc(sede.city || '') })}</p>
      ${sede.maps ? `<a class="chip-link" href="${esc(sede.maps)}" target="_blank" rel="noopener">${tr('Indicazioni')}</a>` : ''}
      <div class="order-done__card">
        ${card
          ? `<p>${tr('Al ritiro fai scansionare la Famous Card: così ricevi i punti dell\'ordine.')}</p>
             <button class="btn" type="button" data-show-qr="fidelity">${tr('Mostra la Famous Card')}</button>`
          : `<p>${tr('Con la Famous Card guadagni punti a ogni ordine.')}</p>
             <a class="btn" data-card-frame="fidelity" href="${esc(C.links.famousCard)}">${tr('Prendi la Famous Card gratis')}</a>`}
      </div>
      <button class="chip-link" type="button" data-sheet-close>${tr('Chiudi')}</button>
    </div>`);
  }

  // Home: per 2 ore dopo l'ordine, "il tuo ordine ti aspetta" con la Famous Card pronta da mostrare
  const LAST_ORDER_KEY = 'famous.ultimoOrdine';
  const PICKUP_MS = 2 * 60 * 60 * 1000;
  function renderPickup() {
    const box = $('[data-pickup]');
    const at = Number(store.get(LAST_ORDER_KEY, 0)) || 0;
    const on = at && Date.now() - at < PICKUP_MS;
    box.hidden = !on;
    if (!on) { box.innerHTML = ''; return; }
    const sede = (C.sedi || [])[0] || {};
    const card = myCards().fidelity;
    box.innerHTML = `
      <span class="pickup__icon" aria-hidden="true"><svg viewBox="0 0 48 48"><path d="M10 18h28l-2.5 22a2 2 0 01-2 1.8H14.5a2 2 0 01-2-1.8zM17 18v-4a7 7 0 0114 0v4" fill="none" stroke="currentColor" stroke-width="3.6" stroke-linejoin="round"/></svg></span>
      <span class="pickup__text">
        <strong>${tr('Il tuo ordine ti aspetta')}</strong>
        <span>${tr('Ritiro in {address}, {city}', { address: esc(sede.address || ''), city: esc(sede.city || '') })}</span>
      </span>
      <button class="pickup__x" type="button" data-pickup-done aria-label="${tr('Ho ritirato')}">
        <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18" stroke="currentColor" stroke-width="2.6" stroke-linecap="round"/></svg>
      </button>
      <span class="pickup__actions">
        ${card ? `<button class="btn btn--small" type="button" data-show-qr="fidelity">${tr('Mostra la Famous Card')}</button>` : ''}
        ${sede.maps ? `<a class="btn btn--small btn--cream" href="${esc(sede.maps)}" target="_blank" rel="noopener">${tr('Indicazioni')}</a>` : ''}
      </span>`;
  }
  function pickupDone() {
    store.set(LAST_ORDER_KEY, 0);
    renderPickup();
  }

  // Ordine aperto nel browser: al ritorno nell'app chiediamo se l'ha completato
  function backFromExternal() {
    if (document.visibilityState !== 'visible' || !externalAt) return;
    if (Date.now() - externalAt < 30000) return;           // tornato subito: non ha ordinato
    externalAt = 0;
    if (location.hash !== '#/ordina') location.hash = '#/ordina';
    showPortal();
    $('[data-portal-done]').hidden = false;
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
        <li><span class="ios-steps__n">1</span><span>${tr('Tocca <strong>Condividi</strong> {icon} nella barra di Safari.', { icon: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 3v12M7 8l5-5 5 5M5 12v8h14v-8" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/></svg>' })}</span></li>
        <li><span class="ios-steps__n">2</span><span>${tr('Scorri e scegli <strong>Aggiungi alla schermata Home</strong>.')}</span></li>
        <li><span class="ios-steps__n">3</span><span>${tr('Tocca <strong>Aggiungi</strong>: trovi Famous tra le tue app.')}</span></li>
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
      steps.push(tr('Tocca {icon} in alto e scegli <strong>Apri nel browser</strong>{safari}.', { icon: ICONS_GATE.dots, safari: isIOS() ? ' (Safari)' : '' }));
    }
    if (isIOS()) {
      steps.push(tr('Tocca <strong>Condividi</strong> {icon} nella barra di Safari. Se non lo vedi, tocca prima {dots}.', { icon: ICONS_GATE.share, dots: ICONS_GATE.dots }));
      steps.push(tr('Scorri e scegli <strong>Aggiungi alla schermata Home</strong> {icon}.', { icon: ICONS_GATE.addHome }));
      steps.push(tr('Tocca <strong>Aggiungi</strong> in alto a destra.'));
    } else {
      steps.push(tr('Tocca {icon} in alto a destra in Chrome.', { icon: ICONS_GATE.dotsV }));
      steps.push(tr('Scegli <strong>Installa app</strong> oppure <strong>Aggiungi a schermata Home</strong>.'));
      steps.push(tr('Conferma con <strong>Installa</strong>.'));
    }
    steps.push(tr('Apri <strong>Famous App</strong> dalla schermata Home.'));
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
      clearSearch();
      requestAnimationFrame(() => scrollToCategory(parts[1]));
    } else {
      screens.scrollTop = 0;
    }
    closeSheet();
    if (tab === 'card') { setTimeout(prefetchPages, 400); renderPushRow(); if (Object.keys(myCards()).length) refreshCards(); }
    if (tab === 'offerte' && famousDaysState().kind === 'live') markOfferSeen();
    if (tab === 'offerte' && famousDaysState().kind === 'over') { markCouponsSeen(); loadCoupons(true); }
  }

  function bindLinks() {
    const links = { ...C.links, maps: M.business.mapsUrl };
    $$('[data-link]').forEach((a) => { a.href = links[a.dataset.link] || '#'; });
    $$('[data-portal-external]').forEach((a) => { a.href = C.links.orderUrl; });
    $('[data-company]').textContent = `${M.business.company} · P. IVA ${M.business.vat}`;
  }

  function bindEvents() {
    document.addEventListener('submit', (e) => {
      if (e.target.matches('[data-link-form]')) { e.preventDefault(); submitLinkForm(e.target); return; }
      if (e.target.matches('[data-rate-form]')) {
        e.preventDefault();
        const fd = new FormData(e.target);
        sendRating(Number(fd.get('rating')), String(fd.get('comment') || ''));
        return;
      }
      const form = e.target.closest('[data-app-form]');
      if (!form) return;
      e.preventDefault();
      sendForm(form);
    });
    document.addEventListener('click', (e) => {
      const t = e.target.closest('[data-item],[data-offer],[data-coupon],[data-start-order],[data-open-allergens],[data-fav],[data-show-qr],[data-link-card],[data-unlink-card],[data-push-toggle],[data-open-map],[data-map-list],[data-open-page],[data-sheet-close],[data-portal-close],[data-portal-reload],[data-resume],[data-card-frame],[data-rate],[data-rate-skip],[data-lang-open],[data-set-lang],[data-order-done],[data-portal-external],[data-pickup-done],[data-search-clear],[data-search-tip]');
      if (!t) return;
      if (t.dataset.item) itemSheet(L.findItem(M, t.dataset.item));
      else if (t.dataset.offer) offerSheet();
      else if (t.dataset.coupon) couponSheet(t.dataset.coupon);
      else if (t.dataset.startOrder) startOrder(t.dataset.startOrder);
      else if (t.hasAttribute('data-open-allergens')) allergensSheet();
      else if (t.dataset.fav) { e.preventDefault(); e.stopPropagation(); toggleFav(t.dataset.fav); }
      else if (t.dataset.showQr) { e.preventDefault(); qrSheet(t.dataset.showQr); }
      else if (t.hasAttribute('data-link-card')) linkCardSheet();
      else if (t.dataset.unlinkCard) unlinkCard(t.dataset.unlinkCard);
      else if (t.hasAttribute('data-push-toggle')) togglePush();
      else if (t.hasAttribute('data-open-map')) openMap();
      else if (t.dataset.openPage) openPage(t.dataset.openPage);
      else if (t.hasAttribute('data-map-list')) $('[data-sedi]').hidden = false;
      else if (t.hasAttribute('data-sheet-close')) closeSheet();
      else if (t.hasAttribute('data-portal-close')) hidePortal();
      else if (t.hasAttribute('data-portal-reload')) loadPortal();
      else if (t.hasAttribute('data-resume')) showPortal();
      else if (t.dataset.cardFrame) { e.preventDefault(); cardFrameSheet(t.dataset.cardFrame); }
      else if (t.dataset.rate) ratingSheet(Number(t.dataset.rate));
      else if (t.hasAttribute('data-rate-skip')) skipRating();
      else if (t.hasAttribute('data-lang-open')) langSheet();
      else if (t.dataset.setLang) setLang(t.dataset.setLang);
      else if (t.hasAttribute('data-order-done')) orderDone();
      else if (t.hasAttribute('data-pickup-done')) pickupDone();
      else if (t.hasAttribute('data-search-clear')) { clearSearch(); $('[data-menu-search]').focus(); }
      else if (t.dataset.searchTip) { $('[data-menu-search]').value = t.dataset.searchTip; runSearch(); }
      else if (t.hasAttribute('data-portal-external')) externalAt = Date.now();   // il link si apre da solo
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
    document.addEventListener('visibilitychange', backFromExternal);
    setInterval(renderStatus, 60000);
    setInterval(renderPickup, 60000);
    document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible') renderPickup(); });
    $('[data-menu-search]').addEventListener('input', runSearch);
    $('[data-menu-search]').addEventListener('keydown', (e) => { if (e.key === 'Enter') e.target.blur(); });
  }

  function init() {
    startTranslating();
    $('[data-lang-current]').textContent = `${I18N.flags[LANG] || ''} ${I18N.langs[LANG] || ''}`;
    bindLinks();
    root.FFCHours.setup(M.business, () => { renderStatus(); renderHours(); });
    renderStatus();
    renderHome();
    renderMenu();
    renderOffers();
    setInterval(renderOffers, 30 * 1000);   // alle 12:00 l'offerta compare da sola
    renderFavs();
    renderCards();
    renderHello();
    renderRating();
    renderPickup();
    if (Object.keys(myCards()).length) refreshCards();
    bindEvents();
    document.addEventListener('change', (e) => {       // modulo "Collega la card": il link "falla gratis" segue la carta scelta
      if (e.target.name === 'kind' && e.target.closest('[data-link-form]')) {
        $('[data-link-new]').href = C.links[e.target.value === 'student' ? 'studentCard' : 'famousCard'];
      }
    });
    setupInstall();
    registerServiceWorker();
    route();
  }

  init();
})(window);
