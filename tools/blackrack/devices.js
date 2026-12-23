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
          p('DX A', G.RJ, 'DX', 'I/O', 'Rear'), p('DX B', G.RJ, 'DX', 'I/O', 'Rear')],
        Power: prof({ Mode: 'Single', MaxW: 35, Pf: null, ConnectorA: 'Schuko' }) }),
      dev({ Id: 'real-midas-dl16', Manufacturer: 'Midas', Model: 'DL16', Category: 'Stagebox', Units: 2, Depth: 210, Weight: 4.9, Watts: null, Heat: null,
        Source: 'Thomann Produktseite Midas DL16',
        Ports: [...many(16, (i) => 'IN ' + pad(i), G.XLR, 'Analog Audio', 'IN', 'Front'), ...many(8, (i) => 'OUT ' + pad(i), G.XLR, 'Analog Audio', 'OUT', 'Front'),
          p('AES50 A', G.RJ, 'AES50', 'I/O', 'Rear'), p('AES50 B', G.RJ, 'AES50', 'I/O', 'Rear'), p('ADAT OUT 1', 'Toslink', 'ADAT', 'OUT', 'Rear'), p('ADAT OUT 2', 'Toslink', 'ADAT', 'OUT', 'Rear')],
        Power: prof({ Mode: 'Single', ConnectorA: 'Schuko' }) }),
      // ---------- Mischpulte im Rack ----------
      dev({ Id: 'real-behringer-x32-rack', Manufacturer: 'Behringer', Model: 'X32 Rack', Category: 'Mischpult', Units: 3, Depth: 287, Weight: 6.5, Watts: null, Heat: null,
        Source: 'Thomann Produktseite Behringer X32 Rack',
        Ports: [...many(16, (i) => 'IN ' + pad(i), G.XLR, 'Analog Audio', 'IN', 'Rear'), ...many(8, (i) => 'OUT ' + pad(i), G.XLR, 'Analog Audio', 'OUT', 'Rear'),
          ...many(6, (i) => 'AUX IN ' + i, 'Klinke 6,3', 'Analog Audio', 'IN', 'Rear'), ...many(6, (i) => 'AUX OUT ' + i, 'Klinke 6,3', 'Analog Audio', 'OUT', 'Rear'),
          p('AES50 A', G.RJ, 'AES50', 'I/O', 'Rear'), p('AES50 B', G.RJ, 'AES50', 'I/O', 'Rear'), p('Ultranet', G.RJ, 'Ultranet', 'OUT', 'Rear'), p('Remote', G.RJ, 'Ethernet', 'I/O', 'Rear'),
          p('Talkback', G.XLR, 'Analog Audio', 'IN', 'Rear'), p('USB', 'USB-A', 'USB', 'I/O', 'Front'), p('Kopfhörer', 'Klinke 6,3', 'Analog Audio', 'OUT', 'Front')],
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
      // ---------- weitere gängige 19"-Geräte (Recherche 22.12.2026) ----------
      dev({ Id: 'real-ah-cdm32', Manufacturer: 'Allen & Heath', Model: 'dLive CDM32 MixRack', Category: 'Mischpult', Units: 5, Depth: 309, Weight: 10, Watts: 175, Heat: null,
        Source: 'Allen & Heath Datenblatt CDM32 (la-bs.com): 5 HE, 309 mm, 10 kg, max. 175 W',
        Ports: [...many(32, (i) => 'IN ' + pad(i), G.XLR, 'Analog Audio', 'IN', 'Front'), ...many(16, (i) => 'OUT ' + pad(i), G.XLR, 'Analog Audio', 'OUT', 'Front'),
          p('gigaACE', G.RJ, 'Ethernet', 'I/O', 'Rear'), p('DX 1', G.RJ, 'DX', 'I/O', 'Rear'), p('DX 2', G.RJ, 'DX', 'I/O', 'Rear'),
          p('Netzwerk 1', G.RJ, 'Ethernet', 'I/O', 'Rear'), p('Netzwerk 2', G.RJ, 'Ethernet', 'I/O', 'Rear'), p('Wordclock IN', G.BNC, 'Wordclock', 'IN', 'Rear'), p('Wordclock OUT', G.BNC, 'Wordclock', 'OUT', 'Rear'),
          p('Kopfhörer', 'Klinke 6,3', 'Analog Audio', 'OUT', 'Front'), p('Netz', 'IEC', 'Strom', 'IN', 'Rear')],
        Power: prof({ Mode: 'Single', MaxW: 175, Pf: null, ConnectorA: 'Schuko' }) }),
      dev({ Id: 'real-shure-p10t', Manufacturer: 'Shure', Model: 'PSM1000 P10T', Category: 'Funk', Group: 'Funk & In-Ear', Units: 1, Depth: 343, Weight: 4.7, Watts: null, Heat: null,
        Source: 'Full Compass Produktseite (1,7 × 19 × 13,5 in, 10,4 lb, 0,5 A)',
        Ports: [...['A L', 'A R', 'B L', 'B R'].map((c) => p('IN ' + c, G.XLR, 'Analog Audio', 'IN', 'Rear')), ...['A L', 'A R', 'B L', 'B R'].map((c) => p('LOOP ' + c, 'Klinke 6,3', 'Analog Audio', 'OUT', 'Rear')),
          p('Antenne A', G.BNC, 'HF', 'OUT', 'Rear'), p('Antenne B', G.BNC, 'HF', 'OUT', 'Rear'), p('Ethernet 1', G.RJ, 'Ethernet', 'I/O', 'Rear'), p('Ethernet 2', G.RJ, 'Ethernet', 'I/O', 'Rear'),
          p('Kopfhörer', 'Klinke 6,3', 'Analog Audio', 'OUT', 'Front'), p('Netz', 'IEC', 'Strom', 'IN', 'Rear')],
        Power: prof({ Mode: 'Single', ConnectorA: 'Schuko' }) }),
      dev({ Id: 'real-sennheiser-sr2050-iem', Manufacturer: 'Sennheiser', Model: 'SR 2050 IEM', Category: 'Funk', Group: 'Funk & In-Ear', Units: 1, Depth: 217, Weight: 2.7, Watts: null, Heat: null,
        Source: 'Sennheiser 2000 IEM Specifications 10/2023 (217 × 483 × 43 mm, 2,7 kg)',
        Ports: [...['1 L', '1 R', '2 L', '2 R'].map((c) => p('IN ' + c, G.XLR, 'Analog Audio', 'IN', 'Rear')), ...['1 L', '1 R', '2 L', '2 R'].map((c) => p('LOOP ' + c, 'Klinke 6,3', 'Analog Audio', 'OUT', 'Rear')),
          p('Antenne 1', G.BNC, 'HF', 'OUT', 'Rear'), p('Antenne 2', G.BNC, 'HF', 'OUT', 'Rear'), p('Kopfhörer', 'Klinke 6,3', 'Analog Audio', 'OUT', 'Front'), p('Netz', 'IEC', 'Strom', 'IN', 'Rear')],
        Power: prof({ Mode: 'Single', ConnectorA: 'Schuko' }) }),
      dev({ Id: 'real-shure-ua845uwb', Manufacturer: 'Shure', Model: 'UA845UWB Antennenverteiler', Category: 'Funk', Group: 'Funk & In-Ear', Units: 1, Depth: 295, Weight: 3.32, Watts: 14.1, Heat: 14.1,
        Source: 'Full Compass Produktseite (295 mm, 3,32 kg, 14,1 W typ.)',
        Ports: [p('Antenne A', G.BNC, 'HF', 'IN', 'Rear'), p('Antenne B', G.BNC, 'HF', 'IN', 'Rear'), ...many(4, (i) => 'OUT ' + i + ' A', G.BNC, 'HF', 'OUT', 'Rear'), ...many(4, (i) => 'OUT ' + i + ' B', G.BNC, 'HF', 'OUT', 'Rear'),
          p('Kaskade A', G.BNC, 'HF', 'OUT', 'Rear'), p('Kaskade B', G.BNC, 'HF', 'OUT', 'Rear'), p('Netz', 'IEC', 'Strom', 'IN', 'Rear')],
        Power: prof({ Mode: 'Single', TypicalW: 14.1, ConnectorA: 'Schuko' }) }),
      dev({ Id: 'real-db-d40', Manufacturer: 'd&b audiotechnik', Model: 'D40', Category: 'Verstärker', Units: 2, Depth: 465, Weight: 13.8, Watts: null, Heat: null,
        Source: 'd&b Architektenspezifikation D40 (2 HE, 465 mm, max. 13,8 kg)',
        Ports: [...many(4, (i) => 'IN A' + i, G.XLR, 'Analog Audio', 'IN', 'Rear'), ...many(4, (i) => 'LINK A' + i, G.XLR, 'Analog Audio', 'OUT', 'Rear'),
          p('AES IN 1/2', G.XLR, 'AES3', 'IN', 'Rear'), p('AES IN 3/4', G.XLR, 'AES3', 'IN', 'Rear'), p('AES LINK', G.XLR, 'AES3', 'OUT', 'Rear'),
          ...['A', 'B', 'C', 'D'].map((c) => p('OUT ' + c, G.NL4, 'Lautsprecher', 'OUT', 'Rear')), p('OUT 4-Kanal', G.NL8, 'Lautsprecher', 'OUT', 'Rear'),
          p('Ethernet 1', G.RJ, 'Ethernet', 'I/O', 'Rear'), p('Ethernet 2', G.RJ, 'Ethernet', 'I/O', 'Rear'), p('Netz', 'powerCON TRUE1', 'Strom', 'IN', 'Rear')],
        Power: prof({ Mode: 'Single', ConnectorA: 'Schuko' }) }),
      dev({ Id: 'real-labgruppen-plm20k44', Manufacturer: 'Lab.gruppen', Model: 'PLM 20K44 SP', Category: 'Verstärker', Units: 2, Depth: 424, Weight: 17, Watts: null, Heat: null,
        Source: 'Thomann Produktseite (483 × 88 × 424 mm, 17 kg)',
        Ports: [...many(4, (i) => 'IN ' + i, G.XLR, 'Analog Audio', 'IN', 'Rear'), ...many(4, (i) => 'AES IN ' + i, G.XLR, 'AES3', 'IN', 'Rear'),
          p('OUT 1/2', G.NL4, 'Lautsprecher', 'OUT', 'Rear'), p('OUT 3/4', G.NL4, 'Lautsprecher', 'OUT', 'Rear'), p('OUT 1-4', G.NL8, 'Lautsprecher', 'OUT', 'Rear'),
          p('Dante Primary', G.RJ, 'Ethernet', 'I/O', 'Rear'), p('Dante Secondary', G.RJ, 'Ethernet', 'I/O', 'Rear'), p('Netz', 'powerCON HC', 'Strom', 'IN', 'Rear')],
        Power: prof({ Mode: 'Single', ConnectorA: 'CEE 16 A / powerCON HC' }) }),
      dev({ Id: 'real-lac-la716', Manufacturer: 'L-Acoustics', Model: 'LA7.16', Category: 'Verstärker', Units: 2, Depth: null, Weight: 15.8, Watts: null, Heat: null,
        Source: 'l-acoustics.com Produktseite (2 HE, 15,8 kg, 32 A powerCON, SC32-Ausgang)',
        Ports: [p('AES/Analog IN', G.XLR, 'AES3', 'IN', 'Rear'), p('AVB 1', G.RJ, 'Ethernet', 'I/O', 'Rear'), p('AVB 2', G.RJ, 'Ethernet', 'I/O', 'Rear'),
          p('OUT 1-16', 'SC32', 'Lautsprecher', 'OUT', 'Rear'), p('Netz', 'powerCON HC', 'Strom', 'IN', 'Rear')],
        Power: prof({ Mode: 'Single', ConnectorA: 'CEE 32 A / powerCON 32 A' }) }),
      dev({ Id: 'real-dbx-driverack-pa2', Manufacturer: 'dbx', Model: 'DriveRack PA2', Category: 'Prozessor', Units: 1, Depth: 146, Weight: 2.4, Watts: 22, Heat: 22,
        Source: 'B&H Produktseite (146 mm, 2,4 kg, 22 W)',
        Ports: [p('IN L', G.XLR, 'Analog Audio', 'IN', 'Rear'), p('IN R', G.XLR, 'Analog Audio', 'IN', 'Rear'), p('RTA Mic', G.XLR, 'Analog Audio', 'IN', 'Front'),
          ...many(6, (i) => 'OUT ' + i, G.XLR, 'Analog Audio', 'OUT', 'Rear'), p('Ethernet', G.RJ, 'Ethernet', 'I/O', 'Rear'), p('Netz', 'IEC', 'Strom', 'IN', 'Rear')],
        Power: prof({ Mode: 'Single', MaxW: 22, ConnectorA: 'Schuko' }) }),
      dev({ Id: 'real-yamaha-swr2311p-10g', Manufacturer: 'Yamaha', Model: 'SWR2311P-10G', Category: 'Netzwerk', Units: 1, Width: 220, Depth: 294, Weight: 2.3, Watts: 280, Heat: null,
        Source: 'Yamaha Spezifikation (220 × 42,4 × 294 mm, 2,3 kg, max. 280 W inkl. PoE), halbe Breite',
        Ports: [...many(10, (i) => 'LAN ' + i, G.RJ, 'Ethernet', 'I/O', 'Front'), p('SFP 1', 'SFP', 'Glasfaser', 'I/O', 'Front'), p('SFP 2', 'SFP', 'Glasfaser', 'I/O', 'Front'), p('Netz', 'IEC', 'Strom', 'IN', 'Rear')],
        Power: prof({ Mode: 'Single', MaxW: 280, ConnectorA: 'Schuko' }) }),
      dev({ Id: 'real-luminex-gigacore-30i', Manufacturer: 'Luminex', Model: 'GigaCore 30i', Category: 'Netzwerk', Units: 1, Depth: 309, Weight: 4.7, Watts: 50, Heat: null,
        Source: 'Luminex Datenblatt GigaCore 30i (283 mm, mit Netzteil 309 mm, 3,92 kg + 0,78 kg je Netzteil, 50 W ohne PoE)',
        Ports: [...many(24, (i) => 'Port ' + i, G.RJ, 'Ethernet', 'I/O', 'Front'), ...many(6, (i) => 'SFP+ ' + i, 'SFP', 'Glasfaser', 'I/O', 'Front'), p('Netz A', 'IEC', 'Strom', 'IN', 'Rear'), p('Netz B', 'IEC', 'Strom', 'IN', 'Rear')],
        Power: prof({ Mode: 'Redundant', ShareA: 0.5, ConnectorA: 'Schuko', ConnectorB: 'Schuko' }) }),
      dev({ Id: 'real-swisson-xsp5r', Manufacturer: 'Swisson', Model: 'XSP-5R DMX-Splitter', Category: 'Licht', Group: 'Licht & DMX', Units: 1, Depth: 115, Weight: 1.76, Watts: null, Heat: null,
        Source: 'LTT-Versand Produktseite (115 mm, 1,76 kg, 1 IN + Thru + 5 OUT 5-pol.)',
        Ports: [p('DMX IN', G.XLR5, 'DMX', 'IN', 'Front'), p('DMX THRU', G.XLR5, 'DMX', 'OUT', 'Front'), ...many(5, (i) => 'DMX OUT ' + i, G.XLR5, 'DMX', 'OUT', 'Front'), p('Netz', 'IEC', 'Strom', 'IN', 'Rear')],
        Power: prof({ Mode: 'Single', ConnectorA: 'Schuko' }) }),
      dev({ Id: 'real-bmd-atem-2me-constellation-hd', Manufacturer: 'Blackmagic Design', Model: 'ATEM 2 M/E Constellation HD', Category: 'Video', Units: 1, Depth: null, Weight: null, Watts: 52, Heat: 52,
        Source: 'blackmagicdesign.com Tech Specs (1 HE, 20 SDI IN, 12 SDI OUT, 52 W)',
        Ports: [...many(20, (i) => 'SDI IN ' + pad(i), G.BNC, 'SDI', 'IN', 'Rear'), ...many(12, (i) => 'SDI OUT ' + pad(i), G.BNC, 'SDI', 'OUT', 'Rear'),
          p('Referenz IN', G.BNC, 'Referenz', 'IN', 'Rear'), p('Ethernet', G.RJ, 'Ethernet', 'I/O', 'Rear'), p('Netz', 'IEC', 'Strom', 'IN', 'Rear')],
        Power: prof({ Mode: 'Single', MaxW: 52, ConnectorA: 'Schuko' }) }),
      dev({ Id: 'real-clearcom-hms4x', Manufacturer: 'Clear-Com', Model: 'HelixNet HMS-4X', Category: 'Intercom', Units: 1, Depth: 320, Weight: 2.65, Watts: 250, Heat: null,
        Source: 'Clear-Com Datenblatt HelixNet Main Station (320 mm, 2,65 kg, max. 250 W); Ethernet nur mit Optionsmodul',
        Ports: [p('Headset', 'XLR4', 'Analog Audio', 'I/O', 'Front'), p('Powerline 1', G.XLR, 'Intercom', 'I/O', 'Rear'), p('Powerline 2', G.XLR, 'Intercom', 'I/O', 'Rear'),
          p('Program IN', G.XLR, 'Analog Audio', 'IN', 'Rear'), p('SA OUT', G.XLR, 'Analog Audio', 'OUT', 'Rear'), p('Hot Mic', 'Klinke 6,3', 'Analog Audio', 'OUT', 'Rear'), p('Netz', 'IEC', 'Strom', 'IN', 'Rear')],
        Power: prof({ Mode: 'Single', MaxW: 250, ConnectorA: 'Schuko' }) }),
      dev({ Id: 'real-apc-smt1500rmi2u', Manufacturer: 'APC', Model: 'Smart-UPS SMT1500RMI2U', Category: 'Strom', Group: 'Strom & USV', Units: 2, Depth: 457, Weight: 28.64, Watts: null, Heat: null,
        Source: 'APC Datenblatt SMT1500RMI2U (2 HE, 457 mm, 28,64 kg, 1000 W / 1500 VA, 4 × C13)',
        Ports: [p('Eingang', 'IEC', 'Strom', 'IN', 'Rear'), ...many(4, (i) => 'C13 ' + i, 'IEC', 'Strom', 'OUT', 'Rear'), p('USB', 'USB-B', 'USB', 'I/O', 'Rear')],
        Power: prof({ Mode: 'Single', ConnectorA: 'Schuko' }) }),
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


  /* ---------- Adam Hall 19" Parts ----------
     Sortiment laut Adam-Hall-Shop (19" Rack Accessories, Stand Dez. 2026) und Händlerpreisliste 2026.
     Nur Teile, die ganze Höheneinheiten belegen; Schienen, Schrauben, Käfigmuttern, Einlagen, ½-HE-Blenden und 9,5"-Teile fehlen bewusst.
     Tiefe und Gewicht: wo Adam Hall sie nennt, übernommen; sonst Schätzwert (im Feld „Source“ markiert). */
  function adamHallParts() {
    const SHOP = 'adamhall.com, 19" Rack Accessories';
    const passive = () => prof({ Mode: 'Passive', TypicalW: 0, MaxW: 0 });
    const part = (art, model, group, units, depth, weight, known, extra = {}) => dev(Object.assign({
      Id: 'ah-' + art.toLowerCase(), Manufacturer: 'Adam Hall', Model: model + ' (' + art + ')', Category: 'Zubehör', Group: group,
      Units: units, Depth: depth, Weight: weight, Watts: 0, Heat: 0,
      Source: SHOP + ', Art. ' + art + (known ? ' · ' + known : ' · Tiefe/Gewicht geschätzt, bitte prüfen'),
      Ports: [], Power: passive()
    }, extra));
    const L = [];
    // Schubladen
    const steel = { 1: 4.5, 2: 6.5, 3: 8.1, 4: 9.5, 6: 12.5 }, alu = { 1: 2.4, 2: 3.0, 3: 3.6, 4: 4.2 };
    for (const u of [2, 3, 4, 6]) {
      const k = u === 3 ? 'Adam Hall: 392 mm, 8,1 kg' : null;
      L.push(part('8740' + u, 'Rack Drawer 0' + u, 'Schubladen', u, 392, steel[u], k));
      L.push(part('8740' + u + 'CL', 'Rack Drawer 0' + u + ' C-Lock', 'Schubladen', u, 392, steel[u], null));
    }
    for (const u of [2, 3, 4]) {
      L.push(part('8740' + u + 'A', 'Rack Drawer 0' + u + ' Alu', 'Schubladen', u, 392, alu[u], u === 2 ? 'Adam Hall: 392 mm, 3 kg' : null));
      L.push(part('8740' + u + 'ACL', 'Rack Drawer 0' + u + ' Alu C-Lock', 'Schubladen', u, 392, alu[u], null));
    }
    for (const u of [1, 2, 3]) L.push(part('8740' + u + 'E', 'Rack Drawer 0' + u + ' Eco', 'Schubladen', u, 392, steel[u] - (u === 3 ? 0.8 : 0.6), u === 3 ? 'Adam Hall: 392 mm, 7,3 kg' : null));
    L.push(part('87402S', 'Rack Drawer 02 Short', 'Schubladen', 2, 200, 4, 'Tiefe laut Adam Hall 200 mm, Gewicht geschätzt'));
    for (const u of [1, 2, 3, 4]) {
      L.push(part('874E0' + u, 'Rack Drawer 0' + u + ' Ergo', 'Schubladen', u, 388, u === 2 ? 6.7 : steel[u] + 0.2, u === 2 ? 'Adam Hall: 387,8 mm, 6,7 kg' : null));
      L.push(part('874E0' + u + 'A', 'Rack Drawer 0' + u + ' Alu Ergo', 'Schubladen', u, 388, alu[u] + 0.2, null));
    }
    L.push(part('874E02D', 'Rack Drawer 02 Double Ergo', 'Schubladen', 2, 388, 7.5, null));
    L.push(part('874E03D', 'Rack Drawer 03 Double Ergo', 'Schubladen', 3, 388, 9, null));
    L.push(part('87412', 'Rack Box 02 Keyboard', 'Schubladen', 2, 392, 6, null));
    // Fachböden
    for (const u of [1, 2, 3, 4]) L.push(part('8755' + u, 'Rack Tray 0' + u, 'Fachböden', u, 375, 1.5 + u * 0.6, 'Tiefe laut Adam Hall 375 mm, Gewicht geschätzt'));
    L.push(part('8754', 'Rack Tray 01 Short', 'Fachböden', 1, 250, 1.3, null));
    L.push(part('8755', 'Rack Tray 02 Short', 'Fachböden', 2, 250, 1.8, null));
    L.push(part('87556', 'Rack Tray 01 Pullout', 'Fachböden', 1, 400, 3.5, null));
    L.push(part('87555', 'Rack Tray 02 Pullout', 'Fachböden', 2, 400, 4.5, null));
    L.push(part('8756', 'Rack Tray 02 Topmount', 'Fachböden', 2, 300, 2, null));
    for (const u of [2, 3, 4]) L.push(part('875' + (u + 5), 'Rack Tray 0' + u + ' Clamp', 'Fachböden', u, 300, 1.8 + u * 0.4, null));
    L.push(part('87530', 'Kopfhörerhalter 2 HE', 'Fachböden', 2, 120, 0.8, null));
    L.push(part('AHRACKBAG02', 'Orgaflex Rack Bag 02', 'Fachböden', 2, 300, 0.8, null));
    L.push(part('AHRACKBAG03', 'Orgaflex Rack Bag 03', 'Fachböden', 3, 300, 1, null));
    // Blenden flach
    for (const u of [1, 2, 3, 4]) {
      L.push(part('872' + u, 'Rack Pan 0' + u + ' Alu Blindplatte', 'Blindplatten', u, 2, 0.15 * u, null));
      L.push(part('872' + u + 'STL', 'Rack Pan 0' + u + ' Stahl Blindplatte', 'Blindplatten', u, 2, 0.4 * u, null));
    }
    L.push(part('7839', 'Rack Access D Blind Panel (Kunststoff)', 'Blindplatten', 1, 10, 0.1, null));
    // U-Blenden
    for (const u of [1, 2, 3, 4]) {
      L.push(part('8722' + u, 'Rack U Pan 0' + u + ' Alu U-Blende', 'Blindplatten', u, 40, 0.25 * u, null));
      L.push(part('8722' + u + 'STL', 'Rack U Pan 0' + u + ' Stahl U-Blende', 'Blindplatten', u, 40, 0.55 * u, null));
    }
    L.push(part('87221HALF', 'Rack U Pan 01 Half (halbe Breite)', 'Blindplatten', 1, 40, 0.3, null, { Width: 241 }));
    L.push(part('872212', 'Rack U Pan 01 Uni', 'Blindplatten', 1, 40, 0.5, null));
    // Lüftung
    L.push(part('8721V', 'Rack Pan 01 Vertical Lüftungsblende', 'Lüftung & Lüfter', 1, 2, 0.35, null));
    L.push(part('87221V', 'Rack U Pan 01 Vertical Lüftung', 'Lüftung & Lüfter', 1, 40, 0.5, null));
    for (const u of [1, 2, 3, 4]) L.push(part('8722' + u + 'VH', 'Rack U Pan 0' + u + ' Horizontal Lüftung', 'Lüftung & Lüfter', u, 40, 0.5 * u, null));
    for (const u of [1, 2, 3]) L.push(part('8722' + u + 'VR', 'Rack U Pan 0' + u + ' Round Lüftung', 'Lüftung & Lüfter', u, 40, 0.5 * u, null));
    for (const u of [1, 2, 3]) L.push(part('8744' + (u + 4), 'Rack Pan 0' + u + ' Round Large Lüftung', 'Lüftung & Lüfter', u, 2, 0.35 * u, null));
    L.push(part('87445VR', 'Rack Pan 01 Safety Panel Lochblech', 'Lüftung & Lüfter', 1, 2, 0.35, null));
    L.push(part('87446VR', 'Rack Pan 02 Lochblech fein', 'Lüftung & Lüfter', 2, 2, 0.7, null));
    L.push(part('87447VR', 'Rack Pan 03 Lochblech fein', 'Lüftung & Lüfter', 3, 2, 1, null));
    L.push(part('8764', 'Rack Pan 1 Fan (für 1 Lüfter)', 'Lüftung & Lüfter', 3, 45, 0.9, null));
    L.push(part('8763', 'Rack Pan 03 Fan2 (2 Lüfter)', 'Lüftung & Lüfter', 3, 45, 1.6, null, { Category: 'Strom', Watts: null, Heat: null, Power: prof({ Mode: 'Single', ConnectorA: 'Schuko' }) }));
    L.push(part('8765', 'Rack Pan 03 Fan3 (3 Lüfter)', 'Lüftung & Lüfter', 3, 45, 2, null, { Category: 'Strom', Watts: null, Heat: null, Power: prof({ Mode: 'Single', ConnectorA: 'Schuko' }) }));
    // Sonderblenden
    L.push(part('87441', 'Rack Pan 01 Plexi', 'Sonderblenden', 1, 3, 0.2, null));
    L.push(part('87442', 'Rack Pan 02 Plexi', 'Sonderblenden', 2, 3, 0.4, null));
    L.push(part('87221BRUSH', 'Rack Pan 01 Brush Kabeldurchführung', 'Sonderblenden', 1, 20, 0.4, null));
    L.push(part('87222BRUSH', 'Rack Pan 02 Brush Kabeldurchführung', 'Sonderblenden', 2, 20, 0.7, null));
    L.push(part('872213', 'Rack U Pan 01 D12 (12 D-Löcher)', 'Sonderblenden', 1, 40, 0.5, null));
    L.push(part('872215', 'Rack U Pan 01 D12 Tie Bar', 'Sonderblenden', 1, 60, 0.6, null));
    L.push(part('872225', 'Rack U Pan 01 D16 Tie Bar', 'Sonderblenden', 1, 60, 0.6, null));
    L.push(part('872214', 'Rack U Pan 02 D24 (24 D-Löcher)', 'Sonderblenden', 2, 40, 0.9, null));
    L.push(part('872230', 'Rack Pan 01 D8 Angled (8 D-Löcher)', 'Sonderblenden', 1, 60, 0.6, null));
    L.push(part('87475', 'Rack Access Pan C-Breaker (Sicherungsautomaten)', 'Sonderblenden', 3, 20, 0.9, null));
    L.push(part('87475A', 'Rückwand-Schutzbox für 87475', 'Sonderblenden', 3, 80, 1, null));
    L.push(part('87408COVER', 'Front Panel für Rack Box 87408', 'Sonderblenden', 2, 2, 0.5, null));
    // Rackboxen
    for (const [art, u] of [['87407', 1], ['87408', 2], ['87409', 3]]) {
      L.push(part(art, 'Rack Box 0' + u, 'Rackboxen', u, 300, 1.5 + u, null));
      L.push(part(art + 'V', 'Rack Box 0' + u + ' Vent', 'Rackboxen', u, 300, 1.5 + u, null));
    }
    L.push(part('87410V', 'Rack Box 04 Vent', 'Rackboxen', 4, 300, 5.5, null));
    L.push(part('87302', 'Rack Box 02 Snap Lock', 'Rackboxen', 2, 300, 3.5, null));
    L.push(part('87303', 'Rack Box 03 Snap Lock', 'Rackboxen', 3, 300, 4.5, null));
    // Rackleuchten
    const light = (art, model, w) => part(art, model, 'Rackleuchten', 1, 40, 0.8, null, { Category: 'Licht', Watts: w, Heat: w, Power: prof({ Mode: 'Single', MaxW: w, ConnectorA: 'Schuko' }) });
    L.push(light('87451PRO', 'Rack Light 01 LED', null), light('87451PROC', 'Rack Light 01 MC LED', null), light('87451SMART', 'Rack Light 01 Smart LED', null), light('87451SMARTC', 'Rack Light 01 Smart MC LED', null));
    L.push(light('874571WHI', 'Rack Light 01 LED Satin weiß', null), light('874571BLU', 'Rack Light 01 LED blau', null), light('874571CHM', 'Rack Light 01 LED Farbwechsel', null));
    L.push(light('87463', 'Rack Light 01 GN Schwanenhals weiß/blau', null), light('87463ULTRA', 'Rack Light 01 GN Schwanenhals', null), light('87463ULTRAC', 'Rack Light 01 GN MC Schwanenhals', null));
    // Stromverteilung
    const pdu = (art, model, u, n, extra = {}) => part(art, model, 'Stromverteiler', u, 60 + 20 * (u - 1), 0.9 + 0.12 * n, null,
      Object.assign({ Category: 'Strom', Ports: [], Power: prof({ Mode: 'Passive', TypicalW: 0, MaxW: 0, ConnectorA: 'Schuko' }) }, extra));
    L.push(pdu('87471', 'Rack PDU 8S (8 × Schuko, Schalter)', 1, 8), pdu('87471O', 'Rack PDU 8 (8 × Schuko, ohne Schalter)', 1, 8),
      pdu('87471T', 'Rack PDU 8S T (IP65-Zuleitung)', 1, 8), pdu('87471USB', 'Rack PDU 8S USB (8 × Schuko, 2 × USB)', 1, 8),
      pdu('87471X7', 'Rack PDU 7S (7 × Schuko, Schutzkappe)', 1, 7), pdu('87478', 'Rack PDU 8S FRA (8 × franz. Steckdose)', 1, 8),
      pdu('874716', 'Rack PDU 16SS (16 × Schuko, 2 Schalter)', 1, 16), pdu('87471IEC', 'Rack PDU 10S C13 (10 × Kaltgeräte)', 1, 10),
      pdu('87472', 'Rack PDU 9SS (9 × Schuko, 2 Schalter)', 2, 9), pdu('87473', 'Rack PDU 6 CEE (3 Stromkreise)', 1, 6),
      pdu('87480', 'Rack PDU 9 CEE FI (32 A CEE, 3 Phasen, FI)', 2, 9, { Power: prof({ Mode: 'Passive', TypicalW: 0, MaxW: 0, ConnectorA: 'CEE 32 A' }) }));
    L.push(part('AHPCS10', 'PCS 10 Power Conditioner', 'Stromverteiler', 1, 200, 3, null, { Category: 'Strom', Watts: null, Heat: null, Power: prof({ Mode: 'Passive', ConnectorA: 'Schuko' }) }),
      part('AHPCL10', 'PCL 10 Power Conditioner mit Rackleuchten', 'Stromverteiler', 1, 200, 3.2, null, { Category: 'Strom', Watts: null, Heat: null, Power: prof({ Mode: 'Passive', ConnectorA: 'Schuko' }) }),
      part('AHPCL10PRO', 'PCL 10 PRO Power Conditioner (V/A-Anzeige)', 'Stromverteiler', 1, 200, 3.4, null, { Category: 'Strom', Watts: null, Heat: null, Power: prof({ Mode: 'Passive', ConnectorA: 'Schuko' }) }));
    return L;
  }
  const api = { commonDevices, adamHallParts };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else root.BRDevices = api;
})(typeof globalThis !== 'undefined' ? globalThis : this);
