# Famous Fried Chicken: sito vetrina + menu

Due siti statici (HTML, CSS e JavaScript, senza build) con la grafica del brand:

| Pagina | File | Cosa fa |
| --- | --- | --- |
| Sito vetrina | `index.html` | Hero con foto e logo, specialità, salse, più ordinati, chi siamo, servizi, dove siamo. Ogni "Ordina ora" porta al menu. |
| Menu e ordini | `menu/index.html` | Lo stesso menu di Qromo (foto, prezzi, descrizioni, disponibilità, opzioni) con nuova grafica, carrello e invio dell'ordine. |

## Webapp (`app/`)

Webapp installabile in stile app fast food, su famousfriedchicken.it/app/: Home, Menu, **Ordina**, Offerte e Card.
Lo studio delle app McDonald's e Burger King da cui nasce è in `app/STUDIO.md`.

- **Ordini diretti**: la scheda Ordina apre Qromo dentro l'app (portale), carrello e pagamento sono quelli ufficiali di Qromo.
  La consegna apre Deliveroo. Su iPhone c'è sempre "Apri l'ordine a schermo intero" se il pagamento nel riquadro non parte.
- **Installazione**: su Android compare "Installa"; su iPhone una scheda spiega Condividi → Aggiungi alla schermata Home.
- **Offline**: `app/sw.js` tiene in cache app, menu e foto; gli ordini passano sempre dalla rete.
  Quando cambi i file dell'app, alza `VERSION` in `app/sw.js` così i telefoni scaricano la versione nuova.
- **Testi, banner e offerte**: `app/app-config.js` (le offerte con `esempio: true` mostrano l'etichetta ESEMPIO).
- Il menu è lo stesso del sito (`assets/js/menu-data.js`), quindi si aggiorna da solo con l'import da Qromo.

## Vederlo in locale

```bash
python3 -m http.server 4173
```

Poi apri http://localhost:4173. Funziona anche aprendo `index.html` con doppio clic.

## Aggiornare il menu da Qromo

Prezzi, prodotti, disponibilità e opzioni arrivano dal menu pubblico su `famousfriedchicken.qromo.it`.
Quando il locale cambia qualcosa su Qromo, rilancia:

```bash
python3 tools/build_menu_data.py
```

Lo script rigenera `assets/js/menu-data.js` e scarica in `assets/img/menu/` le foto dei prodotti nuovi.
Con `--refresh` riscarica anche quelle già presenti. Serve `cwebp` per convertire in WebP (`brew install webp`); senza, salva i JPG originali.

## Allergeni

Il box "Info allergeni" del menu legge `assets/js/allergens-data.js`, generato dalla cartella `ALLERGENI`
accanto a questa (Documenti/FAMOUS CLAUDE/ALLERGENI). Per cambiare un allergene correggi `genera_allergeni.py` lì e rilancia:

```bash
python3 ../ALLERGENI/genera_allergeni.py
```

## Invio degli ordini

Il carrello del nuovo menu replica le regole di Qromo (scelte obbligatorie, extra, "senza", glassature, quantità).
Per completare l'ordine ci sono due modalità, scelte in `assets/js/order-config.js`:

- **Qromo** (predefinita, `whatsappNumber: ''`): il pulsante "Completa su Qromo" apre il checkout ufficiale con pagamento online.
- **WhatsApp**: imposta `whatsappNumber` (es. `'393331234567'`). Il cliente sceglie orario di ritiro e nome e l'ordine arriva già scritto in chat.

## Struttura

```
index.html              sito vetrina
menu/index.html         menu e carrello
assets/css/             brand.css (colori, font, bottoni), site.css, menu.css
assets/js/              menu-data.js (generato), menu-logic.js (regole, testate), menu-render.js,
                        menu-cart.js, menu-app.js, site.js, order-config.js
assets/img/brand/       logo scontornato, wordmark, mascotte, texture "carta da vassoio"
assets/img/photos/      foto dal servizio fotografico (WebP)
assets/fonts/           Archivo e Yellowtail ospitati in locale (niente chiamate a Google)
tools/                  import del menu da Qromo, generatore della texture
tests/                  test della logica: node --test tests/menu-logic.test.js
```

## Da confermare con il locale

- Orari: quelli normali sono in `tools/build_menu_data.py` (OPENING_HOURS); festivi e chiusure in `assets/js/hours.js` (SPECIAL_HOURS). Lo stesso file è pronto a leggere gli orari dal profilo Google tramite il server delle carte: si accende con `LIVE_URL`, dopo l'approvazione di Google.
- Famous Card (programma fedeltà): box "Famous Card" e popup rimandano a https://ffccard.up.railway.app/famouscard.
- Privacy e cookie: il sito non usa cookie né servizi esterni; il carrello è salvato solo nel browser del cliente. Aggiungi comunque l'informativa privacy del locale prima della pubblicazione.

## Sicurezza

- Nel repository (pubblico) non vanno mai chiavi, password o indirizzi di servizi privati: stanno nei segreti di GitHub
  (Settings > Secrets and variables > Actions) o nelle variabili del server delle carte.
- `INSTAGRAM_FEED_URL`: segreto con l'indirizzo del feed Instagram. Se manca, la griglia resta com'è e il menu si aggiorna lo stesso.
- Ogni pagina ha una Content-Security-Policy nel `<head>`: per usare un nuovo servizio esterno va aggiunto lì.
  Se cambia lo script in linea di `index.html` va ricalcolata la sua impronta `sha256`.
- GSAP è bloccato con `integrity`: se si cambia versione vanno aggiornate anche le impronte.
