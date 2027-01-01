/* Moduli "Lavora con noi" e "Apri il tuo Famous": controllo del CV prima dell'invio e niente doppi invii.
   I controlli veri li rifà il server delle carte (candidature.py); senza JavaScript il modulo parte lo stesso. */
(function (root) {
  'use strict';

  const doc = root.document;
  const CV_MAX = 5 * 1024 * 1024;

  function cvError(file) {
    if (!file) return '';
    if (!/\.pdf$/i.test(file.name)) return 'Il CV deve essere un file PDF.';
    if (file.size > CV_MAX) return 'Il CV è troppo grande: massimo 5 MB.';
    return '';
  }

  doc.addEventListener('change', (e) => {
    if (!e.target.matches('input[type=file][name=CV]')) return;
    e.target.setCustomValidity(cvError(e.target.files[0]));
    e.target.reportValidity();
  });

  // Nell'app l'invio lo gestisce app.js, senza uscire dalla pagina
  doc.querySelectorAll('form.f-form').forEach((form) => {
    const btn = form.querySelector('[type=submit]');
    const label = btn.textContent;
    form.addEventListener('submit', () => { btn.disabled = true; btn.textContent = 'Invio…'; });
    root.addEventListener('pageshow', () => { btn.disabled = false; btn.textContent = label; }); // tornando indietro
  });
}(window));
