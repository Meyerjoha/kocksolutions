Kocksolutions – Lichtshow: gemeinsames räumliches Rendering

Installation: Inhalt dieses ZIP mit der vorhandenen Website zusammenführen. Vorhandene website-images und tools nicht löschen.

Moving Heads: feste Basis, Pan-Drehkranz, Tilt-Bügel und koaxiale Lager. Lüftungsschlitze folgen der gekrümmten Oberfläche. Die Lichtachse und der Linsenursprung verwenden dieselbe Transformation.
Blinder: vier räumliche Modelle mit je vier modellierten Reflektoren, Rahmen, Bügel und Klemme. Flash und Ausglühkurve unverändert.
Renderer: WebGL mit Tiefenpuffer, alternativ pixelbasierter Software-Tiefenpuffer. Keine externen Abhängigkeiten für die Lichtshow.
Tests: JavaScript-Syntax; Chromium mit Software-Tiefenpuffer, Flash, Nachglühen, Moving-Head-Schalter, Größenwechsel und Schließen. Hardware-WebGL in dieser Umgebung nicht verfügbar, daher nicht visuell verifiziert.

Stage FX – 2026-12-01
Vier Spark-Fontänen und vier Flamejets als räumliche Gerätemodelle auf dem
Bühnenboden; derselbe Tiefenrenderer wie bei Moving Heads und Blindern.
SPARKS und FLAMEJETS unabhängig schaltbar. Spark-Partikel mit Gravitation,
Flamejets mit zeitversetzten Flammenstößen, Auslaufen beim Abschalten.
Beide Effekte sind beim Öffnen deaktiviert und rein virtuell.
Bei reduzierter Bewegung werden die Effekte durch ruhiges Leuchten ersetzt.
Lokaler Test: Chromium mit eingebetteten HTML/CSS/JS-Dateien, Software-Tiefenpuffer;
Desktop 1600x900 und Mobil 390x844, Schalter und Flash erfolgreich, keine JS-Fehler.
Direkter Dateiaufruf und Hardware-WebGL in dieser Umgebung nicht verifiziert.
Vorhandene Website-Bilder und tools-Verzeichnis beim Übernehmen erhalten.
