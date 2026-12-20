/* BlackRack Web – Beispielgeräte und Beispielprojekt.
   Alle Werte sind erfundene Spielwerte für die Demo, keine Herstellerdaten. */
(function (root) {
  'use strict';
  const C = root.BRCore || (typeof require !== 'undefined' ? require('./core.js') : null);

  const P = (id, name, conn, signal, dir, side, gender) => C.port(id, name, conn, signal, dir, side, gender || 'Unknown');
  const prof = (o) => C.powerProfile(o);

  function sampleDevices() {
    return [
      C.device({ Id: 'demo-mixer', Manufacturer: 'Kock Audio', Model: 'Mixer-Core 48', Category: 'Audio', Units: 3, Depth: 420, Weight: 11.5, Watts: 180, Heat: 180, Source: 'Demo',
        Ports: [P('in-a', 'IN A', 'XLR', 'Analog Audio', 'IN', 'Rear', 'Female'), P('in-b', 'IN B', 'XLR', 'Analog Audio', 'IN', 'Rear', 'Female'),
          P('out-l', 'OUT L', 'XLR', 'Analog Audio', 'OUT', 'Rear', 'Male'), P('out-r', 'OUT R', 'XLR', 'Analog Audio', 'OUT', 'Rear', 'Male'),
          P('dante-p', 'Dante Pri', 'RJ45', 'Ethernet', 'I/O', 'Rear', 'Genderless'), P('dante-s', 'Dante Sec', 'RJ45', 'Ethernet', 'I/O', 'Rear', 'Genderless')],
        Power: prof({ Mode: 'Redundant', TypicalW: 120, MaxW: 180, Pf: 0.95, ShareA: 0.5, ConnectorA: 'Schuko', ConnectorB: 'Schuko' }) }),
      C.device({ Id: 'demo-stagebox', Manufacturer: 'Kock Audio', Model: 'Stagebox 16/8', Category: 'Audio', Units: 2, Depth: 280, Weight: 6.2, Watts: 60, Heat: 60, Source: 'Demo',
        Ports: [P('mic1', 'Mic 1', 'XLR', 'Analog Audio', 'IN', 'Front', 'Female'), P('mic2', 'Mic 2', 'XLR', 'Analog Audio', 'IN', 'Front', 'Female'),
          P('ret1', 'Return 1', 'XLR', 'Analog Audio', 'OUT', 'Front', 'Male'), P('dante', 'Dante', 'RJ45', 'Ethernet', 'I/O', 'Rear', 'Genderless')],
        Power: prof({ Mode: 'Single', TypicalW: 40, MaxW: 60, Pf: 0.9, ConnectorA: 'Schuko' }) }),
      C.device({ Id: 'demo-switch', Manufacturer: 'Kock Net', Model: 'Show-Switch 8', Category: 'Netzwerk', Units: 1, Depth: 250, Weight: 3.1, Watts: 45, Heat: 45, Source: 'Demo',
        Ports: [1, 2, 3, 4].map((i) => P('p' + i, 'Port ' + i, 'RJ45', 'Ethernet', 'I/O', 'Front', 'Genderless')),
        Power: prof({ Mode: 'Redundant', TypicalW: 30, MaxW: 45, Pf: 0.9, ShareA: 0.5, ConnectorA: 'Schuko', ConnectorB: 'Schuko' }) }),
      C.device({ Id: 'demo-amp', Manufacturer: 'Kock Power', Model: 'Endstufe 4x1300', Category: 'Audio', Units: 2, Depth: 400, Weight: 9.8, Watts: 900, Heat: 520, Source: 'Demo',
        Ports: [P('ina', 'IN A', 'XLR', 'Analog Audio', 'IN', 'Rear', 'Female'), P('inb', 'IN B', 'XLR', 'Analog Audio', 'IN', 'Rear', 'Female'),
          P('outa', 'OUT A', 'Speakon', 'Lautsprecher', 'OUT', 'Rear', 'Genderless'), P('outb', 'OUT B', 'Speakon', 'Lautsprecher', 'OUT', 'Rear', 'Genderless')],
        Power: prof({ Mode: 'Single', TypicalW: 450, MaxW: 1400, Pf: 0.95, ConnectorA: 'Schuko', InrushA: 30 }) }),
      C.device({ Id: 'demo-patch', Manufacturer: 'Kock Rack', Model: 'XLR-Patchfeld 4', Category: 'Passiv', Units: 1, Depth: 60, Weight: 0.9, Watts: 0, Heat: 0, Source: 'Demo',
        Ports: [1, 2].flatMap((i) => [P('f' + i, 'Front ' + i, 'XLR', 'Analog Audio', 'I/O', 'Front', 'Female'), P('r' + i, 'Rear ' + i, 'XLR', 'Analog Audio', 'I/O', 'Rear', 'Male')]),
        Links: [{ A: 'f1', B: 'r1', Active: false }, { A: 'f2', B: 'r2', Active: false }],
        Power: prof({ Mode: 'Passive', TypicalW: 0, MaxW: 0 }) }),
      C.device({ Id: 'demo-dmx', Manufacturer: 'Kock Light', Model: 'DMX-Node 2', Category: 'Licht', Units: 1, Depth: 180, Weight: 1.4, Watts: 12, Heat: 12, Source: 'Demo',
        Ports: [P('eth', 'Ethernet', 'RJ45', 'Ethernet', 'I/O', 'Rear', 'Genderless'), P('u1', 'DMX A', 'XLR5', 'DMX', 'OUT', 'Front', 'Female'), P('u2', 'DMX B', 'XLR5', 'DMX', 'OUT', 'Front', 'Female')],
        Links: [{ A: 'eth', B: 'u1', Active: true }, { A: 'eth', B: 'u2', Active: true }],
        Power: prof({ Mode: 'Single', TypicalW: 8, MaxW: 12, Pf: 0.6, ConnectorA: 'Schuko' }) }),
      C.device({ Id: 'demo-wireless', Manufacturer: 'Kock Audio', Model: 'Funk-Empfänger 2', Category: 'Audio', Units: 1, Depth: 220, Weight: 2.5, Watts: null, Heat: null, Source: 'Demo',
        Ports: [P('o1', 'OUT 1', 'XLR', 'Analog Audio', 'OUT', 'Rear', 'Male'), P('o2', 'OUT 2', 'XLR', 'Analog Audio', 'OUT', 'Rear', 'Male')],
        Power: prof({ Mode: 'Single', TypicalW: 15, MaxW: null, Pf: null, ConnectorA: 'Schuko' }) }),
      C.device({ Id: 'demo-drawer', Manufacturer: 'Kock Rack', Model: 'Schublade 2 HE', Category: 'Passiv', Units: 2, Depth: 350, Weight: 4.0, Watts: 0, Heat: 0, Source: 'Demo', Ports: [],
        Power: prof({ Mode: 'Passive', TypicalW: 0, MaxW: 0 }) }),
      C.device({ Id: 'demo-pdu', Manufacturer: 'Kock Power', Model: 'Rack-Stromleiste 8', Category: 'Strom', Units: 1, Depth: 120, Weight: 1.6, Watts: 0, Heat: 0, Source: 'Demo', Ports: [],
        Power: prof({ Mode: 'Passive', TypicalW: 0, MaxW: 0 }) })
    ];
  }

  function sampleTemplates() {
    return [{
      Id: 'demo-tpl-plugbox', Name: 'Plugbox 6x Schuko', Input: 'CEE 16 A 5-polig',
      Outputs: [1, 2, 3, 4, 5, 6].map((i) => ({ Name: 'OUT ' + String(i).padStart(2, '0'), Phase: Math.ceil(i / 2), LimitA: 16, Connector: 'Schuko', PinNote: 'Kanal ' + i }))
    }];
  }

  function demoProject() {
    const lib = sampleDevices();
    const p = { Name: 'Kocksolutions Tourrack', Racks: [], Library: lib, Cables: [], Format: 1, Power: null };
    const foh = { Id: 'demo-rack-foh', Name: 'FOH-Rack', Units: 12, Width: 482.6, Depth: 600, EmptyWeight: 18, Devices: [], CableX: 40, CableY: 40 };
    const stage = { Id: 'demo-rack-stage', Name: 'Stage-Rack', Units: 16, Width: 482.6, Depth: 600, EmptyWeight: 24, Devices: [], CableX: 560, CableY: 40 };
    p.Racks.push(foh, stage);
    const put = (r, devId, start, side, uid) => { r.Devices.push({ Id: uid, DeviceId: devId, Start: start, Side: side, Locked: false }); return uid; };
    put(foh, 'demo-pdu', 1, 'Rear', 'u-foh-pdu');
    put(foh, 'demo-drawer', 1, 'Front', 'u-foh-drawer');
    put(foh, 'demo-switch', 4, 'Front', 'u-foh-switch');
    put(foh, 'demo-wireless', 6, 'Front', 'u-foh-wl');
    put(foh, 'demo-mixer', 8, 'Front', 'u-foh-mixer');
    put(stage, 'demo-pdu', 1, 'Rear', 'u-st-pdu');
    put(stage, 'demo-amp', 2, 'Front', 'u-st-amp1');
    put(stage, 'demo-amp', 4, 'Front', 'u-st-amp2');
    put(stage, 'demo-dmx', 7, 'Front', 'u-st-dmx');
    put(stage, 'demo-patch', 9, 'Front', 'u-st-patch');
    put(stage, 'demo-stagebox', 12, 'Front', 'u-st-box');
    put(stage, 'demo-switch', 15, 'Front', 'u-st-switch');
    const cab = (num, a, ap, b, bp, kind, len, measured, group, color) =>
      p.Cables.push({ Id: 'c-' + num.toLowerCase(), A: a, AP: ap, B: b, BP: bp, Kind: kind, Length: len, Measured: measured, Number: num, Group: group, Color: color });
    cab('NET-001', 'u-foh-mixer', 'dante-p', 'u-foh-switch', 'p1', 'Cat6 0,5 m', 0.5, true, 'Dante', '#4FA3E0');
    cab('NET-002', 'u-foh-switch', 'p2', 'u-st-switch', 'p1', 'Cat6 Trommel 50 m', 50, false, 'Dante', '#4FA3E0');
    cab('NET-003', 'u-st-switch', 'p2', 'u-st-box', 'dante', 'Cat6 0,5 m', 0.5, true, 'Dante', '#4FA3E0');
    cab('NET-004', 'u-st-switch', 'p3', 'u-st-dmx', 'eth', 'Cat6 0,5 m', 0.5, true, 'Licht', '#E06C9F');
    cab('AUD-001', 'u-foh-wl', 'o1', 'u-foh-mixer', 'in-a', 'XLR 1 m', 1, true, 'Funk', '#F2A93B');
    cab('AUD-002', 'u-foh-wl', 'o2', 'u-foh-mixer', 'in-b', 'XLR 1 m', null, false, 'Funk', '#F2A93B');

    const plan = { Feeds: [], Outlets: [], Assignments: [], Templates: sampleTemplates() };
    plan.Feeds.push({ Id: 'feed-a', Name: 'CEE 32 A Bühne', Domain: 'Netz A', Voltage: 230, PhaseLimitA: 32 },
      { Id: 'feed-b', Name: 'USV FOH', Domain: 'USV B', Voltage: 230, PhaseLimitA: 10 });
    let x = C.insertTemplate(plan, plan.Templates[0], 'feed-a', 'PB-1');
    x.Outlets.push({ Id: 'out-b1', FeedId: 'feed-b', Name: 'USV 1', Phase: 1, LimitA: 10, FixedPhase: false, Connector: 'Schuko', Distribution: 'USV', PinNote: '' },
      { Id: 'out-b2', FeedId: 'feed-b', Name: 'USV 2', Phase: 1, LimitA: 10, FixedPhase: false, Connector: 'Schuko', Distribution: 'USV', PinNote: '' },
      { Id: 'out-b3', FeedId: 'feed-b', Name: 'USV 3', Phase: 1, LimitA: 10, FixedPhase: false, Connector: 'Schuko', Distribution: 'USV', PinNote: '' },
      { Id: 'out-b4', FeedId: 'feed-b', Name: 'USV 4', Phase: 1, LimitA: 10, FixedPhase: false, Connector: 'Schuko', Distribution: 'USV', PinNote: '' },
      { Id: 'out-b5', FeedId: 'feed-b', Name: 'USV 5', Phase: 1, LimitA: 10, FixedPhase: false, Connector: 'Schuko', Distribution: 'USV', PinNote: '' });
    const pb = x.Outlets.filter((o) => o.Distribution === 'PB-1');
    x.Assignments.push({ UnitId: 'u-st-amp1', A: pb[0].Id, B: null }, { UnitId: 'u-st-amp2', A: pb[2].Id, B: null },
      { UnitId: 'u-foh-mixer', A: 'out-b1', B: pb[4].Id }, { UnitId: 'u-foh-wl', A: 'out-b3', B: null },
      { UnitId: 'u-foh-switch', A: 'out-b2', B: pb[5].Id }, { UnitId: 'u-st-switch', A: pb[1].Id, B: 'out-b4' },
      { UnitId: 'u-st-box', A: pb[3].Id, B: null }, { UnitId: 'u-st-dmx', A: 'out-b5', B: null });
    p.Power = x;
    C.validate(p);
    return p;
  }

  const api = { sampleDevices, sampleTemplates, demoProject };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else root.BRSamples = api;
})(typeof globalThis !== 'undefined' ? globalThis : this);
