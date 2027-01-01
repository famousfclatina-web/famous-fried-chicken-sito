/* Moduli "Lavora con noi" e "Apri il tuo Famous": controllo del PDF prima dell'invio e niente doppi invii.
   I controlli veri li rifà il server delle carte (candidature.py); senza JavaScript il modulo parte lo stesso. */
(function (root) {
  'use strict';

  const doc = root.document;
  const PDF_MAX = 5 * 1024 * 1024;

  function pdfError(file) {
    if (!file) return '';
    if (!/\.pdf$/i.test(file.name)) return 'Scegli un file PDF.';
    if (file.size > PDF_MAX) return 'Il file è troppo grande: massimo 5 MB.';
    return '';
  }

  doc.addEventListener('change', (e) => {
    if (!e.target.matches('.f-form input[type=file]')) return;
    e.target.setCustomValidity(pdfError(e.target.files[0]));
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
