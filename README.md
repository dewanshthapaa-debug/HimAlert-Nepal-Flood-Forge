# FloodForge Nepal — standalone prototype

A community-focused disaster preparedness website: weather forecasting, flood
monitoring / risk prediction, and an interactive flood-risk map for Nepal.

This is a **fresh, standalone implementation** of the FloodForge Nepal prototype.
It is plain HTML/CSS/JavaScript — **no build step and no API keys**. It runs
entirely in the browser and fetches live data from free public APIs.

## Files

| File | What it is |
|---|---|
| `index.html` | Page markup, Leaflet/OpenStreetMap map container, legend |
| `styles.css` | All styling, including the flood-risk colour palette |
| `app.js` | Data fetching, risk scoring, search, watchlist, map pins |
| `README.md` | This file |

## How to run locally

You need an internet connection (for the weather APIs, map tiles and the
Leaflet library), but no installation or keys.

**Option 1 — static server (recommended):**

```bash
cd floodforge-nepal-code
python3 -m http.server 8000
# then open http://localhost:8000 in your browser
```

Any static server works, e.g. `npx serve .` or VS Code's Live Server.

**Option 2 — open the file directly:** double-click `index.html`. This usually
works too, but some browsers restrict `localStorage` or fetch behaviour on
`file://` pages, so the static server is more reliable.

## Features

- **Default location Kathmandu**, with a 10-place Nepal watchlist: Kathmandu,
  Pokhara, Biratnagar, Bharatpur, Butwal, Dharan, Nepalgunj, Dhangadhi,
  Birgunj and Hetauda.
- **Location search** (Open-Meteo geocoding). Selecting a result loads it;
  **Pin to watchlist** saves it in your browser's `localStorage` so it is
  still there next visit. Pinned places can be removed.
- **Current weather:** temperature, feels-like, humidity, wind speed and
  direction (compass + degrees), rainfall now, elevation, condition.
- **Next-24-hour forecast** (temperature, rainfall mm and probability) and a
  **7-day forecast** (high/low, rainfall totals, heavy-rainfall flags at
  ≥ 20 mm/day).
- **Flood-risk score 0–100** with a transparent factor breakdown (below).
- **Interactive Leaflet map** with OpenStreetMap tiles and attribution;
  risk-coloured pins for every watchlist place; click a pin or a watchlist
  chip to load that place.
- **Honest loading / error / stale states:** if a fetch fails, the UI turns
  grey ("No data / not updated"), shows the last saved update time if one
  exists, and never presents stale data as live.
- Responsive layout, keyboard-focus styles, ARIA labels/live regions, and
  colour always paired with a text label and guidance.

## Colour palette

| Colour | Band | Score | Guidance |
|---|---|---|---|
| 🟢 Green | Low risk | 0–19 | Normal conditions |
| 🟡 Yellow | Moderate risk | 20–39 | Be alert and monitor updates |
| 🟠 Orange | High risk | 40–59 | Prepare for possible flooding |
| 🔴 Red | Very high risk | 60–79 | Follow official warnings and safety instructions |
| 🟤 Dark red | Severe / critical | 80–100 | Urgent attention required when confirmed by authorities |
| ⚪ Grey | No data | — | Information unavailable or not updated |
| 🔵 Light blue | Lakes | — | Lakes and water bodies on the base map |

The palette is applied consistently to map pins, the legend, the risk
gauge/badge, watchlist chips and the alert banner.

## How the risk score works

The score adds four transparent factors (see `computeRisk` in `app.js`):

1. **Forecast rain — max 40 points.** Total forecast rainfall over the next
   72 hours × 0.4, capped at 40 (so ≥ 100 mm scores the full 40).
2. **Catchment wetness — max 25 points.** Rainfall over the past 7 days × 0.25,
   capped at 25 (≥ 100 mm scores the full 25). A proxy for saturated ground
   that cannot absorb more rain.
3. **River discharge trend — max 20 points.** From the Open-Meteo Flood API
   (GloFAS): average forecast discharge for the next 7 days compared with the
   previous 7 days. Points = clamp((ratio − 0.8) / 1.2) × 20, so a falling
   river scores ~0 and a doubling (or more) scores the full 20. The current
   discharge in m³/s is shown in the breakdown.
4. **Terrain — max 15 points.** Based on elevation: 15 points below 200 m,
   12 below 500 m, 8 below 1,000 m, 5 up to 1,500 m, 2 above that. Lower
   places flood more easily.

If discharge (or elevation) data is **unavailable** for a place, that factor
is shown as "Unavailable", excluded from the total, and the remaining factors
are scaled to 100 — **no data is invented**.

> **Important: rainfall alone cannot confirm flooding.** Actual flood risk
> also needs river levels, catchment conditions, drainage, embankments and
> historical flood patterns. This score is a preparedness / early-awareness
> indicator, **not** an official warning. Always follow official warnings and
> safety instructions from authorities.

## Data sources

All free, no API key required:

- **Weather forecast** — Open-Meteo Forecast API:
  `https://api.open-meteo.com/v1/forecast`
- **Place search** — Open-Meteo Geocoding API:
  `https://geocoding-api.open-meteo.com/v1/search`
- **River discharge** — Open-Meteo Flood API (GloFAS model):
  `https://flood-api.open-meteo.com/v1/flood`
- **Base map** — Leaflet 1.9.4 (CDN) with OpenStreetMap tiles
  (`https://tile.openstreetmap.org/...`), © OpenStreetMap contributors.

Please respect the providers' fair-use terms if you deploy this publicly
(Open-Meteo's free tier is for non-commercial use; OpenStreetMap tiles have a
tile usage policy — for heavy traffic, use your own tile server/provider).

## Limitations

- **Prototype, not an official system.** Scores are a simple heuristic from
  modelled data (forecast + GloFAS discharge at ~5 km grid resolution). They
  do not use real river-gauge readings, local drainage/embankment data, or
  historical flood extents, and a grid cell may not match the exact river
  beside a town — discharge values for small streams can be tiny or missing.
- **Dry-season scores read low.** In December most of Nepal scores green/low;
  scores rise with monsoon rainfall and rising discharge.
- **Needs internet.** Weather, search, discharge and map tiles are fetched
  live. Offline, the page can only show the last saved snapshot, clearly
  marked grey/stale with its update time.
- **Watchlist scores load one by one** to stay gentle on the free APIs, so
  chips fill in over a few seconds; grey means "no data yet", not "safe".
- Pinned places and the last-data cache live in `localStorage` on that
  browser only — there is no account or server-side storage.

## Ideas for next steps

- Add official warning feeds (e.g. DHM / NDRRMA) and real river-gauge data.
- Offline emergency section: last known risk, colour meanings, safety
  checklist and tap-to-call emergency numbers, cached for no-internet use.
- Nepali language toggle; historical flood-prone area overlays on the map.
