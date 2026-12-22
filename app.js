/* FloodForge Nepal — standalone prototype (no build step, no API keys).
 *
 * Data sources (all free, no key required):
 *   - Open-Meteo Forecast API   https://api.open-meteo.com/v1/forecast
 *   - Open-Meteo Geocoding API  https://geocoding-api.open-meteo.com/v1/search
 *   - Open-Meteo Flood API      https://flood-api.open-meteo.com/v1/flood  (GloFAS discharge)
 *   - Base map: Leaflet + OpenStreetMap tiles
 *
 * Flood-risk score (0-100), transparent factors:
 *   forecast rain next 72h (max 40) + past-7-day rain / catchment wetness (max 25)
 *   + river discharge trend next 7d vs previous 7d (max 20)
 *   + terrain/elevation proxy (max 15).
 * If discharge data is unavailable, that factor is reported as unavailable and
 * the remaining factors are scaled to 100. Rainfall alone does not confirm flooding.
 */
"use strict";

/* ------------------------------------------------------------------ places */
const DEFAULT_PLACES = [
  { name: "Kathmandu",  region: "Bagmati Province, Nepal",  lat: 27.7172, lon: 85.3240 },
  { name: "Pokhara",    region: "Gandaki Province, Nepal",  lat: 28.2096, lon: 83.9856 },
  { name: "Biratnagar", region: "Koshi Province, Nepal",    lat: 26.4525, lon: 87.2718 },
  { name: "Bharatpur",  region: "Bagmati Province, Nepal",  lat: 27.6833, lon: 84.4333 },
  { name: "Butwal",     region: "Lumbini Province, Nepal",  lat: 27.7006, lon: 83.4484 },
  { name: "Dharan",     region: "Koshi Province, Nepal",    lat: 26.8124, lon: 87.2839 },
  { name: "Nepalgunj",  region: "Lumbini Province, Nepal",  lat: 28.0500, lon: 81.6167 },
  { name: "Dhangadhi",  region: "Sudurpashchim, Nepal",     lat: 28.6833, lon: 80.6000 },
  { name: "Birgunj",    region: "Madhesh Province, Nepal",  lat: 27.0000, lon: 84.8667 },
  { name: "Hetauda",    region: "Bagmati Province, Nepal",  lat: 27.4283, lon: 85.0322 },
];

const SAVED_KEY = "floodforge.savedPlaces.v1";
const CACHE_KEY = "floodforge.lastData.v1";

/* ------------------------------------------------------------- risk bands */
/* Colour is always paired with a text label + guidance (never colour alone). */
const BANDS = [
  { max: 19,  cls: "band-low",      colour: "Green",    label: "Low risk",
    guidance: "Normal conditions." },
  { max: 39,  cls: "band-moderate", colour: "Yellow",   label: "Moderate risk",
    guidance: "Be alert and monitor updates." },
  { max: 59,  cls: "band-high",     colour: "Orange",   label: "High risk",
    guidance: "Prepare for possible flooding." },
  { max: 79,  cls: "band-veryhigh", colour: "Red",      label: "Very high risk",
    guidance: "Follow official warnings and safety instructions." },
  { max: 100, cls: "band-severe",   colour: "Dark red", label: "Severe / critical",
    guidance: "Urgent attention required when confirmed by authorities." },
];
const NO_DATA_BAND = { cls: "band-nodata", colour: "Grey", label: "No data",
  guidance: "Information unavailable or not updated." };

function bandForScore(score) {
  if (score === null || score === undefined || Number.isNaN(score)) return NO_DATA_BAND;
  return BANDS.find((b) => score <= b.max) || BANDS[BANDS.length - 1];
}

/* ---------------------------------------------------------------- helpers */
const $ = (id) => document.getElementById(id);
const clamp = (v, lo, hi) => Math.min(hi, Math.max(lo, v));
const sum = (arr) => arr.reduce((a, b) => a + (Number.isFinite(b) ? b : 0), 0);
const avg = (arr) => {
  const vals = arr.filter((v) => Number.isFinite(v));
  return vals.length ? sum(vals) / vals.length : null;
};
const placeKey = (p) => `${p.lat.toFixed(3)},${p.lon.toFixed(3)}`;
const fmt = (v, digits = 0) =>
  Number.isFinite(v) ? v.toFixed(digits) : "—";

function escapeHtml(text) {
  return String(text ?? "").replace(/[&<>"']/g, (c) => ({
    "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;",
  }[c]));
}

function storageGet(key, fallback) {
  try {
    const raw = localStorage.getItem(key);
    return raw ? JSON.parse(raw) : fallback;
  } catch { return fallback; }
}
function storageSet(key, value) {
  try { localStorage.setItem(key, JSON.stringify(value)); } catch { /* private mode etc. */ }
}

/* WMO weather codes -> label + icon (https://open-meteo.com/en/docs) */
const WEATHER_CODES = {
  0: ["Clear sky", "☀️"], 1: ["Mainly clear", "🌤️"], 2: ["Partly cloudy", "⛅"],
  3: ["Overcast", "☁️"], 45: ["Fog", "🌫️"], 48: ["Rime fog", "🌫️"],
  51: ["Light drizzle", "🌦️"], 53: ["Drizzle", "🌦️"], 55: ["Dense drizzle", "🌦️"],
  56: ["Freezing drizzle", "🌦️"], 57: ["Freezing drizzle", "🌦️"],
  61: ["Light rain", "🌧️"], 63: ["Rain", "🌧️"], 65: ["Heavy rain", "🌧️"],
  66: ["Freezing rain", "🌧️"], 67: ["Freezing rain", "🌧️"],
  71: ["Light snow", "🌨️"], 73: ["Snow", "🌨️"], 75: ["Heavy snow", "🌨️"],
  77: ["Snow grains", "🌨️"],
  80: ["Light rain showers", "🌦️"], 81: ["Rain showers", "🌧️"], 82: ["Violent rain showers", "⛈️"],
  85: ["Snow showers", "🌨️"], 86: ["Snow showers", "🌨️"],
  95: ["Thunderstorm", "⛈️"], 96: ["Thunderstorm with hail", "⛈️"], 99: ["Thunderstorm with hail", "⛈️"],
};
const weatherInfo = (code) => WEATHER_CODES[code] || ["Unknown conditions", "🌡️"];

function compass(degrees) {
  if (!Number.isFinite(degrees)) return "";
  const dirs = ["N", "NE", "E", "SE", "S", "SW", "W", "NW"];
  return dirs[Math.round(((degrees % 360) / 45)) % 8];
}

/* ------------------------------------------------------------------- state */
let savedPlaces = storageGet(SAVED_KEY, []).filter(
  (p) => p && p.name && Number.isFinite(p.lat) && Number.isFinite(p.lon));
let selected = DEFAULT_PLACES[0];               // Kathmandu by default
const results = new Map();                      // placeKey -> { data, fetchedAt, stale }
let map = null;
const markers = new Map();                      // placeKey -> Leaflet marker

const watchlist = () => [...DEFAULT_PLACES, ...savedPlaces];
const isInWatchlist = (place) =>
  watchlist().some((p) => placeKey(p) === placeKey(place));
const isSavedPlace = (place) =>
  savedPlaces.some((p) => placeKey(p) === placeKey(place));

/* -------------------------------------------------------------- API calls */
async function fetchJson(url) {
  const res = await fetch(url);
  if (!res.ok) throw new Error(`Request failed (${res.status})`);
  return res.json();
}

function forecastUrl(place) {
  const params = new URLSearchParams({
    latitude: place.lat, longitude: place.lon,
    current: "temperature_2m,relative_humidity_2m,apparent_temperature,precipitation,rain,weather_code,wind_speed_10m,wind_direction_10m",
    hourly: "temperature_2m,precipitation,precipitation_probability,weather_code",
    daily: "weather_code,temperature_2m_max,temperature_2m_min,precipitation_sum,precipitation_probability_max,wind_speed_10m_max",
    timezone: "auto", past_days: "7", forecast_days: "7",
  });
  return `https://api.open-meteo.com/v1/forecast?${params}`;
}

function floodUrl(place) {
  const params = new URLSearchParams({
    latitude: place.lat, longitude: place.lon,
    daily: "river_discharge", past_days: "14", forecast_days: "14",
  });
  return `https://flood-api.open-meteo.com/v1/flood?${params}`;
}

/* ---------------------------------------------------------- risk scoring */
function computeRisk(forecast, flood) {
  const current = forecast.current || {};
  const today = String(current.time || "").slice(0, 10);

  /* Index of the current hour inside the hourly series (past_days included). */
  const hourlyTimes = forecast.hourly?.time || [];
  let hourIdx = hourlyTimes.findIndex((t) => t > String(current.time || ""));
  hourIdx = hourIdx === -1 ? Math.max(0, hourlyTimes.length - 1) : Math.max(0, hourIdx - 1);

  /* 1) Forecast rain, next 72 hours — max 40 (100 mm = full points). */
  const rain72 = sum((forecast.hourly?.precipitation || []).slice(hourIdx, hourIdx + 72));
  const rainPoints = clamp(rain72 * 0.4, 0, 40);

  /* 2) Catchment wetness proxy: past 7 days of rain — max 25 (100 mm = full). */
  const dailyTimes = forecast.daily?.time || [];
  const todayIdx = dailyTimes.indexOf(today);
  const pastSlice = todayIdx >= 7
    ? (forecast.daily?.precipitation_sum || []).slice(todayIdx - 7, todayIdx)
    : (forecast.daily?.precipitation_sum || []).slice(0, 7);
  const past7 = sum(pastSlice);
  const wetnessPoints = clamp(past7 * 0.25, 0, 25);

  /* 3) River discharge trend (GloFAS) — max 20. Unavailable stays unavailable. */
  let discharge = { available: false, points: 0, detail: "River discharge data unavailable for this place." };
  const dTimes = flood?.daily?.time || [];
  const dValues = flood?.daily?.river_discharge || [];
  let dIdx = dTimes.indexOf(today);
  if (dIdx === -1 && dTimes.length) {
    dIdx = dTimes.findIndex((t) => t >= today);
    if (dIdx === -1) dIdx = dTimes.length - 1;
  }
  if (dIdx >= 0 && dValues.length) {
    const prevAvg = avg(dValues.slice(Math.max(0, dIdx - 7), dIdx));
    const nextAvg = avg(dValues.slice(dIdx, dIdx + 7));
    const latest = dValues[dIdx];
    if (prevAvg !== null && nextAvg !== null && (prevAvg > 0 || nextAvg > 0)) {
      const ratio = prevAvg > 0 ? nextAvg / prevAvg : 2;
      discharge = {
        available: true,
        points: clamp(((ratio - 0.8) / 1.2) * 20, 0, 20),
        detail: `Discharge ${fmt(latest, 2)} m³/s now; next-7-day average ${fmt(nextAvg, 2)} m³/s ` +
                `vs previous 7 days ${fmt(prevAvg, 2)} m³/s (${ratio >= 1 ? "+" : ""}${fmt((ratio - 1) * 100)}%).`,
      };
    }
  }

  /* 4) Terrain proxy from elevation — max 15 (lower = more flood-prone). */
  const elevation = forecast.elevation;
  let terrainPoints = 2;
  if (Number.isFinite(elevation)) {
    if (elevation < 200) terrainPoints = 15;
    else if (elevation < 500) terrainPoints = 12;
    else if (elevation < 1000) terrainPoints = 8;
    else if (elevation <= 1500) terrainPoints = 5;
  }

  const factors = [
    { key: "rain", label: "Forecast rain (next 72 h)", points: rainPoints, max: 40,
      available: true, detail: `${fmt(rain72, 1)} mm forecast in the next 72 hours.` },
    { key: "wetness", label: "Catchment wetness (past 7 days)", points: wetnessPoints, max: 25,
      available: true, detail: `${fmt(past7, 1)} mm fell in the past 7 days (saturated-ground proxy).` },
    { key: "discharge", label: "River discharge trend", points: discharge.points, max: 20,
      available: discharge.available, detail: discharge.detail },
    { key: "terrain", label: "Terrain / elevation", points: terrainPoints, max: 15,
      available: Number.isFinite(elevation),
      detail: Number.isFinite(elevation)
        ? `Elevation about ${fmt(elevation)} m — lower places flood more easily.`
        : "Elevation unavailable for this place." },
  ];

  const earned = sum(factors.filter((f) => f.available).map((f) => f.points));
  const possible = sum(factors.filter((f) => f.available).map((f) => f.max));
  const score = possible > 0 ? Math.round((earned / possible) * 100) : null;

  return { score, band: bandForScore(score), factors, hourIdx, rain72, past7 };
}

/* ------------------------------------------------------------ data loading */
async function loadPlace(place) {
  const [forecast, flood] = await Promise.all([
    fetchJson(forecastUrl(place)),
    fetchJson(floodUrl(place)).catch(() => null), // discharge is optional
  ]);
  const risk = computeRisk(forecast, flood);
  const entry = { forecast, flood, risk, fetchedAt: new Date().toISOString(), stale: false };
  results.set(placeKey(place), entry);
  /* Cache the last good snapshot so a later failure can be shown honestly as stale. */
  const cache = storageGet(CACHE_KEY, {});
  cache[placeKey(place)] = entry;
  storageSet(CACHE_KEY, cache);
  return entry;
}

function cachedEntry(place) {
  const fromMemory = results.get(placeKey(place));
  if (fromMemory) return { ...fromMemory, stale: true };
  const cache = storageGet(CACHE_KEY, {});
  const entry = cache[placeKey(place)];
  return entry ? { ...entry, stale: true } : null;
}

/* --------------------------------------------------------------- rendering */
function setBandClass(el, band) {
  el.classList.remove("band-low", "band-moderate", "band-high",
    "band-veryhigh", "band-severe", "band-nodata");
  el.classList.add(band.cls);
}

function renderPlaceHeader(place) {
  $("place-name").textContent = place.name;
  $("place-meta").textContent =
    `${place.region || "Nepal"} · ${fmt(place.lat, 3)}°, ${fmt(place.lon, 3)}°`;
  const pin = $("pin-button");
  if (isSavedPlace(place)) {
    pin.textContent = "📌 Pinned — tap to remove";
    pin.disabled = false;
  } else if (isInWatchlist(place)) {
    pin.textContent = "📌 In watchlist";
    pin.disabled = true;
  } else {
    pin.textContent = "📌 Pin to watchlist";
    pin.disabled = false;
  }
}

function renderLoading(place) {
  renderPlaceHeader(place);
  const banner = $("alert-banner");
  setBandClass(banner, NO_DATA_BAND);
  $("alert-title").textContent = `Grey — No data yet for ${place.name}.`;
  $("alert-text").textContent = "Loading the latest weather and flood-risk data…";
  $("updated-at").textContent = "Updating…";
}

function renderEntry(place, entry) {
  renderPlaceHeader(place);
  const { forecast, risk, fetchedAt, stale } = entry;
  const current = forecast.current || {};
  const [condition] = weatherInfo(current.weather_code);
  /* Stale data is shown in grey and never presented as live. */
  const band = stale ? NO_DATA_BAND : risk.band;

  const banner = $("alert-banner");
  setBandClass(banner, band);
  if (stale) {
    $("alert-title").textContent = `Grey — No data / not updated for ${place.name}.`;
    $("alert-text").textContent =
      `Live data could not be fetched. Showing the last saved update from ` +
      `${new Date(fetchedAt).toLocaleString()} — last known score ${risk.score ?? "—"}/100 ` +
      `(${risk.band.colour} — ${risk.band.label}). Treat it as out of date.`;
  } else {
    $("alert-title").textContent =
      `${band.colour} — ${band.label} in ${place.name} (${risk.score}/100).`;
    $("alert-text").textContent = band.guidance +
      " Rainfall alone does not confirm flooding — follow official warnings.";
  }
  $("updated-at").textContent = stale
    ? `⚠️ Not updated — last saved update ${new Date(fetchedAt).toLocaleString()}.`
    : `Last updated ${new Date(fetchedAt).toLocaleString()} · ${forecast.timezone || ""}`;

  $("current-temp").textContent = `${fmt(current.temperature_2m, 1)}°C`;
  $("current-condition").textContent = condition;
  $("current-feels").textContent = Number.isFinite(current.apparent_temperature)
    ? `Feels like ${fmt(current.apparent_temperature, 1)}°C` : "";
  $("stat-humidity").textContent = `${fmt(current.relative_humidity_2m)}%`;
  $("stat-wind").textContent =
    `${fmt(current.wind_speed_10m, 1)} km/h ${compass(current.wind_direction_10m)}` +
    (Number.isFinite(current.wind_direction_10m) ? ` (${fmt(current.wind_direction_10m)}°)` : "");
  $("stat-rain").textContent = `${fmt(current.precipitation, 1)} mm`;
  $("stat-elevation").textContent = Number.isFinite(forecast.elevation)
    ? `${fmt(forecast.elevation)} m` : "—";

  /* Risk gauge + badge */
  const gauge = $("risk-gauge");
  setBandClass(gauge, band);
  $("risk-score").textContent = risk.score ?? "—";
  gauge.setAttribute("aria-label",
    `Flood-risk score ${risk.score ?? "unavailable"} out of 100: ${band.colour}, ${band.label}. ${band.guidance}`);
  const badge = $("risk-badge");
  setBandClass(badge, band);
  badge.textContent = `${band.colour} — ${band.label}`;
  $("risk-guidance").textContent = stale
    ? `Information not updated. Last known: ${risk.band.colour} — ${risk.band.label}. ${risk.band.guidance}`
    : band.guidance;

  /* Factor breakdown */
  $("factor-list").innerHTML = risk.factors.map((f) => {
    if (!f.available) {
      return `<li class="factor-unavailable">
        <div class="factor-head"><span>${escapeHtml(f.label)}</span><span>Unavailable</span></div>
        <div class="factor-detail">${escapeHtml(f.detail)} Not counted in the score.</div>
      </li>`;
    }
    const pct = clamp((f.points / f.max) * 100, 0, 100);
    return `<li>
      <div class="factor-head"><span>${escapeHtml(f.label)}</span>
      <span>${fmt(f.points, 1)} / ${f.max}</span></div>
      <div class="factor-bar" role="img" aria-label="${escapeHtml(f.label)}: ${fmt(f.points, 1)} of ${f.max} points">
        <div class="factor-fill ${band.cls}" style="width:${pct}%"></div>
      </div>
      <div class="factor-detail">${escapeHtml(f.detail)}</div>
    </li>`;
  }).join("");

  renderHourly(forecast, risk.hourIdx);
  renderDaily(forecast);
  renderWatchlist();
  updateMarkers();
}

function renderError(place) {
  renderPlaceHeader(place);
  const banner = $("alert-banner");
  setBandClass(banner, NO_DATA_BAND);
  $("alert-title").textContent = `Grey — No data for ${place.name}.`;
  $("alert-text").textContent =
    "Information unavailable or not updated. Check your connection and tap Refresh. " +
    "In an emergency, follow official warnings.";
  $("updated-at").textContent = "Not updated — no saved data for this place yet.";
  $("current-condition").textContent = "Conditions unavailable";
  const badge = $("risk-badge");
  setBandClass(badge, NO_DATA_BAND);
  badge.textContent = "Grey — No data";
  $("risk-guidance").textContent = NO_DATA_BAND.guidance;
  $("risk-score").textContent = "—";
  setBandClass($("risk-gauge"), NO_DATA_BAND);
  $("factor-list").innerHTML =
    `<li class="muted">No factor data — nothing is estimated without a data source.</li>`;
  $("hourly-list").innerHTML = `<p class="muted">Hourly forecast unavailable.</p>`;
  $("daily-list").innerHTML = `<p class="muted">Daily forecast unavailable.</p>`;
  renderWatchlist();
  updateMarkers();
}

function renderHourly(forecast, startIdx) {
  const hourly = forecast.hourly || {};
  const cards = [];
  for (let i = startIdx; i < Math.min(startIdx + 24, (hourly.time || []).length); i++) {
    const time = new Date(hourly.time[i]);
    const [label, icon] = weatherInfo(hourly.weather_code?.[i]);
    const rain = hourly.precipitation?.[i];
    const prob = hourly.precipitation_probability?.[i];
    cards.push(`<div class="hour-card" title="${escapeHtml(label)}">
      <div class="hour-time">${time.toLocaleTimeString([], { hour: "numeric" })}</div>
      <div class="hour-icon" aria-hidden="true">${icon}</div>
      <div class="hour-temp">${fmt(hourly.temperature_2m?.[i], 0)}°C</div>
      <div class="hour-rain">💧 ${fmt(rain, 1)} mm${Number.isFinite(prob) ? ` · ${fmt(prob)}%` : ""}</div>
      <span class="visually-hidden">${escapeHtml(label)}</span>
    </div>`);
  }
  $("hourly-list").innerHTML = cards.join("") || `<p class="muted">Hourly forecast unavailable.</p>`;
}

function renderDaily(forecast) {
  const daily = forecast.daily || {};
  const today = String(forecast.current?.time || "").slice(0, 10);
  const start = Math.max(0, (daily.time || []).indexOf(today));
  const rows = [];
  for (let i = start; i < Math.min(start + 7, (daily.time || []).length); i++) {
    const date = new Date(`${daily.time[i]}T12:00:00`);
    const [label, icon] = weatherInfo(daily.weather_code?.[i]);
    const rain = daily.precipitation_sum?.[i];
    const heavy = Number.isFinite(rain) && rain >= 20;
    rows.push(`<div class="daily-row">
      <span class="daily-day">${i === start ? "Today" : date.toLocaleDateString([], { weekday: "short" })}</span>
      <span class="daily-icon" aria-hidden="true">${icon}</span>
      <span class="daily-cond">${escapeHtml(label)}${heavy ? " · ⚠️ heavy rainfall expected" : ""}</span>
      <span class="daily-nums"><strong>${fmt(daily.temperature_2m_max?.[i], 0)}°</strong> / ${fmt(daily.temperature_2m_min?.[i], 0)}°
        <span class="daily-rain">💧 ${fmt(rain, 1)} mm</span></span>
    </div>`);
  }
  $("daily-list").innerHTML = rows.join("") || `<p class="muted">Daily forecast unavailable.</p>`;
}

function renderWatchlist() {
  $("watchlist").innerHTML = watchlist().map((place) => {
    const entry = results.get(placeKey(place));
    const band = entry && !entry.stale ? entry.risk.band : NO_DATA_BAND;
    const chipText = entry
      ? (entry.stale
          ? `Grey — No data (last ${entry.risk.score ?? "—"}/100)`
          : `${band.colour} — ${band.label} · ${entry.risk.score}/100`)
      : "Grey — No data yet";
    const current = placeKey(place) === placeKey(selected) ? ` aria-current="true"` : "";
    const remove = isSavedPlace(place)
      ? `<button type="button" class="watch-remove" data-remove="${escapeHtml(placeKey(place))}"
           aria-label="Remove ${escapeHtml(place.name)} from watchlist">✕</button>`
      : "";
    return `<li class="watch-item">
      <button type="button" class="watch-chip" data-place="${escapeHtml(placeKey(place))}"${current}>
        <span class="watch-name">${escapeHtml(place.name)}</span>
        <span class="watch-risk ${band.cls}">${escapeHtml(chipText)}</span>
      </button>${remove}
    </li>`;
  }).join("");

  $("watchlist").querySelectorAll("[data-place]").forEach((btn) => {
    btn.addEventListener("click", () => {
      const place = watchlist().find((p) => placeKey(p) === btn.dataset.place);
      if (place) selectPlace(place, { panMap: true });
    });
  });
  $("watchlist").querySelectorAll("[data-remove]").forEach((btn) => {
    btn.addEventListener("click", () => {
      savedPlaces = savedPlaces.filter((p) => placeKey(p) !== btn.dataset.remove);
      storageSet(SAVED_KEY, savedPlaces);
      renderWatchlist();
      updateMarkers();
      renderPlaceHeader(selected);
    });
  });
}

/* --------------------------------------------------------------------- map */
function initMap() {
  if (typeof L === "undefined") {
    $("map").innerHTML =
      `<p class="map-fallback">Map unavailable — the Leaflet library could not be loaded.
       The watchlist below carries the same risk information in text.</p>`;
    return;
  }
  map = L.map("map").setView([28.2, 84.2], 7); // Nepal overview
  L.tileLayer("https://tile.openstreetmap.org/{z}/{x}/{y}.png", {
    maxZoom: 18,
    attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors',
  }).addTo(map);
  updateMarkers();
}

function updateMarkers() {
  if (!map) return;
  const seen = new Set();
  for (const place of watchlist()) {
    const key = placeKey(place);
    seen.add(key);
    const entry = results.get(key);
    const band = entry && !entry.stale ? entry.risk.band : NO_DATA_BAND;
    const scoreText = entry && !entry.stale && entry.risk.score !== null
      ? String(entry.risk.score) : "?";
    const icon = L.divIcon({
      className: "",
      html: `<div class="map-pin ${band.cls}" title="${escapeHtml(place.name)}: ${band.colour} — ${band.label}"><span>${scoreText}</span></div>`,
      iconSize: [38, 38], iconAnchor: [19, 36],
    });
    let marker = markers.get(key);
    if (!marker) {
      marker = L.marker([place.lat, place.lon], { icon, keyboard: true,
        title: `${place.name} — ${band.colour}, ${band.label}` }).addTo(map);
      marker.on("click", () => selectPlace(place));
      markers.set(key, marker);
    } else {
      marker.setIcon(icon);
    }
    marker.bindPopup(
      `<strong>${escapeHtml(place.name)}</strong><br>` +
      `${band.colour} — ${band.label}` +
      (entry && !entry.stale ? ` (${entry.risk.score}/100)` : "") +
      `<br>${escapeHtml(band.guidance)}`);
  }
  for (const [key, marker] of markers) {
    if (!seen.has(key)) { marker.remove(); markers.delete(key); }
  }
}

/* ------------------------------------------------------------------ search */
let searchTimer = null;

async function runSearch(query) {
  const list = $("search-results");
  const input = $("search-input");
  if (query.trim().length < 2) { list.hidden = true; input.setAttribute("aria-expanded", "false"); return; }
  list.innerHTML = `<li class="result-empty">Searching…</li>`;
  list.hidden = false;
  input.setAttribute("aria-expanded", "true");
  try {
    const params = new URLSearchParams({
      name: query.trim(), count: "8", language: "en", format: "json",
    });
    const data = await fetchJson(`https://geocoding-api.open-meteo.com/v1/search?${params}`);
    const found = data.results || [];
    if (!found.length) {
      list.innerHTML = `<li class="result-empty">No places found for “${escapeHtml(query)}”.</li>`;
      return;
    }
    list.innerHTML = found.map((r, i) => {
      const region = [r.admin1, r.country].filter(Boolean).join(", ");
      return `<li role="option"><button type="button" data-result="${i}">
        <strong>${escapeHtml(r.name)}</strong>
        <span class="result-meta">${escapeHtml(region)} · ${fmt(r.latitude, 3)}°, ${fmt(r.longitude, 3)}°</span>
      </button></li>`;
    }).join("");
    list.querySelectorAll("[data-result]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const r = found[Number(btn.dataset.result)];
        list.hidden = true;
        input.setAttribute("aria-expanded", "false");
        input.value = r.name;
        selectPlace({
          name: r.name,
          region: [r.admin1, r.country].filter(Boolean).join(", "),
          lat: r.latitude, lon: r.longitude,
        }, { panMap: true });
      });
    });
  } catch {
    list.innerHTML = `<li class="result-empty">Search failed — check your connection and try again.</li>`;
  }
}

/* --------------------------------------------------------------- selection */
async function selectPlace(place, { panMap = false } = {}) {
  selected = place;
  renderLoading(place);
  renderWatchlist();
  if (map && panMap) map.panTo([place.lat, place.lon]);
  try {
    const entry = await loadPlace(place);
    if (placeKey(selected) === placeKey(place)) renderEntry(place, entry);
  } catch {
    if (placeKey(selected) !== placeKey(place)) return;
    const cached = cachedEntry(place);
    if (cached) {
      results.set(placeKey(place), cached);
      renderEntry(place, cached);
    } else {
      renderError(place);
    }
  }
  renderWatchlist();
  updateMarkers();
}

/* Load watchlist scores one by one (gentle on the free APIs). */
async function loadWatchlistScores() {
  for (const place of watchlist()) {
    if (results.has(placeKey(place)) && !results.get(placeKey(place)).stale) continue;
    try {
      await loadPlace(place);
    } catch {
      const cached = cachedEntry(place);
      if (cached) results.set(placeKey(place), cached);
    }
    renderWatchlist();
    updateMarkers();
    if (placeKey(selected) === placeKey(place) && results.has(placeKey(place))) {
      renderEntry(place, results.get(placeKey(place)));
    }
  }
}

/* -------------------------------------------------------------------- init */
document.addEventListener("DOMContentLoaded", () => {
  initMap();
  renderWatchlist();

  $("search-form").addEventListener("submit", (e) => {
    e.preventDefault();
    runSearch($("search-input").value);
  });
  $("search-input").addEventListener("input", (e) => {
    clearTimeout(searchTimer);
    searchTimer = setTimeout(() => runSearch(e.target.value), 400);
  });
  document.addEventListener("click", (e) => {
    if (!e.target.closest(".search")) {
      $("search-results").hidden = true;
      $("search-input").setAttribute("aria-expanded", "false");
    }
  });

  $("refresh-button").addEventListener("click", () => selectPlace(selected));
  $("pin-button").addEventListener("click", () => {
    if (isSavedPlace(selected)) {
      savedPlaces = savedPlaces.filter((p) => placeKey(p) !== placeKey(selected));
    } else if (!isInWatchlist(selected)) {
      savedPlaces = [...savedPlaces, { ...selected }];
    }
    storageSet(SAVED_KEY, savedPlaces);
    renderPlaceHeader(selected);
    renderWatchlist();
    updateMarkers();
    loadWatchlistScores();
  });

  selectPlace(selected).then(loadWatchlistScores);
});
