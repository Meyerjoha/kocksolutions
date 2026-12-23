/* BlackRack Web – Oberfläche: Grundgerüst, Speicherung, Dialoge, Bibliothek, Rack-Editor.
   Kabel-, Strom- und Prüfansicht folgen in cable.js, power.js, report.js. */
(function () {
  'use strict';
  const C = window.BRCore, SAMPLES = window.BRSamples;
  // Eingebettet als Reiter der Website: Wurzel ist der Shadow-Root des Reiters, sonst das Dokument.
  const HOST = window.KSTools ? window.KSTools.host('blackrack') : null;
  const DOC = HOST ? HOST.root : document, BODY = HOST ? HOST.body : document.body;
  const BR = window.BR = { C, views: {}, DOC };

  /* ---------- Hilfen ---------- */
  const $ = (sel, el = DOC) => el.querySelector(sel);
  const $$ = (sel, el = DOC) => Array.from(el.querySelectorAll(sel));
  const r1 = (v) => Math.round(v * 10) / 10;
  const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (ch) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[ch]));
  const has = C.has;
  const fmtN = (v, unit = '') => (has(v) ? C.fmt(v) + (unit ? ' ' + unit : '') : '?');
  function hash(s) { let h = 0; for (const ch of String(s)) h = (h * 31 + ch.charCodeAt(0)) | 0; return Math.abs(h); }
  const catColor = (c) => `hsl(${hash(c || 'x') % 360} 30% 30%)`;
  const sigColor = (s) => `hsl(${(hash(String(s).toLowerCase()) * 7) % 360} 65% 62%)`;
  const sideDe = (s) => (s === 'Front' ? 'Front' : 'Rück');
  function num(v, label, opt = true) {
    const s = String(v ?? '').trim().replace(',', '.');
    if (!s) { if (opt) return null; throw new Error(label + ': Pflichtfeld'); }
    const n = Number(s);
    if (!Number.isFinite(n) || n < 0) throw new Error(label + ': ungültige Zahl');
    return n;
  }
  function int(v, label, min = 1, max = 100) {
    const n = Number(String(v).trim());
    if (!Number.isInteger(n) || n < min || n > max) throw new Error(`${label}: ganze Zahl ${min}–${max} erwartet`);
    return n;
  }
  const req = (v, label) => { const s = String(v ?? '').trim(); if (!s) throw new Error(label + ': Pflichtfeld'); return s; };
  const imgSrc = (b64) => {
    if (!b64) return null;
    if (b64.startsWith('data:')) return b64;
    const mime = b64.startsWith('/9j/') ? 'image/jpeg' : b64.startsWith('iVBOR') ? 'image/png' : b64.startsWith('UklGR') ? 'image/webp' : 'image/png';
    return `data:${mime};base64,${b64}`;
  };
  Object.assign(BR, { $, $$, esc, fmtN, catColor, sigColor, sideDe, num, int, req, imgSrc, hash });

  /* ---------- Zustand ---------- */
  const S = BR.S = {
    p: C.emptyProject(), view: 'rack', rackId: null, unitId: null, libSel: null, armed: null,
    cable: { pending: null, trace: null, signal: '', group: '' }, power: { scenario: '' }, globalLib: [], libFilter: '', libOpen: { sample: false, adamhall: false }, libGroupBy: 'type', view3d: false
  };
  let undo = [], redo = [];

  function toast(msg, err = false) {
    const t = document.createElement('div');
    t.className = 'toast' + (err ? ' err' : '');
    t.setAttribute('role', err ? 'alert' : 'status');
    t.textContent = msg;
    BODY.append(t);
    setTimeout(() => t.remove(), err ? 5200 : 2600);
  }
  BR.toast = toast;

  BR.commit = function commit(fn) {
    const before = JSON.stringify(S.p);
    try {
      fn(S.p);
      C.validate(S.p);
    } catch (e) {
      S.p = JSON.parse(before);
      toast(e.message || String(e), true);
      render();
      return false;
    }
    undo.push(before);
    if (undo.length > 60) undo.shift();
    redo = [];
    afterChange();
    return true;
  };
  function setProject(p, resetHistory = true) {
    S.p = p;
    if (resetHistory) { undo = []; redo = []; }
    S.rackId = p.Racks[0] ? p.Racks[0].Id : null;
    S.unitId = null; S.armed = null; S.cable.pending = null; S.cable.trace = null; S.power.scenario = '';
    afterChange();
  }
  BR.setProject = setProject;
  function doUndo() { if (!undo.length) return; redo.push(JSON.stringify(S.p)); S.p = JSON.parse(undo.pop()); afterChange(); }
  function doRedo() { if (!redo.length) return; undo.push(JSON.stringify(S.p)); S.p = JSON.parse(redo.pop()); afterChange(); }
  function afterChange() {
    if (!S.p.Racks.some((r) => r.Id === S.rackId)) S.rackId = S.p.Racks[0] && S.p.Racks[0].Id;
    if (S.unitId && !C.unitById(S.p, S.unitId)) S.unitId = null;
    scheduleSave();
    render();
  }

  /* ---------- Speicherung (IndexedDB, Ausweichlösung localStorage) ---------- */
  const store = {
    db: null,
    open() {
      return new Promise((resolve) => {
        try {
          const rq = indexedDB.open('blackrack', 1);
          rq.onupgradeneeded = () => rq.result.createObjectStore('kv');
          rq.onsuccess = () => { this.db = rq.result; resolve(); };
          rq.onerror = () => resolve();
        } catch (e) { resolve(); }
      });
    },
    get(k) {
      if (!this.db) { try { return Promise.resolve(localStorage.getItem('blackrack:' + k)); } catch (e) { return Promise.resolve(null); } }
      return new Promise((resolve) => {
        const rq = this.db.transaction('kv').objectStore('kv').get(k);
        rq.onsuccess = () => resolve(rq.result ?? null);
        rq.onerror = () => resolve(null);
      });
    },
    set(k, v) {
      if (!this.db) { try { localStorage.setItem('blackrack:' + k, v); return Promise.resolve(true); } catch (e) { return Promise.resolve(false); } }
      return new Promise((resolve) => {
        const tx = this.db.transaction('kv', 'readwrite');
        tx.objectStore('kv').put(v, k);
        tx.oncomplete = () => resolve(true);
        tx.onerror = () => resolve(false);
      });
    }
  };
  let saveTimer = null;
  function scheduleSave() {
    clearTimeout(saveTimer);
    saveTimer = setTimeout(async () => {
      const ok = await store.set('autosave', JSON.stringify(S.p));
      const st = $('#status');
      st.textContent = ok ? 'Automatisch gespeichert ' + new Date().toLocaleTimeString('de-DE', { hour: '2-digit', minute: '2-digit' }) : 'Automatisches Speichern fehlgeschlagen (Speicher voll?)';
      st.classList.toggle('err', !ok);
    }, 700);
  }
  BR.saveGlobalLib = () => store.set('library', JSON.stringify(S.globalLib));

  function download(name, text, type = 'application/json') {
    const blob = new Blob([text], { type });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = name;
    document.body.append(a);
    a.click();
    setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 500);
  }
  BR.download = download;
  const safeName = (s) => String(s || 'projekt').replace(/[\\/:*?"<>|]+/g, '_').trim() || 'projekt';
  BR.safeName = safeName;

  function pickFile(accept) {
    return new Promise((resolve) => {
      const inp = $('#fileInput');
      inp.value = '';
      inp.accept = accept;
      inp.onchange = () => resolve(inp.files && inp.files[0] ? inp.files[0] : null);
      inp.click();
    });
  }
  BR.pickFile = pickFile;

  async function openAnyFile() {
    const f = await pickFile('.rackforge,.racklibrary,.rackpower,.json');
    if (!f) return;
    let data;
    try { data = JSON.parse(await f.text()); } catch (e) { toast('Datei ist kein gültiges JSON', true); return; }
    try {
      if (Array.isArray(data)) {
        const first = data[0] ? Object.keys(data[0]).map((k) => k.toLowerCase()) : [];
        if (first.includes('outputs')) return BR.importTemplates(data);
        return importLibrary(data);
      }
      const p = C.normalizeProject(data);
      if (!(await confirmBox('Aktuelles Projekt durch „' + p.Name + '“ ersetzen? Du kannst das mit Strg+Z nicht rückgängig machen; speichere vorher, falls nötig.'))) return;
      setProject(p);
      toast('Geöffnet: ' + f.name);
    } catch (e) { toast(e.message, true); }
  }
  function importLibrary(data) {
    const devs = C.normalizeLibrary(data);
    for (const d of devs) {
      const i = S.globalLib.findIndex((x) => x.Id === d.Id);
      if (i >= 0) S.globalLib[i] = d; else S.globalLib.push(d);
    }
    BR.saveGlobalLib();
    render();
    toast(devs.length + ' Geräte in „Meine Geräte“ importiert');
  }
  function exportLibrary() {
    const list = S.p.Library.concat(S.globalLib.filter((g) => !S.p.Library.some((x) => x.Id === g.Id)));
    download(safeName(S.p.Name) + '.racklibrary', JSON.stringify(list, null, 2));
  }
  BR.exportLibrary = exportLibrary;
  const saveProject = () => download(safeName(S.p.Name) + '.rackforge', JSON.stringify(S.p, null, 2));
  BR.saveProject = saveProject;

  /* ---------- Dialoge ---------- */
  // fields: {k,label,type:text|number|textarea|select|checkbox|info,value,options:[[v,l]],full,hint,placeholder}
  function form(title, fields, opts = {}) {
    return new Promise((resolve) => {
      const dlg = document.createElement('dialog');
      dlg.className = 'br-dialog' + (opts.wide ? ' wide' : '');
      const field = (f) => {
        const cls = f.full || f.type === 'textarea' || f.type === 'info' ? ' class="full"' : '';
        if (f.type === 'info') return `<div class="full hint">${f.html ?? esc(f.value)}</div>`;
        if (f.type === 'checkbox') return `<label class="check${f.full ? ' full' : ''}"><input type="checkbox" name="${f.k}" ${f.value ? 'checked' : ''}> ${esc(f.label)}</label>`;
        let input;
        if (f.type === 'textarea') input = `<textarea name="${f.k}" rows="${f.rows || 6}" placeholder="${esc(f.placeholder || '')}">${esc(f.value ?? '')}</textarea>`;
        else if (f.type === 'select') input = `<select name="${f.k}">${f.options.map(([v, l]) => `<option value="${esc(v)}" ${String(v) === String(f.value ?? '') ? 'selected' : ''}>${esc(l)}</option>`).join('')}</select>`;
        else input = `<input name="${f.k}" type="${f.type === 'number' ? 'text' : f.type || 'text'}" ${f.type === 'number' ? 'inputmode="decimal"' : ''} value="${esc(f.value ?? '')}" placeholder="${esc(f.placeholder || '')}" ${f.list ? `list="${f.list}"` : ''}>`;
        return `<label${cls}>${esc(f.label)}${input}${f.hint ? `<span class="hint">${esc(f.hint)}</span>` : ''}</label>`;
      };
      dlg.innerHTML = `<form class="dlg" method="dialog" novalidate>
        <div class="dlg-head">${esc(title)}</div>
        <div class="dlg-body">${fields.map(field).join('')}${opts.bodyHtml || ''}</div>
        <div class="dlg-err" role="alert"></div>
        <div class="dlg-foot">${(opts.extra || []).map((b, i) => `<button type="button" class="${b.cls || ''}" data-extra="${i}" style="margin-right:auto">${esc(b.label)}</button>`).join('')}
          ${opts.noCancel ? '' : '<button type="button" data-cancel>Abbrechen</button>'}<button type="submit" class="primary">${esc(opts.ok || 'Übernehmen')}</button></div>
      </form>`;
      BODY.append(dlg);
      const frm = $('form', dlg);
      const values = () => {
        const v = {};
        for (const f of fields) {
          if (!f.k) continue;
          const el = frm.elements[f.k];
          if (!el) continue;
          v[f.k] = f.type === 'checkbox' ? el.checked : el.value;
        }
        return v;
      };
      let done = false;
      const finish = (r) => { if (done) return; done = true; dlg.close(); dlg.remove(); resolve(r); };
      frm.addEventListener('submit', (e) => {
        e.preventDefault();
        const v = values();
        try { if (opts.check) opts.check(v, dlg); finish(v); } catch (err) { $('.dlg-err', dlg).textContent = err.message || String(err); }
      });
      $('[data-cancel]', dlg) && $('[data-cancel]', dlg).addEventListener('click', () => finish(null));
      dlg.addEventListener('cancel', (e) => { e.preventDefault(); finish(null); });
      $$('[data-extra]', dlg).forEach((b) => b.addEventListener('click', async () => {
        const ex = opts.extra[Number(b.dataset.extra)];
        try { const r = await ex.run(values(), dlg); if (r !== false) finish({ __extra: Number(b.dataset.extra) }); } catch (err) { $('.dlg-err', dlg).textContent = err.message; }
      }));
      if (opts.onOpen) opts.onOpen(dlg, frm);
      dlg.showModal();
      const first = $('input:not([type=checkbox]),textarea,select', dlg);
      if (first && !opts.noFocus) first.focus();
    });
  }
  BR.form = form;
  const confirmBox = (text, ok = 'Ja') => form('Bestätigen', [{ type: 'info', value: text }], { ok, noFocus: true }).then((v) => !!v);
  BR.confirmBox = confirmBox;

  /* ---------- Bibliothek ---------- */
  function libraryEntries() {
    const inProj = new Set(S.p.Library.map((d) => d.Id));
    const glob = S.globalLib.filter((d) => !inProj.has(d.Id));
    const globIds = new Set(S.globalLib.map((d) => d.Id));
    const samples = SAMPLES.sampleDevices().filter((d) => !inProj.has(d.Id) && !globIds.has(d.Id));
    const common = commonDevices().filter((d) => !inProj.has(d.Id) && !globIds.has(d.Id));
    const ah = adamHall().filter((d) => !inProj.has(d.Id) && !globIds.has(d.Id));
    return [['Im Projekt', 'proj', S.p.Library], ['Meine Geräte', 'global', glob], ['Gängige Geräte', 'common', common], ['Adam Hall 19" Parts', 'adamhall', ah], ['Beispielgeräte (Demo)', 'sample', samples]];
  }
  let commonCache = null, ahCache = null;
  const commonDevices = () => commonCache || (commonCache = window.BRDevices ? window.BRDevices.commonDevices() : []);
  const adamHall = () => ahCache || (ahCache = window.BRDevices && window.BRDevices.adamHallParts ? window.BRDevices.adamHallParts() : []);
  function findAnyDevice(id) {
    return S.p.Library.find((d) => d.Id === id) || S.globalLib.find((d) => d.Id === id) || commonDevices().find((d) => d.Id === id) || adamHall().find((d) => d.Id === id) || SAMPLES.sampleDevices().find((d) => d.Id === id) || null;
  }
  // Gruppen der Bibliothek: nach Gerätetyp (Standard) oder Hersteller
  const TYPE_OF = { Stagebox: 'Stageboxen & I/O', Mischpult: 'Mischpulte', Funk: 'Funk & In-Ear', 'Verstärker': 'Verstärker', Prozessor: 'Signalprozessoren', Netzwerk: 'Netzwerk',
    Licht: 'Licht & DMX', Video: 'Video', Intercom: 'Intercom', Strom: 'Strom & USV', 'Zubehör': 'Rackzubehör' };
  const TYPE_ORDER = ['Mischpulte', 'Stageboxen & I/O', 'Funk & In-Ear', 'Verstärker', 'Signalprozessoren', 'Netzwerk', 'Licht & DMX', 'Video', 'Intercom', 'Strom & USV', 'Rackzubehör',
    'Schubladen', 'Fachböden', 'Blindplatten', 'Lüftung & Lüfter', 'Sonderblenden', 'Rackboxen', 'Rackleuchten', 'Stromverteiler'];
  const typeGroup = (d) => d.Group || TYPE_OF[d.Category] || d.Category || 'Sonstiges';
  function groupItems(items, by) {
    const key = by === 'maker' ? (d) => d.Manufacturer || 'Ohne Hersteller' : typeGroup;
    const names = [...new Set(items.map(key))];
    const rank = (n) => { const i = TYPE_ORDER.indexOf(n); return i < 0 ? 999 : i; };
    names.sort((a, b) => by === 'maker' ? a.localeCompare(b, 'de') : rank(a) - rank(b) || a.localeCompare(b, 'de'));
    return names.map((n) => [n, items.filter((d) => key(d) === n)]);
  }
  BR.typeGroup = typeGroup;
  // kleine Frontansicht für Bibliothek und Eigenschaften
  function thumb(d, width = 132, side = 'Front') {
    const w = Math.min(482.6, d.Width) * MM, h = d.Units * RH;
    return `<svg class="thumb" viewBox="-1 -1 ${r1(RW + 2)} ${r1(h + 2)}" width="${width}" height="${r1(width * (h + 2) / (RW + 2))}" aria-hidden="true">${window.BRFace.face(d, side, 0, 0, MM, h, {})}</svg>`;
  }
  BR.thumb = thumb;
  BR.findAnyDevice = findAnyDevice;
  function ensureInProject(p, devId) {
    let d = p.Library.find((x) => x.Id === devId);
    if (!d) { d = C.clone(findAnyDevice(devId)); if (!d) throw new Error('Gerät nicht gefunden'); p.Library.push(d); }
    return d;
  }
  BR.ensureInProject = ensureInProject;

  function placeDevice(devId, rackId, start, side) {
    let newId = null;
    const ok = BR.commit((p) => {
      const d = ensureInProject(p, devId);
      const r = p.Racks.find((x) => x.Id === rackId);
      if (!start) start = C.firstFree(p, r, d, side);
      if (!start) throw new Error('Kein freier Platz für ' + d.Model + ' (' + sideDe(side) + ')');
      const err = C.canPlace(p, r, d, start, side);
      if (err) throw new Error(d.Model + ': ' + C.errText(err));
      newId = C.id();
      r.Devices.push({ Id: newId, DeviceId: d.Id, Start: start, Side: side, Locked: false });
    });
    if (ok) { S.unitId = newId; render(); }
  }
  BR.placeDevice = placeDevice;

  async function editDevice(devId) {
    const isNew = !devId;
    const d = isNew ? C.device({ Category: 'Audio' }) : C.clone(findAnyDevice(devId));
    const v = await form(isNew ? 'Neues Gerät' : 'Gerät bearbeiten', [
      { k: 'Manufacturer', label: 'Hersteller', value: d.Manufacturer },
      { k: 'Model', label: 'Modell', value: d.Model },
      { k: 'Category', label: 'Kategorie', value: d.Category, list: 'brCats' },
      { k: 'Units', label: 'Höhe in HE', value: d.Units, type: 'number' },
      { k: 'Width', label: 'Breite mm', value: d.Width, type: 'number' },
      { k: 'Depth', label: 'Tiefe mm (optional)', value: d.Depth, type: 'number' },
      { k: 'Weight', label: 'Gewicht kg (optional)', value: d.Weight, type: 'number' },
      { k: 'Watts', label: 'Leistung W (optional, unklassifiziert)', value: d.Watts, type: 'number' },
      { k: 'Heat', label: 'Wärme W (optional)', value: d.Heat, type: 'number' },
      { k: 'Source', label: 'Datenquelle', value: d.Source, placeholder: 'z. B. Datenblatt, gemessen' },
      { k: 'Ports', label: 'Anschlüsse: Name|Stecker|Signal|IN/OUT/I/O|Front/Rear', type: 'textarea', value: C.portsToText(d.Ports), placeholder: 'OUT 1|XLR|Analog Audio|OUT|Rear', rows: 7 },
      { k: 'Links', label: 'Interne Signalwege: Port A|Port B|active/passive', type: 'textarea', value: C.linksToText(d), rows: 3, placeholder: 'IN 1|OUT 1|passive' },
      { type: 'info', value: 'Unbekannte Zahlen leer lassen. Steckertyp und Signal müssen auf beiden Kabelseiten gleich geschrieben sein. Steckergeschlecht und Bildpositionen setzt du über „Anschlusspositionen“.' }
    ], {
      wide: true,
      bodyHtml: '<datalist id="brCats"><option>Audio</option><option>Licht</option><option>Video</option><option>Netzwerk</option><option>Strom</option><option>Passiv</option></datalist>',
      check: (v) => {
        const ports = C.parsePorts(v.Ports, d.Ports);
        const n = Object.assign({}, d, {
          Manufacturer: v.Manufacturer.trim(), Model: req(v.Model, 'Modell'), Category: v.Category.trim(), Units: int(v.Units, 'HE'),
          Width: num(v.Width, 'Breite', false), Depth: num(v.Depth, 'Tiefe'), Weight: num(v.Weight, 'Gewicht'), Watts: num(v.Watts, 'Leistung'), Heat: num(v.Heat, 'Wärme'),
          Source: v.Source.trim() || null, Ports: ports
        });
        n.Links = C.parseLinks(v.Links, ports);
        if (!(n.Width > 0)) throw new Error('Breite muss positiv sein');
        C.validateDevice(n);
        const lost = S.p.Cables.filter((c) => [[c.A, c.AP], [c.B, c.BP]].some(([u, pt]) => { const un = C.unitById(S.p, u); return un && un.DeviceId === n.Id && !ports.some((x) => x.Id === pt); }));
        if (lost.length) throw new Error('Entfernte Anschlüsse sind noch verkabelt: ' + lost.map((c) => C.cableNumber(S.p, c)).join(', '));
        d.__next = n;
      }
    });
    if (!v) return;
    const n = d.__next; delete n.__next;
    const ok = BR.commit((p) => {
      const i = p.Library.findIndex((x) => x.Id === n.Id);
      if (i >= 0) p.Library[i] = n; else p.Library.push(n);
      for (const r of p.Racks) for (const u of r.Devices.filter((x) => x.DeviceId === n.Id)) {
        const err = C.canPlace(p, r, n, u.Start, u.Side, u.Id);
        if (err) throw new Error(`Passt nicht mehr an ${r.Name} U${u.Start}: ${C.errText(err)}`);
      }
    });
    if (ok) { upsertGlobal(n, isNew); S.libSel = n.Id; render(); }
  }
  BR.editDevice = editDevice;
  function upsertGlobal(n, add) {
    const gi = S.globalLib.findIndex((x) => x.Id === n.Id);
    if (gi >= 0) S.globalLib[gi] = C.clone(n); else if (add) S.globalLib.push(C.clone(n)); else return;
    BR.saveGlobalLib();
  }
  BR.upsertGlobal = upsertGlobal;

  async function deleteDevice(devId) {
    const d = findAnyDevice(devId);
    if (C.allUnits(S.p).some((u) => u.DeviceId === devId)) { toast('„' + d.Model + '“ ist noch eingebaut. Erst aus den Racks entfernen.', true); return; }
    const inGlobal = S.globalLib.some((x) => x.Id === devId);
    const inProj = S.p.Library.some((x) => x.Id === devId);
    if (!inGlobal && !inProj) { toast('Beispielgeräte lassen sich nicht löschen.'); return; }
    if (!(await confirmBox('„' + d.Model + '“ aus ' + (inProj && inGlobal ? 'Projekt und „Meine Geräte“' : inProj ? 'dem Projekt' : '„Meine Geräte“') + ' löschen?'))) return;
    if (inProj) BR.commit((p) => { p.Library = p.Library.filter((x) => x.Id !== devId); });
    if (inGlobal) { S.globalLib = S.globalLib.filter((x) => x.Id !== devId); BR.saveGlobalLib(); }
    S.libSel = null;
    render();
  }

  async function editProfile(devId) {
    const d = findAnyDevice(devId);
    const pr = d.Power || C.powerProfile({ Mode: '' });
    const v = await form('Stromprofil: ' + d.Model, [
      { k: 'Mode', label: 'Art', type: 'select', value: d.Power ? pr.Mode : '', options: [['', 'Kein Profil (unvollständig)'], ['Single', 'Single – ein Netzteil'], ['Shared', 'Shared – zwei notwendige Netzteile'], ['Redundant', 'Redundant – jedes Netzteil trägt 100 %'], ['Passive', 'Passiv – kein Verbraucher']] },
      { k: 'TypicalW', label: 'Typische Gesamtwirkleistung W', value: pr.TypicalW, type: 'number' },
      { k: 'MaxW', label: 'Maximale Gesamtwirkleistung W', value: pr.MaxW, type: 'number' },
      { k: 'Pf', label: 'Leistungsfaktor PF (0,001–1)', value: pr.Pf, type: 'number' },
      { k: 'ShareA', label: 'Anteil Netzteil A im Normalbetrieb (0–1)', value: pr.ShareA, type: 'number' },
      { k: 'ConnectorA', label: 'Stecker Netzteil A', value: pr.ConnectorA, placeholder: 'z. B. Schuko' },
      { k: 'ConnectorB', label: 'Stecker Netzteil B', value: pr.ConnectorB },
      { k: 'InrushA', label: 'Einschaltstrom A (nur Doku)', value: pr.InrushA, type: 'number' },
      { type: 'info', value: 'Kein Rückschluss aus dem alten W-Wert. Redundant nur wählen, wenn der Hersteller das wirklich unterstützt.' }
    ], {
      check: (v) => {
        if (!v.Mode) { d.__p = null; return; }
        const n = C.powerProfile({ Mode: v.Mode, TypicalW: num(v.TypicalW, 'Typisch'), MaxW: num(v.MaxW, 'Maximal'), Pf: num(v.Pf, 'PF'), ShareA: num(v.ShareA, 'Anteil A', false),
          ConnectorA: v.ConnectorA.trim(), ConnectorB: v.ConnectorB.trim(), InrushA: num(v.InrushA, 'Einschaltstrom') });
        if (!C.validProfile(n)) throw new Error('Profil unplausibel: PF 0,001–1, Anteil 0–1 (Shared: zwischen 0 und 1), typisch ≤ maximal, Passiv ohne Leistung.');
        d.__p = n;
      }
    });
    if (!v) return;
    const n = d.__p;
    const ok = BR.commit((p) => { ensureInProject(p, devId).Power = n; });
    if (ok) upsertGlobal(S.p.Library.find((x) => x.Id === devId), false);
  }
  BR.editProfile = editProfile;

  async function loadImage(devId, side) {
    const f = await pickFile('image/png,image/jpeg');
    if (!f) return;
    if (f.size > 12 * 1024 * 1024) { toast('Bild ist größer als 12 MB', true); return; }
    try {
      const b64 = await shrinkImage(f);
      const ok = BR.commit((p) => { ensureInProject(p, devId)[side] = b64; });
      if (ok) { upsertGlobal(S.p.Library.find((x) => x.Id === devId), false); toast((side === 'Front' ? 'Frontbild' : 'Rückbild') + ' geladen'); }
    } catch (e) { toast('Bild konnte nicht gelesen werden', true); }
  }
  function shrinkImage(file) {
    return new Promise((resolve, reject) => {
      const url = URL.createObjectURL(file);
      const img = new Image();
      img.onload = () => {
        const max = 1600;
        const scale = Math.min(1, max / Math.max(img.naturalWidth, img.naturalHeight));
        if (scale === 1 && file.size < 1.5 * 1024 * 1024) {
          const fr = new FileReader();
          fr.onload = () => { URL.revokeObjectURL(url); resolve(String(fr.result).split(',')[1]); };
          fr.onerror = reject;
          fr.readAsDataURL(file);
          return;
        }
        const cv = document.createElement('canvas');
        cv.width = Math.round(img.naturalWidth * scale); cv.height = Math.round(img.naturalHeight * scale);
        cv.getContext('2d').drawImage(img, 0, 0, cv.width, cv.height);
        URL.revokeObjectURL(url);
        resolve(cv.toDataURL('image/jpeg', 0.85).split(',')[1]);
      };
      img.onerror = () => { URL.revokeObjectURL(url); reject(new Error('img')); };
      img.src = url;
    });
  }

  async function portEditor(devId) {
    const d = C.clone(findAnyDevice(devId));
    if (!d.Ports.length) { toast('Das Gerät hat noch keine Anschlüsse. Erst im Geräteeditor anlegen.'); return; }
    let side = d.Ports.some((x) => x.Side === 'Front') ? 'Front' : 'Rear';
    let sel = d.Ports.find((x) => x.Side === side).Id;
    const paint = (dlg) => {
      const box = $('.pe', dlg);
      const img = d[side];
      const ports = d.Ports.filter((x) => x.Side === side);
      if (!ports.some((x) => x.Id === sel)) sel = ports[0] ? ports[0].Id : null;
      const cur = d.Ports.find((x) => x.Id === sel);
      box.innerHTML = `<div class="row">
          <label style="flex-direction:row;align-items:center;gap:6px">Seite <select data-pe="side" style="width:auto"><option value="Front" ${side === 'Front' ? 'selected' : ''}>Front</option><option value="Rear" ${side === 'Rear' ? 'selected' : ''}>Rückseite</option></select></label>
          <label style="flex-direction:row;align-items:center;gap:6px">Anschluss <select data-pe="port" style="width:auto">${ports.map((x) => `<option value="${esc(x.Id)}" ${x.Id === sel ? 'selected' : ''}>${esc(x.Name)} (${esc(x.Connector)})</option>`).join('')}</select></label>
          ${cur ? `<label style="flex-direction:row;align-items:center;gap:6px">Geschlecht <select data-pe="gender" style="width:auto">${[['Unknown', 'unbekannt'], ['Male', 'male'], ['Female', 'female'], ['Genderless', 'geschlechtslos']].map(([v, l]) => `<option value="${v}" ${cur.Gender === v ? 'selected' : ''}>${l}</option>`).join('')}</select></label>
          <button type="button" class="small" data-pe="clear">Position löschen</button>` : ''}
        </div>
        ${img ? `<div class="photo" data-pe="photo"><img alt="${side === 'Front' ? 'Frontbild' : 'Rückbild'}" src="${imgSrc(img)}">${ports.filter((x) => has(x.X)).map((x) => `<i class="pin" style="left:${x.X * 100}%;top:${x.Y * 100}%;background:${sigColor(x.Signal)};${x.Id === sel ? 'border-color:#f2a93b' : ''}"><span>${esc(x.Name)}</span></i>`).join('')}</div>
        <p class="hint">Anschluss wählen, dann auf das Bild klicken. Positionen werden relativ zum Bild gespeichert.</p>`
        : `<p class="hint">Für diese Seite ist kein Bild geladen. Lade es im Rack-Editor (rechts: „${side === 'Front' ? 'Frontbild' : 'Rückbild'} laden“), um Positionen zu setzen. Das Geschlecht kannst du trotzdem festlegen.</p>`}`;
      const on = (k, ev, fn) => { const el = $(`[data-pe="${k}"]`, box); if (el) el.addEventListener(ev, fn); };
      on('side', 'change', (e) => { side = e.target.value; paint(dlg); });
      on('port', 'change', (e) => { sel = e.target.value; paint(dlg); });
      on('gender', 'change', (e) => { cur.Gender = e.target.value; });
      on('clear', 'click', () => { cur.X = null; cur.Y = null; paint(dlg); });
      on('photo', 'click', (e) => {
        if (!cur) return;
        const r = $('img', box).getBoundingClientRect();
        cur.X = Math.round(Math.min(1, Math.max(0, (e.clientX - r.left) / r.width)) * 1000) / 1000;
        cur.Y = Math.round(Math.min(1, Math.max(0, (e.clientY - r.top) / r.height)) * 1000) / 1000;
        const idx = ports.findIndex((x) => x.Id === sel);
        if (ports[idx + 1]) sel = ports[idx + 1].Id;
        paint(dlg);
      });
    };
    const v = await form('Anschlusspositionen / Typ: ' + d.Model, [], { wide: true, bodyHtml: '<div class="pe full"></div>', onOpen: (dlg) => paint(dlg), noFocus: true });
    if (!v) return;
    const ok = BR.commit((p) => {
      const t = ensureInProject(p, devId);
      t.Ports = d.Ports;
      C.validateDevice(t);
    });
    if (ok) upsertGlobal(S.p.Library.find((x) => x.Id === devId), false);
  }
  BR.portEditor = portEditor;

  /* ---------- Rack-Zeichnung (auch für den Druck) ---------- */
  // Maßstab: 19" = 380 px, 1 HE = 44,45 mm → 35 px (echte Proportionen)
  const RW = 380, MM = RW / 482.6, RH = 44.45 * MM, RL = 40, RT = 16;
  function rackSvg(p, r, side, o = {}) {
    const H = RH, W = RW, L = RL, T = RT;
    const F = window.BRFace;
    const height = T * 2 + r.Units * H;
    const width = L + W + 22;
    const pr = !!o.print;
    const yOf = (start, units) => T + (r.Units - start - units + 1) * H;
    let s = `<svg class="rack-svg" data-rack="${esc(r.Id)}" data-side="${side}" viewBox="0 0 ${r1(width)} ${r1(height)}" width="${r1(width * (o.scale || 1))}" height="${r1(height * (o.scale || 1))}" role="img" aria-label="${esc(r.Name)} ${side === 'Front' ? 'Frontansicht' : 'Rückansicht'}">`;
    s += F.defs();
    // Gehäuse, Innenraum und Profilschienen
    s += `<rect x="${L - 12}" y="0" width="${W + 24}" height="${r1(height)}" rx="5" fill="${pr ? '#2b2d31' : '#16171a'}" stroke="#000"/>`;
    s += `<rect x="${L - 12}" y="0" width="${W + 24}" height="${T - 3}" rx="4" fill="#24262a"/><rect x="${L - 12}" y="${r1(height - T + 3)}" width="${W + 24}" height="${T - 3}" rx="4" fill="#24262a"/>`;
    s += `<rect x="${L}" y="${T}" width="${W}" height="${r1(r.Units * H)}" fill="url(#br-void)"/>`;
    const rail = 15.9 * MM;
    for (const rx of [L, L + W - rail]) {
      s += `<rect x="${r1(rx)}" y="${T}" width="${r1(rail)}" height="${r1(r.Units * H)}" fill="url(#br-rail)"/>`;
      for (let i = 0; i < r.Units; i++) for (const hy of [6.35, 22.25, 38.1])
        s += `<rect x="${r1(rx + rail / 2 - 2.7)}" y="${r1(T + i * H + hy * MM - 2.7)}" width="5.4" height="5.4" rx=".6" fill="#0a0a0b"/>`;
    }
    for (let i = 1; i <= r.Units; i++) {
      const y = T + (r.Units - i) * H;
      s += `<rect class="slot" data-u="${i}" x="${L}" y="${r1(y)}" width="${W}" height="${r1(H)}"/>`;
      s += `<line x1="${L - 12}" x2="${L - 4}" y1="${r1(y + H)}" y2="${r1(y + H)}" stroke="#3a3d43"/>`;
      s += `<text x="${L - 16}" y="${r1(y + H / 2 + 4)}" text-anchor="end" font-family="JetBrains Mono,monospace" font-size="10" fill="${pr ? '#555' : '#7d828c'}">${String(i).padStart(2, '0')}</text>`;
    }
    // Geräte der Gegenseite als Umriss (Tiefe)
    for (const u of r.Devices.filter((x) => x.Side !== side)) {
      const d = C.get(p, u);
      const y = yOf(u.Start, d.Units);
      s += `<rect x="${r1(L + rail + 2)}" y="${r1(y + 3)}" width="${r1(W - 2 * rail - 4)}" height="${r1(d.Units * H - 6)}" rx="2" fill="#000" fill-opacity=".25" stroke="#4a4e56" stroke-dasharray="4 4" pointer-events="none"><title>${esc(d.Model)} (andere Seite)</title></rect>`;
    }
    for (const u of r.Devices.filter((x) => x.Side === side)) {
      const d = C.get(p, u);
      const y = yOf(u.Start, d.Units);
      const h = d.Units * H - 1.2;
      const w = Math.min(482.6, d.Width) * MM;
      const bad = C.canPlace(p, r, d, u.Start, u.Side, u.Id);
      const img = side === 'Front' ? d.Front : d.Rear;
      s += `<g class="unit${u.Locked ? ' locked' : ''}${o.sel === u.Id ? ' sel' : ''}${bad ? ' bad' : ''}" data-unit="${esc(u.Id)}" transform="translate(0 ${r1(y + 0.6)})" tabindex="${pr ? -1 : 0}" role="button" aria-label="${esc(d.Model)} U${u.Start}">`;
      if (w < W - 1) s += `<rect x="${L}" y="${r1(h - 4)}" width="${W}" height="4" fill="url(#br-metal-v)" opacity=".8"/>`;
      if (img) {
        s += `<rect x="${L}" y="0" width="${r1(w)}" height="${r1(h)}" rx="2" fill="#111"/><image href="${imgSrc(img)}" x="${L}" y="0" width="${r1(w)}" height="${r1(h)}" preserveAspectRatio="none"/>`;
        for (const pt of d.Ports.filter((x) => x.Side === side && has(x.X))) s += `<circle cx="${r1(L + pt.X * w)}" cy="${r1(pt.Y * h)}" r="3.5" fill="${sigColor(pt.Signal)}" stroke="#000"><title>${esc(pt.Name)}</title></circle>`;
      } else {
        s += F.face(d, side, L, 0, MM, h, {});
      }
      if (u.Locked) s += `<text x="${r1(L + w - 22)}" y="13" font-size="11">🔒</text>`;
      s += `<rect class="body" x="${L}" y="0" width="${r1(w)}" height="${r1(h)}" rx="2" fill="transparent"/>`;
      s += `<title>${esc(d.Manufacturer + ' ' + d.Model)} · U${u.Start} · ${d.Units} HE${bad ? ' · ' + C.errText(bad) : ''}</title></g>`;
    }
    return s + '</svg>';
  }
  BR.rackSvg = rackSvg;

  // 3D-Ansicht: Seitenwand und Deckel des Racks mit den Gerätekörpern (Tiefe maßstäblich)
  function sidePanels(p, r, side) {
    const depth = r.Depth * MM, height = RT * 2 + r.Units * RH;
    const yOf = (start, units) => RT + (r.Units - start - units + 1) * RH;
    let sp = `<svg class="side-panel ${side === 'Front' ? 'right' : 'left'}" width="${r1(depth)}" height="${r1(height)}" viewBox="0 0 ${r1(depth)} ${r1(height)}" style="${side === 'Front' ? `left:${RL + RW + 12}px` : `left:${r1(RL - 12 - depth)}px`}" aria-hidden="true">`;
    sp += `<rect width="${r1(depth)}" height="${r1(height)}" fill="#1b1c20"/><rect width="${r1(depth)}" height="${r1(height)}" fill="url(#br-sheen)"/>`;
    for (const u of r.Devices) {
      const d = C.get(p, u);
      const dd = has(d.Depth) ? Math.min(d.Depth, r.Depth) * MM : depth * 0.3;
      const y = yOf(u.Start, d.Units);
      // Blick von vorn auf die rechte Wand: x=0 ist vorn. Von hinten auf die linke Wand: x=depth ist hinten.
      const fromFront = side === 'Front' ? u.Side === 'Front' : u.Side === 'Rear';
      const x = fromFront ? 0 : depth - dd;
      sp += `<rect x="${r1(x)}" y="${r1(y + 1)}" width="${r1(dd)}" height="${r1(d.Units * RH - 2)}" rx="2" fill="${BR.catColor(d.Category)}" stroke="#000" ${has(d.Depth) ? '' : 'stroke-dasharray="4 3" fill-opacity=".5"'} opacity=".9"><title>${esc(d.Model)}: ${has(d.Depth) ? d.Depth + ' mm tief' : 'Tiefe unbekannt'}</title></rect>`;
    }
    for (let i = 0; i <= 4; i++) sp += `<line x1="${r1(depth * i / 4)}" x2="${r1(depth * i / 4)}" y1="0" y2="${r1(height)}" stroke="#fff" stroke-opacity=".05"/>`;
    sp += '</svg>';
    const tw = RW + 24;
    let top = `<svg class="top-panel" width="${tw}" height="${r1(depth)}" viewBox="0 0 ${tw} ${r1(depth)}" style="left:${RL - 12}px" aria-hidden="true"><rect width="${tw}" height="${r1(depth)}" fill="#26282d"/>`;
    for (let i = 0; i < 6; i++) top += `<rect x="${r1(tw * 0.15 + i * tw * 0.12)}" y="${r1(depth * 0.2)}" width="${r1(tw * 0.06)}" height="${r1(depth * 0.6)}" rx="3" fill="#121316"/>`;
    return sp + top + '</svg>';
  }

  /* ---------- Rack-Ansicht ---------- */
  BR.views.rack = function renderRack(root) {
    const p = S.p;
    const r = p.Racks.find((x) => x.Id === S.rackId) || p.Racks[0];
    const u = S.unitId ? C.unitById(p, S.unitId) : null;
    const libSel = S.libSel ? findAnyDevice(S.libSel) : null;
    const q = S.libFilter.toLowerCase();
    const libItem = (d) => `
        <button type="button" class="item lib${S.libSel === d.Id ? ' sel' : ''}" draggable="true" data-lib="${esc(d.Id)}" title="Auf ein Rack ziehen oder auswählen">
          ${thumb(d, 92)}
          <span class="grow"><span class="t">${esc(d.Model)}</span><span class="s">${esc(d.Manufacturer)} · ${d.Units} HE${d.Depth != null ? ' · ' + d.Depth + ' mm' : ''}</span></span>
        </button>`;
    const libHtml = libraryEntries().map(([title, src, list]) => {
      const items = list.filter((d) => !q || (d.Manufacturer + ' ' + d.Model + ' ' + d.Category + ' ' + typeGroup(d)).toLowerCase().includes(q));
      if (!items.length) return '';
      const open = q || S.libOpen[src] !== false;
      let body;
      if (src === 'common' || src === 'adamhall') {
        const by = src === 'common' ? S.libGroupBy : 'type';
        const sw = src === 'common' ? `<div class="group-by" role="group" aria-label="Gruppieren nach">Gruppieren: <button type="button" class="mini" data-groupby="type" aria-pressed="${by === 'type'}">Typ</button><button type="button" class="mini" data-groupby="maker" aria-pressed="${by === 'maker'}">Hersteller</button></div>` : '';
        body = sw + groupItems(items, by).map(([n, list]) => {
          const k = src + ':' + n;
          return `<details class="lib-sub" data-sub="${esc(k)}" ${q || S.libOpen[k] ? 'open' : ''}><summary class="cat-title">${esc(n)} <span class="chip">${list.length}</span></summary><div class="list">${list.map(libItem).join('')}</div></details>`;
        }).join('');
      } else body = `<div class="list">${items.map(libItem).join('')}</div>`;
      return `<details class="lib-group" data-group="${src}" ${open ? 'open' : ''}><summary class="group-title">${esc(title)} <span class="chip">${items.length}</span></summary>${body}</details>`;
    }).join('');
    const sum = C.rackSummary(p, r);
    const rackChecks = C.checks(p).filter((c) => c.text.startsWith(r.Name + ' /'));

    let props;
    if (u) {
      const d = C.get(p, u);
      const cables = p.Cables.filter((c) => c.A === u.Id || c.B === u.Id).length;
      props = `<div class="block">
          <div class="label">Eigenschaften</div>
          <div class="thumbs">${thumb(d, 270, 'Front')}${thumb(d, 270, 'Rear')}</div>
          <h3>${esc(d.Model)}</h3>
          <div class="row"><span class="chip acc">U${u.Start} · ${sideDe(u.Side)}</span>${u.Locked ? '<span class="chip">gesperrt</span>' : ''}<span class="chip">${esc(d.Category || 'ohne Kategorie')}</span></div>
          <div class="kv">
            <span>Hersteller</span><span>${esc(d.Manufacturer || '—')}</span>
            <span>Höhe</span><span>${d.Units} HE</span>
            <span>Breite</span><span>${fmtN(d.Width, 'mm')}</span>
            <span>Tiefe</span><span>${fmtN(d.Depth, 'mm')}</span>
            <span>Gewicht</span><span>${fmtN(d.Weight, 'kg')}</span>
            <span>Leistung</span><span>${fmtN(d.Watts, 'W')}</span>
            <span>Wärme</span><span>${fmtN(d.Heat, 'W')}</span>
            <span>Anschlüsse</span><span>${d.Ports.length} (${cables} verkabelt)</span>
            <span>Stromprofil</span><span>${d.Power ? esc(d.Power.Mode) : 'fehlt'}</span>
            <span>Datenquelle</span><span>${esc(d.Source || '—')}</span>
          </div>
        </div>
        <div class="block">
          <div class="label">Aktionen</div>
          <div class="row">
            <button type="button" data-a="move" ${u.Locked ? 'disabled' : ''}>Position ändern</button>
            <button type="button" data-a="lock">${u.Locked ? 'Entsperren' : 'Sperren'}</button>
            <button type="button" data-a="dup">Duplizieren</button>
          </div>
          <div class="row">
            <button type="button" data-a="editdev">Gerät bearbeiten</button>
            <button type="button" data-a="profile">Stromprofil</button>
          </div>
          <div class="row">
            <button type="button" data-a="imgFront">Frontbild laden</button>
            <button type="button" data-a="imgRear">Rückbild laden</button>
          </div>
          <div class="row">
            <button type="button" data-a="ports">Anschlusspositionen / Typ</button>
            <button type="button" data-a="goCable">Kabel dieses Geräts planen</button>
          </div>
          <div class="row"><button type="button" class="danger" data-a="remove" ${u.Locked ? 'disabled' : ''}>Aus Rack entfernen</button></div>
          <p class="hint">Änderungen am Gerät gelten für alle eingebauten Exemplare.</p>
        </div>`;
    } else {
      props = `<div class="block">
          <div class="label">Rack ${esc(r.Name)}</div>
          <div class="kv">
            <span>Größe</span><span>${r.Units} HE</span>
            <span>Breite / Tiefe</span><span>${C.fmt(r.Width)} / ${C.fmt(r.Depth)} mm</span>
            <span>Belegt Front</span><span>${sum.front} / ${r.Units} HE</span>
            <span>Belegt Rück</span><span>${sum.rear} / ${r.Units} HE</span>
            <span>Gewicht</span><span>${esc(sum.weight)}</span>
            <span>Leistung</span><span>${esc(sum.watts)}</span>
            <span>Wärme</span><span>${esc(sum.heat)}</span>
          </div>
          <p class="hint">Gerät anklicken, um es zu bearbeiten. Ziehen verschiebt es innerhalb der Seite.</p>
        </div>
        <div class="block">
          <div class="label">Hinweise zu diesem Rack</div>
          ${rackChecks.length ? `<div class="warnings">${rackChecks.map((c) => `<div class="w ${c.level}">${esc(c.text.slice(r.Name.length + 3))}</div>`).join('')}</div>` : '<div class="empty">Keine bekannten Konflikte – keine Freigabe.</div>'}
        </div>`;
    }

    root.innerHTML = `<div class="layout">
      <aside class="side">
        <div class="block">
          <div class="block-head"><span class="label">Projekt-Racks</span><button type="button" class="small" data-a="addRack">+ Rack</button></div>
          <div class="list">${p.Racks.map((x) => `<button type="button" class="item${x.Id === r.Id ? ' sel' : ''}" data-rack="${esc(x.Id)}"><span class="grow"><span class="t">${esc(x.Name)}</span><span class="s">${x.Units} HE · ${x.Devices.length} Geräte</span></span></button>`).join('')}</div>
        </div>
        <div class="block">
          <div class="block-head"><span class="label">Gerätebibliothek</span><button type="button" class="small" data-a="newdev">+ Gerät</button></div>
          <input type="search" placeholder="Gerät suchen" value="${esc(S.libFilter)}" data-a="libFilter" aria-label="Gerät suchen">
          ${libHtml || '<div class="empty">Keine Treffer.</div>'}
          ${libSel ? `<div class="block" style="margin-top:6px">
            <div class="label">${esc(libSel.Model)}</div>
            <div class="row"><button type="button" data-a="insFront">Vorne einsetzen</button><button type="button" data-a="insRear">Hinten einsetzen</button></div>
            <div class="row"><button type="button" data-a="arm">Per Klick platzieren</button><button type="button" data-a="libEdit">Bearbeiten</button><button type="button" class="danger small" data-a="libDel">Löschen</button></div>
          </div>` : '<p class="hint">Gerät auswählen und einsetzen oder direkt auf ein Rack ziehen.</p>'}
          <div class="row"><button type="button" class="small" data-a="libImport">Bibliothek importieren</button><button type="button" class="small" data-a="libExport">Bibliothek exportieren</button></div>
        </div>
      </aside>
      <section class="center">
        <div class="block-head" style="margin-bottom:12px">
          <h2>${esc(r.Name)} <span class="muted" style="font-size:14px;font-weight:400">${r.Units} HE</span></h2>
          <div class="row"><button type="button" class="primary" data-a="goCable">Kabel &amp; Patch planen</button><button type="button" data-a="editRack">Rack bearbeiten</button><button type="button" class="danger" data-a="delRack" ${p.Racks.length < 2 ? 'disabled' : ''}>Rack löschen</button></div>
        </div>
        ${S.armed ? `<div class="arm-note" style="margin-bottom:12px"><span>„${esc(findAnyDevice(S.armed).Model)}“: auf die oberste gewünschte HE klicken (Front oder Rück).</span><button type="button" class="small" data-a="disarm">Abbrechen</button></div>` : ''}
        <div class="view-switch" role="group" aria-label="Darstellung">
          <button type="button" data-a="v2d" aria-pressed="${!S.view3d}">Frontal</button><button type="button" data-a="v3d" aria-pressed="${S.view3d}">3D</button>
          ${S.view3d ? '<span class="hint">In 3D: Gerät anklicken zum Auswählen, verschieben in der frontalen Ansicht.</span>' : ''}
        </div>
        <div class="racks${S.view3d ? ' is3d' : ''}">
          <div class="face"><h3>FRONT</h3><div class="stage"><div class="rack3d front">${rackSvg(p, r, 'Front', { sel: S.unitId })}${S.view3d ? sidePanels(p, r, 'Front') : ''}</div></div></div>
          <div class="face"><h3>RÜCKSEITE</h3><div class="stage"><div class="rack3d rear">${rackSvg(p, r, 'Rear', { sel: S.unitId })}${S.view3d ? sidePanels(p, r, 'Rear') : ''}</div></div></div>
        </div>
      </section>
      <aside class="side right">${props}</aside>
    </div>`;
    bindRack(root, r);
  };

  function bindRack(root, r) {
    const p = S.p;
    const on = (a, fn) => $$(`[data-a="${a}"]`, root).forEach((el) => el.addEventListener(el.tagName === 'INPUT' ? 'input' : 'click', fn));
    $$('[data-rack]', root).forEach((el) => el.tagName === 'BUTTON' && el.addEventListener('click', () => { S.rackId = el.dataset.rack; S.unitId = null; render(); }));
    $$('[data-lib]', root).forEach((el) => {
      el.addEventListener('click', () => { S.libSel = S.libSel === el.dataset.lib ? null : el.dataset.lib; render(); });
      el.addEventListener('dragstart', (e) => {
        e.dataTransfer.setData('text/x-blackrack-device', el.dataset.lib); e.dataTransfer.effectAllowed = 'copy';
        // Ziehbild in echter Rackgröße statt der kleinen Listenzeile
        dragDev = findAnyDevice(el.dataset.lib);
        if (!dragDev) return;
        const w = Math.min(482.6, dragDev.Width) * MM, h = dragDev.Units * RH;
        dragImg = document.createElement('div');
        dragImg.style.cssText = 'position:fixed;left:-10000px;top:0';
        dragImg.innerHTML = `<svg width="${r1(w)}" height="${r1(h)}" viewBox="0 0 ${r1(w)} ${r1(h)}">${window.BRFace.face(dragDev, 'Front', 0, 0, MM, h, {})}</svg>`;
        BODY.appendChild(dragImg);
        e.dataTransfer.setDragImage(dragImg, Math.min(40, w / 2), Math.min(12, h / 2));
      });
      el.addEventListener('dragend', () => { dragDev = null; if (dragImg) dragImg.remove(); dragImg = null; });
    });
    on('libFilter', (e) => { S.libFilter = e.target.value; const pos = e.target.selectionStart; render(); const inp = $('[data-a="libFilter"]', root); inp.focus(); inp.setSelectionRange(pos, pos); });
    on('addRack', addRack);
    on('editRack', () => editRack(r.Id));
    on('delRack', () => deleteRack(r.Id));
    on('newdev', () => editDevice(null));
    on('insFront', () => placeDevice(S.libSel, r.Id, 0, 'Front'));
    on('insRear', () => placeDevice(S.libSel, r.Id, 0, 'Rear'));
    on('arm', () => { S.armed = S.libSel; render(); });
    on('disarm', () => { S.armed = null; render(); });
    on('libEdit', () => editDevice(S.libSel));
    on('libDel', () => deleteDevice(S.libSel));
    on('libImport', async () => { const f = await pickFile('.racklibrary,.json'); if (!f) return; try { importLibrary(JSON.parse(await f.text())); } catch (e) { toast(e.message, true); } });
    on('libExport', exportLibrary);
    on('goCable', () => { S.view = 'cable'; render(); });
    on('v2d', () => { S.view3d = false; render(); });
    on('v3d', () => { S.view3d = true; render(); });
    $$('details.lib-group', root).forEach((el) => el.addEventListener('toggle', () => { S.libOpen[el.dataset.group] = el.open; }));
    $$('details.lib-sub', root).forEach((el) => el.addEventListener('toggle', () => { S.libOpen[el.dataset.sub] = el.open; }));
    $$('[data-groupby]', root).forEach((b) => b.addEventListener('click', () => { S.libGroupBy = b.dataset.groupby; render(); }));
    const u = S.unitId ? C.unitById(p, S.unitId) : null;
    if (u) {
      on('move', () => moveUnit(u.Id));
      on('lock', () => BR.commit((q) => { const x = C.unitById(q, u.Id); x.Locked = !x.Locked; }));
      on('dup', () => duplicateUnit(u.Id));
      on('editdev', () => editDevice(u.DeviceId));
      on('profile', () => editProfile(u.DeviceId));
      on('imgFront', () => loadImage(u.DeviceId, 'Front'));
      on('imgRear', () => loadImage(u.DeviceId, 'Rear'));
      on('ports', () => portEditor(u.DeviceId));
      on('remove', () => removeUnit(u.Id));
    }
    $$('.rack-svg', root).forEach((svg) => bindRackSvg(svg, r));
  }

  function svgPoint(svg, e) {
    const pt = svg.createSVGPoint();
    pt.x = e.clientX; pt.y = e.clientY;
    return pt.matrixTransform(svg.getScreenCTM().inverse());
  }
  BR.svgPoint = svgPoint;
  let dragDev = null, dragImg = null;
  const uAt = (r, y) => Math.max(1, Math.min(r.Units, r.Units - Math.floor((y - RT) / RH)));

  function bindRackSvg(svg, r) {
    const side = svg.dataset.side;
    // Ablegen aus der Bibliothek
    svg.addEventListener('dragover', (e) => {
      if (!Array.from(e.dataTransfer.types).includes('text/x-blackrack-device')) return;
      e.preventDefault();
      // ganze Gerätehöhe markieren; rot, wenn es dort nicht passt
      const top = uAt(r, svgPoint(svg, e).y), n = dragDev ? dragDev.Units : 1, start = Math.max(1, top - n + 1);
      const bad = dragDev ? !!C.canPlace(S.p, r, dragDev, start, side) : false;
      $$('.slot', svg).forEach((s) => { const k = Number(s.dataset.u); s.classList.toggle('drop', k >= start && k < start + n); s.classList.toggle('nofit', bad); });
    });
    svg.addEventListener('dragleave', () => $$('.slot', svg).forEach((s) => s.classList.remove('drop', 'nofit')));
    svg.addEventListener('drop', (e) => {
      const devId = e.dataTransfer.getData('text/x-blackrack-device');
      if (!devId) return;
      e.preventDefault();
      const d = findAnyDevice(devId);
      const top = uAt(r, svgPoint(svg, e).y);
      placeDevice(devId, r.Id, Math.max(1, top - d.Units + 1), side);
    });
    // Klick-Platzierung
    svg.addEventListener('click', (e) => {
      if (e.target.closest('.unit')) return;
      if (S.armed) {
        const d = findAnyDevice(S.armed);
        const top = uAt(r, svgPoint(svg, e).y);
        const id = S.armed;
        S.armed = null;
        placeDevice(id, r.Id, Math.max(1, top - d.Units + 1), side);
      } else if (S.unitId) { S.unitId = null; render(); }
    });
    // Geräte auswählen und ziehen
    $$('.unit', svg).forEach((g) => {
      const unitId = g.dataset.unit;
      g.addEventListener('keydown', (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); S.unitId = unitId; render(); } });
      g.addEventListener('pointerdown', (e) => {
        if (e.button !== 0) return;
        if (S.view3d) { S.unitId = unitId; render(); return; }
        e.preventDefault();
        const u = C.unitById(S.p, unitId);
        const d = C.get(S.p, u);
        const y0 = svgPoint(svg, e).y;
        const baseTf = g.getAttribute('transform');
        const baseY = Number(baseTf.match(/translate\(0 ([-\d.]+)\)/)[1]);
        let dy = 0, cand = u.Start;
        g.setPointerCapture(e.pointerId);
        const move = (ev) => {
          if (u.Locked) return;
          dy = svgPoint(svg, ev).y - y0;
          cand = Math.max(1, Math.min(r.Units - d.Units + 1, u.Start - Math.round(dy / RH)));
          g.setAttribute('transform', `translate(0 ${baseY + (u.Start - cand) * RH})`);
          g.classList.add('dragging');
          g.classList.toggle('bad', !!C.canPlace(S.p, r, d, cand, u.Side, u.Id));
        };
        const up = () => {
          g.removeEventListener('pointermove', move);
          g.removeEventListener('pointerup', up);
          g.removeEventListener('pointercancel', up);
          if (!u.Locked && Math.abs(dy) > 4 && cand !== u.Start) {
            const err = C.canPlace(S.p, r, d, cand, u.Side, u.Id);
            if (err) { toast(d.Model + ': ' + C.errText(err), true); render(); return; }
            S.unitId = unitId;
            BR.commit((q) => { C.unitById(q, unitId).Start = cand; });
          } else { S.unitId = unitId; render(); }
        };
        g.addEventListener('pointermove', move);
        g.addEventListener('pointerup', up);
        g.addEventListener('pointercancel', up);
      });
    });
  }

  async function addRack() {
    const n = S.p.Racks.length + 1;
    const v = await rackForm({ Name: 'Rack ' + String(n).padStart(2, '0'), Units: 12, Width: 482.6, Depth: 500, EmptyWeight: null }, 'Neues Rack');
    if (!v) return;
    let rid;
    BR.commit((p) => { const r = C.rack(v.Name, v.Units); Object.assign(r, v); rid = r.Id; p.Racks.push(r); });
    S.rackId = rid; render();
  }
  function rackForm(r, title) {
    let out = null;
    return form(title, [
      { k: 'Name', label: 'Name', value: r.Name },
      { k: 'Units', label: 'Höhe in HE (1–100)', value: r.Units, type: 'number' },
      { k: 'Width', label: 'Nutzbare Breite mm', value: r.Width, type: 'number' },
      { k: 'Depth', label: 'Nutzbare Tiefe mm', value: r.Depth, type: 'number' },
      { k: 'EmptyWeight', label: 'Leergewicht kg (optional)', value: r.EmptyWeight, type: 'number' }
    ], {
      check: (v) => {
        out = { Name: req(v.Name, 'Name'), Units: int(v.Units, 'HE'), Width: num(v.Width, 'Breite', false), Depth: num(v.Depth, 'Tiefe', false), EmptyWeight: num(v.EmptyWeight, 'Leergewicht') };
        if (!(out.Width > 0) || !(out.Depth > 0)) throw new Error('Breite und Tiefe müssen positiv sein');
      }
    }).then((v) => (v ? out : null));
  }
  async function editRack(id) {
    const r = S.p.Racks.find((x) => x.Id === id);
    const v = await rackForm(r, 'Rack bearbeiten');
    if (!v) return;
    BR.commit((p) => {
      const x = p.Racks.find((y) => y.Id === id);
      Object.assign(x, v);
      for (const u of x.Devices) { const e = C.canPlace(p, x, C.get(p, u), u.Start, u.Side, u.Id); if (e) throw new Error(`${C.get(p, u).Model} passt dann nicht mehr: ${C.errText(e)}`); }
    });
  }
  function dropUnits(p, unitIds) {
    const ids = new Set(unitIds);
    for (const r of p.Racks) r.Devices = r.Devices.filter((u) => !ids.has(u.Id));
    p.Cables = p.Cables.filter((c) => !ids.has(c.A) && !ids.has(c.B));
    if (p.Power) p.Power.Assignments = p.Power.Assignments.filter((a) => !ids.has(a.UnitId));
  }
  async function deleteRack(id) {
    const r = S.p.Racks.find((x) => x.Id === id);
    if (S.p.Racks.length < 2) return;
    if (!(await confirmBox(`„${r.Name}“ mit ${r.Devices.length} Geräten und deren Kabeln löschen?`))) return;
    BR.commit((p) => { const x = p.Racks.find((y) => y.Id === id); dropUnits(p, x.Devices.map((u) => u.Id)); p.Racks = p.Racks.filter((y) => y.Id !== id); });
  }
  async function removeUnit(id) {
    const n = S.p.Cables.filter((c) => c.A === id || c.B === id).length;
    if (n && !(await confirmBox(`Gerät und ${n} zugehörige Kabel entfernen?`))) return;
    BR.commit((p) => dropUnits(p, [id]));
  }
  BR.removeUnit = removeUnit;
  async function moveUnit(id) {
    const u = C.unitById(S.p, id);
    const r = C.rackOf(S.p, id);
    const v = await form('Position ändern', [
      { k: 'Start', label: 'Unterste HE', value: u.Start, type: 'number' },
      { k: 'Side', label: 'Seite', type: 'select', value: u.Side, options: [['Front', 'Front'], ['Rear', 'Rückseite']] },
      { k: 'Rack', label: 'Rack', type: 'select', value: r.Id, options: S.p.Racks.map((x) => [x.Id, x.Name]) }
    ]);
    if (!v) return;
    BR.commit((p) => {
      const from = C.rackOf(p, id), to = p.Racks.find((x) => x.Id === v.Rack);
      const x = C.unitById(p, id);
      from.Devices = from.Devices.filter((y) => y.Id !== id);
      x.Start = int(v.Start, 'HE', 1, to.Units); x.Side = v.Side;
      const err = C.canPlace(p, to, C.get(p, x), x.Start, x.Side);
      if (err) throw new Error(C.errText(err));
      to.Devices.push(x);
    });
    S.rackId = v.Rack; render();
  }
  function duplicateUnit(id) {
    let nid;
    const ok = BR.commit((p) => {
      const u = C.unitById(p, id), r = C.rackOf(p, id), d = C.get(p, u);
      const start = C.firstFree(p, r, d, u.Side);
      if (!start) throw new Error('Kein freier Platz für die Kopie');
      nid = C.id();
      r.Devices.push({ Id: nid, DeviceId: d.Id, Start: start, Side: u.Side, Locked: false });
    });
    if (ok) { S.unitId = nid; render(); }
  }

  /* ---------- Rendern und Start ---------- */
  function render() {
    $('#projectName').textContent = S.p.Name;
    $$('.br-tabs [role=tab]').forEach((t) => t.setAttribute('aria-selected', String(t.dataset.view === S.view)));
    $('[data-act="undo"]').disabled = !undo.length;
    $('[data-act="redo"]').disabled = !redo.length;
    const ch = C.checks(S.p);
    const errs = ch.filter((c) => c.level === 'error').length;
    const badge = $('#checkBadge');
    badge.textContent = errs || (ch.length ? ch.length : '');
    badge.classList.toggle('warn', !errs);
    const view = $('#view');
    const scroll = $$('.center,.side', view).map((el) => el.scrollTop);
    const fn = BR.views[S.view];
    if (fn) fn(view);
    $$('.center,.side', view).forEach((el, i) => { if (scroll[i]) el.scrollTop = scroll[i]; });
  }
  BR.render = render;

  async function init() {
    const defsEl = $("#brDefs"); if (defsEl && window.BRFace) defsEl.innerHTML = window.BRFace.defs();
    await store.open();
    try { const lib = await store.get('library'); if (lib) S.globalLib = C.normalizeLibrary(JSON.parse(lib)); } catch (e) { S.globalLib = []; }
    let restored = false;
    try {
      const saved = await store.get('autosave');
      if (saved) { setProject(C.normalizeProject(JSON.parse(saved))); restored = true; }
    } catch (e) { toast('Autosave konnte nicht geladen werden: ' + e.message, true); }
    if (!restored) setProject(SAMPLES.demoProject());
    if (restored) $('#status').textContent = 'Letzten Stand wiederhergestellt';
    $$('.br-tabs [role=tab]').forEach((t) => t.addEventListener('click', () => { S.view = t.dataset.view; render(); }));
    $('#projectName').addEventListener('click', async () => {
      const v = await form('Projekt umbenennen', [{ k: 'Name', label: 'Projektname', value: S.p.Name }], { check: (v) => req(v.Name, 'Projektname') });
      if (v) BR.commit((p) => { p.Name = v.Name.trim(); });
    });
    const acts = {
      new: async () => { if (await confirmBox('Neues leeres Projekt anlegen? Nicht gespeicherte Änderungen gehen verloren (vorher „Speichern“).')) setProject(C.emptyProject()); },
      open: openAnyFile, save: saveProject,
      demo: async () => { if (await confirmBox('Beispielprojekt „Kocksolutions Tourrack“ laden? Das aktuelle Projekt wird ersetzt.')) setProject(SAMPLES.demoProject()); },
      undo: doUndo, redo: doRedo,
      csv: () => download(safeName(S.p.Name) + '.csv', C.exportCsv(S.p), 'text/csv;charset=utf-8'),
      print: () => BR.print()
    };
    $$('[data-act]').forEach((b) => b.addEventListener('click', () => acts[b.dataset.act]()));
    DOC.addEventListener('keydown', (e) => {
      if (DOC.querySelector('dialog[open]')) return;
      const k = e.key.toLowerCase();
      if ((e.ctrlKey || e.metaKey) && k === 'z' && !e.shiftKey) { e.preventDefault(); doUndo(); }
      else if ((e.ctrlKey || e.metaKey) && (k === 'y' || (k === 'z' && e.shiftKey))) { e.preventDefault(); doRedo(); }
      else if ((e.ctrlKey || e.metaKey) && k === 's') { e.preventDefault(); saveProject(); }
      else if (k === 'escape') { S.armed = null; S.cable.pending = null; S.cable.trace = null; render(); }
      else if ((k === 'delete' || k === 'backspace') && S.view === 'rack' && S.unitId && !/INPUT|TEXTAREA|SELECT/.test((DOC.activeElement || document.body).tagName)) {
        const u = C.unitById(S.p, S.unitId); if (u && !u.Locked) { e.preventDefault(); removeUnit(u.Id); }
      }
    });
    window.addEventListener('beforeunload', () => { store.set('autosave', JSON.stringify(S.p)); });
    render();
  }
  if (document.readyState === 'complete') init(); else window.addEventListener('load', init);
})();
