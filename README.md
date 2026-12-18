# Schede Film

Sito statico per stampare una scheda A4 su cui recensire a penna i film che hai visto.

1. Cerchi il film (dati e trama in italiano da TMDB)
2. Scegli la copertina
3. Scegli dove l'hai visto (logo in `loghi/`, vedi `piattaforme.js`)
4. Stampi e scrivi

## Provarlo in locale

```bash
python -m http.server 8123
```

Poi apri http://localhost:8123. Serve un file `config.js` con la chiave (vedi `config.example.js`); se manca, il sito la chiede e la salva nel browser.

## Pubblicarlo su GitHub Pages

1. Crea un repository e carica questi file (`config.js` e `.env.local` sono esclusi da `.gitignore`).
2. Su GitHub: **Settings → Secrets and variables → Actions → New repository secret**, nome `TMDB_API_KEY`, valore la tua chiave v3.
3. **Settings → Pages → Source: GitHub Actions**.
4. Ogni push su `main` ripubblica il sito.

La chiave non sta nel repository, ma chi apre il sito può comunque vederla nel `config.js` pubblicato (è inevitabile per un sito statico). È una chiave di sola lettura, quindi il rischio è basso.

## Stampa

Formato A4, margini “Nessuno”, scala 100%, “Grafica di sfondo” attiva.
