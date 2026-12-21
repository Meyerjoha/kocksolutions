/* BlackRack Web – gängige Geräte aus Verleih und Veranstaltungstechnik.
   Werte aus Hersteller- oder Händlerangaben (Quelle im Feld „Source“), Stand Dez. 2026, ohne Gewähr.
   Unbekannte Werte bleiben leer und erscheinen in der Planung als „?“.
   Anschlüsse sind nach Datenblatt übernommen, bei sehr großen Geräten teils zusammengefasst (siehe Source). */
(function (root) {
  'use strict';
  const C = root.BRCore || (typeof require !== 'undefined' ? require('./core.js') : null);

  const G = { XLR: 'XLR', XLR5: 'XLR5', RJ: 'RJ45', BNC: 'BNC', NL4: 'speakON NL4', NL8: 'speakON NL8' };
  let seq = 0;
  // p(Name, Stecker, Signal, Richtung, Seite)
  const p = (name, conn, sig, dir, side) => {
    const gender = conn === G.XLR || conn === G.XLR5 ? (dir === 'IN' ? 'Female' : dir === 'OUT' ? 'Male' : 'Unknown') : 'Genderless';
    return C.port('p' + (++seq).toString(36), name, conn, sig, dir, side, gender);
  };
  const many = (n, fmt, conn, sig, dir, side) => Array.from({ length: n }, (_, i) => p(fmt(i + 1), conn, sig, dir, side));
  const pad = (i) => String(i).padStart(2, '0');
  const prof = (o) => C.powerProfile(o);
  const dev = (o) => { seq = 0; return C.device(Object.assign({ Width: 482.6 }, o)); };

  function commonDevices() {
    return [
      // ---------- Stageboxen / I/O ----------
      dev({ Id: 'real-yamaha-rio3224-d2', Manufacturer: 'Yamaha', Model: 'Rio3224-D2', Category: 'Stagebox', Units: 5, Depth: 368, Weight: 13.5, Watts: 120, Heat: null,
        Source: 'Yamaha Datenblatt (usa.yamaha.com, R Series 2nd gen specs)',
        Ports: [...many(32, (i) => 'IN ' + pad(i), G.XLR, 'Analog Audio', 'IN', 'Front'), ...many(16, (i) => 'OUT ' + pad(i), G.XLR, 'Analog Audio', 'OUT', 'Front'),
          ...many(4, (i) => 'AES OUT ' + (i * 2 - 1) + '/' + i * 2, G.XLR, 'AES3', 'OUT', 'Front'),
          p('Dante Primary', G.RJ, 'Ethernet', 'I/O', 'Rear'), p('Dante Secondary', G.RJ, 'Ethernet', 'I/O', 'Rear'), p('Netz', 'IEC', 'Strom', 'IN', 'Rear')],
        Power: prof({ Mode: 'Single', MaxW: 120, Pf: null, ConnectorA: 'Schuko' }) }),
      dev({ Id: 'real-yamaha-rio1608-d2', Manufacturer: 'Yamaha', Model: 'Rio1608-D2', Category: 'Stagebox', Units: 3, Depth: 368, Weight: 9.6, Watts: 72, Heat: null,
        Source: 'Yamaha Datenblatt (usa.yamaha.com, R Series 2nd gen specs)',
        Ports: [...many(16, (i) => 'IN ' + pad(i), G.XLR, 'Analog Audio', 'IN', 'Front'), ...many(8, (i) => 'OUT ' + pad(i), G.XLR, 'Analog Audio', 'OUT', 'Front'),
          p('Dante Primary', G.RJ, 'Ethernet', 'I/O', 'Rear'), p('Dante Secondary', G.RJ, 'Ethernet', 'I/O', 'Rear'), p('Netz', 'IEC', 'Strom', 'IN', 'Rear')],
        Power: prof({ Mode: 'Single', MaxW: 72, Pf: null, ConnectorA: 'Schuko' }) }),
      dev({ Id: 'real-yamaha-tio1608-d2', Manufacturer: 'Yamaha', Model: 'Tio1608-D2', Category: 'Stagebox', Units: 2, Depth: 364, Weight: 5.7, Watts: null, Heat: null,
        Source: 'Thomann Produktseite Yamaha Tio 1608-D2',
        Ports: [...many(16, (i) => 'IN ' + pad(i), G.XLR, 'Analog Audio', 'IN', 'Front'), ...many(8, (i) => 'OUT ' + pad(i), G.XLR, 'Analog Audio', 'OUT', 'Front'),
          p('Dante Primary', G.RJ, 'Ethernet', 'I/O', 'Rear'), p('Dante Secondary', G.RJ, 'Ethernet', 'I/O', 'Rear')],
        Power: prof({ Mode: 'Single', ConnectorA: 'Schuko' }) }),
      dev({ Id: 'real-ah-dx168', Manufacturer: 'Allen & Heath', Model: 'DX168', Category: 'Stagebox', Units: 2, Depth: null, Weight: 4.8, Watts: 35, Heat: null,
        Source: 'Allen & Heath Datenblatt (max. 35 W), Rackhöhe 2 HE mit Rackwinkel laut Händler',
        Ports: [...many(16, (i) => 'IN ' + pad(i), G.XLR, 'Analog Audio', 'IN', 'Front'), ...many(8, (i) => 'OUT ' + pad(i), G.XLR, 'Analog Audio', 'OUT', 'Front'),
          p('DX A', G.RJ, 'DX', 'I/O', 'Front'), p('DX B', G.RJ, 'DX', 'I/O', 'Front')],
        Power: prof({ Mode: 'Single', MaxW: 35, Pf: null, ConnectorA: 'Schuko' }) }),
      dev({ Id: 'real-midas-dl16', Manufacturer: 'Midas', Model: 'DL16', Category: 'Stagebox', Units: 2, Depth: 210, Weight: 4.9, Watts: null, Heat: null,
        Source: 'Thomann Produktseite Midas DL16',
        Ports: [...many(16, (i) => 'IN ' + pad(i), G.XLR, 'Analog Audio', 'IN', 'Front'), ...many(8, (i) => 'OUT ' + pad(i), G.XLR, 'Analog Audio', 'OUT', 'Front'),
          p('AES50 A', G.RJ, 'AES50', 'I/O', 'Front'), p('AES50 B', G.RJ, 'AES50', 'I/O', 'Front'), p('ADAT OUT 1', 'Toslink', 'ADAT', 'OUT', 'Rear'), p('ADAT OUT 2', 'Toslink', 'ADAT', 'OUT', 'Rear')],
        Power: prof({ Mode: 'Single', ConnectorA: 'Schuko' }) }),
      // ---------- Mischpulte im Rack ----------
      dev({ Id: 'real-behringer-x32-rack', Manufacturer: 'Behringer', Model: 'X32 Rack', Category: 'Mischpult', Units: 3, Depth: 287, Weight: 6.5, Watts: null, Heat: null,
        Source: 'Thomann Produktseite Behringer X32 Rack',
        Ports: [...many(16, (i) => 'IN ' + pad(i), G.XLR, 'Analog Audio', 'IN', 'Rear'), ...many(8, (i) => 'OUT ' + pad(i), G.XLR, 'Analog Audio', 'OUT', 'Rear'),
          ...many(6, (i) => 'AUX IN ' + i, 'Klinke 6,3', 'Analog Audio', 'IN', 'Rear'), ...many(6, (i) => 'AUX OUT ' + i, 'Klinke 6,3', 'Analog Audio', 'OUT', 'Rear'),
          p('AES50 A', G.RJ, 'AES50', 'I/O', 'Rear'), p('AES50 B', G.RJ, 'AES50', 'I/O', 'Rear'), p('Ultranet', G.RJ, 'Ultranet', 'OUT', 'Rear'), p('Remote', G.RJ, 'Ethernet', 'I/O', 'Rear'),
          p('Talkback', G.XLR, 'Analog Audio', 'IN', 'Front'), p('USB', 'USB-B', 'USB', 'I/O', 'Front')],
        Power: prof({ Mode: 'Single', ConnectorA: 'Schuko' }) }),
      dev({ Id: 'real-behringer-wing-rack', Manufacturer: 'Behringer', Model: 'WING Rack', Category: 'Mischpult', Units: 4, Depth: 326, Weight: 9.4, Watts: null, Heat: null,
        Source: 'Thomann Produktseite Behringer WING Rack',
        Ports: [...many(24, (i) => 'IN ' + pad(i), G.XLR, 'Analog Audio', 'IN', 'Rear'), ...many(8, (i) => 'OUT ' + pad(i), G.XLR, 'Analog Audio', 'OUT', 'Rear'),
          p('AES50 A', G.RJ, 'AES50', 'I/O', 'Rear'), p('AES50 B', G.RJ, 'AES50', 'I/O', 'Rear'), p('AES50 C', G.RJ, 'AES50', 'I/O', 'Rear'),
          p('Ethernet 1', G.RJ, 'Ethernet', 'I/O', 'Rear'), p('Ethernet 2', G.RJ, 'Ethernet', 'I/O', 'Rear'), p('USB', 'USB-B', 'USB', 'I/O', 'Rear')],
        Power: prof({ Mode: 'Single', ConnectorA: 'Schuko' }) }),
      // ---------- Funk ----------
      dev({ Id: 'real-shure-ulxd4q', Manufacturer: 'Shure', Model: 'ULXD4Q', Category: 'Funk', Units: 1, Depth: null, Weight: 3.45, Watts: null, Heat: null,
        Source: 'shure.com ULXD4Q (1 HE, 7,6 lb)',
        Ports: [...many(4, (i) => 'OUT ' + i, G.XLR, 'Analog Audio', 'OUT', 'Rear'), p('Dante 1', G.RJ, 'Ethernet', 'I/O', 'Rear'), p('Dante 2', G.RJ, 'Ethernet', 'I/O', 'Rear'),
          p('Antenne A', G.BNC, 'HF', 'IN', 'Rear'), p('Antenne B', G.BNC, 'HF', 'IN', 'Rear'), p('Kaskade A', G.BNC, 'HF', 'OUT', 'Rear'), p('Kaskade B', G.BNC, 'HF', 'OUT', 'Rear')],
        Power: prof({ Mode: 'Single', ConnectorA: 'Schuko' }) }),
      dev({ Id: 'real-shure-ad4q', Manufacturer: 'Shure', Model: 'Axient Digital AD4Q', Category: 'Funk', Units: 1, Depth: null, Weight: 4.8, Watts: null, Heat: null,
        Source: 'Shure AD4Q Datenblatt (Rentex), 10,58 lb',
        Ports: [...many(4, (i) => 'XLR OUT ' + i, G.XLR, 'Analog Audio', 'OUT', 'Rear'), ...many(4, (i) => 'TRS OUT ' + i, 'Klinke 6,3', 'Analog Audio', 'OUT', 'Rear'),
          p('AES3 1/2', G.XLR, 'AES3', 'OUT', 'Rear'), p('AES3 3/4', G.XLR, 'AES3', 'OUT', 'Rear'), p('Dante 1', G.RJ, 'Ethernet', 'I/O', 'Rear'), p('Dante 2', G.RJ, 'Ethernet', 'I/O', 'Rear'),
          p('Antenne A', G.BNC, 'HF', 'IN', 'Rear'), p('Antenne B', G.BNC, 'HF', 'IN', 'Rear'), p('Kopfhörer', 'Klinke 6,3', 'Analog Audio', 'OUT', 'Front')],
        Power: prof({ Mode: 'Single', ConnectorA: 'Schuko' }) }),
      dev({ Id: 'real-shure-qlxd4', Manufacturer: 'Shure', Model: 'QLXD4', Category: 'Funk', Units: 1, Width: 197, Depth: 151, Weight: 0.7, Watts: null, Heat: null,
        Source: 'Thomann Produktseite Shure QLXD4 (halbe Rackbreite, externes Netzteil PS23)',
        Ports: [p('OUT XLR', G.XLR, 'Analog Audio', 'OUT', 'Rear'), p('OUT Klinke', 'Klinke 6,3', 'Analog Audio', 'OUT', 'Rear'), p('Ethernet', G.RJ, 'Ethernet', 'I/O', 'Rear'),
          p('Antenne A', G.BNC, 'HF', 'IN', 'Rear'), p('Antenne B', G.BNC, 'HF', 'IN', 'Rear')],
        Power: prof({ Mode: 'Single', ConnectorA: 'Schuko' }) }),
      dev({ Id: 'real-sennheiser-ewdx-em4-dante', Manufacturer: 'Sennheiser', Model: 'EW-DX EM 4 Dante', Category: 'Funk', Units: 1, Depth: 373, Weight: 4.6, Watts: null, Heat: null,
        Source: 'Thomann Produktseite Sennheiser EW-DX EM 4 Dante (483 × 44 × 373 mm)',
        Ports: [p('Dante 1', G.RJ, 'Ethernet', 'I/O', 'Rear'), p('Dante 2', G.RJ, 'Ethernet', 'I/O', 'Rear'), p('Antenne A', G.BNC, 'HF', 'IN', 'Rear'), p('Antenne B', G.BNC, 'HF', 'IN', 'Rear')],
        Power: prof({ Mode: 'Single', ConnectorA: 'Schuko' }) }),
      dev({ Id: 'real-sennheiser-em6000', Manufacturer: 'Sennheiser', Model: 'EM 6000', Category: 'Funk', Units: 1, Depth: 373, Weight: 5.2, Watts: 35, Heat: null,
        Source: 'Sennheiser Digital 6000 Doku (44 × 483 × 373 mm, max. 35 W)',
        Ports: [p('OUT 1 XLR', G.XLR, 'Analog Audio', 'OUT', 'Rear'), p('OUT 2 XLR', G.XLR, 'Analog Audio', 'OUT', 'Rear'), p('OUT 1 Klinke', 'Klinke 6,3', 'Analog Audio', 'OUT', 'Rear'), p('OUT 2 Klinke', 'Klinke 6,3', 'Analog Audio', 'OUT', 'Rear'),
          p('AES3', G.XLR, 'AES3', 'OUT', 'Rear'), p('Wordclock', G.BNC, 'Wordclock', 'OUT', 'Rear'), p('Antenne A', G.BNC, 'HF', 'IN', 'Rear'), p('Antenne B', G.BNC, 'HF', 'IN', 'Rear'),
          p('Kaskade A', G.BNC, 'HF', 'OUT', 'Rear'), p('Kaskade B', G.BNC, 'HF', 'OUT', 'Rear'), p('Ethernet', G.RJ, 'Ethernet', 'I/O', 'Rear'), p('Kopfhörer', 'Klinke 6,3', 'Analog Audio', 'OUT', 'Front')],
        Power: prof({ Mode: 'Single', MaxW: 35, Pf: null, ConnectorA: 'Schuko' }) }),
      // ---------- Verstärker ----------
      dev({ Id: 'real-db-d80', Manufacturer: 'd&b audiotechnik', Model: 'D80', Category: 'Verstärker', Units: 2, Depth: 530, Weight: 19, Watts: null, Heat: null,
        Source: 'd&b Produktseite und Architektenspezifikation D80',
        Ports: [...many(4, (i) => 'IN A' + i, G.XLR, 'Analog Audio', 'IN', 'Rear'), ...many(4, (i) => 'LINK A' + i, G.XLR, 'Analog Audio', 'OUT', 'Rear'),
          p('AES IN 1/2', G.XLR, 'AES3', 'IN', 'Rear'), p('AES IN 3/4', G.XLR, 'AES3', 'IN', 'Rear'), p('AES LINK', G.XLR, 'AES3', 'OUT', 'Rear'),
          ...['A', 'B', 'C', 'D'].map((c) => p('OUT ' + c, G.NL4, 'Lautsprecher', 'OUT', 'Rear')), p('OUT 4-Kanal', G.NL8, 'Lautsprecher', 'OUT', 'Rear'),
          p('Ethernet 1', G.RJ, 'Ethernet', 'I/O', 'Rear'), p('Ethernet 2', G.RJ, 'Ethernet', 'I/O', 'Rear'), p('Netz', 'powerCON HC', 'Strom', 'IN', 'Rear')],
        Power: prof({ Mode: 'Single', ConnectorA: 'CEE 16 A / powerCON HC' }) }),
      dev({ Id: 'real-db-d20', Manufacturer: 'd&b audiotechnik', Model: 'D20', Category: 'Verstärker', Units: 2, Depth: 460, Weight: 10.8, Watts: null, Heat: null,
        Source: 'd&b Architektenspezifikation D20',
        Ports: [...many(4, (i) => 'IN A' + i, G.XLR, 'Analog Audio', 'IN', 'Rear'), ...many(4, (i) => 'LINK A' + i, G.XLR, 'Analog Audio', 'OUT', 'Rear'),
          ...['A', 'B', 'C', 'D'].map((c) => p('OUT ' + c, G.NL4, 'Lautsprecher', 'OUT', 'Rear')), p('OUT 4-Kanal', G.NL8, 'Lautsprecher', 'OUT', 'Rear'),
          p('Ethernet 1', G.RJ, 'Ethernet', 'I/O', 'Rear'), p('Ethernet 2', G.RJ, 'Ethernet', 'I/O', 'Rear')],
        Power: prof({ Mode: 'Single', ConnectorA: 'Schuko' }) }),
      dev({ Id: 'real-lac-la12x', Manufacturer: 'L-Acoustics', Model: 'LA12X', Category: 'Verstärker', Units: 2, Depth: null, Weight: 14.5, Watts: null, Heat: null,
        Source: 'l-acoustics.com LA12X (Anschlüsse vereinfacht)',
        Ports: [...many(4, (i) => 'IN ' + i, G.XLR, 'Analog Audio', 'IN', 'Rear'), p('OUT 1-2', G.NL4, 'Lautsprecher', 'OUT', 'Rear'), p('OUT 3-4', G.NL4, 'Lautsprecher', 'OUT', 'Rear'),
          p('OUT CA-COM', 'CA-COM', 'Lautsprecher', 'OUT', 'Rear'), p('Netzwerk 1', G.RJ, 'Ethernet', 'I/O', 'Rear'), p('Netzwerk 2', G.RJ, 'Ethernet', 'I/O', 'Rear')],
        Power: prof({ Mode: 'Single', ConnectorA: 'CEE 32 A / powerCON HC' }) }),
      dev({ Id: 'real-lac-la4x', Manufacturer: 'L-Acoustics', Model: 'LA4X', Category: 'Verstärker', Units: 2, Depth: null, Weight: 11.3, Watts: null, Heat: null,
        Source: 'l-acoustics.com LA4X (Anschlüsse vereinfacht)',
        Ports: [...many(4, (i) => 'IN ' + i, G.XLR, 'Analog Audio', 'IN', 'Rear'), ...many(4, (i) => 'OUT ' + i, G.NL4, 'Lautsprecher', 'OUT', 'Rear'),
          p('Netzwerk 1', G.RJ, 'Ethernet', 'I/O', 'Rear'), p('Netzwerk 2', G.RJ, 'Ethernet', 'I/O', 'Rear')],
        Power: prof({ Mode: 'Single', ConnectorA: 'Schuko' }) }),
      dev({ Id: 'real-powersoft-x4', Manufacturer: 'Powersoft', Model: 'X4', Category: 'Verstärker', Units: 1, Depth: null, Weight: null, Watts: 3000, Heat: null,
        Source: 'powersoft.com X4 (Leerlauf < 100 W, max. < 3000 W; Anschlüsse vereinfacht)',
        Ports: [...many(4, (i) => 'IN ' + i, G.XLR, 'Analog Audio', 'IN', 'Rear'), ...many(4, (i) => 'OUT ' + i, G.NL4, 'Lautsprecher', 'OUT', 'Rear'), p('Ethernet', G.RJ, 'Ethernet', 'I/O', 'Rear')],
        Power: prof({ Mode: 'Single', TypicalW: null, MaxW: 3000, Pf: null, ConnectorA: 'powerCON HC' }) }),
      // ---------- Netzwerk ----------
      dev({ Id: 'real-luminex-gigacore-16xt', Manufacturer: 'Luminex', Model: 'GigaCore 16Xt', Category: 'Netzwerk', Units: 1, Depth: null, Weight: null, Watts: null, Heat: null,
        Source: 'Luminex Produktbeschreibung (12 × etherCON, 4 × SFP)',
        Ports: [...many(12, (i) => 'Port ' + i, G.RJ, 'Ethernet', 'I/O', 'Front'), ...many(4, (i) => 'SFP ' + (12 + i), 'SFP', 'Glasfaser', 'I/O', 'Front')],
        Power: prof({ Mode: 'Single', ConnectorA: 'powerCON TRUE1' }) }),
      dev({ Id: 'real-netgear-m4250-10g2f', Manufacturer: 'Netgear', Model: 'AV M4250-10G2F PoE+', Category: 'Netzwerk', Units: 1, Width: 440, Depth: 200, Weight: 2.85, Watts: null, Heat: null,
        Source: 'Thomann Produktseite Netgear AV M4250 12-Port 10G2F (PoE-Budget 125 W)',
        Ports: [...many(10, (i) => 'Port ' + i + (i <= 8 ? ' PoE+' : ''), G.RJ, 'Ethernet', 'I/O', 'Front'), p('SFP 11', 'SFP', 'Glasfaser', 'I/O', 'Front'), p('SFP 12', 'SFP', 'Glasfaser', 'I/O', 'Front')],
        Power: prof({ Mode: 'Single', ConnectorA: 'Schuko' }) }),
      // ---------- Licht ----------
      dev({ Id: 'real-ma-gma3-pu-m', Manufacturer: 'MA Lighting', Model: 'grandMA3 processing unit M', Category: 'Licht', Units: 2, Depth: 372, Weight: 5, Watts: null, Heat: null,
        Source: 'MA Lighting Handbuch, Technische Daten Processing Unit (482 × 372 × 87 mm, max. 200 VA)',
        Ports: [...many(8, (i) => 'DMX ' + i, G.XLR5, 'DMX', 'OUT', 'Rear'), p('Ethernet 1', G.RJ, 'Ethernet', 'I/O', 'Rear'), p('Ethernet 2', G.RJ, 'Ethernet', 'I/O', 'Rear'),
          ...many(3, (i) => 'USB ' + i, 'USB-A', 'USB', 'I/O', 'Front'), p('Netz', 'powerCON TRUE1', 'Strom', 'IN', 'Rear')],
        Power: prof({ Mode: 'Single', MaxW: 200, Pf: 1, ConnectorA: 'Schuko' }) }),
      dev({ Id: 'real-luminex-luminode-12', Manufacturer: 'Luminex', Model: 'LumiNode 12', Category: 'Licht', Units: 1, Depth: 150, Weight: 1.96, Watts: 13, Heat: 13,
        Source: 'luminex.be LumiNode 12 (482 × 150 × 44 mm, max. 13 W)',
        Ports: [...many(12, (i) => 'DMX ' + i, G.XLR5, 'DMX', 'I/O', 'Front'), p('Ethernet 1', G.RJ, 'Ethernet', 'I/O', 'Rear'), p('Ethernet 2', G.RJ, 'Ethernet', 'I/O', 'Rear'),
          p('Netz IN', 'powerCON TRUE1', 'Strom', 'IN', 'Rear'), p('Netz THRU', 'powerCON TRUE1', 'Strom', 'OUT', 'Rear')],
        Power: prof({ Mode: 'Single', MaxW: 13, Pf: null, ConnectorA: 'Schuko' }) }),
      // ---------- Video ----------
      dev({ Id: 'real-bmd-videohub-12g-40', Manufacturer: 'Blackmagic Design', Model: 'Smart Videohub 12G 40x40', Category: 'Video', Units: 2, Depth: 160, Weight: 4.5, Watts: null, Heat: null,
        Source: 'Full Compass Produktseite (2 HE, 6,3 in tief, 9,92 lb, zwei IEC-Eingänge)',
        Ports: [...many(40, (i) => 'SDI IN ' + pad(i), G.BNC, 'SDI', 'IN', 'Rear'), ...many(40, (i) => 'SDI OUT ' + pad(i), G.BNC, 'SDI', 'OUT', 'Rear'),
          p('Referenz IN', G.BNC, 'Referenz', 'IN', 'Rear'), p('Ethernet', G.RJ, 'Ethernet', 'I/O', 'Rear'), p('Netz A', 'IEC', 'Strom', 'IN', 'Rear'), p('Netz B', 'IEC', 'Strom', 'IN', 'Rear')],
        Power: prof({ Mode: 'Redundant', ShareA: 0.5, ConnectorA: 'Schuko', ConnectorB: 'Schuko' }) }),
      // ---------- Zubehör (allgemein) ----------
      dev({ Id: 'gen-pdu-8', Manufacturer: 'Allgemein', Model: 'Stromleiste 8 × Schuko', Category: 'Strom', Units: 1, Depth: 80, Weight: 1.5, Watts: 0, Heat: 0, Source: 'typischer Wert, bitte prüfen',
        Ports: [], Power: prof({ Mode: 'Passive', TypicalW: 0, MaxW: 0 }) }),
      dev({ Id: 'gen-drawer-2', Manufacturer: 'Allgemein', Model: 'Rack-Schublade 2 HE', Category: 'Zubehör', Units: 2, Depth: 400, Weight: 5, Watts: 0, Heat: 0, Source: 'typischer Wert, bitte prüfen',
        Ports: [], Power: prof({ Mode: 'Passive', TypicalW: 0, MaxW: 0 }) }),
      dev({ Id: 'gen-shelf-1', Manufacturer: 'Allgemein', Model: 'Fachboden 1 HE', Category: 'Zubehör', Units: 1, Depth: 350, Weight: 2, Watts: 0, Heat: 0, Source: 'typischer Wert, bitte prüfen',
        Ports: [], Power: prof({ Mode: 'Passive', TypicalW: 0, MaxW: 0 }) }),
      dev({ Id: 'gen-blank-1', Manufacturer: 'Allgemein', Model: 'Blindplatte 1 HE', Category: 'Zubehör', Units: 1, Depth: 5, Weight: 0.3, Watts: 0, Heat: 0, Source: 'typischer Wert',
        Ports: [], Power: prof({ Mode: 'Passive', TypicalW: 0, MaxW: 0 }) }),
      dev({ Id: 'gen-vent-1', Manufacturer: 'Allgemein', Model: 'Lüftungsblende 1 HE', Category: 'Zubehör', Units: 1, Depth: 5, Weight: 0.3, Watts: 0, Heat: 0, Source: 'typischer Wert',
        Ports: [], Power: prof({ Mode: 'Passive', TypicalW: 0, MaxW: 0 }) })
    ];
  }

  const api = { commonDevices };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else root.BRDevices = api;
})(typeof globalThis !== 'undefined' ? globalThis : this);
