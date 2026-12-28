/* Orari speciali (festivi, chiusure) e lettura degli orari dal profilo Google.
   Gli orari normali stanno in tools/build_menu_data.py (OPENING_HOURS) e fanno da riserva.

   SPECIAL_HOURS: una riga per ogni giorno diverso dal solito. Le date passate non danno fastidio.
     { date: '2027-01-01', open: '18:00', close: '24:00' }   orario diverso ("24:00" = mezzanotte)
     { date: '2027-04-04', closed: true }                    chiusi tutto il giorno

   LIVE_URL: indirizzo del nostro server che legge gli orari dal profilo Google. Vuoto = spento.
   Risposta attesa: { "hours": [{ "day": 0, "open": "11:30", "close": "23:30" }], "specialHours": [come sopra] }
   (day: 0 = lunedì). Se risponde, vale al posto degli orari scritti a mano; se non risponde restano questi. */
(function (root) {
  'use strict';

  const SPECIAL_HOURS = [
    { date: '2026-12-31', open: '11:30', close: '15:30' },
    { date: '2027-01-01', open: '18:00', close: '24:00' },
  ];
  const LIVE_URL = '';
  const TIMEOUT_MS = 6000;

  const isTime = (t) => /^\d{2}:[0-5]\d$/.test(t);
  const isSlot = (h) => isTime(h.open) && isTime(h.close) && h.open < h.close;

  function valid(data) {
    return !!data && Array.isArray(data.hours) && data.hours.length > 0 && Array.isArray(data.specialHours)
      && data.hours.every((h) => Number.isInteger(h.day) && h.day >= 0 && h.day <= 6 && isSlot(h))
      && data.specialHours.every((h) => /^\d{4}-\d{2}-\d{2}$/.test(h.date) && (h.closed === true || isSlot(h)));
  }

  /** Aggiunge gli orari speciali a business; se Google risponde li sostituisce e richiama onChange. */
  function setup(business, onChange) {
    business.specialHours = SPECIAL_HOURS;
    if (!LIVE_URL) return;
    const stop = new AbortController();
    const timer = setTimeout(() => stop.abort(), TIMEOUT_MS);
    fetch(LIVE_URL, { signal: stop.signal, credentials: 'omit' })
      .then((r) => (r.ok ? r.json() : null))
      .then((data) => {
        if (!valid(data)) return;
        business.hours = data.hours;
        business.specialHours = data.specialHours;
        onChange();
      })
      .catch(() => { /* restano gli orari scritti a mano */ })
      .finally(() => clearTimeout(timer));
  }

  root.FFCHours = { setup, valid };
})(typeof self !== 'undefined' ? self : this);
