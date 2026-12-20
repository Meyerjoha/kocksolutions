/* BlackRack Web – Power Planner: Einspeisungen, Ausgänge, Vorlagen, Netzteile, Szenarien */
(function () {
  'use strict';
  const BR = window.BR, C = BR.C, S = BR.S;
  const { $, $$, esc } = BR;

  const plan = (p) => p.Power || C.emptyPlan();
  const withPlan = (fn) => BR.commit((p) => { if (!p.Power) p.Power = C.emptyPlan(); fn(p.Power, p); });
  const modeDe = { Single: 'Single', Shared: 'Shared', Redundant: 'Redundant', Passive: 'Passiv' };

  function bar(label, a, limit, maxRef) {
    const pct = C.has(limit) ? (a.Amps / limit) * 100 : maxRef > 0 ? (a.Amps / maxRef) * 100 : 0;
    const cls = a.UnknownCurrent ? 'unk' : C.has(limit) && a.Amps > limit + 1e-8 ? 'over' : pct > 80 ? 'mid' : '';
    return `<div class="bar"><span>${label}</span><div class="track" title="${esc(C.current(a))}"><div class="fill ${cls}" style="width:${Math.min(100, Math.max(a.Amps > 0 ? 2 : 0, pct))}%"></div></div>
      <span>${esc(C.current(a))} / ${C.has(limit) ? C.fmt(limit) : '?'} A</span></div>`;
  }

  BR.views.power = function renderPower(root) {
    const p = S.p;
    const x = plan(p);
    const doms = C.domains(p);
    if (S.power.scenario && !doms.includes(S.power.scenario)) S.power.scenario = '';
    const scen = S.power.scenario || null;
    const r = C.calculatePower(p, scen);
    const used = new Map();
    for (const a of x.Assignments) { if (a.A) used.set(a.A, { a, psu: 'A' }); if (a.B) used.set(a.B, { a, psu: 'B' }); }

    const feeds = x.Feeds.map((f) => {
      const off = scen && f.Domain === scen;
      const ph = [1, 2, 3].map((i) => r.phases[C.phaseKey(f.Id, i)]);
      const maxRef = Math.max(...ph.map((a) => a.Amps));
      const outs = x.Outlets.filter((o) => o.FeedId === f.Id).sort((a, b) => a.Phase - b.Phase || a.Name.localeCompare(b.Name, 'de', { numeric: true }));
      return `<div class="card${off ? ' off' : ''}">
        <div class="block-head"><h3>${esc(f.Name)}</h3><div class="row"><span class="chip acc">${esc(f.Domain)}</span><span class="chip">${C.fmt(f.Voltage)} V</span>${off ? '<span class="chip" style="color:#ef6b5b">ausgefallen</span>' : ''}</div></div>
        ${ph.map((a, i) => bar('L' + (i + 1), a, f.PhaseLimitA, maxRef)).join('')}
        <div class="row"><button type="button" class="small" data-feed-edit="${esc(f.Id)}">Bearbeiten</button><button type="button" class="small" data-feed-out="${esc(f.Id)}">+ Ausgang</button>
          <button type="button" class="small" data-feed-tpl="${esc(f.Id)}" ${x.Templates.length ? '' : 'disabled title="Erst eine Verteilervorlage anlegen"'}>+ Verteiler</button><button type="button" class="small danger" data-feed-del="${esc(f.Id)}">Entfernen</button></div>
        <div class="list">${outs.map((o) => {
          const a = r.outlets[o.Id];
          const u = used.get(o.Id);
          const over = C.has(o.LimitA) && a.Amps > o.LimitA + 1e-8;
          return `<div class="outlet"><span><b>L${o.Phase}</b> · ${esc(o.Name)} <span class="chip">${o.FixedPhase ? 'fest' : 'planbar'}</span>${o.Connector ? ` <span class="chip">${esc(o.Connector)}</span>` : ''}</span>
            <span class="mono ${over ? 'over' : ''}">${esc(C.current(a))} / ${C.has(o.LimitA) ? C.fmt(o.LimitA) : '?'} A</span>
            <span class="acts"><button type="button" class="icon" data-out-edit="${esc(o.Id)}" title="Ausgang bearbeiten" aria-label="Ausgang ${esc(o.Name)} bearbeiten">✎</button><button type="button" class="icon danger" data-out-del="${esc(o.Id)}" title="Ausgang entfernen" aria-label="Ausgang ${esc(o.Name)} entfernen">×</button></span>
            <span class="who">└→ ${u ? esc(C.unitLabel(p, u.a.UnitId)) + ' / Netzteil ' + u.psu : '<span class="muted">frei</span>'}${o.PinNote ? ` <span class="hint">· ${esc(o.PinNote)}</span>` : ''}</span></div>`;
        }).join('') || '<div class="empty">Noch keine Ausgänge.</div>'}</div>
      </div>`;
    }).join('');

    const units = p.Racks.flatMap((rk) => rk.Devices.slice().sort((a, b) => b.Start - a.Start).map((u) => ({ u, d: C.get(p, u) })));
    const optsFor = (unitId, cur) => [['', '— nicht angeschlossen —']].concat(x.Outlets.filter((o) => !used.has(o.Id) || used.get(o.Id).a.UnitId === unitId || o.Id === cur).map((o) => [o.Id, C.powerLabel(x, o.Id)]));
    const sel = (unitId, which, cur, disabled) => `<select data-assign="${esc(unitId)}" data-psu="${which}" ${disabled ? 'disabled' : ''} aria-label="Netzteil ${which}">${optsFor(unitId, cur).map(([v, l]) => `<option value="${esc(v)}" ${v === (cur || '') ? 'selected' : ''}>${esc(l)}</option>`).join('')}</select>`;
    const devRows = units.map(({ u, d }) => {
      const pr = d.Power;
      const a = x.Assignments.find((y) => y.UnitId === u.Id) || {};
      const dual = pr && (pr.Mode === 'Shared' || pr.Mode === 'Redundant');
      const passive = pr && pr.Mode === 'Passive';
      return `<tr><td>${esc(C.unitLabel(p, u.Id))}</td>
        <td>${pr ? `${modeDe[pr.Mode]}${passive ? '' : ` · max ${C.has(pr.MaxW) ? C.fmt(pr.MaxW) + ' W' : '?'} · PF ${C.has(pr.Pf) ? C.fmt(pr.Pf) : '?'}`}` : '<span style="color:#e8c24a">fehlt</span>'} <button type="button" class="small" data-profile="${esc(d.Id)}">Profil</button></td>
        <td>${passive ? '<span class="muted">–</span>' : sel(u.Id, 'A', a.A, false)}</td>
        <td>${passive ? '<span class="muted">–</span>' : sel(u.Id, 'B', a.B, !dual && !a.B)}</td></tr>`;
    }).join('');

    const warns = r.warnings;
    root.innerHTML = `<div class="layout wide">
      <section class="center">
        <div class="block-head" style="margin-bottom:12px;flex-wrap:wrap">
          <h2>Stromplan</h2>
          <div class="scenario">
            <label class="hint" style="display:flex;gap:6px;align-items:center">Szenario
              <select data-a="scenario"><option value="">Normalbetrieb</option>${doms.map((d) => `<option value="${esc(d)}" ${d === S.power.scenario ? 'selected' : ''}>Ausfall ${esc(d)}</option>`).join('')}</select></label>
            <button type="button" data-a="optimize">Phasenverteilung vorschlagen</button>
            <button type="button" class="primary" data-a="addFeed">+ Einspeisung</button>
          </div>
        </div>
        <p class="hint" style="margin:0 0 12px">Offline: ${r.offline} · unvollständige Zuordnungen: ${r.unassigned}. Maximalstrom pro Ausgang = Pmax / PF / U. Balken zeigen bekannte Anteile; „+ ?“ heißt: Werte fehlen. Phasenströme werden nicht über unabhängige Einspeisungen addiert.</p>
        ${feeds ? `<div class="feeds">${feeds}</div>` : '<div class="card"><p>Noch keine Einspeisung. Lege zuerst eine an (z. B. „CEE 32 A“, Ausfalldomäne „A“, 230 V).</p></div>'}
        <div class="block" style="margin-top:18px">
          <div class="label">Geräte und Netzteile</div>
          ${units.length ? `<div class="table-wrap" style="max-height:none"><table><thead><tr><th>Gerät</th><th>Profil</th><th>Netzteil A</th><th>Netzteil B</th></tr></thead><tbody>${devRows}</tbody></table></div>` : '<div class="empty">Noch keine Geräte eingebaut.</div>'}
        </div>
      </section>
      <aside class="side right">
        <div class="block">
          <div class="block-head"><span class="label">Verteilervorlagen</span><button type="button" class="small" data-a="addTpl">+ Vorlage</button></div>
          <div class="list">${x.Templates.map((t) => `<div class="item" style="cursor:default"><span class="grow"><span class="t">${esc(t.Name)}</span><span class="s">${t.Outputs.length} Ausgänge · ${esc(t.Input || 'Eingang ?')}</span></span>
            <button type="button" class="small" data-tpl-edit="${esc(t.Id)}">Bearbeiten</button><button type="button" class="small danger" data-tpl-del="${esc(t.Id)}" aria-label="Vorlage löschen">×</button></div>`).join('') || '<div class="empty">Keine Vorlagen.</div>'}</div>
          <div class="row"><button type="button" class="small" data-a="tplImport">Vorlagen importieren</button><button type="button" class="small" data-a="tplExport" ${x.Templates.length ? '' : 'disabled'}>Vorlagen exportieren</button></div>
        </div>
        <div class="block">
          <div class="label">Warnungen · ${scen ? 'Ausfall ' + esc(scen) : 'Normalbetrieb'}</div>
          ${warns.length ? `<div class="warnings">${warns.map((w) => `<div class="w ${w.startsWith('ÜBERLAST') ? 'error' : ''}">${esc(w)}</div>`).join('')}</div>` : '<div class="empty">Keine bekannten Warnungen – keine elektrische Freigabe.</div>'}
        </div>
        <div class="block">
          <div class="label">Export</div>
          <div class="row"><button type="button" class="small" data-a="powerJson">Strom-JSON</button></div>
          <p class="hint">Nur einphasige AC-Verbraucher. Keine Neutralleiter-, Oberschwingungs-, Selektivitäts- oder USV-Laufzeitrechnung.</p>
        </div>
      </aside>
    </div>`;
    bind(root);
  };

  function bind(root) {
    const on = (a, ev, fn) => $$(`[data-a="${a}"]`, root).forEach((el) => el.addEventListener(ev, fn));
    const each = (attr, fn) => $$(`[${attr}]`, root).forEach((el) => el.addEventListener(el.tagName === 'SELECT' ? 'change' : 'click', () => fn(el.getAttribute(attr), el)));
    on('scenario', 'change', (e) => { S.power.scenario = e.target.value; BR.render(); });
    on('addFeed', 'click', () => feedDialog(null));
    on('optimize', 'click', optimize);
    on('addTpl', 'click', () => templateDialog(null));
    on('tplExport', 'click', () => BR.download(BR.safeName(S.p.Name) + '.rackpower', JSON.stringify(plan(S.p).Templates, null, 2)));
    on('tplImport', 'click', async () => { const f = await BR.pickFile('.rackpower,.json'); if (!f) return; try { importTemplates(JSON.parse(await f.text())); } catch (e) { BR.toast(e.message, true); } });
    on('powerJson', 'click', () => BR.download(BR.safeName(S.p.Name) + '-power.json', JSON.stringify(C.exportPowerJson(S.p), null, 2)));
    each('data-feed-edit', (id) => feedDialog(id));
    each('data-feed-out', (id) => outletDialog(id, null));
    each('data-feed-tpl', (id) => insertTemplate(id));
    each('data-feed-del', (id) => removeFeed(id));
    each('data-out-edit', (id) => outletDialog(null, id));
    each('data-out-del', (id) => removeOutlet(id));
    each('data-tpl-edit', (id) => templateDialog(id));
    each('data-tpl-del', (id) => removeTemplate(id));
    each('data-profile', (id) => BR.editProfile(id));
    each('data-assign', (unitId, el) => {
      const which = el.dataset.psu;
      withPlan((x) => {
        let a = x.Assignments.find((y) => y.UnitId === unitId);
        if (!a) { a = { UnitId: unitId, A: null, B: null }; x.Assignments.push(a); }
        a[which] = el.value || null;
        x.Assignments = x.Assignments.filter((y) => y.A || y.B);
      });
    });
  }

  async function feedDialog(id) {
    const f = id ? plan(S.p).Feeds.find((x) => x.Id === id) : { Name: '', Domain: '', Voltage: 230, PhaseLimitA: null };
    let out;
    const v = await BR.form(id ? 'Einspeisung bearbeiten' : 'Neue Einspeisung', [
      { k: 'Name', label: 'Name', value: f.Name, placeholder: 'z. B. CEE 32 A Bühne' },
      { k: 'Domain', label: 'Ausfalldomäne', value: f.Domain, placeholder: 'z. B. A, B oder USV-1' },
      { k: 'Voltage', label: 'Spannung L-N in V', value: f.Voltage, type: 'number', hint: '230 V ist nur ein Vorschlag, kein Messwert.' },
      { k: 'PhaseLimitA', label: 'Stromgrenze pro Phase A (optional)', value: f.PhaseLimitA, type: 'number' }
    ], {
      check: (v) => {
        out = { Name: BR.req(v.Name, 'Name'), Domain: BR.req(v.Domain, 'Ausfalldomäne'), Voltage: BR.num(v.Voltage, 'Spannung', false), PhaseLimitA: C.parseLimit(v.PhaseLimitA) };
        if (out.Voltage < 1 || out.Voltage > 1000) throw new Error('Spannung 1–1000 V');
      }
    });
    if (!v) return;
    withPlan((x) => { if (id) Object.assign(x.Feeds.find((y) => y.Id === id), out); else x.Feeds.push(Object.assign({ Id: C.id() }, out)); });
  }

  async function removeFeed(id) {
    const x = plan(S.p);
    const f = x.Feeds.find((y) => y.Id === id);
    if (!(await BR.confirmBox(`Einspeisung „${f.Name}“ mit allen Ausgängen und Zuordnungen entfernen?`))) return;
    withPlan((x) => {
      let y = x;
      for (const o of x.Outlets.filter((o) => o.FeedId === id)) y = C.removeOutlet(y, o.Id);
      y.Feeds = y.Feeds.filter((z) => z.Id !== id);
      Object.assign(x, y);
    });
  }

  async function outletDialog(feedId, id) {
    const x = plan(S.p);
    const o = id ? x.Outlets.find((y) => y.Id === id) : { Name: '', Phase: 1, LimitA: 16, FixedPhase: true, Connector: '', Distribution: '', PinNote: '', FeedId: feedId };
    let out;
    const v = await BR.form(id ? 'Ausgang bearbeiten' : 'Neuer Ausgang', [
      { k: 'Name', label: 'Name', value: o.Name, placeholder: 'z. B. OUT 01' },
      { k: 'Phase', label: 'Phase', type: 'select', value: o.Phase, options: [[1, 'L1'], [2, 'L2'], [3, 'L3']] },
      { k: 'LimitA', label: 'Stromgrenze A (optional)', value: o.LimitA, type: 'number' },
      { k: 'Connector', label: 'Steckertyp', value: o.Connector, placeholder: 'z. B. Schuko' },
      { k: 'Distribution', label: 'Verteiler / Gruppe', value: o.Distribution },
      { k: 'PinNote', label: 'Pin-/Kanalbelegung (Doku)', value: o.PinNote },
      { k: 'FixedPhase', label: 'Feste Phase (fest verdrahtet, wird beim Vorschlag nicht verändert)', type: 'checkbox', value: o.FixedPhase, full: true }
    ], {
      check: (v) => { out = { Name: BR.req(v.Name, 'Name'), Phase: Number(v.Phase), LimitA: C.parseLimit(v.LimitA), Connector: v.Connector.trim(), Distribution: v.Distribution.trim(), PinNote: v.PinNote.trim(), FixedPhase: v.FixedPhase }; }
    });
    if (!v) return;
    withPlan((x) => { if (id) Object.assign(x.Outlets.find((y) => y.Id === id), out); else x.Outlets.push(Object.assign({ Id: C.id(), FeedId: feedId }, out)); });
  }

  async function removeOutlet(id) {
    if (!(await BR.confirmBox('Ausgang und zugehörige Zuordnungen entfernen?'))) return;
    withPlan((x) => Object.assign(x, C.removeOutlet(x, id)));
  }

  async function templateDialog(id) {
    const t = id ? plan(S.p).Templates.find((x) => x.Id === id) : { Name: '', Input: '', Outputs: [] };
    let out;
    const v = await BR.form(id ? 'Verteilervorlage bearbeiten' : 'Neue Verteilervorlage', [
      { k: 'Name', label: 'Name', value: t.Name, placeholder: 'z. B. Plugbox 6x Schuko' },
      { k: 'Input', label: 'Eingangsstecker (Doku)', value: t.Input, placeholder: 'z. B. CEE 16 A' },
      { k: 'Outputs', label: 'Ausgänge: Name|Phase|Limit A|Stecker|Pin-Notiz', type: 'textarea', value: t.Outputs.length ? C.outletsToText(t) : '', placeholder: 'OUT 01|L1|16|Schuko|Kanal 1\nOUT 02|L2|16|Schuko|Kanal 2', rows: 8 },
      { type: 'info', value: 'Phasen der Vorlage sind fest verdrahtet. Eingangsstecker und Pinbelegung sind Dokumentation, keine Verdrahtungsprüfung.' }
    ], {
      check: (v) => {
        out = { Name: BR.req(v.Name, 'Name'), Input: v.Input.trim(), Outputs: C.parseOutlets(v.Outputs) };
        const names = out.Outputs.map((o) => o.Name.toLowerCase());
        if (new Set(names).size !== names.length) throw new Error('Ausgangsnamen doppelt');
      }
    });
    if (!v) return;
    withPlan((x) => { if (id) Object.assign(x.Templates.find((y) => y.Id === id), out); else x.Templates.push(Object.assign({ Id: C.id() }, out)); });
  }

  async function removeTemplate(id) {
    if (!(await BR.confirmBox('Vorlage löschen? Bereits eingesetzte Verteiler bleiben bestehen.'))) return;
    withPlan((x) => { x.Templates = x.Templates.filter((t) => t.Id !== id); });
  }

  async function insertTemplate(feedId) {
    const x = plan(S.p);
    let out;
    const v = await BR.form('Verteiler einsetzen', [
      { k: 'Tpl', label: 'Vorlage', type: 'select', value: x.Templates[0].Id, options: x.Templates.map((t) => [t.Id, t.Name]) },
      { k: 'Name', label: 'Verteilername', value: 'PB-' + (new Set(x.Outlets.filter((o) => o.FeedId === feedId).map((o) => o.Distribution).filter(Boolean)).size + 1) }
    ], { check: (v) => { out = { tpl: v.Tpl, name: BR.req(v.Name, 'Verteilername') }; C.insertTemplate(x, x.Templates.find((t) => t.Id === out.tpl), feedId, out.name); } });
    if (!v) return;
    withPlan((x) => Object.assign(x, C.insertTemplate(x, x.Templates.find((t) => t.Id === out.tpl), feedId, out.name)));
  }

  function importTemplates(data) {
    const list = C.normalizeTemplates(data);
    withPlan((x) => {
      for (const t of list) {
        const i = x.Templates.findIndex((y) => y.Id === t.Id);
        if (i >= 0) x.Templates[i] = t; else x.Templates.push(t);
      }
    });
    BR.toast(list.length + ' Vorlagen importiert');
  }
  BR.importTemplates = importTemplates;

  async function optimize() {
    let next;
    try { next = C.optimizePower(S.p); } catch (e) { BR.toast(e.message, true); return; }
    const x = plan(S.p);
    const changes = next.Outlets.filter((o) => x.Outlets.find((y) => y.Id === o.Id).Phase !== o.Phase);
    if (!changes.length) { BR.toast('Kein besserer Vorschlag gefunden. Feste Phasen bleiben unverändert.'); return; }
    const before = C.calculatePower(S.p), after = C.calculatePower(Object.assign({}, S.p, { Power: next }));
    const imb = (r) => x.Feeds.map((f) => { const a = [1, 2, 3].map((i) => r.phases[C.phaseKey(f.Id, i)].Amps); return `${f.Name}: ${a.map((v) => C.fmt(v)).join(' / ')} A`; }).join('<br>');
    const ok = await BR.form('Vorschlag zur Phasenverteilung', [{ type: 'info', html:
      `<p>${changes.map((o) => `${esc(o.Name)}: L${x.Outlets.find((y) => y.Id === o.Id).Phase} → <b>L${o.Phase}</b>`).join('<br>')}</p>
       <p><b>Vorher</b><br>${imb(before)}</p><p><b>Nachher</b><br>${imb(after)}</p>
       <p>Kein garantiertes Optimum. Der Vorschlag verschlechtert keine berechneten Überlastwerte in den modellierten Szenarien. Umstecken musst du selbst.</p>` }], { ok: 'Übernehmen', noFocus: true });
    if (ok) BR.commit((p) => { p.Power = next; });
  }
})();
