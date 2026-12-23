# Load Spread (Web-Tool auf kocksolutions.de)

Phasenlastplanung für Veranstaltungen: Verbraucher, Stromverteilung, Harting/Plugboxen, Patchplan und Optimierer. Läuft komplett im Browser, Projekte bleiben im localStorage (Schlüssel `phasepilot.*`, bewusst unverändert).

Grundlage: Load Spread 0.2.4 (Ordner `site/` aus dem Lieferpaket). Für kocksolutions.de angepasst:

- Online-Herstellersuche aus (braucht eine Cloudflare-Function, die auf GitHub Pages nicht läuft). Lokale Bibliothek, manuelle Eingabe und Textimport bleiben.
- PDF-Import ausgeblendet (PDF.js ist nicht im Repo).
- Service Worker und PWA-Manifest aus, damit keine alte Version im Cache hängen bleibt.
- Farben an die Website angeglichen (Amber statt Türkis), Favicon von Kocksolutions.

Eingebunden im Tools-Bereich der Startseite als Reiter „Load Spread“.

## Katalog (`catalog.js`)

Eingebaute Auswahl gängiger Verteiler und Verbraucher, ohne dass etwas im Browser gespeichert werden muss.

- Verbraucher: „+ Verbraucher“ bzw. „+ Gerät suchen“ → „Oder aus dem Katalog wählen“, nach Gruppen sortiert (Licht, Ton, Video, Rigging, Allgemein). Die Suche findet Katalogeinträge ebenfalls.
- Verteiler: Stromverteilung → „+ Verteiler aus Katalog“. Legt einen Verteiler mit allen Steckdosen als fest verdrahtete Stromkreise an (Schuko je Phase verteilt, CEE-Abgänge als 3~).
- Jeder Verbraucher hat Quelle und Datum. „Ungeprüft“ = Strom steht so im Datenblatt, „Geschätzt“ = aus Watt bei 230 V umgerechnet. Endstufen und Aktivboxen mit dem Wert bei 1/8 Leistung.
- Grenzen: Schuko-Paare hinter einem gemeinsamen Sicherungsautomaten werden nicht als Gruppe geprüft, nur die Verteilergrenze je Phase. Steckertypen sind leer gelassen, damit Katalog-Geräte zu jedem Abgang passen.
- Neue Einträge in `catalog.js` ergänzen, danach `node tools/loadspread/tests/catalog.test.cjs` ausführen.

Keine elektrische Freigabe: Spaß-/Planungswerkzeug, Werte immer fachlich prüfen.
