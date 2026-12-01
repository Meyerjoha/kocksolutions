Kocksolutions Kontakt – HTML-Mail-Update

Bestehende Cloudflare-Installation: Worker kocksolutions-contact, Queue kocksolutions-contact, Fehlerqueue kocksolutions-contact-failed, API kontakt-api.kocksolutions.de. Absender formular@kocksolutions.de, verifizierter Empfänger hannothom@gmail.com. Die Warteschlangen müssen dieselbe Jurisdiction haben.

Update: im Ordner contact-worker PowerShell öffnen und npx wrangler@latest deploy ausführen. Bestehende Queues und DNS nicht neu erstellen oder löschen. Anschließend auf der produktiven HTTPS-Website eine Testanfrage senden und Gmail einschließlich Reply-To prüfen. Die HTML-Vorschau vorschau.html verwendet fiktive Daten.

Nur öffentliche Website-Dateien ins Website-Repository übernehmen; contact-worker nicht öffentlich bereitstellen. Vorhandene Bilder und tools/catalog.json erhalten. Bei bereits installiertem Cloudflare-Website-Update ist nur das Worker-Deployment nötig.

HTTP 202 bestätigt die Annahme durch die Queue, nicht die E-Mail-Zustellung. Temporäre Fehler werden erneut versucht; die Fehlerqueue überwachen. Doppelte E-Mails sind bei Wiederholungen möglich. Datenschutzinformationen um Cloudflare Email Service/Queues und Aufbewahrung ergänzen. Lokaler file://-Versand ist deaktiviert.

Test: node test.mjs (Node.js 22+). Mock-Tests ersetzen keinen produktiven Zustelltest.
