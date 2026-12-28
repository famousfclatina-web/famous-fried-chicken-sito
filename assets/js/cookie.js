/* Avviso sui cookie e sulla memoria tecnica strettamente necessari.
   Il sito non usa cookie di profilazione né statistiche: non c'è nulla da bloccare o rifiutare,
   quindi l'avviso ha solo il pulsante di presa visione. Se un domani si aggiungono statistiche,
   pubblicità o contenuti incorporati, serve un vero consenso con Accetta / Rifiuta. */
(function (root) {
  'use strict';

  const KEY = 'famous.cookie.avviso';
  const VALID_MS = 180 * 24 * 60 * 60 * 1000; // dopo 6 mesi l'avviso si ripresenta
  const doc = root.document;
  const privacyUrl = new URL('../../privacy/', doc.currentScript.src).href;

  function alreadyRead() {
    try {
      const when = Number(root.localStorage.getItem(KEY));
      return when > 0 && Date.now() - when < VALID_MS;
    } catch (e) { return false; }
  }

  function show() {
    const box = doc.createElement('section');
    box.className = 'cookie-note';
    box.setAttribute('aria-label', 'Avviso sui cookie');
    box.innerHTML = `
      <div class="cookie-note__text">
        <p class="display cookie-note__title">Solo cookie necessari</p>
        <p>Usiamo solo cookie e memoria tecnica strettamente necessari al funzionamento del sito. Niente pubblicità, niente profilazione. <a href="${privacyUrl}">Privacy e cookie</a></p>
      </div>
      <button class="btn btn--yellow btn--small" type="button">Ho capito</button>`;
    box.querySelector('button').addEventListener('click', () => {
      try { root.localStorage.setItem(KEY, String(Date.now())); } catch (e) { /* modalità privata */ }
      box.remove();
    });
    doc.body.appendChild(box);
  }

  if (alreadyRead()) return;
  // Il popup della Famous Card copre la pagina: l'avviso compare quando viene chiuso.
  const popup = doc.querySelector('dialog[open]');
  if (popup) popup.addEventListener('close', show, { once: true });
  else show();
})(self);
