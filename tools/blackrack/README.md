# BlackRack Web

Rack-, Kabel- und Stromplaner als statisches Web-Tool (kein Build). Portiert aus BlackRack 0.3.0 (C#/Avalonia).

- `index.html` – eigenständige Seite, auf der Website im Tools-Reiter per iframe eingebettet
- `core.js` – Rechen- und Prüflogik (Rack, Kabel, Strom, Exporte), ohne DOM
- `samples.js` – Beispielgeräte und Beispielprojekt (erfundene Werte)
- `app.js` (Grundgerüst, Rack-Editor), `cable.js`, `power.js`, `report.js` (Prüfung, Druck)
- `tests/core.test.js` – Selbsttests aus der Desktop-App: `node tests/core.test.js`

Dateiformate wie in der Desktop-App: `.rackforge` (Projekt), `.racklibrary` (Geräte), `.rackpower` (Verteilervorlagen).
Speicherung automatisch im Browser (IndexedDB). Nur Planung, keine technische Freigabe.
