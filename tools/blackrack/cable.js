/* BlackRack Web – Cable Planner: Rack-Graph, Kabel anlegen/bearbeiten, Verfolgung, Patchliste */
(function () {
  'use strict';
  const BR = window.BR, C = BR.C, S = BR.S;
  const { $, $$, esc, sigColor, sideDe } = BR;

  const CW = 300, HEAD = 32, DEV = 24, PORT = 20, PAD = 8, GAP = 380;

  function layout(p) {
    const cards = [];
    const ports = {}; // key unit|port -> {xl,xr,y,card}
    p.Racks.forEach((r, i) => {
      const x = C.has(r.CableX) ? r.CableX : 40 + i * GAP;
      const y = C.has(r.CableY) ? r.CableY : 40;
      const rows = [];
      let h = HEAD;
      const units = r.Devices.slice().sort((a, b) => b.Start - a.Start);
      for (const u of units) {
        const d = C.get(p, u);
        rows.push({ kind: 'dev', y: h, u, d });
        h += DEV;
        const list = d.Ports.slice().sort((a, b) => (a.Side === b.Side ? 0 : a.Side === 'Front' ? -1 : 1));
        for (const pt of list) {
          rows.push({ kind: 'port', y: h, u, d, pt });
          ports[u.Id + '|' + pt.Id] = { xl: x, xr: x + CW, y: y + h + PORT / 2, card: r.Id, cx: x + CW / 2 };
          h += PORT;
        }
      }
      if (!units.length) { rows.push({ kind: 'empty', y: h }); h += 30; }
      h += PAD;
      cards.push({ r, x, y, h, rows });
    });
    return { cards, ports };
  }

  function cablePath(L, c) {
    const a = L.ports[c.A + '|' + c.AP], b = L.ports[c.B + '|' + c.BP];
    if (!a || !b) return null;
    let x1, x2, d1, d2;
    if (a.card === b.card) { x1 = a.xr; x2 = b.xr; d1 = 1; d2 = 1; }
    else if (a.cx < b.cx) { x1 = a.xr; x2 = b.xl; d1 = 1; d2 = -1; }
    else { x1 = a.xl; x2 = b.xr; d1 = -1; d2 = 1; }
    const k = a.card === b.card ? 40 + Math.abs(a.y - b.y) * 0.25 : Math.max(50, Math.abs(x2 - x1) / 3);
    const c1x = x1 + d1 * k, c2x = x2 + d2 * k;
    const mx = 0.125 * x1 + 0.375 * c1x + 0.375 * c2x + 0.125 * x2;
    const my = 0.5 * a.y + 0.5 * b.y;
    return { d: `M${x1} ${a.y} C${c1x} ${a.y} ${c2x} ${b.y} ${x2} ${b.y}`, mx, my, x1, y1: a.y, x2, y2: b.y };
  }

  function signalOf(p, c) { const e = C.endpoint(p, c.A, c.AP); return e ? e.port.Signal : ''; }

  BR.views.cable = function renderCable(root) {
    const p = S.p;
    const L = layout(p);
    const st = S.cable;
    const signals = [...new Set(C.allUnits(p).flatMap((u) => C.get(p, u).Ports.map((x) => x.Signal)))].sort();
    const groups = [...new Set(p.Cables.map((c) => c.Group).filter(Boolean))].sort();
    const tr = st.trace ? C.trace(p, st.trace.unit, st.trace.port) : null;
    const W = Math.max(900, ...L.cards.map((c) => c.x + CW + 160));
    const H = Math.max(500, ...L.cards.map((c) => c.y + c.h + 80));
    const matches = (c) => (!st.signal || C.blank(signalOf(p, c)) || signalOf(p, c).toLowerCase() === st.signal.toLowerCase()) && (!st.group || c.Group === st.group);

    let svg = `<svg class="graph-svg" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}">`;
    svg += `<rect class="bg" x="0" y="0" width="${W}" height="${H}" fill="transparent"/>`;
    for (const card of L.cards) {
      svg += `<g class="card" data-card="${esc(card.r.Id)}">`;
      svg += `<rect x="${card.x}" y="${card.y}" width="${CW}" height="${card.h}" rx="6" fill="#181a1f" stroke="#3d414a"/>`;
      svg += `<g class="card-head" data-drag="${esc(card.r.Id)}"><rect x="${card.x}" y="${card.y}" width="${CW}" height="${HEAD - 4}" rx="6" fill="#20232a"/>`;
      svg += `<text x="${card.x + 12}" y="${card.y + 19}" font-family="Space Grotesk,sans-serif" font-weight="600" font-size="14" fill="#f4f3f0">${esc(card.r.Name)}</text>`;
      svg += `<text x="${card.x + CW - 12}" y="${card.y + 19}" text-anchor="end" font-family="JetBrains Mono,monospace" font-size="10" fill="#a3a7b1">${card.r.Units} HE · ziehen</text></g>`;
      for (const row of card.rows) {
        const y = card.y + row.y;
        if (row.kind === 'empty') { svg += `<text x="${card.x + 12}" y="${y + 18}" font-size="12" fill="#a3a7b1">Keine Geräte eingebaut</text>`; continue; }
        if (row.kind === 'dev') {
          svg += `<rect x="${card.x + 4}" y="${y + 2}" width="${CW - 8}" height="${DEV - 4}" rx="3" fill="${BR.catColor(row.d.Category)}"/>`;
          svg += `<text x="${card.x + 12}" y="${y + 16}" font-size="12" font-weight="600" fill="#fff">U${row.u.Start} ${esc(row.d.Model)}</text>`;
          svg += `<text x="${card.x + CW - 12}" y="${y + 16}" text-anchor="end" font-family="JetBrains Mono,monospace" font-size="9.5" fill="#d5d7dc">${sideDe(row.u.Side)}</text>`;
          continue;
        }
        const k = row.u.Id + '|' + row.pt.Id;
        const busy = C.occupied(p, row.u.Id, row.pt.Id);
        const pend = st.pending && st.pending.unit === row.u.Id && st.pending.port === row.pt.Id;
        const inTrace = tr && tr.ports.has(tr.key(row.u.Id, row.pt.Id));
        const dim = (st.signal && row.pt.Signal.toLowerCase() !== st.signal.toLowerCase()) || (tr && !inTrace);
        const col = sigColor(row.pt.Signal);
        svg += `<g class="prow${dim ? ' dim' : ''}">`;
        if (pend || inTrace) svg += `<rect x="${card.x + 2}" y="${y}" width="${CW - 4}" height="${PORT}" fill="rgba(242,169,59,.16)"/>`;
        svg += `<text x="${card.x + 18}" y="${y + 14}" font-size="11.5" fill="#e6e6e6">${esc(row.pt.Name)}</text>`;
        svg += `<text x="${card.x + CW - 18}" y="${y + 14}" text-anchor="end" font-family="JetBrains Mono,monospace" font-size="9.5" fill="#a3a7b1">${esc(row.pt.Direction)} · ${esc(row.pt.Connector)} · ${esc(row.pt.Signal)}</text>`;
        for (const x of [card.x, card.x + CW]) {
          svg += `<circle class="pdot${busy ? ' busy' : ''}" data-port="${esc(k)}" cx="${x}" cy="${y + PORT / 2}" r="${pend ? 7 : 5.5}" fill="${busy ? col : '#101114'}" stroke="${col}" stroke-width="2"><title>${esc(row.pt.Name)} (${busy ? 'belegt – klicken zum Verfolgen' : 'frei – ziehen oder klicken'})</title></circle>`;
        }
        svg += '</g>';
      }
      svg += '</g>';
    }
    for (const c of p.Cables) {
      const path = cablePath(L, c);
      if (!path) continue;
      const err = C.cableError(p, c);
      const col = err ? '#ef6b5b' : c.Color || sigColor(signalOf(p, c));
      const dim = !matches(c) || (tr && !tr.cables.has(c.Id));
      const hl = tr && tr.cables.has(c.Id);
      svg += `<g class="cg${dim ? ' dim' : ''}" data-cable="${esc(c.Id)}">`;
      svg += `<path class="cable-hit" d="${path.d}"/>`;
      svg += `<path class="cable${hl ? ' hl' : ''}" d="${path.d}" stroke="${esc(col)}" ${c.Measured ? '' : 'stroke-dasharray="7 5"'}/>`;
      const label = C.cableNumber(p, c);
      svg += `<rect x="${path.mx - label.length * 3.6 - 6}" y="${path.my - 9}" width="${label.length * 7.2 + 12}" height="18" rx="9" fill="#101114" stroke="${esc(col)}"/>`;
      svg += `<text x="${path.mx}" y="${path.my + 4}" text-anchor="middle" font-family="JetBrains Mono,monospace" font-size="10.5" fill="#f4f3f0">${esc(label)}</text>`;
      svg += `<title>${esc(label)} · ${esc(c.Kind)}${err ? ' · ' + esc(C.errText(err)) : ''}</title></g>`;
    }
    svg += '<path class="temp" d="" stroke="#f2a93b" stroke-width="2" fill="none" stroke-dasharray="4 4" pointer-events="none"/></svg>';

    const rows = p.Cables.filter(matches).slice().sort((a, b) => C.cableNumber(p, a).localeCompare(C.cableNumber(p, b), 'de', { numeric: true }));
    const pend = st.pending ? C.portLabel(p, st.pending.unit, st.pending.port) : null;
    const trLabel = st.trace ? C.portLabel(p, st.trace.unit, st.trace.port) : null;

    root.innerHTML = `<div class="layout two">
      <aside class="side">
        <div class="block">
          <div class="label">Verkabelung</div>
          <p class="hint">Freien Anschluss (hohler Punkt) auf einen anderen freien Anschluss ziehen – oder nacheinander anklicken. Belegten Anschluss anklicken verfolgt die Verbindung. Kabel oder Nummer anklicken zum Bearbeiten.</p>
          <button type="button" class="primary" data-a="newList">+ Kabel aus Liste</button>
          ${pend ? `<div class="arm-note"><span>Startpunkt: ${esc(pend)}</span><button type="button" class="small" data-a="clearPending">Abbrechen</button></div>` : ''}
          ${trLabel ? `<div class="arm-note"><span>Verfolgung ab ${esc(trLabel)}: ${tr.cables.size} Kabel, ${tr.ports.size} Anschlüsse</span><button type="button" class="small" data-a="clearTrace">Beenden</button></div>` : ''}
        </div>
        <div class="block">
          <div class="label">Filter</div>
          <label class="hint">Signal<select data-a="fSignal"><option value="">Alle Signale</option>${signals.map((s) => `<option ${s === st.signal ? 'selected' : ''}>${esc(s)}</option>`).join('')}</select></label>
          <label class="hint">Gruppe<select data-a="fGroup"><option value="">Alle Gruppen</option>${groups.map((s) => `<option ${s === st.group ? 'selected' : ''}>${esc(s)}</option>`).join('')}</select></label>
        </div>
        <div class="block">
          <div class="label">Legende</div>
          <div class="list">${signals.map((s) => `<div class="row" style="font-size:12px"><span class="swatch" style="height:10px;background:${sigColor(s)}"></span>${esc(s)}</div>`).join('') || '<div class="empty">Noch keine Anschlüsse.</div>'}</div>
          <p class="hint">Gestrichelt = Länge nicht gemessen. Rot = Konflikt.</p>
          <button type="button" class="small" data-a="arrange">Racks neu anordnen</button>
        </div>
      </aside>
      <section class="center split">
        <div class="graph-wrap">${svg}</div>
        <div class="block">
          <div class="block-head"><span class="label">Patchliste · ${rows.length} Kabel</span></div>
          ${rows.length ? `<div class="table-wrap"><table>
            <thead><tr><th>Nr.</th><th>Von</th><th>Nach</th><th>Typ</th><th>Länge</th><th>Gruppe</th><th>Status</th><th></th></tr></thead>
            <tbody>${rows.map((c) => { const e = C.cableError(p, c); return `<tr class="${e ? 'err' : ''}">
              <td class="mono">${c.Color ? `<span class="swatch" style="display:inline-block;height:9px;width:9px;background:${esc(c.Color)}"></span> ` : ''}${esc(C.cableNumber(p, c))}</td>
              <td>${esc(C.portLabel(p, c.A, c.AP))}</td><td>${esc(C.portLabel(p, c.B, c.BP))}</td><td>${esc(c.Kind)}</td>
              <td class="num">${C.has(c.Length) ? C.fmt(c.Length) + ' m' : '?'}${c.Measured ? ' ✓' : ''}</td><td>${esc(c.Group || '')}</td>
              <td>${e ? esc(C.errText(e)) : 'OK'}</td><td><button type="button" class="small" data-edit="${esc(c.Id)}">Bearbeiten</button></td></tr>`; }).join('')}</tbody></table></div>`
            : '<div class="empty">Noch keine Kabel.</div>'}
        </div>
      </section>
    </div>`;
    bind(root, L);
  };

  function bind(root, L) {
    const st = S.cable;
    const on = (a, ev, fn) => $$(`[data-a="${a}"]`, root).forEach((el) => el.addEventListener(ev, fn));
    on('newList', 'click', () => cableDialog(null));
    on('clearPending', 'click', () => { st.pending = null; BR.render(); });
    on('clearTrace', 'click', () => { st.trace = null; BR.render(); });
    on('fSignal', 'change', (e) => { st.signal = e.target.value; BR.render(); });
    on('fGroup', 'change', (e) => { st.group = e.target.value; BR.render(); });
    on('arrange', 'click', () => BR.commit((p) => p.Racks.forEach((r, i) => { r.CableX = 40 + i * GAP; r.CableY = 40; })));
    $$('[data-edit]', root).forEach((b) => b.addEventListener('click', () => cableDialog(S.p.Cables.find((c) => c.Id === b.dataset.edit))));
    const svg = $('.graph-svg', root);
    if (!svg) return;
    $$('[data-cable]', svg).forEach((g) => g.addEventListener('click', () => cableDialog(S.p.Cables.find((c) => c.Id === g.dataset.cable))));
    $('.bg', svg).addEventListener('click', () => { if (st.pending || st.trace) { st.pending = null; st.trace = null; BR.render(); } });

    // Rackkarten verschieben
    $$('[data-drag]', svg).forEach((h) => h.addEventListener('pointerdown', (e) => {
      e.preventDefault();
      const id = h.dataset.drag;
      const card = $(`[data-card="${CSS.escape(id)}"]`, svg);
      const start = BR.svgPoint(svg, e);
      const c = L.cards.find((x) => x.r.Id === id);
      let dx = 0, dy = 0;
      h.setPointerCapture(e.pointerId);
      const mv = (ev) => { const pt = BR.svgPoint(svg, ev); dx = pt.x - start.x; dy = pt.y - start.y; card.setAttribute('transform', `translate(${dx} ${dy})`); };
      const up = () => {
        h.removeEventListener('pointermove', mv); h.removeEventListener('pointerup', up);
        if (Math.abs(dx) + Math.abs(dy) < 3) return;
        BR.commit((p) => { const r = p.Racks.find((x) => x.Id === id); r.CableX = Math.max(0, Math.round(c.x + dx)); r.CableY = Math.max(0, Math.round(c.y + dy)); });
      };
      h.addEventListener('pointermove', mv); h.addEventListener('pointerup', up);
    }));

    // Anschlüsse: ziehen oder klicken
    const temp = $('.temp', svg);
    $$('.pdot', svg).forEach((dot) => dot.addEventListener('pointerdown', (e) => {
      e.preventDefault();
      const [unit, port] = dot.dataset.port.split('|');
      if (C.occupied(S.p, unit, port)) { st.trace = { unit, port }; st.pending = null; BR.render(); return; }
      const x0 = Number(dot.getAttribute('cx')), y0 = Number(dot.getAttribute('cy'));
      let moved = false;
      const mv = (ev) => { const pt = BR.svgPoint(svg, ev); if (Math.hypot(pt.x - x0, pt.y - y0) > 6) moved = true; temp.setAttribute('d', `M${x0} ${y0} L${pt.x} ${pt.y}`); };
      const up = (ev) => {
        window.removeEventListener('pointermove', mv); window.removeEventListener('pointerup', up);
        temp.setAttribute('d', '');
        const target = (BR.DOC.elementFromPoint ? BR.DOC : document).elementFromPoint(ev.clientX, ev.clientY);
        const tk = target && target.dataset && target.dataset.port;
        if (moved && tk && tk !== dot.dataset.port) {
          const [u2, p2] = tk.split('|');
          if (C.occupied(S.p, u2, p2)) { BR.toast('Zielanschluss ist schon belegt', true); return; }
          st.pending = null;
          newCable({ unit, port }, { unit: u2, port: p2 });
          return;
        }
        if (moved) return;
        if (st.pending && !(st.pending.unit === unit && st.pending.port === port)) { const a = st.pending; st.pending = null; newCable(a, { unit, port }); }
        else { st.pending = st.pending ? null : { unit, port }; st.trace = null; BR.render(); }
      };
      window.addEventListener('pointermove', mv); window.addEventListener('pointerup', up);
    }));
  }

  function newCable(a, b) {
    const ea = C.endpoint(S.p, a.unit, a.port);
    cableDialog({ Id: null, A: a.unit, AP: a.port, B: b.unit, BP: b.port, Kind: ea ? ea.port.Connector + '-Kabel' : '', Length: null, Measured: false, Number: C.nextNumber(S.p, ea ? ea.port.Signal : ''), Group: null, Color: null });
  }

  function freePortOptions(p, except) {
    const out = [['', '– wählen –']];
    for (const r of p.Racks) for (const u of r.Devices.slice().sort((x, y) => y.Start - x.Start)) {
      const d = C.get(p, u);
      for (const pt of d.Ports) if (!C.occupied(p, u.Id, pt.Id, except)) out.push([u.Id + '|' + pt.Id, `${r.Name} / U${u.Start} ${d.Model} / ${pt.Name} (${pt.Connector}, ${pt.Signal}, ${pt.Direction})`]);
    }
    return out;
  }

  async function cableDialog(c) {
    const p = S.p;
    const isNew = !c || !c.Id;
    const fromList = !c;
    c = c || { Id: null, A: '', AP: '', B: '', BP: '', Kind: '', Length: null, Measured: false, Number: '', Group: null, Color: null };
    const groups = [...new Set(p.Cables.map((x) => x.Group).filter(Boolean))];
    const fields = [];
    if (fromList || !isNew) {
      const opts = freePortOptions(p, c.Id);
      const cur = (u, pt) => (u ? [[u + '|' + pt, C.portLabel(p, u, pt)]] : []);
      fields.push({ k: 'From', label: 'Von', type: 'select', full: true, value: c.A ? c.A + '|' + c.AP : '', options: (c.A ? cur(c.A, c.AP) : []).concat(opts.filter((o) => o[0] !== c.A + '|' + c.AP)) });
      fields.push({ k: 'To', label: 'Nach', type: 'select', full: true, value: c.B ? c.B + '|' + c.BP : '', options: (c.B ? cur(c.B, c.BP) : []).concat(opts.filter((o) => o[0] !== c.B + '|' + c.BP)) });
    } else {
      fields.push({ type: 'info', html: `<b>Von:</b> ${esc(C.portLabel(p, c.A, c.AP))}<br><b>Nach:</b> ${esc(C.portLabel(p, c.B, c.BP))}` });
    }
    fields.push(
      { k: 'Kind', label: 'Kabeltyp', value: c.Kind, placeholder: 'z. B. XLR 5 m' },
      { k: 'Number', label: 'Kabel-ID', value: c.Number || '', placeholder: 'leer = automatisch (LEG-…)' },
      { k: 'Length', label: 'Länge m (optional)', value: c.Length, type: 'number' },
      { k: 'Group', label: 'Gruppe / Multicore (optional)', value: c.Group || '', list: 'brGroups' },
      { k: 'Color', label: 'Farbe (optional)', value: c.Color || '', placeholder: '#4FA3E0', list: 'brColors' },
      { k: 'Measured', label: 'Länge gemessen', type: 'checkbox', value: c.Measured }
    );
    let out = null;
    const v = await BR.form(isNew ? 'Neues Kabel' : 'Kabel ' + C.cableNumber(p, c), fields, {
      bodyHtml: `<datalist id="brGroups">${groups.map((g) => `<option>${esc(g)}</option>`).join('')}</datalist>
        <datalist id="brColors">${['#F2A93B', '#4FA3E0', '#E06C9F', '#5FBF7F', '#E8C24A', '#B08CE8', '#EF6B5B', '#FFFFFF'].map((x) => `<option>${x}</option>`).join('')}</datalist>`,
      extra: isNew ? [] : [{ label: 'Kabel löschen', cls: 'danger', run: async () => { BR.commit((q) => { q.Cables = q.Cables.filter((x) => x.Id !== c.Id); }); } }],
      check: (v) => {
        const n = Object.assign({}, c, { Id: c.Id || C.id(), Kind: BR.req(v.Kind, 'Kabeltyp'), Number: v.Number.trim() || null, Length: BR.num(v.Length, 'Länge'),
          Measured: v.Measured, Group: v.Group.trim() || null, Color: v.Color.trim() || null });
        if (n.Color && !/^#[0-9a-f]{3,8}$/i.test(n.Color)) throw new Error('Farbe als #RRGGBB angeben');
        if ('From' in v) {
          if (!v.From || !v.To) throw new Error('Bitte beide Anschlüsse wählen');
          [n.A, n.AP] = v.From.split('|'); [n.B, n.BP] = v.To.split('|');
        }
        const q = Object.assign({}, p, { Cables: p.Cables.filter((x) => x.Id !== c.Id) });
        const err = C.cableError(q, n);
        if (err) throw new Error('Kabel nicht möglich: ' + C.errText(err));
        out = n;
      }
    });
    if (!v || v.__extra !== undefined) return;
    BR.commit((q) => {
      const i = q.Cables.findIndex((x) => x.Id === out.Id);
      if (i >= 0) q.Cables[i] = out; else q.Cables.push(out);
    });
  }
  BR.cableDialog = cableDialog;
})();
