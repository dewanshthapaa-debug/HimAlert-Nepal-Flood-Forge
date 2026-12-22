# HimAlert Nepal — Flood Forge

Bilingual (English / Nepali) disaster early-warning and emergency response web platform built by **Team Flood Forge** for communities and responders across Nepal.

## The Problems We Address
* **Fragmented Hazard & River Context:** Residents and local responders often need rainfall, weather, river-discharge context, seismic activity, and safe shelter options in one clear view rather than scattered feeds.
* **Unclear Emergency Triage:** Incoming SOS, missing-person, and medical reports can easily get mixed together or lack clear priority tags when response teams are under pressure.
* **Delayed Cross-Device Alerts & Drills:** Operators need a simple way to update surge levels (`normal`, `watch`, `critical`), share dispatch notes, and trigger alert sirens across connected screens—even when network conditions fluctuate.
* **Overlooked Environmental & Watershed Damage:** Floods and landslides also affect forests, rivers, wildlife, farmland, slopes, and recovery zones that need structured logging alongside human rescue needs.

## Our Solution
**HimAlert Nepal — Flood Forge** pairs a public safety dashboard (`index.html`) with a PIN-protected operator console (`admin.html`), synchronized via Firebase Realtime Database REST endpoints with `localStorage` fallbacks:
* **Public Dashboard (`index.html`):** Switch between major Nepal river basins (**Bagmati**, **Koshi**, **Narayani**, and **Karnali**), toggle **नेपाली / EN**, view live weather and estimated river discharge with 7-day trend views (Line / List), inspect a basin station schematic and USGS seismic feed, check safe shelters, toggle family safety status, and submit human emergency or nature impact reports with automatic tag categorization.
* **Operator Admin Panel (`admin.html`):** Protected by a demo PIN (`1234`), allowing operators to set alert severity (`Normal`, `Watch`, `Critical Surge`), push dispatch notes, broadcast watch or evacuation sirens via Web Audio API and Firebase (`/siren.json`), and triage or resolve incoming requests.

## How It Works
1. **Monitor Conditions:** View basin weather, estimated discharge, 7-day trends, USGS earthquakes, and active alert banners.
2. **Report Needs or Impacts:** Submit SOS, missing-person, medical, or nature impact reports from the field.
3. **Categorize & Triage:** Reports are tagged for priority response and reviewed in `admin.html`.
4. **Coordinate & Alert:** Operators update surge status, dispatch notes, and siren broadcasts synced across views.

## Team Flood Forge
* **Dewansh Thapa**
* **Sachin Mahatara**
* **Anjila Sunuwar**
* **Aayush Kumar Singh**

> **Verification Notice:** HimAlert Nepal is a decision-support and situational-awareness prototype. Always verify field reports and coordinate real-world rescue and relief through official authorities and emergency responders (such as DHM / emergency services).
