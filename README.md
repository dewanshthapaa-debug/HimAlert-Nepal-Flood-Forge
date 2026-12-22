## Team Flood Forge

| Name | Team | Role |
| :--- | :--- | :--- |
| **Dewansh Thapa** | Team Flood Forge | Deployment, GitHub Pages & Realtime Sync |
| **Sachin Mahatara** | Team Flood Forge | Core Platform & Feature Development |
| **Anjila Sunuwar** | Team Flood Forge | Research, Coordination & Presentation |
| **Aayush Kumar Singh** | Team Flood Forge | Core Platform & Feature Development |
| **Drive Link** | [Team Flood Forge | Core Platform & Feature Development](https://drive.google.com/file/d/1A0d17haepuheiN-g1MTxPcdw2XSfDZWd/view?usp=sharing) |
> **Verification Notice:** HimAlert Nepal provides decision-support and situational awareness. Trained responders and official authorities must verify field reports and coordinate real-world rescue and relief operations.
# HimAlert Nepal — Flood Forge
Bilingual (**English / Nepali**) disaster early-warning and emergency response platform built by **Team Flood Forge** using **HTML, CSS, and JavaScript**, with assistance from **Gemini**.

## Tech Stack & Tools

| Layer / Tool | Usage |
| :--- | :--- |
| **HTML** | Structure for the public dashboard (`index.html`) and operator console (`admin.html`). |
| **CSS** | Responsive layouts, dark liquid-glass styling, alert banners, and badges. |
| **JavaScript** | Basin weather/discharge logic, 7-day charts, USGS seismic feed, emergency/nature categorization, Web Audio API sirens, and Firebase REST + `localStorage` sync. |
| **Gemini** | Used for development assistance, code debugging, architecture refinement, and documentation. |
| **Firebase Realtime Database** | Stores and syncs `/surge.json`, `/siren.json`, `/requests.json`, and `/nature.json` across views. |

## Problems & Our Solution

| Area | Problem | Our Solution |
| :--- | :--- | :--- |
| **Basin & Hazard Monitoring** | Weather, rainfall, estimated river discharge, seismic activity, and safe shelter options are often scattered across different tools. | Unified public view (`index.html`) for **Bagmati**, **Koshi**, **Narayani**, and **Karnali** basins with Line/List trend views, station map, USGS seismic feed, and shelter lists. |
| **Language Access** | Alerts and emergency interfaces are frequently English-only. | Built-in **नेपाली / EN** language toggle for banners, headings, and alerts. |
| **Emergency Triage** | Incoming SOS, missing-person, and medical reports need structured priority tagging and status tracking. | Categorizes reports across `Rescue`, `Medical`, `Shelter`, `Food`, and `Water` tags and syncs statuses (`Pending Triage`, `Dispatched`, `Resolved`) with `admin.html`. |
| **Siren & Surge Alerts** | Operators need a quick way to raise alert levels, post dispatch notes, and trigger sirens across connected devices. | Syncs `/surge.json` and `/siren.json` via Firebase REST with Web Audio API tones and a one-tap audio unlock prompt on public devices. |
| **Ecological & Land Impact** | Floods and landslides also impact forests, rivers, wildlife, farmland, slopes, and recovery areas. | Dedicated **Nature Impact Module** covering Forest Impact, River Health, Wildlife Impact, Agricultural Impact, Soil & Landslide Impact, and Ecosystem Recovery. |

## Deployment & Views

| View / Resource | URL / Path | Description |
| :--- | :--- | :--- |
| **Public Safety Dashboard** | `https://dewanshthapaa-debug.github.io/HimAlert-Nepal-Flood-Forge/index.html` | Public monitoring, shelters, family safety status, and emergency/nature reporting. |
| **Operator Admin Panel** | `https://dewanshthapaa-debug.github.io/HimAlert-Nepal-Flood-Forge/admin.html` | PIN-protected operator console (`1234`) for surge levels, dispatch notes, sirens, and triage. |
| **Realtime Database** | `https://himalert-nepal-default-rtdb.firebaseio.com` | Backend REST endpoints for live state and report synchronization. |


