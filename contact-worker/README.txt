Kocksolutions Kontakt – Cloudflare Worker + Queue

WICHTIG: Noch nicht bereitgestellt. Zuerst Backend einrichten und testen, erst danach index.html veröffentlichen. Die restliche Website bleibt identisch. Der Worker-Ordner ist für die Cloudflare-Bereitstellung, nicht für den öffentlichen Website-Ordner.

1. Cloudflare Dashboard > Email Service > Email Sending: kocksolutions.de zum Versand hinzufügen, DNS-Einträge prüfen. Vorhandene MX-Einträge für den normalen Mailempfang nicht löschen. info@kocksolutions.de als Destination Address bestätigen. Absender: formular@kocksolutions.de. Kein öffentliches SMTP-Passwort/API-Token nötig.
2. Cloudflare Queues: kock-contact und kock-contact-failed erstellen. Kostenloser Tarif hat begrenzte Nutzung und 24 Stunden Aufbewahrung; Fehlerwarteschlange überwachen. Die Worker-Konfiguration verwendet zwei Rate-Limit-Namespaces; bei Kollision mit vorhandenen IDs ändern.
3. Worker aus worker.mjs mit den Bindings in wrangler.jsonc bereitstellen (Wrangler >=4.36, aktuelle Version mit Email Sending Unterstützung). Die Datei enthält die deklarative Konfiguration für das Deployment. Die Custom Domain kontakt-api.kocksolutions.de muss frei sein. Keine bestehende DNS-Subdomain überschreiben.
4. Test auf der produktiven HTTPS-Website: Anfrage absenden, Status 202 prüfen, Mail-Eingang und Reply-To prüfen. Erst danach dauerhaft die neue index.html einsetzen. Bei fehlender Domainfreigabe bzw. nicht erreichbarem Backend bleibt die E-Mail-Alternative verfügbar.

Verhalten: HTTP 202 erst nach Queue-Bestätigung, nicht nach E-Mail-Zustellung. Consumer sendet E-Mail und versucht temporäre Fehler erneut; nicht erfolgreiche Nachrichten landen in der Fehlerwarteschlange. Queues sind at-least-once; Wiederholungen können doppelte E-Mails erzeugen, die Anfrage-ID hilft beim Erkennen. Kein garantiertes Zustellzeitfenster. IP-Limit und Honeypot sind Basisschutz, kein vollständiger Bot-Schutz. Bei Missbrauch Turnstile ergänzen. Datenschutzinformationen um Cloudflare Email Service/Queues und Aufbewahrung ergänzen. Lokal file:// ist Versand deaktiviert.

Dokumentation:
https://developers.cloudflare.com/email-service/get-started/send-emails/
https://developers.cloudflare.com/queues/get-started/
https://developers.cloudflare.com/workers/runtime-apis/bindings/rate-limit/
