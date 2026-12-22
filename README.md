# HimAlert Nepal — Flood Forge

Bilingual (**English / Nepali**) disaster early-warning and emergency response platform built by **Team Flood Forge** for Nepal's river basins and communities.

## Deployment & Views

| View / Resource | URL / Path | Description |
| :--- | :--- | :--- |
| **Public Safety Dashboard** | `https://dewanshthapaa-debug.github.io/HimAlert-Nepal-Flood-Forge/index.html` | Basin weather, estimated river discharge, 7-day trend view, station map, USGS quakes, shelters, family safety toggle, and emergency/nature reporting. |
| **Operator Admin Panel** | `https://dewanshthapaa-debug.github.io/HimAlert-Nepal-Flood-Forge/admin.html` | PIN-protected operator console (`1234`) for surge alerts, dispatch notes, Web Audio siren broadcasts, and request triage (`Dispatch` / `Resolve`). |
| **Realtime Database** | `https://himalert-nepal-default-rtdb.firebaseio.com` | Syncs `/surge.json`, `/siren.json`, `/requests.json`, and `/nature.json` alongside `localStorage` fallback. |

## Problems & Our Solution

| Area | Problem | Our Solution |
| :--- | :--- | :--- |
| **Basin & Hazard Monitoring** | Weather, rainfall, estimated river discharge, seismic activity, and safe shelter options are often scattered across different tools. | Unified public view (`index.html`) for **Bagmati**, **Koshi**, **Narayani**, and **Karnali** basins with Line/List trend views, station map, USGS seismic feed, and shelter lists. |
| **Language Access** | Alerts and emergency interfaces are frequently English-only. | Built-in **नेपाली / EN** language toggle for banners, headings, and alerts. |
| **Emergency Triage** | Incoming SOS, missing-person, and medical reports need structured priority tagging and status tracking. | Categorizes reports across `Rescue`, `Medical`, `Shelter`, `Food`, and `Water` tags and syncs statuses (`Pending Triage`, `Dispatched`, `Resolved`) with `admin.html`. |
| **Siren & Surge Alerts** | Operators need a quick way to raise alert levels, post dispatch notes, and trigger sirens across connected devices. | Syncs `/surge.json` and `/siren.json` via Firebase REST with Web Audio API tones and a one-tap audio unlock prompt on public devices. |
| **Ecological & Land Impact** | Floods and landslides also impact forests, rivers, wildlife, farmland, slopes, and recovery areas. | Dedicated **Nature Impact Module** covering Forest Impact, River Health, Wildlife Impact, Agricultural Impact, Soil & Landslide Impact, and Ecosystem Recovery. |

## Team Flood Forge

| Name | Team | Role |
| :--- | :--- | :--- |
| **Dewansh Thapa** | Team Flood Forge | Deployment, GitHub Pages & Realtime Sync |
| **Sachin Mahatara** | Team Flood Forge | Core Platform & Feature Development |
| **Anjila Sunuwar** | Team Flood Forge | Research, Coordination & Presentation |
| **Aayush Kumar Singh** | Team Flood Forge | Core Platform & Feature Development |

> **Verification Notice:** HimAlert Nepal provides decision-support and situational awareness. Trained responders and official authorities must verify field reports and coordinate real-world rescue and relief operations.
