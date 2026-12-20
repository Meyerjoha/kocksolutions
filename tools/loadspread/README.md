# Load Spread (Web-Tool auf kocksolutions.de)

Phasenlastplanung für Veranstaltungen: Verbraucher, Stromverteilung, Harting/Plugboxen, Patchplan und Optimierer. Läuft komplett im Browser, Projekte bleiben im localStorage (Schlüssel `phasepilot.*`, bewusst unverändert).

Grundlage: Load Spread 0.2.4 (Ordner `site/` aus dem Lieferpaket). Für kocksolutions.de angepasst:

- Online-Herstellersuche aus (braucht eine Cloudflare-Function, die auf GitHub Pages nicht läuft). Lokale Bibliothek, manuelle Eingabe und Textimport bleiben.
- PDF-Import ausgeblendet (PDF.js ist nicht im Repo).
- Service Worker und PWA-Manifest aus, damit keine alte Version im Cache hängen bleibt.
- Farben an die Website angeglichen (Amber statt Türkis), Favicon von Kocksolutions.

Eingebunden im Tools-Bereich der Startseite als Reiter „Load Spread“ (iframe, lädt beim ersten Öffnen).

Keine elektrische Freigabe: Spaß-/Planungswerkzeug, Werte immer fachlich prüfen.
