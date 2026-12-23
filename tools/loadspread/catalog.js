/* Load Spread: eingebauter Katalog mit gängigen Verteilern und Verbrauchern der Veranstaltungstechnik.
   Gerätewerte aus Hersteller- bzw. Händlerangaben, Quelle steht an jedem Eintrag (abgerufen 23.12.2026).
   Status „Ungeprüft“: Strom steht so im Datenblatt. „Geschätzt“: aus Watt bei 230 V umgerechnet (cos φ = 1, sofern nicht angegeben).
   Verteiler sind typische Bauformen ohne Hersteller; Absicherung am eigenen Material prüfen. Keine elektrische Freigabe. */
(function (root) {
  'use strict';
  const DATE = '2026-12-23';
  const fromW = (w, pf = 1) => Math.round(w / 230 / pf * 100) / 100;
  // dev(Gruppe, Name, Strom je Phase in A, Quelle, Zusatzfelder)
  const dev = (group, name, amps, source, o = {}) => ({ group, name, amps, phases: 1, show: 75, idle: 20, sourceType: 'estimated', source, date: DATE, ...o });
  const sheet = { sourceType: 'unknown' }; // Strom direkt aus dem Datenblatt

  const devices = [
    // ---------- Licht: Moving Heads ----------
    dev('Licht · Moving Heads', 'Robe MegaPointe', fromW(670), 'Robe Leaflet: 670 W bei 230 V → 670 W / 230 V. https://www.robe.cz/res/downloads/catalogues/ROBE_MegaPointe_leaflet.pdf'),
    dev('Licht · Moving Heads', 'Robe LEDBeam 150', fromW(220), 'Datenblatt: max. 220 W → 220 W / 230 V. https://www.la-bs.com/Objets/LEDBEAM150_dt.pdf'),
    dev('Licht · Moving Heads', 'Robe Spiider', fromW(600), 'Datenblatt: max. 600 W → 600 W / 230 V. https://www.la-bs.com/Objets/SPIIDER_dt.pdf'),
    dev('Licht · Moving Heads', 'Robe T1 Profile', fromW(750, 0.98), 'Robe Bedienungsanleitung: max. 750 W, PF 0,98 → 750 W / (230 V × 0,98). https://www.robe.cz/res/downloads/user_manuals/User_manual_Robin_T1_Profile.pdf'),
    dev('Licht · Moving Heads', 'Robe BMFL Spot', fromW(2000), 'Robe Produktblatt: 2000 W bei 230 V → 2000 W / 230 V. https://cdn.aws.robe.cz/print/en_product_644.pdf'),
    dev('Licht · Moving Heads', 'Martin MAC Aura XB', fromW(400), 'Martin Datenblatt: max. 400 W (typisch 349 W, 1,7 A bei 230 V) → 400 W / 230 V. https://media.musson.com/mti/docs/m/a/mac-aura-xb.pdf'),
    dev('Licht · Moving Heads', 'Martin MAC Viper Profile', 5.2, 'Martin Datenblatt: typisch 1186 W, 5,2 A bei 230 V (±10 %), kein Maximalwert angegeben. https://www.fullcompass.com/common/files/17102-MACViperSpecificationSheet.pdf', sheet),
    dev('Licht · Moving Heads', 'Clay Paky Sharpy', fromW(350), 'Clay Paky Datenblatt: 350 VA bei 230 V → 350 VA / 230 V. https://goknight.com/content/documentation/Sharpy_Datasheet_08.2023.pdf'),
    dev('Licht · Moving Heads', 'Ayrton Diablo', fromW(550), 'Ayrton Datenblatt: max. 550 W → 550 W / 230 V. https://www.ampco-flashlight.com/wp-content/uploads/2019/03/Ayrton_Diablo.pdf'),
    dev('Licht · Moving Heads', 'Chauvet Rogue R2 Wash', 1.5, 'Chauvet Datenblatt: 324 W, 1,50 A bei 230 V. https://chauvetprofessional.com/wp-content/uploads/pdf/en/ROGUER2WASH.pdf', sheet),
    dev('Licht · Moving Heads', 'GLP impression X4 Bar 20', fromW(400), 'GLP Produktseite: typisch 400 W bei 230 V, kein Maximalwert → 400 W / 230 V. https://www.glp.de/en/products/moving-lights-led/impression-x4-bar-20'),
    // ---------- Licht: konventionell (Glühlampe, ohmsche Last) ----------
    dev('Licht · Konventionell', 'Profilscheinwerfer 750 W (z. B. ETC Source Four)', fromW(750), 'Lampenleistung 750 W, ohmsche Last → 750 W / 230 V.', { show: 75, idle: 0 }),
    dev('Licht · Konventionell', 'PAR 64 1000 W', fromW(1000), 'Lampenleistung 1000 W, ohmsche Last → 1000 W / 230 V.', { show: 75, idle: 0 }),
    dev('Licht · Konventionell', 'Stufenlinse 2 kW', fromW(2000), 'Lampenleistung 2000 W, ohmsche Last → 2000 W / 230 V.', { show: 75, idle: 0 }),
    // ---------- Licht: Effekte ----------
    dev('Licht · Effekte', 'Look Solutions Unique 2.1 (Hazer)', fromW(1500), 'Full Compass Produktseite: 1500 W bei 230 V → 1500 W / 230 V. https://www.fullcompass.com/prod/169920-look-solutions-un-0371-1500w-haze-machine-', { show: 100, idle: 30 }),
    dev('Licht · Effekte', 'MDG ATMe (Hazer)', fromW(715), 'MDG Produktseite: 715 W → 715 W / 230 V. https://www.mdgfog.com/en/atme', { show: 100, idle: 30 }),
    dev('Licht · Effekte', 'Antari F-80Z (Nebelmaschine)', fromW(700), 'Steinigke Produktseite: Gesamtanschlusswert 700 W → 700 W / 230 V. https://www.steinigke.de/en/mpn51702923-antari-f-80-z-fog-machine.html', { show: 100, idle: 30 }),
    // ---------- Licht: Steuerung und Netzwerk ----------
    dev('Licht · Steuerung', 'MA Lighting grandMA3 processing unit M', fromW(200), 'Aus BlackRack-Katalog: MA Handbuch, max. 200 W → 200 W / 230 V.', { show: 100, idle: 100 }),
    dev('Licht · Steuerung', 'Luminex LumiNode 12', fromW(13), 'Aus BlackRack-Katalog: luminex.be, max. 13 W → 13 W / 230 V.', { show: 100, idle: 100 }),
    dev('Licht · Steuerung', 'Luminex GigaCore 30i', fromW(50), 'Aus BlackRack-Katalog: Luminex Datenblatt, 50 W → 50 W / 230 V.', { show: 100, idle: 100 }),
    // ---------- Ton ----------
    dev('Ton · Endstufen', 'L-Acoustics LA12X', 8.1, 'L-Acoustics Bedienungsanleitung: 8,1 A bei 230 V, 1/8 Leistung an 4 Ω (Leerlauf 1 A, 1/3 Leistung 19 A). https://www.babbel-haeger.de/fileadmin/babbel-haeger/downloads/LA12X_UM_EN.pdf', { ...sheet, show: 100, idle: 12 }),
    dev('Ton · Endstufen', 'd&b audiotechnik D80', 12.5, 'd&b Handbuch: 12,5 A bei 230 V, 1/8 Nennleistung (CF 12 dB), max. 24 A. Tabelle schwer lesbar, bitte am Handbuch prüfen. https://www.manualslib.com/manual/1221699/DAndb-D80.html?page=68', { ...sheet, show: 100, idle: 10 }),
    dev('Ton · Endstufen', 'Powersoft X4', fromW(3000), 'Aus BlackRack-Katalog: powersoft.com, max. < 3000 W (Leerlauf < 100 W) → 3000 W / 230 V, Maximalwert.', { show: 100, idle: 3 }),
    dev('Ton · Aktivboxen', 'QSC K12.2', 1.1, 'QSC Datenblatt K.2-Serie: 1,1 A bei 240 V, 1/8 Leistung. https://www.qscaudio.com/resource-files/productresources/spk/k.2/q_spk_k2_specs.pdf', { ...sheet, show: 100, idle: 20 }),
    dev('Ton · Aktivboxen', 'Yamaha DXR12', fromW(110), 'Yamaha Datenblatt: 110 W bei 1/8 Leistung → 110 W / 230 V. https://www.fullcompass.com/common/files/40275-DXR12Datasheet.pdf', { show: 100, idle: 20 }),
    dev('Ton · Pulte und Stageboxen', 'Yamaha CL5', fromW(200), 'Yamaha Specs: 170 W intern, 200 W mit PW800W → 200 W / 230 V. https://usa.yamaha.com/products/proaudio/mixers/cl_series/specs.html', { show: 100, idle: 100 }),
    dev('Ton · Pulte und Stageboxen', 'Behringer X32', fromW(120), 'Behringer Handbuch: 120 W → 120 W / 230 V. https://www.manualslib.com/manual/722557/Behringer-X32.html?page=25', { show: 100, idle: 100 }),
    dev('Ton · Pulte und Stageboxen', 'Allen & Heath dLive CDM32 MixRack', fromW(175), 'Aus BlackRack-Katalog: Allen & Heath Datenblatt, max. 175 W → 175 W / 230 V.', { show: 100, idle: 100 }),
    dev('Ton · Pulte und Stageboxen', 'Yamaha Rio3224-D2', fromW(120), 'Aus BlackRack-Katalog: Yamaha Datenblatt, 120 W → 120 W / 230 V.', { show: 100, idle: 100 }),
    dev('Ton · Pulte und Stageboxen', 'Yamaha Rio1608-D2', fromW(72), 'Aus BlackRack-Katalog: Yamaha Datenblatt, 72 W → 72 W / 230 V.', { show: 100, idle: 100 }),
    dev('Ton · Funk', 'Sennheiser EM 6000', fromW(35), 'Aus BlackRack-Katalog: Sennheiser Digital 6000 Doku, max. 35 W → 35 W / 230 V.', { show: 100, idle: 100 }),
    dev('Ton · Funk', 'Shure PSM1000 P10T', 0.5, 'Aus BlackRack-Katalog: Full Compass, 0,5 A (Spannung nicht angegeben, vermutlich 120 V).', { show: 100, idle: 100 }),
    // ---------- Video ----------
    dev('Video', 'ROE Black Pearl BP2V2 (LED-Modul 50 × 50 cm)', fromW(190), 'ROE Spezifikation (Rentex): max. 190 W, Mittel 95 W je Modul → 190 W / 230 V. https://www.rentex.com/wp-content/uploads/2023/11/black-pearl-2-Specs-RENTEX.pdf', { show: 50, idle: 10 }),
    dev('Video', 'Epson EB-PU2220B (Laserprojektor)', 6.6, 'Epson Spezifikation: Nennstrom 6,6 A bei 200–240 V, 1301 W im Normalmodus. https://files.support.epson.com/docid/cpd6/cpd61935/source/specifications/reference/ebpu2113w_2220b/spex_electrical_ebpu2113w_2220b.html', { ...sheet, show: 100, idle: 100 }),
    dev('Video', 'Blackmagic ATEM 2 M/E Constellation HD', fromW(52), 'Aus BlackRack-Katalog: Blackmagic Tech Specs, 52 W → 52 W / 230 V.', { show: 100, idle: 100 }),
    dev('Video', 'Clear-Com HelixNet HMS-4X (Intercom)', fromW(250), 'Aus BlackRack-Katalog: Clear-Com Datenblatt, max. 250 W → 250 W / 230 V.', { show: 100, idle: 100 }),
    // ---------- Rigging ----------
    dev('Rigging', 'Kettenzug 500 kg D8+, 0,37 kW, 3~ 400 V', 1.2, 'Thomann Produktseite ChainMaster D8+ 500 kg: Motor 0,37 kW, 3~ 400 V, kein Strom angegeben. Geschätzt mit cos φ ≈ 0,75 und Wirkungsgrad ≈ 0,7 plus Reserve; Typenschild prüfen. https://www.thomannmusic.com/chainmaster_d8_ultra_dc_500kg_25m_h_h.htm', { phases: 3, show: 10, idle: 0 }),
    // ---------- Allgemein ----------
    dev('Allgemein', 'Wasserkocher / Kaffeemaschine 2 kW', fromW(2000), 'Typische Nennleistung 2000 W, ohmsche Last → 2000 W / 230 V. Typenschild prüfen.', { show: 50, idle: 0 }),
  ];

  // Verteiler: dist(Gruppe, Name, Grenze je Phase, [[Abgang, Phase (0–2 = L1–L3, 3 = 3~), Absicherung]])
  const dist = (group, name, limit, sockets) => ({ group, name, limit, sockets: sockets.map(([n, phase, l]) => ({ name: n, phase, limit: l })) });
  const schuko = (n, start = 0) => Array.from({ length: n }, (_, i) => ['Schuko ' + (start + i + 1), Math.floor(i * 3 / n) % 3, 16]);
  const cee = (n, a) => Array.from({ length: n }, (_, i) => ['CEE ' + a + ' A #' + (i + 1), 3, a]);

  const distributors = [
    dist('Schuko', 'Schuko-Hausanschluss 16 A (einphasig, L1)', 16, [['Schuko 1', 0, 16]]),
    dist('CEE 16 A', 'Unterverteiler CEE 16 A → 6× Schuko', 16, schuko(6)),
    dist('CEE 16 A', 'Unterverteiler CEE 16 A → 3× Schuko (je Phase eine)', 16, schuko(3)),
    dist('CEE 32 A', 'Unterverteiler CEE 32 A → 2× CEE 16 A + 6× Schuko', 32, [...cee(2, 16), ...schuko(6)]),
    dist('CEE 32 A', 'Unterverteiler CEE 32 A → 12× Schuko', 32, schuko(12)),
    dist('CEE 32 A', 'Socapex-Verteiler CEE 32 A → 6 Kreise à 16 A', 32, Array.from({ length: 6 }, (_, i) => ['Kreis ' + (i + 1), Math.floor(i / 2), 16])),
    dist('CEE 63 A', 'Stromverteiler CEE 63 A → 3× CEE 32 A + 3× CEE 16 A', 63, [...cee(3, 32), ...cee(3, 16)]),
    dist('CEE 63 A', 'Stromverteiler CEE 63 A → 1× CEE 32 A + 4× CEE 16 A + 6× Schuko', 63, [...cee(1, 32), ...cee(4, 16), ...schuko(6)]),
    dist('CEE 125 A', 'Hauptverteiler CEE 125 A → 2× CEE 63 A + 2× CEE 32 A + 2× CEE 16 A', 125, [...cee(2, 63), ...cee(2, 32), ...cee(2, 16)]),
    dist('Powerlock', 'Hauptverteiler Powerlock 400 A → 2× CEE 125 A + 2× CEE 63 A + 2× CEE 32 A', 400, [...cee(2, 125), ...cee(2, 63), ...cee(2, 32)]),
  ];

  root.LoadSpreadCatalog = { devices, distributors };
})(typeof self !== 'undefined' ? self : globalThis);
