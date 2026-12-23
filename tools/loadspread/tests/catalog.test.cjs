// node tools/loadspread/tests/catalog.test.cjs – prüft, dass jeder Katalogeintrag von der Engine angenommen würde.
const assert = require('assert');
require('../catalog.js');
const { devices, distributors } = globalThis.LoadSpreadCatalog;
for (const d of devices) {
  assert.ok(d.name && d.group && d.source, 'Name/Gruppe/Quelle fehlt: ' + d.name);
  assert.ok(d.amps > 0 && Number.isFinite(d.amps), 'Strom ungültig: ' + d.name);
  assert.ok([1, 3].includes(d.phases), 'Phasen ungültig: ' + d.name);
  assert.ok(['unknown', 'estimated'].includes(d.sourceType), 'Status: ' + d.name);
  for (const k of ['show', 'idle']) assert.ok(d[k] >= 0 && d[k] <= 100, k + ': ' + d.name);
}
for (const t of distributors) {
  assert.ok(t.limit > 0 && t.sockets.length > 0, 'Verteiler leer: ' + t.name);
  for (const s of t.sockets) assert.ok([0, 1, 2, 3].includes(s.phase) && s.limit > 0 && s.limit <= t.limit, 'Abgang ungültig: ' + t.name + ' / ' + s.name);
}
console.log(`ok: ${devices.length} Verbraucher, ${distributors.length} Verteiler`);
