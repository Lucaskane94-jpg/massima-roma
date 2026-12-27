# Parquet Capitale

Sito di tifosi (non ufficiale) sulla Maxima Roma. Astro, Vercel, Pages CMS.

## Cosa fa da solo

| Cosa | Quando |
|---|---|
| Presentazione della partita (TV, orario, numeri) | da 5 giorni prima, poi si aggiorna fino alla palla a due |
| Risultato con cronaca, pagelle e tabellino | appena il tabellino ufficiale è completo |
| Il punto della settimana | ogni lunedì |
| Classifiche, calendario, schede giocatori e partite | a ogni giro |

Il giro parte da GitHub Actions (`.github/workflows/aggiorna.yml`). Se una partita sta finendo resta in ascolto ogni 45 secondi.
Per farlo partire a mano: scheda **Actions**, **Notizie automatiche**, **Run workflow**.

Un risultato esce solo se quarti, punti dei giocatori e finale coincidono. Un articolo modificato in Pages CMS non viene più toccato.

## Cosa fai tu

- **Articoli tuoi** (mercato, interviste, opinioni): Pages CMS, *Articoli*. Il *Radar* elenca i titoli usciti altrove: servono come spunto, non vanno copiati.
- **Canale TV preciso di EuroCup**: `src/data/tv.json`. Senza, il sito scrive "Sky Sport e NOW".
- **Dominio**: collegalo in Vercel. Poi cambia `url` in `src/site.json` (serve solo a IndexNow).

## In locale

`npm install`, `npm run aggiorna`, `npm run dev`
