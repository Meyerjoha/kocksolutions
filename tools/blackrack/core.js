/* BlackRack Web – Kernlogik (portiert aus BlackRack 0.3.0, C#)
   Reine Funktionen ohne DOM. Feldnamen wie im .rackforge-Format (PascalCase),
   damit Projekte mit der Desktop-App austauschbar bleiben.
   Nur Planungshilfe: keine elektrische, statische oder thermische Freigabe. */
(function (root) {
  'use strict';

  const EPS = 1e-8;

  function id() {
    if (root.crypto && root.crypto.randomUUID) return root.crypto.randomUUID().replace(/-/g, '');
    let s = '';
    for (let i = 0; i < 32; i++) s += Math.floor(Math.random() * 16).toString(16);
    return s;
  }

  const clone = (x) => JSON.parse(JSON.stringify(x));
  const isNum = (v) => typeof v === 'number' && Number.isFinite(v);
  const has = (v) => v !== null && v !== undefined;
  const blank = (s) => !has(s) || String(s).trim() === '';
  const eqi = (a, b) => String(a ?? '').toLowerCase() === String(b ?? '').toLowerCase();

  function fmt(v) {
    if (!isNum(v)) return '?';
    return String(Math.round(v * 100) / 100);
  }

  /* ---------- Fabriken ---------- */

  function emptyProject() {
    return { Name: 'Neues Projekt', Racks: [rack('Rack 01')], Library: [], Cables: [], Format: 1, Power: null };
  }
  function rack(name, units = 12) {
    return { Id: id(), Name: name, Units: units, Width: 482.6, Depth: 500, EmptyWeight: null, Devices: [], CableX: null, CableY: null };
  }
  function port(Id, Name, Connector, Signal, Direction, Side, Gender = 'Unknown', X = null, Y = null) {
    return { Id, Name, Connector, Signal, Direction, Side, Gender, X, Y };
  }
  function device(o) {
    return Object.assign({
      Id: id(), Manufacturer: '', Model: '', Category: '', Units: 1, Depth: null, Weight: null, Watts: null, Heat: null,
      Width: 482.6, Ports: [], Front: null, Rear: null, Source: null, Links: null, Power: null
    }, o);
  }
  function powerProfile(o) {
    return Object.assign({ Mode: 'Single', TypicalW: null, MaxW: null, Pf: null, ShareA: 0.5, ConnectorA: '', ConnectorB: '', InrushA: null }, o);
  }
  function emptyPlan() { return { Feeds: [], Outlets: [], Assignments: [], Templates: [] }; }

  /* ---------- Laden / Normalisieren ---------- */

  // System.Text.Json liest case-insensitiv; wir bringen alle Schlüssel auf PascalCase.
  function pascal(x) {
    if (Array.isArray(x)) return x.map(pascal);
    if (x && typeof x === 'object') {
      const o = {};
      for (const k of Object.keys(x)) o[k.charAt(0).toUpperCase() + k.slice(1)] = pascal(x[k]);
      return o;
    }
    return x;
  }

  function normPort(p) {
    return {
      Id: String(p.Id ?? ''), Name: String(p.Name ?? ''), Connector: String(p.Connector ?? ''), Signal: String(p.Signal ?? ''),
      Direction: String(p.Direction ?? ''), Side: String(p.Side ?? ''), Gender: p.Gender ?? 'Unknown',
      X: has(p.X) ? Number(p.X) : null, Y: has(p.Y) ? Number(p.Y) : null
    };
  }
  function normProfile(x) {
    if (!x) return null;
    return {
      Mode: x.Mode, TypicalW: x.TypicalW ?? null, MaxW: x.MaxW ?? null, Pf: x.Pf ?? null,
      ShareA: has(x.ShareA) ? x.ShareA : 0.5, ConnectorA: x.ConnectorA ?? '', ConnectorB: x.ConnectorB ?? '', InrushA: x.InrushA ?? null
    };
  }
  function normDevice(d) {
    return {
      Id: String(d.Id), Manufacturer: d.Manufacturer ?? '', Model: d.Model ?? '', Category: d.Category ?? '', Units: d.Units,
      Depth: d.Depth ?? null, Weight: d.Weight ?? null, Watts: d.Watts ?? null, Heat: d.Heat ?? null, Width: d.Width,
      Ports: (d.Ports || []).map(normPort), Front: d.Front ?? null, Rear: d.Rear ?? null, Source: d.Source ?? null,
      Links: d.Links ? d.Links.map((l) => ({ A: l.A, B: l.B, Active: !!l.Active })) : null, Power: normProfile(d.Power)
    };
  }
  function normPlan(x) {
    if (!x) return null;
    return {
      Feeds: (x.Feeds || []).map((f) => ({ Id: f.Id, Name: f.Name, Domain: f.Domain, Voltage: f.Voltage, PhaseLimitA: f.PhaseLimitA ?? null })),
      Outlets: (x.Outlets || []).map((o) => ({
        Id: o.Id, FeedId: o.FeedId, Name: o.Name, Phase: o.Phase, LimitA: o.LimitA ?? null, FixedPhase: !!o.FixedPhase,
        Connector: o.Connector ?? '', Distribution: o.Distribution ?? '', PinNote: o.PinNote ?? ''
      })),
      Assignments: (x.Assignments || []).map((a) => ({ UnitId: a.UnitId, A: a.A ?? null, B: a.B ?? null })),
      Templates: (x.Templates || []).map(normTemplate)
    };
  }
  function normTemplate(t) {
    return {
      Id: t.Id, Name: t.Name, Input: t.Input ?? '',
      Outputs: (t.Outputs || []).map((o) => ({ Name: o.Name, Phase: o.Phase, LimitA: o.LimitA ?? null, Connector: o.Connector ?? '', PinNote: o.PinNote ?? '' }))
    };
  }

  function normalizeProject(raw) {
    const p = pascal(raw);
    if (!p || typeof p !== 'object') throw new Error('Leere oder ungültige Datei');
    const out = {
      Name: p.Name ?? 'Projekt',
      Racks: (p.Racks || []).map((r) => ({
        Id: String(r.Id), Name: r.Name ?? '', Units: r.Units, Width: r.Width, Depth: r.Depth, EmptyWeight: r.EmptyWeight ?? null,
        Devices: (r.Devices || []).map((u) => ({ Id: String(u.Id), DeviceId: String(u.DeviceId), Start: u.Start, Side: u.Side, Locked: !!u.Locked })),
        CableX: r.CableX ?? null, CableY: r.CableY ?? null
      })),
      Library: (p.Library || []).map(normDevice),
      Cables: (p.Cables || []).map((c) => ({
        Id: String(c.Id), A: c.A, AP: c.AP, B: c.B, BP: c.BP, Kind: c.Kind ?? '', Length: c.Length ?? null, Measured: !!c.Measured,
        Number: c.Number ?? null, Group: c.Group ?? null, Color: c.Color ?? null
      })),
      Format: has(p.Format) ? p.Format : 1,
      Power: normPlan(p.Power)
    };
    if (!p.Racks || !p.Library || !p.Cables) throw new Error('Ungültiges Projekt / Format');
    validate(out);
    return out;
  }
  function normalizeLibrary(raw) {
    const list = pascal(raw);
    if (!Array.isArray(list)) throw new Error('Ungültige Bibliothek');
    const devs = list.map(normDevice);
    for (const d of devs) validateDevice(d);
    return devs;
  }
  function normalizeTemplates(raw) {
    const list = pascal(raw);
    if (!Array.isArray(list)) throw new Error('Ungültige Vorlagen');
    const t = list.map(normTemplate);
    validatePower({ Racks: [], Library: [], Power: { Feeds: [], Outlets: [], Assignments: [], Templates: t } });
    return t;
  }

  /* ---------- Validierung ---------- */

  const distinct = (arr) => new Set(arr).size === arr.length;
  const badOpt = (v) => has(v) && (!isNum(v) || v < 0);

  function validPort(p) {
    return [null, undefined, 'Unknown', 'Male', 'Female', 'Genderless'].includes(p.Gender) &&
      has(p.X) === has(p.Y) &&
      [p.X, p.Y].every((v) => !has(v) || (isNum(v) && v >= 0 && v <= 1));
  }

  function validateDevice(d) {
    const ids = d.Ports.map((x) => x.Id);
    if ((d.Links || []).some((l) => l.A === l.B || !ids.includes(l.A) || !ids.includes(l.B)) ||
        d.Ports.some((x) => !validPort(x)) || !Number.isInteger(d.Units) || d.Units < 1 || d.Units > 100 ||
        !isNum(d.Width) || d.Width <= 0 || !distinct(ids) || [d.Depth, d.Weight, d.Watts, d.Heat].some(badOpt))
      throw new Error('Ungültiges Gerät: ' + (d.Model || d.Id));
    if (d.Power && !validProfile(d.Power)) throw new Error('Ungültiges Stromprofil: ' + d.Model);
  }

  function validate(p) {
    if (p.Format !== 1 || !p.Racks || !p.Library || !p.Cables || p.Racks.length === 0) throw new Error('Ungültiges Projekt / Format');
    const units = p.Racks.flatMap((r) => r.Devices);
    if (!distinct(p.Library.map((x) => x.Id)) || !distinct(p.Racks.map((x) => x.Id)) || !distinct(units.map((x) => x.Id)) || !distinct(p.Cables.map((x) => x.Id)))
      throw new Error('Doppelte IDs');
    for (const d of p.Library) validateDevice(d);
    for (const r of p.Racks) {
      if ([r.CableX, r.CableY].some((v) => has(v) && (!isNum(v) || v < 0 || v > 200000)) || !Number.isInteger(r.Units) || r.Units < 1 || r.Units > 100 || !(r.Depth > 0) || !(r.Width > 0))
        throw new Error('Ungültiges Rack: ' + r.Name);
      for (const u of r.Devices) {
        const d = get(p, u);
        if (!d) throw new Error('Gerät fehlt in der Bibliothek');
        if (!Number.isInteger(u.Start) || u.Start < 1 || u.Start + d.Units - 1 > r.Units || (u.Side !== 'Front' && u.Side !== 'Rear'))
          throw new Error('Ungültige Position: ' + r.Name + ' / ' + d.Model);
      }
    }
    for (const c of p.Cables) if (!endpoint(p, c.A, c.AP) || !endpoint(p, c.B, c.BP)) throw new Error('Ungültiger Kabelendpunkt');
    validatePower(p);
  }

  /* ---------- Rack ---------- */

  const get = (p, u) => p.Library.find((x) => x.Id === u.DeviceId);
  const overlap = (a, n, b, m) => a < b + m && b < a + n;
  const allUnits = (p) => p.Racks.flatMap((r) => r.Devices);
  const rackOf = (p, unitId) => p.Racks.find((r) => r.Devices.some((u) => u.Id === unitId));
  const unitById = (p, unitId) => allUnits(p).find((u) => u.Id === unitId);

  function canPlace(p, r, d, start, side, ignore = null) {
    if (start < 1 || start + d.Units - 1 > r.Units) return 'OUT OF RACK';
    if (d.Width > r.Width) return 'WIDTH';
    if (has(d.Depth) && d.Depth > r.Depth) return 'DEPTH';
    for (const u of r.Devices) {
      if (u.Id === ignore) continue;
      const o = get(p, u);
      if (!overlap(start, d.Units, u.Start, o.Units)) continue;
      if (u.Side === side) return 'U COLLISION';
      if (has(d.Depth) && has(o.Depth) && d.Depth + o.Depth > r.Depth) return 'DEPTH COLLISION';
    }
    return null;
  }
  function firstFree(p, r, d, side) {
    for (let n = 1; n <= r.Units; n++) if (canPlace(p, r, d, n, side) === null) return n;
    return 0;
  }

  /* ---------- Kabel ---------- */

  function endpoint(p, unitId, portId) {
    const u = unitById(p, unitId);
    if (!u) return null;
    const d = get(p, u);
    if (!d) return null;
    const a = d.Ports.find((x) => x.Id === portId);
    return a ? { unit: u, device: d, port: a } : null;
  }

  function cableError(p, c) {
    const a = endpoint(p, c.A, c.AP), b = endpoint(p, c.B, c.BP);
    if (!a || !b) return 'MISSING ENDPOINT';
    if ((has(c.Length) && (!isNum(c.Length) || c.Length < 0)) || (c.Measured && !has(c.Length))) return 'INVALID LENGTH';
    if (c.A === c.B && c.AP === c.BP) return 'SAME PORT';
    const ap = a.port, bp = b.port;
    if (!eqi(ap.Connector, bp.Connector)) return 'CONNECTOR MISMATCH';
    if (!eqi(ap.Signal, bp.Signal)) return 'SIGNAL MISMATCH';
    if (ap.Gender === bp.Gender && (ap.Gender === 'Male' || ap.Gender === 'Female')) return 'GENDER MISMATCH';
    if (ap.Direction === bp.Direction && ap.Direction !== 'I/O') return 'DIRECTION MISMATCH';
    if (!blank(c.Number) && p.Cables.some((x) => x.Id !== c.Id && eqi(x.Number, c.Number) && has(x.Number))) return 'DUPLICATE CABLE NUMBER';
    if (p.Cables.some((x) => x.Id !== c.Id && ((x.A === c.A && x.AP === c.AP) || (x.B === c.A && x.BP === c.AP) || (x.A === c.B && x.AP === c.BP) || (x.B === c.B && x.BP === c.BP))))
      return 'PORT OCCUPIED';
    return null;
  }

  const cableNumber = (p, c) => (blank(c.Number) ? 'LEG-' + c.Id : c.Number);

  function nextNumber(p, signal) {
    const s = String(signal || '').toLowerCase();
    const prefix = s.includes('power') || s.includes('strom') ? 'PWR'
      : s.includes('network') || s.includes('netz') || s.includes('dante') ? 'NET'
      : s.includes('video') ? 'VID' : s.includes('intercom') ? 'COM' : s.includes('audio') ? 'AUD' : 'CBL';
    for (let n = 1; ; n++) {
      const v = prefix + '-' + String(n).padStart(3, '0');
      if (p.Cables.every((c) => !eqi(cableNumber(p, c), v))) return v;
    }
  }

  const occupied = (p, unitId, portId, except = null) =>
    p.Cables.some((c) => c.Id !== except && ((c.A === unitId && c.AP === portId) || (c.B === unitId && c.BP === portId)));

  // Physische Konnektivität; aktive interne Wege sind gerichtet (A → B).
  function trace(p, unitId, portId) {
    const seen = new Set(), cables = new Set(), active = new Set();
    const key = (u, pt) => u + '\u0000' + pt;
    const q = [[unitId, portId]];
    while (q.length) {
      const [u, pt] = q.shift();
      const k = key(u, pt);
      if (seen.has(k)) continue;
      seen.add(k);
      const e = endpoint(p, u, pt);
      if (!e) continue;
      for (const c of p.Cables) {
        if (cableError(p, c) !== null) continue;
        if (c.A === u && c.AP === pt) { cables.add(c.Id); q.push([c.B, c.BP]); }
        else if (c.B === u && c.BP === pt) { cables.add(c.Id); q.push([c.A, c.AP]); }
      }
      for (const l of e.device.Links || []) {
        if (l.A === pt) { q.push([u, l.B]); if (l.Active) active.add(u + ':' + l.A + ':' + l.B); }
        else if (!l.Active && l.B === pt) q.push([u, l.A]);
      }
    }
    return { ports: seen, cables, active, key };
  }

  function portLabel(p, unitId, portId) {
    const e = endpoint(p, unitId, portId);
    const r = rackOf(p, unitId);
    return e ? `${r ? r.Name : '?'} / U${e.unit.Start} / ${e.device.Model} / ${e.port.Name}` : '?';
  }

  /* ---------- Summen / Prüfungen ---------- */

  function total(values, suffix) {
    const known = values.filter(has).reduce((a, b) => a + b, 0);
    const unknown = values.filter((v) => !has(v)).length;
    return fmt(known) + ' ' + suffix + (unknown ? ` + ? (${unknown} unbekannt)` : '');
  }

  const ERR_DE = {
    'OUT OF RACK': 'außerhalb des Racks', 'WIDTH': 'zu breit', 'DEPTH': 'zu tief', 'U COLLISION': 'HE belegt',
    'DEPTH COLLISION': 'Tiefenkollision mit Gerät auf der Gegenseite', 'MISSING ENDPOINT': 'Endpunkt fehlt',
    'INVALID LENGTH': 'ungültige Länge', 'SAME PORT': 'gleicher Anschluss', 'CONNECTOR MISMATCH': 'Steckertyp passt nicht',
    'SIGNAL MISMATCH': 'Signal passt nicht', 'GENDER MISMATCH': 'gleiches Steckergeschlecht', 'DIRECTION MISMATCH': 'Richtung passt nicht',
    'DUPLICATE CABLE NUMBER': 'Kabelnummer doppelt', 'PORT OCCUPIED': 'Anschluss belegt'
  };
  const errText = (e) => (e ? ERR_DE[e] || e : '');

  function checks(p) {
    const l = [];
    for (const r of p.Racks) for (const u of r.Devices) {
      const d = get(p, u);
      const err = canPlace(p, r, d, u.Start, u.Side, u.Id);
      if (err) l.push({ level: 'error', text: `${r.Name} / ${d.Model}: ${errText(err)}` });
      if (!has(d.Depth) || !has(d.Weight) || !has(d.Watts) || !has(d.Heat)) l.push({ level: 'warn', text: `${r.Name} / ${d.Model}: Daten unvollständig` });
      if (r.Devices.some((x) => x.Id !== u.Id && x.Side !== u.Side && overlap(u.Start, d.Units, x.Start, get(p, x).Units) && (!has(d.Depth) || !has(get(p, x).Depth))))
        l.push({ level: 'warn', text: `${r.Name} / ${d.Model}: Tiefenabstand unbekannt` });
    }
    for (const c of p.Cables) {
      const a = endpoint(p, c.A, c.AP), b = endpoint(p, c.B, c.BP);
      if (!a || !b || [a.port.Gender, b.port.Gender].some((g) => !g || g === 'Unknown')) l.push({ level: 'warn', text: `${cableNumber(p, c)}: Steckergeschlecht unbekannt` });
      const e = cableError(p, c);
      if (e) l.push({ level: 'error', text: `${cableNumber(p, c)} (${c.Kind}): ${errText(e)}` });
      if (!c.Measured || !has(c.Length)) l.push({ level: 'warn', text: `${cableNumber(p, c)} (${c.Kind}): Länge nicht gemessen` });
    }
    if (p.Power) for (const w of calculatePower(p).warnings) l.push({ level: w.startsWith('ÜBERLAST') ? 'error' : 'power', text: w });
    return l;
  }

  function rackSummary(p, r) {
    const ds = r.Devices.map((u) => get(p, u));
    const usedU = (side) => r.Devices.filter((u) => u.Side === side).reduce((a, u) => a + get(p, u).Units, 0);
    return {
      front: usedU('Front'), rear: usedU('Rear'),
      weight: total([r.EmptyWeight, ...ds.map((d) => d.Weight)], 'kg'),
      watts: total(ds.map((d) => d.Watts), 'W'),
      heat: total(ds.map((d) => d.Heat), 'W')
    };
  }

  /* ---------- Parser (Texteingaben wie in der Desktop-App) ---------- */

  function parsePorts(text, old = []) {
    const out = [];
    for (const line of String(text).split('\n').map((s) => s.trim()).filter(Boolean)) {
      const a = line.split('|').map((x) => x.trim());
      if (a.length !== 5 || a.some((x) => !x) || !['IN', 'OUT', 'I/O'].includes(a[3]) || !['Front', 'Rear'].includes(a[4]) || out.some((x) => x.Name === a[0]))
        throw new Error('Port-Zeile ungültig oder Name doppelt: ' + line);
      const prev = old.find((x) => x.Name === a[0]);
      out.push(port(prev ? prev.Id : id(), a[0], a[1], a[2], a[3], a[4], prev ? prev.Gender : 'Unknown', prev ? prev.X : null, prev ? prev.Y : null));
    }
    return out;
  }
  const portsToText = (ports) => ports.map((x) => [x.Name, x.Connector, x.Signal, x.Direction, x.Side].join('|')).join('\n');

  function parseLinks(text, ports) {
    const out = [];
    for (const line of String(text).split('\n').map((s) => s.trim()).filter(Boolean)) {
      const a = line.split('|').map((z) => z.trim());
      if (a.length !== 3 || !['active', 'passive'].includes(a[2])) throw new Error('Signalweg: Port A|Port B|active/passive');
      const pa = ports.find((x) => x.Name === a[0]), pb = ports.find((x) => x.Name === a[1]);
      if (!pa || !pb || pa === pb) throw new Error('Signalweg mit unbekanntem Port: ' + line);
      out.push({ A: pa.Id, B: pb.Id, Active: a[2] === 'active' });
    }
    return out.length ? out : null;
  }
  const linksToText = (d) => (d.Links || []).map((l) => {
    const n = (pid) => (d.Ports.find((x) => x.Id === pid) || {}).Name || pid;
    return `${n(l.A)}|${n(l.B)}|${l.Active ? 'active' : 'passive'}`;
  }).join('\n');

  function parsePhase(s) {
    const v = String(s).trim().toUpperCase().replace(/^L/, '');
    const n = Number(v);
    if (![1, 2, 3].includes(n)) throw new Error('Phase L1, L2 oder L3 erwartet: ' + s);
    return n;
  }
  function parseLimit(s) {
    const v = String(s ?? '').trim().replace(',', '.');
    if (!v) return null;
    const n = Number(v);
    if (!isNum(n) || n <= 0) throw new Error('Grenzwert muss positiv sein: ' + s);
    return n;
  }
  function parseOutlets(text) {
    const out = [];
    for (const row of String(text).split('\n').map((s) => s.trim()).filter(Boolean)) {
      const parts = row.split('|');
      if (parts.length !== 5) throw new Error('5 Spalten erwartet: ' + row);
      if (!parts[0].trim()) throw new Error('Name fehlt: ' + row);
      out.push({ Name: parts[0].trim(), Phase: parsePhase(parts[1]), LimitA: parseLimit(parts[2]), Connector: parts[3].trim(), PinNote: parts[4].trim() });
    }
    if (!out.length) throw new Error('Mindestens ein Ausgang nötig');
    return out;
  }
  const outletsToText = (t) => t.Outputs.map((o) => `${o.Name}|L${o.Phase}|${has(o.LimitA) ? o.LimitA : ''}|${o.Connector}|${o.PinNote}`).join('\n');

  /* ---------- Strom ---------- */

  function validNumber(x) { return !has(x) || (isNum(x) && x >= 0 && x <= 1e9); }
  function validProfile(x) {
    return ['Single', 'Shared', 'Redundant', 'Passive'].includes(x.Mode) && validNumber(x.TypicalW) && validNumber(x.MaxW) && validNumber(x.InrushA) &&
      (!has(x.Pf) || (isNum(x.Pf) && x.Pf >= 0.001 && x.Pf <= 1)) && isNum(x.ShareA) && x.ShareA >= 0 && x.ShareA <= 1 &&
      (!has(x.TypicalW) || !has(x.MaxW) || x.TypicalW <= x.MaxW) && (x.Mode !== 'Shared' || (x.ShareA > 0 && x.ShareA < 1)) &&
      (x.Mode !== 'Passive' || ((x.TypicalW ?? 0) === 0 && (x.MaxW ?? 0) === 0));
  }

  function validatePower(p) {
    for (const d of p.Library) if (d.Power && !validProfile(d.Power)) throw new Error('Ungültiges Stromprofil: ' + d.Model);
    const x = p.Power;
    if (!x) return;
    if (!x.Feeds || !x.Outlets || !x.Assignments || !x.Templates) throw new Error('Ungültiger Stromplan');
    const name = (s) => !blank(s);
    const limit = (n) => validNumber(n) && (!has(n) || n > 0);
    if (x.Feeds.some((f) => !name(f.Id) || !name(f.Name) || !name(f.Domain) || !isNum(f.Voltage) || f.Voltage < 1 || f.Voltage > 1000 || !limit(f.PhaseLimitA)) || !distinct(x.Feeds.map((f) => f.Id)))
      throw new Error('Ungültige Einspeisung');
    if (x.Outlets.some((o) => !name(o.Id) || !name(o.Name) || ![1, 2, 3].includes(o.Phase) || !limit(o.LimitA) || !x.Feeds.some((f) => f.Id === o.FeedId)) || !distinct(x.Outlets.map((o) => o.Id)))
      throw new Error('Ungültiger Ausgang');
    const ends = x.Assignments.flatMap((a) => [a.A, a.B]).filter(has);
    const unitIds = new Set(p.Racks.flatMap((r) => r.Devices.map((u) => u.Id)));
    if (!distinct(ends) || ends.some((e) => !x.Outlets.some((o) => o.Id === e)) || !distinct(x.Assignments.map((a) => a.UnitId)) || x.Assignments.some((a) => !unitIds.has(a.UnitId)))
      throw new Error('Ungültige oder doppelte Netzteil-Zuordnung');
    if (x.Templates.some((t) => !name(t.Id) || !name(t.Name) || !t.Outputs || !t.Outputs.length || t.Outputs.some((o) => !name(o.Name) || ![1, 2, 3].includes(o.Phase) || !limit(o.LimitA)) ||
        !distinct(t.Outputs.map((o) => o.Name.toLowerCase()))) || !distinct(x.Templates.map((t) => t.Id)))
      throw new Error('Ungültige Verteilervorlage');
  }

  const zero = () => ({ TypicalW: 0, MaxW: 0, VA: 0, Amps: 0, UnknownTypical: 0, UnknownMax: 0, UnknownCurrent: 0 });
  function addAmount(a, typical, max, pf, voltage, fraction) {
    if (fraction === 0) return a;
    const va = has(max) && has(pf) ? (max / pf) * fraction : null;
    return {
      TypicalW: a.TypicalW + (typical ?? 0) * fraction, MaxW: a.MaxW + (max ?? 0) * fraction, VA: a.VA + (va ?? 0),
      Amps: a.Amps + (va ?? 0) / voltage, UnknownTypical: a.UnknownTypical + (has(typical) ? 0 : 1),
      UnknownMax: a.UnknownMax + (has(max) ? 0 : 1), UnknownCurrent: a.UnknownCurrent + (has(va) ? 0 : 1)
    };
  }
  const plusAmount = (a, b) => ({
    TypicalW: a.TypicalW + b.TypicalW, MaxW: a.MaxW + b.MaxW, VA: a.VA + b.VA, Amps: a.Amps + b.Amps,
    UnknownTypical: a.UnknownTypical + b.UnknownTypical, UnknownMax: a.UnknownMax + b.UnknownMax, UnknownCurrent: a.UnknownCurrent + b.UnknownCurrent
  });

  function unitLabel(p, unitId) {
    for (const r of p.Racks) for (const u of r.Devices) if (u.Id === unitId) return `${r.Name} / U${u.Start} / ${get(p, u).Model}`;
    return unitId;
  }
  function powerLabel(x, outletId) {
    const o = x.Outlets.find((o) => o.Id === outletId);
    if (!o) return '—';
    const f = x.Feeds.find((f) => f.Id === o.FeedId);
    return `${f ? f.Name : '?'} / ${o.Name} / L${o.Phase}`;
  }

  const phaseKey = (feedId, ph) => feedId + '#' + ph;

  function calculatePower(p, failedDomain = null) {
    const x = p.Power || emptyPlan();
    const amounts = {};
    for (const o of x.Outlets) amounts[o.Id] = zero();
    const phases = {};
    for (const f of x.Feeds) for (let i = 1; i <= 3; i++) phases[phaseKey(f.Id, i)] = zero();
    const w = [];
    let offline = 0, unassigned = 0;

    for (const u of allUnits(p)) {
      const d = get(p, u);
      const profile = d.Power;
      const a = x.Assignments.find((a) => a.UnitId === u.Id);
      const oa = a ? x.Outlets.find((o) => o.Id === a.A) : undefined;
      const ob = a ? x.Outlets.find((o) => o.Id === a.B) : undefined;
      const fa = oa ? x.Feeds.find((f) => f.Id === oa.FeedId) : undefined;
      const fb = ob ? x.Feeds.find((f) => f.Id === ob.FeedId) : undefined;
      const label = unitLabel(p, u.Id);
      const warn = (msg) => w.push(label + ' | ' + msg);

      if (profile && profile.Mode === 'Passive') {
        if (oa || ob) { warn('Passives Gerät hat eine Zuordnung'); unassigned++; }
        continue;
      }
      if (!profile) warn('Kein Stromprofil; alter W-Wert ist unklassifiziert');
      const dual = !!profile && (profile.Mode === 'Shared' || profile.Mode === 'Redundant');
      if (!oa || (dual && !ob) || (!dual && ob)) { warn('Netzteil-Zuordnung fehlt oder passt nicht'); unassigned++; }
      const connector = (o, c) => {
        if (!o) return;
        if (blank(o.Connector) || blank(c)) warn('Steckertyp nicht angegeben');
        else if (!eqi(o.Connector, c)) warn('Steckertyp passt nicht: ' + o.Name + ' / ' + c);
      };
      connector(oa, profile && profile.ConnectorA);
      if (dual) connector(ob, profile && profile.ConnectorB);
      if (profile && profile.Mode === 'Redundant' && fa && fb && fa.Domain === fb.Domain) warn('Beide redundanten Netzteile in derselben Ausfalldomäne');
      if (!profile || !has(profile.MaxW) || !has(profile.Pf)) warn('Maximalleistung oder Leistungsfaktor unbekannt');

      const aliveA = !!fa && (failedDomain === null || fa.Domain !== failedDomain);
      const aliveB = !!fb && (failedDomain === null || fb.Domain !== failedDomain);
      const add = (o, f, fraction) => { if (!o || !f) return; amounts[o.Id] = addAmount(amounts[o.Id], profile && profile.TypicalW, profile && profile.MaxW, profile && profile.Pf, f.Voltage, fraction); };

      if (!dual) {
        if (aliveA) add(oa, fa, 1); else if (oa) offline++;
      } else if (profile.Mode === 'Redundant') {
        if (aliveA && aliveB) { add(oa, fa, profile.ShareA); add(ob, fb, 1 - profile.ShareA); }
        else if (aliveA) add(oa, fa, 1);
        else if (aliveB) add(ob, fb, 1);
        else if (oa || ob) offline++;
      } else if (aliveA && aliveB) {
        add(oa, fa, profile.ShareA); add(ob, fb, 1 - profile.ShareA);
      } else if (oa || ob) {
        offline++;
        warn('Shared-Netzteile nicht alle verfügbar; Reststrom unbekannt');
        const bump = (o) => { const m = amounts[o.Id]; amounts[o.Id] = Object.assign({}, m, { UnknownCurrent: m.UnknownCurrent + 1, UnknownMax: m.UnknownMax + 1, UnknownTypical: m.UnknownTypical + 1 }); };
        if (aliveA) bump(oa);
        if (aliveB) bump(ob);
      }
    }
    for (const o of x.Outlets) {
      const a = amounts[o.Id];
      const k = phaseKey(o.FeedId, o.Phase);
      phases[k] = plusAmount(phases[k], a);
      if (has(o.LimitA) && a.Amps > o.LimitA + EPS) w.push(`ÜBERLAST | ${o.Name} | ${fmt(a.Amps)} > ${fmt(o.LimitA)} A`);
      if (!has(o.LimitA)) w.push('Grenzwert unbekannt | ' + o.Name);
    }
    for (const f of x.Feeds) for (let ph = 1; ph <= 3; ph++) {
      const a = phases[phaseKey(f.Id, ph)];
      if (has(f.PhaseLimitA) && a.Amps > f.PhaseLimitA + EPS) w.push(`ÜBERLAST | ${f.Name} L${ph} | ${fmt(a.Amps)} > ${fmt(f.PhaseLimitA)} A`);
      if (ph === 1 && !has(f.PhaseLimitA)) w.push('Grenzwert Einspeisung unbekannt | ' + f.Name);
    }
    return { outlets: amounts, phases, warnings: w, offline, unassigned };
  }

  const known = (v, missing, unit) => fmt(v) + ' ' + unit + (missing > 0 ? ` + ? (${missing})` : '');
  const current = (a) => known(a.Amps, a.UnknownCurrent, 'A');

  function powerReport(p, failure = null) {
    const x = p.Power || emptyPlan();
    const r = calculatePower(p, failure);
    const lines = ['Stromplan | nur Planung, keine elektrische Freigabe', failure === null ? 'Szenario: Normalbetrieb' : 'Szenario: Ausfall ' + failure,
      `Offline: ${r.offline} | unvollständige Zuordnungen: ${r.unassigned}`];
    for (const f of x.Feeds) {
      lines.push(`${f.Name} | ${f.Domain} | ${fmt(f.Voltage)} V${f.Domain === failure ? ' | AUSGEFALLEN' : ''}`);
      for (let i = 1; i <= 3; i++) {
        const a = r.phases[phaseKey(f.Id, i)];
        lines.push(`L${i}: ${current(a)} / ${has(f.PhaseLimitA) ? fmt(f.PhaseLimitA) : '?'} A | max ${known(a.MaxW, a.UnknownMax, 'W')} | ${known(a.VA, a.UnknownCurrent, 'VA')}`);
      }
    }
    for (const o of x.Outlets) {
      lines.push(`${powerLabel(x, o.Id)} | ${current(r.outlets[o.Id])} | ${o.Distribution} ${o.Connector} ${o.PinNote}`.trim());
      for (const a of x.Assignments.filter((a) => a.A === o.Id || a.B === o.Id)) lines.push(` -> ${unitLabel(p, a.UnitId)} / PSU ${a.A === o.Id ? 'A' : 'B'}`);
    }
    return lines.concat(r.warnings);
  }

  function domains(p) {
    const x = p.Power || emptyPlan();
    return [...new Set(x.Feeds.map((f) => f.Domain))];
  }

  // Lokale Suche über ausdrücklich frei planbare Ausgänge. Feste Phasen bleiben.
  function optimizePower(p) {
    const x = clone(p.Power || emptyPlan());
    const scen = [null, ...domains(p)];
    const score = () => {
      const q = Object.assign({}, p, { Power: x });
      const rs = scen.map((d) => calculatePower(q, d));
      if (rs.some((r) => r.unassigned > 0 || Object.values(r.outlets).some((a) => a.UnknownCurrent > 0)) || x.Feeds.some((f) => !has(f.PhaseLimitA)) || x.Outlets.some((o) => !has(o.LimitA)))
        throw new Error('Zuerst alle Netzteil-Zuordnungen, Maximalleistungen, Leistungsfaktoren und Stromgrenzen vervollständigen.');
      const im = x.Feeds.reduce((s, f) => { const a = [1, 2, 3].map((i) => rs[0].phases[phaseKey(f.Id, i)].Amps); return s + Math.max(...a) - Math.min(...a); }, 0);
      const ov = rs.flatMap((r) => x.Feeds.flatMap((f) => [1, 2, 3].map((i) => Math.max(0, r.phases[phaseKey(f.Id, i)].Amps - f.PhaseLimitA)))
        .concat(x.Outlets.map((o) => Math.max(0, r.outlets[o.Id].Amps - o.LimitA))));
      return { im, ov };
    };
    let best = score();
    for (let pass = 0; pass < 4; pass++) {
      let changed = false;
      for (let i = 0; i < x.Outlets.length; i++) {
        const o = x.Outlets[i];
        if (o.FixedPhase) continue;
        let phase = o.Phase;
        for (let ph = 1; ph <= 3; ph++) {
          if (ph === phase) continue;
          x.Outlets[i] = Object.assign({}, o, { Phase: ph });
          const s = score();
          if (s.im + EPS < best.im && s.ov.every((v, k) => v <= best.ov[k] + EPS)) { best = s; phase = ph; changed = true; }
        }
        x.Outlets[i] = Object.assign({}, o, { Phase: phase });
      }
      if (!changed) break;
    }
    return x;
  }

  function insertTemplate(plan, template, feedId, name) {
    const x = clone(plan);
    if (x.Outlets.some((o) => o.FeedId === feedId && o.Distribution === name)) throw new Error('Verteilername auf dieser Einspeisung schon vergeben');
    for (const o of template.Outputs)
      x.Outlets.push({ Id: id(), FeedId: feedId, Name: name + ' / ' + o.Name, Phase: o.Phase, LimitA: o.LimitA, FixedPhase: true, Connector: o.Connector, Distribution: name, PinNote: 'Input: ' + template.Input + '; ' + o.PinNote });
    return x;
  }

  function removeOutlet(plan, outletId) {
    const x = clone(plan);
    x.Outlets = x.Outlets.filter((o) => o.Id !== outletId);
    x.Assignments = x.Assignments.map((a) => ({ UnitId: a.UnitId, A: a.A === outletId ? null : a.A, B: a.B === outletId ? null : a.B })).filter((a) => a.A || a.B);
    return x;
  }

  /* ---------- Exporte ---------- */

  const csvCell = (s) => '"' + String(s ?? '').replace(/"/g, '""') + '"';

  function exportCsv(p) {
    const rows = [['Bereich', 'Rack/Quelle', 'Gerät/Ziel', 'Position/Typ', 'Seite/Länge', 'Gewicht', 'Leistung', 'Wärme', 'Status', 'Kabel-ID', 'Gruppe']];
    for (const r of p.Racks) for (const u of r.Devices) {
      const d = get(p, u);
      rows.push(['Gerät', r.Name, (d.Manufacturer + ' ' + d.Model).trim(), u.Start, u.Side === 'Front' ? 'Front' : 'Rück', d.Weight ?? '?', d.Watts ?? '?', d.Heat ?? '?',
        errText(canPlace(p, r, d, u.Start, u.Side, u.Id)) || 'OK (bekannte Geometrie)', '', '']);
    }
    for (const c of p.Cables)
      rows.push(['Kabel', portLabel(p, c.A, c.AP), portLabel(p, c.B, c.BP), c.Kind, (has(c.Length) ? c.Length : '?') + (c.Measured ? ' m gemessen' : ' m geschätzt/unbekannt'), '', '', '',
        errText(cableError(p, c)) || 'OK (definierte Typen)', cableNumber(p, c), c.Group ?? '']);
    if (p.Power) for (const failure of [null, ...domains(p)]) for (const line of powerReport(p, failure)) rows.push(['Strom', line, '', '', '', '', '', '', '', '', '']);
    return '\ufeff' + rows.map((r) => r.map(csvCell).join(';')).join('\r\n') + '\r\n';
  }

  function exportPowerJson(p) {
    const x = p.Power || emptyPlan();
    const r = calculatePower(p);
    const devices = p.Racks.flatMap((rk) => rk.Devices.map((u) => ({
      unitId: u.Id, rack: rk.Name, position: u.Start, model: get(p, u).Model, profile: get(p, u).Power, assignment: x.Assignments.find((a) => a.UnitId === u.Id) || null
    })));
    return {
      format: 'blackrack-power', version: 1, project: p.Name, plan: x, devices,
      normal: x.Feeds.map((f) => ({ feedId: f.Id, phases: [1, 2, 3].map((i) => ({ phase: i, amount: r.phases[phaseKey(f.Id, i)] })) })),
      unassigned: r.unassigned, warnings: r.warnings, notice: 'Planning data only; no verified external importer or electrical approval'
    };
  }

  const api = {
    id, clone, fmt, has, blank, emptyProject, rack, port, device, powerProfile, emptyPlan,
    normalizeProject, normalizeLibrary, normalizeTemplates, validate, validateDevice, validPort, validProfile, validatePower,
    get, overlap, allUnits, rackOf, unitById, canPlace, firstFree, endpoint, cableError, cableNumber, nextNumber, occupied, trace, portLabel,
    total, checks, rackSummary, errText, parsePorts, portsToText, parseLinks, linksToText, parseOutlets, outletsToText, parsePhase, parseLimit,
    calculatePower, current, known, powerReport, powerLabel, unitLabel, domains, optimizePower, insertTemplate, removeOutlet, phaseKey,
    addAmount, zero, exportCsv, exportPowerJson
  };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else root.BRCore = api;
})(typeof globalThis !== 'undefined' ? globalThis : this);
