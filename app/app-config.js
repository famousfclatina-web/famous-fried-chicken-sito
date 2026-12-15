/* App Famous: testi e link che si cambiano a mano (banner, offerte, indirizzi esterni).
   Il menu arriva invece da assets/js/menu-data.js, generato da Qromo. */
window.FFC_APP = {
  links: {
    // Portale ordini: il sito Qromo, mostrato dentro l'app
    orderUrl: 'https://famousfriedchicken.qromo.it/',
    deliveroo: 'https://deliveroo.it/en/menu/roma/latina/famous-fried-chicken-latina',
    famousCard: 'https://card.famousfriedchicken.it/famouscard',
    studentCard: 'https://card.famousfriedchicken.it/studentcard',
    cardApi: 'https://card.famousfriedchicken.it/api/app',     // carta collegata, punti, QR, notifiche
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

  // Offerte = Famous Days: un'offerta al giorno, esce alle 12:00 (ora italiana) come la notifica della Famous Card.
  // Stesso calendario di FAMOUS CARD/famous_days.py: se cambia lì, va cambiato anche qui.
  // item = id del prodotto Qromo (foto); full: true = il prezzo del menu è quello pieno da barrare.
  famousDays: {
    year: 2026, month: 12, hour: '12:00', specialHour: { 2: '16:00' },
    rule: 'Valido solo in store, non cumulabile.',
    days: [
      { day: 1, emoji: '🥓', title: 'Combo Menù Bacon Royal', price: 390, item: 820897 },
      { day: 2, emoji: '🍔', title: 'Combo Menù Maxi The Original', price: 990, item: 820898 },
      { day: 3, emoji: '🔥', title: 'Combo Menù Famous Supreme', price: 690, item: 820897 },
      { day: 4, emoji: '🍗', title: '4 Tenders Classic', price: 290, item: 828528, full: true },
      { day: 5, emoji: '🍗', title: '4 Wings Classic', price: 290, item: 828474, full: true },
      { day: 6, emoji: '🍟', title: 'Patatine Waffle', price: 290, item: 820893, full: true },
      { day: 7, emoji: '🥓', title: 'Chickenburger Bacon Royal', price: 390, item: 820881, full: true },
      { day: 8, emoji: '🍔', title: 'Combo Menù Maxi Bacon Royal', price: 990, item: 820898 },
      { day: 9, emoji: '🍔', title: 'Combo Menù The Original', price: 590, item: 820897 },
      { day: 10, emoji: '🍗', title: 'Combo Menù Mix', price: 1090, item: 820899, full: true },
      { day: 11, emoji: '🍗', title: '6 Tenders Classic', price: 390, item: 828529, full: true },
      { day: 12, emoji: '🍗', title: '6 Wings Classic', price: 490, item: 828475, full: true },
      { day: 13, emoji: '🧀', title: 'Patatine Cheddar & Bacon', price: 290, item: 820896, full: true },
      { day: 14, emoji: '🍔', title: 'Chickenburger The Original', price: 390, item: 820880, full: true },
      { day: 15, emoji: '🌶️', title: 'Combo Menù The Spicy', price: 690, item: 820897 },
      { day: 16, emoji: '🔥', title: 'Combo Menù Maxi Famous Supreme', price: 690, item: 820898 },
      { day: 17, emoji: '🥓', title: 'Combo Menù Bacon Royal', price: 490, item: 820897 },
      { day: 18, emoji: '🍗', title: '10 Nuggets Classic', price: 490, item: 820885 },
      { day: 19, emoji: '🍗', title: '10 Wings Classic', price: 690, item: 828476, full: true },
      { day: 20, emoji: '🍠', title: 'Patatine Dolci', price: 290, item: 820894, full: true },
      { day: 21, emoji: '🍗', title: '10 Tenders Classic', price: 490, item: 828530, full: true },
      { day: 22, emoji: '🌶️', title: 'Combo Menù Maxi The Spicy', price: 990, item: 820898 },
    ],
  },

  // Sedi Famous per la minimappa (lat/lon per il segnaposto). Con una sola sede la mappa porta dritta a Google Maps.
  sedi: [
    { id: 'latina', city: 'Latina', address: 'Via G. Oberdan 35/37', lat: 41.4676, lon: 12.9037,
      maps: 'https://maps.google.com/?q=Famous%20Fried%20Chicken%2C%20Via%20G.%20Oberdan%2035%2F37%2C%2004100%20Latina%20LT' },
  ],
};
