# App Famous: studio di McDonald's e Burger King

## Cosa fanno le due app

| Funzione | McDonald's (Italia) | Burger King (Italia) |
| --- | --- | --- |
| Barra in basso | Home · Offerte · **Ordina** (al centro) · Punti/Premi · Altro | Home · Offerte/Coupon · **Ordina** · Account |
| Home | Banner campagne a scorrimento, "Ordina ora", offerte del giorno in evidenza | Banner campagne, coupon in evidenza, accesso rapido all'ordine |
| Ordine | Mobile Order & Pay: scegli ristorante → modalità (banco, drive, tavolo, McDelivery) → menu → paga in app → "Sono arrivato" | Ordina in anticipo: scegli ristorante → modalità (Mangia da noi, Take Away, King Drive, Delivery) → menu → paga |
| Fedeltà | myMcDonald's Rewards: punti a ogni acquisto, premi riscattabili con QR in cassa; premi fuori portata in grigio | "Corone" (regolamento app 2021) e buoni |
| Offerte | Offerte solo app, si attivano e si mostrano con codice QR | Coupon del giorno, codice da mostrare in cassa o da usare nell'ordine |
| Altro | Ristoranti vicini, info nutrizionali e allergeni, campagne a tempo (Monopoly, calendario dell'Avvento) | Ristoranti vicini, allergeni, novità |

## Punti d'incontro

1. **Il pulsante Ordina è il centro dell'app**: grande, sempre visibile nella barra in basso.
2. **Prima la modalità, poi il menu**: ritiro o consegna si scelgono subito, non al pagamento.
3. **Le offerte stanno in una scheda dedicata** e si usano mostrando un codice in cassa.
4. **La fedeltà dà un motivo per riaprire l'app** (punti, corone, premi).
5. **Home fatta di banner fotografici grandi**, poco testo, molte foto del prodotto.
6. **Allergeni e info prodotto** a portata di tocco su ogni prodotto.

## Differenze

- McDonald's punta tutto su **punti e premi** (una valuta interna); Burger King su **coupon a prezzo fisso**, più semplici da capire.
- McDonald's ha la consegna **integrata nell'app** (McDelivery); Burger King la passa spesso ai partner.
- McDonald's ha il "Sono arrivato" per far partire la preparazione all'arrivo; Burger King no.
- McDonald's usa campagne giocose a tempo (Monopoly, Avvento) per trattenere gli utenti.

## Cosa prendiamo per Famous

Famous ha **un solo locale** e ordini già gestiti da **Qromo**, quindi niente scelta del ristorante e niente cassa propria.

| Scheda | Contenuto | Ispirata a |
| --- | --- | --- |
| **Home** | Stato aperto/chiuso, banner a scorrimento, scelta rapida Ritiro/Consegna, i più ordinati, Famous Card, dove siamo | Entrambe |
| **Menu** | Tutto il menu Qromo con foto, prezzi, piccantezza, allergeni; da ogni prodotto si va all'ordine | McDonald's (info prodotto) |
| **Ordina** (al centro) | Prima la modalità (Ritiro su Qromo, Consegna su Deliveroo), poi il **portale interno** con Qromo dentro l'app: carrello e pagamento restano quelli ufficiali | Entrambe (flusso), McDonald's (bottone centrale) |
| **Offerte** | Coupon semplici a codice, in stile Burger King, più la Student Card | Burger King |
| **Card** | Famous Card e Student Card (già esistenti su ffccard), allergeni, orari, social, lavora con noi | McDonald's (Rewards) |

Più avanti, quando la Famous Card avrà i punti: saldo e premi nella scheda Card, come myMcDonald's.

## Il portale ordini (Qromo dentro l'app)

- Qromo non vieta di essere mostrato dentro un'altra pagina (nessun `X-Frame-Options`), quindi lo apriamo in un riquadro a tutto schermo con una barra Famous sopra (indietro, ricarica, apri nel browser).
- Il riquadro resta aperto anche cambiando scheda: il carrello non si perde.
- **Limite da sapere**: il cookie di sessione di Qromo non è `SameSite=None`. Nella versione web (PWA su famousfriedchicken.it) alcuni browser, soprattutto Safari su iPhone, potrebbero non tenere il carrello o bloccare il pagamento dentro il riquadro. Per questo c'è sempre il pulsante "Apri nel browser".
- Nell'app vera per App Store e Play Store (passo successivo, con Capacitor) Qromo si apre in una WebView propria dell'app: lì il problema dei cookie non c'è e il pagamento Stripe funziona come sul sito.

## Fonti

- myMcDonald's (pagina svizzera in italiano): https://www.mcdonalds.com/ch/it-ch/mymcdonalds.html
- App McDonald's su App Store Italia: https://apps.apple.com/it/app/mcdonalds/id1217507712
- App Burger King Italia su App Store: https://apps.apple.com/app/id680599060
- Regolamento app Burger King Italia (2021): https://www.burgerking.it/up/BURGER_KING20211213TermsandconditionsApp3_0_v1_0.pdf
