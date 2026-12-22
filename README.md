HimAlert Nepal — Flood Forge
​Water, Glaciers & Disaster Early Warning Platform
Hosted on GitHub Pages: https://dewanshthapaa-debug.github.io/HimAlert-Nepal-Flood-Forge/
​Problems Addressed
​1. Fragmented Flood & Multi-Hazard Awareness in Vulnerable Basins: Communities across Nepal's river valleys and mountain corridors need clear, accessible early-warning visibility—covering rainfall, river discharge, glacial/upstream risks, nearby shelters, and regional seismic activity—even under low-bandwidth or intermittent connectivity.
​2. Disconnect Between Community Reports and Responder Triage: During flood watches and surges, emergency requests (SOS, missing persons, medical needs, family safety check-ins) and environmental damage reports need structured categorization so operators can prioritize action rather than sorting through unstructured messages.
​3. Need for Role-Separated Public & Operator Workflows: Public users need a clean, calm, bilingual (English / Nepali) safety and reporting dashboard without accidental access to operator siren drills or surge overrides, while operators need a PIN-protected control console (1234 demo PIN) with synchronized state.
​Our Solution (HimAlert Nepal — Flood Forge)
​We built a self-contained, zero-external-dependency web platform split into two synchronized views:
​Public Safety & Community Hub (index.html):
​Basin & Valley Selector: Monitor river basins and valleys with live Open-Meteo weather data, 7-day rainfall & discharge trend visualizations (switchable between SVG Line and List views), schematic station maps, and USGS seismic activity feeds—backed by built-in offline fallbacks.
​Bilingual Support (नेपाली / EN): Toggle key interface headings and alert banners between English and Nepali.
​Emergency Response Hub & AI Triage: Submit SOS Emergency, Missing Person, Medical Help, and Family Safety Check-in reports, automatically tagged across Rescue, Medical, Shelter, Food, and Water priorities, alongside a Safe Shelter Finder.
​Nature Impact Module: Log and classify environmental observations across Forest Impact, River Health, Wildlife Impact, Agricultural Impact, Soil & Landslide Impact, and Ecosystem Recovery.
​5-Step System Workflow: Visualizes the end-to-end flow from affected person submission and AI categorization to operator verification and status updates.
​Operator Admin Console (admin.html):
​PIN-Protected Access: Uses demo PIN 1234 to unlock operator controls while keeping configuration prompts hidden from public visitors.
​Surge & Alert Controls: Switch alert states (Normal, Watch, Critical Surge) and push operator dispatch notes.
​Web Audio API Siren Simulation: Synthesizes watch pulses and evacuation siren tones directly in the browser for drills.
​Request & Nature Triage Queue: Review incoming reports and update rescue request statuses (Dispatch / Resolve).
​Real-Time Sync with Local Fallback:
​Synchronizes surge state, emergency requests, and nature reports via Firebase Realtime Database REST endpoints (https://himalert-nepal-default-rtdb.firebaseio.com) with automatic fallback to browser localStorage when offline or when database rules restrict access.
​Team Flood Forge
​Leader: Dewansh Thapa
​Researcher: Sachin Mahatara
​Presenter: Anjila Sunuwar
​Coder: Aayush Kumar Singh
​Deployment & Verification Note
​Keep index.html (public view) and admin.html (operator panel) in the root of the repository so GitHub Pages serves the public dashboard at / and the operator panel at /admin.html.
​Decision-Support Disclaimer: HimAlert Nepal is a decision-support and situational awareness prototype. Real-world emergencies, evacuations, and rescue operations must always be verified and coordinated with official authorities (such as DHM — Toll-Free 1155) and trained responders.
