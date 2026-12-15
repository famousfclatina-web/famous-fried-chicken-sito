/* App Famous: testi e link che si cambiano a mano (banner, offerte, indirizzi esterni).
   Il menu arriva invece da assets/js/menu-data.js, generato da Qromo. */
window.FFC_APP = {
  links: {
    // Portale ordini: il sito Qromo, mostrato dentro l'app
    orderUrl: 'https://famousfriedchicken.qromo.it/',
    deliveroo: 'https://deliveroo.it/en/menu/roma/latina/famous-fried-chicken-latina',
    famousCard: 'https://ffccard.up.railway.app/famouscard',
    studentCard: 'https://ffccard.up.railway.app/',
    instagram: 'https://www.instagram.com/famousfriedchicken.it/',
    tiktok: 'https://www.tiktok.com/@famousfriedchicken.it',
    allergeniPdf: '../allergeni.pdf',
    lavoraConNoi: '../lavora-con-noi/',
    apriIlTuoFamous: '../apri-il-tuo-famous/',
    privacy: '../privacy/',
    sito: '../',
  },

  // Banner a scorrimento della Home. action: "order", "menu:<slug categoria>", "tab:<scheda>" o un link.
  banners: [
    {
      kicker: 'Il più ordinato',
      title: 'Combo Menu',
      script: 'tutto incluso',
      text: 'Panino + patatine + bibita',
      image: '../assets/img/photos/burger-stack.webp',
      tone: 'red',
      action: 'menu:combo-menu',
    },
    {
      kicker: 'Born to be crunchy',
      title: 'Wings & Tenders',
      script: 'da intingere',
      text: 'Con 16 salse dip da provare',
      image: '../assets/img/photos/tender-dip.webp',
      tone: 'navy',
      action: 'menu:wings',
    },
    {
      kicker: 'Famous Card',
      title: 'Sei di casa?',
      script: 'fatti la card',
      text: 'Nel Wallet del telefono, in un minuto',
      image: '../assets/img/photos/famous-bag.webp',
      tone: 'yellow',
      action: 'tab:card',
    },
  ],

  // Offerte in stile coupon. "esempio: true" mostra l'etichetta ESEMPIO: togliere quando l'offerta è vera.
  offers: [
    {
      id: 'student',
      title: 'Student Card −20%',
      text: 'Il 20% di sconto sul pranzo per studenti, tutti i giorni. Si attiva con la Student Card.',
      image: '../assets/img/photos/amiche.webp',
      badge: '−20%',
      cta: { label: 'Attiva la Student Card', link: 'studentCard' },
    },
    {
      id: 'combo-salsa',
      title: 'Salsa dip in regalo',
      text: 'Con ogni Combo Menu una salsa dip a scelta in omaggio. Mostra il codice in cassa.',
      image: '../assets/img/photos/salsa-drip.webp',
      badge: 'Gratis',
      code: 'FAMOUSDIP',
      esempio: true,
    },
    {
      id: 'wings-mercoledi',
      title: 'Wing Wednesday',
      text: 'Il mercoledì le wings costano meno. Mostra il codice in cassa o scrivilo nelle note dell\'ordine.',
      image: '../assets/img/photos/wing.webp',
      badge: '−1€',
      code: 'WINGWED',
      esempio: true,
    },
  ],
};
