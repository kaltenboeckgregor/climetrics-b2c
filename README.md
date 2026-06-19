# B2C Dashboard (Climetrics)

Next.js 15 App Router dashboard that visualises the Austria-calibrated resilience score using real NetCDF data from `../austria` via a BFF API route.

## Start

1. Starte den Python-Bridge in `../austria` (siehe Projekt-README). Der Next-BFF ruft standardmäßig `http://127.0.0.1:5000/resilience` auf.
2. Frontend starten:

```bash
npm install
npm run dev
```

Öffne `http://localhost:3000/dashboard`.

Falls der Python-Service auf einem anderen Host/Port läuft, setze `AUSTRIA_API_URL`, z. B. `AUSTRIA_API_URL=http://localhost:5050`.

Schnellstart (Root-Skript):
```powershell
.\start-all.ps1  # im Projekt-Root ausführen, öffnet 2 Shells für Python + Next
```

## API (BFF)

`GET /api/resilience?lat=...&lon=...&scenario=ssp126|ssp245|ssp585&mode=today|end_century|year&year=YYYY`

- Lädt echte Daten aus `austria/app.py` und cacht pro Server-Start.
- Antworten enthalten Score, RiskIndex, Komponenten (Heat/Night/Precip/Wind), Top-Treiber und das Zeitfenster.

## UI Hinweise

- Tabs: Heute (2015-2034), Ende Jahrhundert (2080-2099), Jahr (5-Jahres-Fenster).
- Szenario-Toggle: SSP126/245/585.
- Standort: lat/lon Eingabe, standard Wien.
- Karten-Widgets zeigen Score, Top-Treiber und Kennzahlen inkl. Einheiten.
