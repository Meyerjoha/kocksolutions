/* BlackRack Web – Prüfung / Material und Druckansicht (PDF über „Als PDF speichern“) */
(function () {
  'use strict';
  const BR = window.BR, C = BR.C, S = BR.S;
  const { $, $$, esc, fmtN, sideDe } = BR;

  function cableSummary(p) {
    const m = new Map();
    for (const c of p.Cables) {
      const k = c.Kind || '?';
      const e = m.get(k) || { n: 0, len: [], measured: 0 };
      e.n++; e.len.push(c.Length); if (c.Measured) e.measured++;
      m.set(k, e);
    }
    return [...m.entries()].sort((a, b) => a[0].localeCompare(b[0], 'de'));
  }
  function deviceSummary(p) {
    const m = new Map();
    for (const u of C.allUnits(p)) { const d = C.get(p, u); const e = m.get(d.Id) || { d, n: 0 }; e.n++; m.set(d.Id, e); }
    return [...m.values()].sort((a, b) => (a.d.Manufacturer + a.d.Model).localeCompare(b.d.Manufacturer + b.d.Model, 'de'));
  }
  const levelDe = { error: 'Fehler', warn: 'Warnung', power: 'Strom' };

  BR.views.check = function renderCheck(root) {
    const p = S.p;
    const ch = C.checks(p);
    const order = { error: 0, warn: 1, power: 2 };
    ch.sort((a, b) => order[a.level] - order[b.level]);
    const allDev = p.Racks.flatMap((r) => r.Devices.map((u) => ({ r, u, d: C.get(p, u) })));
    root.innerHTML = `<div class="layout wide">
      <section class="center">
        <h2 style="margin-bottom:12px">Prüfung &amp; Material</h2>
        <div class="block">
          <div class="label">Prüfbericht · ${ch.filter((c) => c.level === 'error').length} Fehler · ${ch.filter((c) => c.level !== 'error').length} Hinweise</div>
          ${ch.length ? `<div class="warnings">${ch.map((c) => `<div class="w ${c.level}"><b>${levelDe[c.level]}</b> · ${esc(c.text)}</div>`).join('')}</div>` : '<div class="empty">Keine bekannten Konflikte – keine Freigabe.</div>'}
        </div>
        <div class="block" style="margin-top:18px">
          <div class="label">Racks</div>
          <div class="table-wrap" style="max-height:none"><table><thead><tr><th>Rack</th><th>HE Front</th><th>HE Rück</th><th>Gewicht</th><th>Leistung</th><th>Wärme</th></tr></thead><tbody>
          ${p.Racks.map((r) => { const s = C.rackSummary(p, r); return `<tr><td>${esc(r.Name)}</td><td class="num">${s.front} / ${r.Units}</td><td class="num">${s.rear} / ${r.Units}</td><td class="num">${esc(s.weight)}</td><td class="num">${esc(s.watts)}</td><td class="num">${esc(s.heat)}</td></tr>`; }).join('')}
          <tr><td><b>Gesamt</b></td><td></td><td></td><td class="num"><b>${esc(C.total(p.Racks.map((r) => r.EmptyWeight).concat(allDev.map((x) => x.d.Weight)), 'kg'))}</b></td><td class="num"><b>${esc(C.total(allDev.map((x) => x.d.Watts), 'W'))}</b></td><td class="num"><b>${esc(C.total(allDev.map((x) => x.d.Heat), 'W'))}</b></td></tr>
          </tbody></table></div>
        </div>
        <div class="block" style="margin-top:18px">
          <div class="label">Materialliste Geräte</div>
          ${allDev.length ? `<div class="table-wrap" style="max-height:none"><table><thead><tr><th>Anzahl</th><th>Gerät</th><th>HE</th><th>Gewicht je</th><th>Leistung je</th><th>Datenquelle</th></tr></thead><tbody>
            ${deviceSummary(p).map(({ d, n }) => `<tr><td class="num">${n}×</td><td>${esc((d.Manufacturer + ' ' + d.Model).trim())}</td><td class="num">${d.Units}</td><td class="num">${fmtN(d.Weight, 'kg')}</td><td class="num">${fmtN(d.Watts, 'W')}</td><td>${esc(d.Source || '—')}</td></tr>`).join('')}
          </tbody></table></div>` : '<div class="empty">Keine Geräte eingebaut.</div>'}
        </div>
        <div class="block" style="margin-top:18px">
          <div class="label">Materialliste Kabel</div>
          ${p.Cables.length ? `<div class="table-wrap" style="max-height:none"><table><thead><tr><th>Anzahl</th><th>Kabeltyp</th><th>Gesamtlänge</th><th>gemessen</th></tr></thead><tbody>
            ${cableSummary(p).map(([k, e]) => `<tr><td class="num">${e.n}×</td><td>${esc(k)}</td><td class="num">${esc(C.total(e.len, 'm'))}</td><td class="num">${e.measured} / ${e.n}</td></tr>`).join('')}
          </tbody></table></div>` : '<div class="empty">Keine Kabel.</div>'}
        </div>
      </section>
      <aside class="side right">
        <div class="block">
          <div class="label">Export</div>
          <button type="button" class="primary" data-a="print">Drucken / als PDF speichern</button>
          <button type="button" data-a="save">Projekt speichern (.rackforge)</button>
          <button type="button" data-a="csv">CSV (Geräte, Kabel, Strom)</button>
          <button type="button" data-a="pjson">Strom-JSON (blackrack-power v1)</button>
          <button type="button" data-a="lib">Bibliothek exportieren (.racklibrary)</button>
          <p class="hint">Die .rackforge-Datei lässt sich auch in der BlackRack-Desktop-App öffnen. Für PDF im Druckdialog „Als PDF speichern“ wählen.</p>
        </div>
        <div class="block">
          <div class="label">Grenzen</div>
          <p class="hint">Fehlende Werte werden als unbekannt („+ ?“) ausgewiesen. Keine elektrische, statische oder thermische Freigabe. Multicore nur als gemeinsame Kabelgruppe, keine Pinbelegung.</p>
        </div>
      </aside>
    </div>`;
    const on = (a, fn) => $$(`[data-a="${a}"]`, root).forEach((el) => el.addEventListener('click', fn));
    on('print', () => BR.print());
    on('save', () => BR.saveProject());
    on('csv', () => BR.download(BR.safeName(p.Name) + '.csv', C.exportCsv(S.p), 'text/csv;charset=utf-8'));
    on('pjson', () => BR.download(BR.safeName(p.Name) + '-power.json', JSON.stringify(C.exportPowerJson(S.p), null, 2)));
    on('lib', () => BR.exportLibrary());
  };

  function cableDiagram(p, c) {
    // Einzelkabeldiagramm: Quelle → Kabel → Ziel
    const a = C.endpoint(p, c.A, c.AP), b = C.endpoint(p, c.B, c.BP);
    const box = (x, e, unit) => `<rect x="${x}" y="6" width="210" height="44" rx="4" fill="#fff" stroke="#333"/>
      <text x="${x + 8}" y="23" font-size="10" font-weight="600">${esc(e ? e.device.Model : '?')} · U${e ? e.unit.Start : '?'}</text>
      <text x="${x + 8}" y="40" font-size="9">${esc(e ? `${(C.rackOf(p, unit) || {}).Name} · ${e.port.Name} (${e.port.Connector})` : '')}</text>`;
    return `<svg viewBox="0 0 560 56" width="560" height="56" font-family="Inter,Arial">${box(2, a, c.A)}
      <line x1="212" y1="28" x2="348" y2="28" stroke="${esc(c.Color || '#333')}" stroke-width="3" ${c.Measured ? '' : 'stroke-dasharray="6 4"'}/>
      <text x="280" y="20" font-size="10" text-anchor="middle" font-weight="600">${esc(C.cableNumber(p, c))}</text>
      <text x="280" y="44" font-size="9" text-anchor="middle">${esc(c.Kind)} · ${C.has(c.Length) ? C.fmt(c.Length) + ' m' : '? m'}</text>${box(348, b, c.B)}</svg>`;
  }

  BR.print = function print() {
    const p = S.p;
    const ch = C.checks(p);
    const date = new Date().toLocaleDateString('de-DE');
    let h = `<h1>${esc(p.Name)}</h1><div class="sub">BlackRack Web · Kocksolutions · ${date} · Nur Planung – keine technische Freigabe</div>`;
    for (const r of p.Racks) {
      const s = C.rackSummary(p, r);
      h += `<section class="page"><h2>${esc(r.Name)} · ${r.Units} HE · ${C.fmt(r.Width)} × ${C.fmt(r.Depth)} mm</h2>
        <div class="racks" style="display:flex;flex-wrap:nowrap">${['Front', 'Rear'].map((side) => `<div><div class="sub">${side === 'Front' ? 'Front' : 'Rückseite'}</div>${window.BRFace.scope(BR.rackSvg(p, r, side, { print: true, scale: r.Units > 30 ? 0.55 : 0.72 }))}</div>`).join('')}</div>
        <p>Belegt Front ${s.front}/${r.Units} HE · Rück ${s.rear}/${r.Units} HE · Gewicht ${esc(s.weight)} · Leistung ${esc(s.watts)} · Wärme ${esc(s.heat)}</p>
        <table><thead><tr><th>U</th><th>Seite</th><th>Gerät</th><th>HE</th><th>Tiefe</th><th>Gewicht</th><th>Leistung</th><th>Status</th></tr></thead><tbody>
        ${r.Devices.slice().sort((a, b) => b.Start - a.Start).map((u) => { const d = C.get(p, u); return `<tr><td>${u.Start}</td><td>${sideDe(u.Side)}</td><td>${esc((d.Manufacturer + ' ' + d.Model).trim())}</td><td>${d.Units}</td><td>${fmtN(d.Depth, 'mm')}</td><td>${fmtN(d.Weight, 'kg')}</td><td>${fmtN(d.Watts, 'W')}</td><td>${esc(C.errText(C.canPlace(p, r, d, u.Start, u.Side, u.Id)) || 'OK')}</td></tr>`; }).join('')}
        </tbody></table></section>`;
    }
    if (p.Cables.length) {
      h += `<h2>Patchliste</h2><table><thead><tr><th>Nr.</th><th>Von</th><th>Nach</th><th>Typ</th><th>Länge</th><th>Gruppe</th><th>Status</th></tr></thead><tbody>
        ${p.Cables.slice().sort((a, b) => C.cableNumber(p, a).localeCompare(C.cableNumber(p, b), 'de', { numeric: true })).map((c) => `<tr><td>${esc(C.cableNumber(p, c))}</td><td>${esc(C.portLabel(p, c.A, c.AP))}</td><td>${esc(C.portLabel(p, c.B, c.BP))}</td><td>${esc(c.Kind)}</td><td>${C.has(c.Length) ? C.fmt(c.Length) + ' m' : '?'}${c.Measured ? ' (gemessen)' : ''}</td><td>${esc(c.Group || '')}</td><td>${esc(C.errText(C.cableError(p, c)) || 'OK')}</td></tr>`).join('')}
        </tbody></table>
        <h2>Einzelkabel</h2>${p.Cables.map((c) => `<div class="keep">${cableDiagram(p, c)}</div>`).join('')}`;
    }
    if (p.Power && p.Power.Feeds.length) {
      h += '<h2>Stromplan</h2>';
      for (const d of [null, ...C.domains(p)]) h += `<div class="keep" style="margin-bottom:4mm"><pre>${esc(C.powerReport(p, d).join('\n'))}</pre></div>`;
    }
    h += `<h2>Prüfbericht</h2>${ch.length ? `<table><tbody>${ch.map((c) => `<tr><td>${levelDe[c.level]}</td><td>${esc(c.text)}</td></tr>`).join('')}</tbody></table>` : '<p>Keine bekannten Konflikte – keine Freigabe.</p>'}`;
    const el = $('#print');
    el.innerHTML = h;
    setTimeout(() => window.print(), 50);
  };
})();
