// Selbsttests, übertragen aus SelfTest/CableSelfTest/PowerSelfTest der Desktop-App.
// Ausführen: node tests/core.test.js
const assert = require('node:assert/strict');
const C = require('../core.js');
let n = 0;
const t = (name, fn) => { fn(); n++; console.log('ok', name); };

t('rack placement', () => {
  const p = C.emptyProject();
  const d = C.device({ Model: 'Fixture', Units: 2, Depth: 200, Weight: 5, Watts: 50, Ports: [C.port('o', 'OUT', 'XLR', 'Audio', 'OUT', 'Rear'), C.port('i', 'IN', 'XLR', 'Audio', 'IN', 'Rear')] });
  p.Library.push(d);
  const r = p.Racks[0];
  const a = { Id: C.id(), DeviceId: d.Id, Start: 1, Side: 'Front', Locked: false };
  r.Devices.push(a);
  assert.equal(C.canPlace(p, r, d, 2, 'Front'), 'U COLLISION');
  assert.equal(C.canPlace(p, r, d, 11, 'Front'), null);
  assert.notEqual(C.canPlace(p, r, d, 12, 'Front'), null);
  assert.equal(C.canPlace(p, r, d, 1, 'Rear'), null);
  assert.equal(C.canPlace(p, r, Object.assign({}, d, { Depth: 400 }), 1, 'Rear'), 'DEPTH COLLISION');
  const b = { Id: C.id(), DeviceId: d.Id, Start: 3, Side: 'Front', Locked: false };
  r.Devices.push(b);
  const c = { Id: C.id(), A: a.Id, AP: 'o', B: b.Id, BP: 'i', Kind: 'XLR', Length: 1, Measured: false, Number: null, Group: null, Color: null };
  assert.equal(C.cableError(p, c), null);
  p.Cables.push(c);
  assert.equal(C.cableError(p, Object.assign({}, c, { Id: C.id() })), 'PORT OCCUPIED');
  assert.ok(C.total([10, null], 'W').includes('?'));
  const back = C.normalizeProject(JSON.parse(JSON.stringify(p)));
  assert.equal(back.Cables.length, 1);
  assert.ok(C.exportCsv(p).includes('Fixture'));
});

t('cable gender, trace, numbers', () => {
  const p = C.emptyProject();
  const d = C.device({ Model: 'Pass-through', Ports: [C.port('a', 'A', 'XLR', 'Audio', 'I/O', 'Front', 'Female', 0.2, 0.3), C.port('b', 'B', 'XLR', 'Audio', 'I/O', 'Rear', 'Male')], Links: [{ A: 'a', B: 'b', Active: false }] });
  p.Library.push(d);
  const a = { Id: C.id(), DeviceId: d.Id, Start: 1, Side: 'Front', Locked: false };
  const b = { Id: C.id(), DeviceId: d.Id, Start: 2, Side: 'Front', Locked: false };
  p.Racks[0].Devices.push(a, b);
  const c = { Id: C.id(), A: a.Id, AP: 'b', B: b.Id, BP: 'a', Kind: 'XLR', Length: null, Measured: false, Number: C.nextNumber(p, 'Audio'), Group: 'Trunk A', Color: null };
  assert.equal(C.cableError(p, c), null);
  assert.equal(C.cableError(p, Object.assign({}, c, { AP: 'a' })), 'GENDER MISMATCH');
  p.Cables.push(c);
  let tr = C.trace(p, a.Id, 'a');
  assert.ok(tr.ports.has(tr.key(b.Id, 'b')));
  assert.notEqual(C.nextNumber(p, 'Audio'), c.Number);
  const legacy = C.normalizeProject({ Name: 'x', Format: 1, Racks: [{ Id: 'r', Name: 'R', Units: 2, Width: 482.6, Depth: 500, Devices: [] }], Cables: [],
    Library: [{ Id: 'd', Model: 'Old', Units: 1, Width: 482.6, Ports: [{ Id: 'old', Name: 'Old', Connector: 'XLR', Signal: 'Audio', Direction: 'I/O', Side: 'Rear' }] }] });
  assert.ok(C.validPort(legacy.Library[0].Ports[0]));
  p.Library[0] = Object.assign({}, d, { Links: [{ A: 'a', B: 'b', Active: true }] });
  tr = C.trace(p, b.Id, 'b');
  assert.ok(!tr.ports.has(tr.key(b.Id, 'a')), 'active reverse trace');
  tr = C.trace(p, a.Id, 'a');
  assert.ok(tr.ports.has(tr.key(b.Id, 'b')), 'active forward trace');
  C.validate(C.clone(p));
  assert.ok(!C.validPort(Object.assign({}, d.Ports[0], { X: 2 })));
  // camelCase-Dateien werden ebenfalls gelesen
  const cc = C.normalizeProject({ name: 'cc', format: 1, racks: [{ id: 'r', name: 'R', units: 2, width: 482.6, depth: 500, devices: [] }], library: [], cables: [] });
  assert.equal(cc.Racks[0].Units, 2);
});

function powerProject() {
  let p = C.emptyProject();
  const d = C.device({ Id: 'd', Model: 'Dual fixture', Power: C.powerProfile({ Mode: 'Redundant', TypicalW: 100, MaxW: 460, Pf: 1, ShareA: 0.5, ConnectorA: 'IEC', ConnectorB: 'IEC' }) });
  p.Library.push(d);
  p.Racks[0].Devices.push({ Id: 'u', DeviceId: 'd', Start: 1, Side: 'Front', Locked: false });
  const x = C.emptyPlan();
  x.Feeds.push({ Id: 'a', Name: 'A', Domain: 'A', Voltage: 230, PhaseLimitA: 16 }, { Id: 'b', Name: 'B', Domain: 'B', Voltage: 230, PhaseLimitA: 16 });
  x.Outlets.push({ Id: 'oa', FeedId: 'a', Name: 'A1', Phase: 1, LimitA: 16, FixedPhase: true, Connector: 'IEC', Distribution: '', PinNote: '' },
    { Id: 'ob', FeedId: 'b', Name: 'B1', Phase: 2, LimitA: 16, FixedPhase: false, Connector: 'IEC', Distribution: '', PinNote: '' });
  x.Assignments.push({ UnitId: 'u', A: 'oa', B: 'ob' });
  p.Power = x;
  return { p, d, x };
}

t('power', () => {
  const { p, d, x } = powerProject();
  C.validatePower(p);
  assert.ok(Math.abs(C.calculatePower(p).outlets.oa.Amps - 1) < 1e-9, 'normal share');
  assert.ok(Math.abs(C.calculatePower(p, 'A').outlets.ob.Amps - 2) < 1e-9, 'failover full load');
  x.Outlets[1].LimitA = 1.5;
  assert.ok(C.calculatePower(p, 'A').warnings.some((s) => s.startsWith('ÜBERLAST')), 'failover overload');
  p.Library[0] = Object.assign({}, d, { Power: Object.assign({}, d.Power, { Pf: null }) });
  assert.equal(C.calculatePower(p).outlets.oa.UnknownCurrent, 1, 'unknown PF');
  p.Library[0] = Object.assign({}, d, { Power: Object.assign({}, d.Power, { Mode: 'Shared' }) });
  const r = C.calculatePower(p, 'A');
  assert.ok(r.offline === 1 && r.outlets.ob.UnknownCurrent === 1, 'shared failure');
  p.Library[0] = d;
  x.Outlets[1].LimitA = 16;
  assert.equal(C.optimizePower(p).Outlets[0].Phase, 1, 'fixed phase');
  assert.equal(C.normalizeProject(C.clone(p)).Power.Assignments.length, 1, 'power serialization');
  const amount = C.addAmount(C.zero(), 100, 230, 0.5, 230, 1);
  assert.ok(amount.VA === 460 && amount.Amps === 2, 'VA and PF');
  x.Assignments.push({ UnitId: 'u', A: 'oa', B: null });
  assert.throws(() => C.validatePower(p), /Zuordnung/);
});

t('optimizer balances movable outlets', () => {
  let p = C.emptyProject();
  p.Racks[0].Units = 20;
  const d = C.device({ Id: 'd', Model: 'Amp', Power: C.powerProfile({ Mode: 'Single', TypicalW: 500, MaxW: 920, Pf: 1, ConnectorA: 'Schuko' }) });
  p.Library.push(d);
  const x = C.emptyPlan();
  x.Feeds.push({ Id: 'f', Name: 'CEE 32', Domain: 'A', Voltage: 230, PhaseLimitA: 32 });
  for (let i = 0; i < 3; i++) {
    p.Racks[0].Devices.push({ Id: 'u' + i, DeviceId: 'd', Start: 1 + i, Side: 'Front', Locked: false });
    x.Outlets.push({ Id: 'o' + i, FeedId: 'f', Name: 'O' + i, Phase: 1, LimitA: 16, FixedPhase: false, Connector: 'Schuko', Distribution: '', PinNote: '' });
    x.Assignments.push({ UnitId: 'u' + i, A: 'o' + i, B: null });
  }
  p.Power = x;
  const y = C.optimizePower(p);
  assert.deepEqual(y.Outlets.map((o) => o.Phase).sort(), [1, 2, 3]);
});

t('templates and parsers', () => {
  const outs = C.parseOutlets('OUT 01|L1||Harting|Kanal 1\nOUT 02|L2|16|Harting|Kanal 2');
  assert.equal(outs[1].LimitA, 16);
  const tpl = { Id: 't', Name: 'Plugbox', Input: 'CEE 16', Outputs: outs };
  const plan = C.emptyPlan();
  plan.Feeds.push({ Id: 'f', Name: 'F', Domain: 'A', Voltage: 230, PhaseLimitA: null });
  const x = C.insertTemplate(plan, tpl, 'f', 'PB1');
  assert.equal(x.Outlets.length, 2);
  assert.throws(() => C.insertTemplate(x, tpl, 'f', 'PB1'));
  const y = C.removeOutlet(Object.assign(x, { Assignments: [{ UnitId: 'u', A: x.Outlets[0].Id, B: null }] }), x.Outlets[0].Id);
  assert.equal(y.Assignments.length, 0);
  const ports = C.parsePorts('IN 1|XLR|Analog Audio|IN|Front\nOUT 1|XLR|Analog Audio|OUT|Rear');
  assert.equal(ports.length, 2);
  assert.throws(() => C.parsePorts('IN 1|XLR|Analog Audio|IN|Top'));
  assert.equal(C.parseLinks('IN 1|OUT 1|passive', ports)[0].A, ports[0].Id);
  assert.equal(C.normalizeTemplates([tpl]).length, 1);
});

console.log(n + ' Testgruppen bestanden');
