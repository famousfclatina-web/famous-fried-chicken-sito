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

  // Offerte in stile McDonald's: un prodotto del menu (item = id Qromo) a prezzo scontato.
  // price in centesimi (0 = gratis); il prezzo pieno barrato arriva dal menu. "esempio: true" mostra l'etichetta ESEMPIO.
  offers: [
    { id: 'combo', item: 820897, title: 'Combo Menu', price: 890, note: 'Panino + patatine + bibita', code: 'FAMOUS890', validUntil: '31/12/2026', esempio: true },
    { id: 'wings10', item: 828476, title: 'Wings 10 pezzi', price: 990, note: 'Con la tua glassatura preferita', code: 'WINGS10', validUntil: '31/12/2026', esempio: true },
    { id: 'tenders6', item: 828529, title: 'Tenders 6 pezzi', price: 550, note: 'Croccanti, da intingere', code: 'TENDER20', validUntil: '31/12/2026', esempio: true },
    { id: 'fries', item: 820892, title: 'Patatine in regalo', price: 0, note: 'Con qualsiasi chicken burger', code: 'FRIESFREE', validUntil: '31/12/2026', esempio: true },
  ],

  // Sedi Famous per la minimappa (lat/lon per il segnaposto). Con una sola sede la mappa porta dritta a Google Maps.
  sedi: [
    { id: 'latina', city: 'Latina', address: 'Via G. Oberdan 35/37', lat: 41.4676, lon: 12.9037,
      maps: 'https://maps.google.com/?q=Famous%20Fried%20Chicken%2C%20Via%20G.%20Oberdan%2035%2F37%2C%2004100%20Latina%20LT' },
  ],
};
