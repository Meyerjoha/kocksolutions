/* BlackRack Web – realistische Gerätefronten und -rückseiten als SVG.
   Gezeichnet aus den Gerätedaten: Hersteller, Kategorie, Höhe, Breite und Anschlüsse.
   Keine Fotos oder Logos der Hersteller, nur eine stilisierte Nachbildung im Maßstab. */
(function (root) {
  'use strict';
  const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (ch) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[ch]));
  const r1 = (v) => Math.round(v * 10) / 10;

  // Stil je Hersteller: Frontfarbe, Schriftfarbe, Akzent. Unbekannte Hersteller bekommen einen neutralen Look.
  const BRANDS = [
    [/yamaha/i, { face: '#202226', text: '#f2f2f2', accent: '#e6e6e6', label: 'YAMAHA' }],
    [/d&b/i, { face: '#2b2c2e', text: '#f4f4f4', accent: '#d7d7d7', label: 'd&b' }],
    [/l-acoustics/i, { face: '#141416', text: '#ffffff', accent: '#e43d30', label: 'L-ACOUSTICS' }],
    [/sennheiser/i, { face: '#9ea3a8', text: '#1b1c1e', accent: '#0a5ea8', label: 'SENNHEISER' }],
    [/shure/i, { face: '#1b1d20', text: '#ffffff', accent: '#c9c9c9', label: 'SHURE' }],
    [/allen/i, { face: '#1c1d20', text: '#e9e9e9', accent: '#e33b2f', label: 'ALLEN&HEATH' }],
    [/behringer/i, { face: '#2a2c30', text: '#f0f0f0', accent: '#f0b429', label: 'behringer' }],
    [/midas/i, { face: '#1f2024', text: '#f0f0f0', accent: '#8f6bd8', label: 'MIDAS' }],
    [/powersoft/i, { face: '#1a1b1e', text: '#f0f0f0', accent: '#e8792b', label: 'POWERSOFT' }],
    [/luminex/i, { face: '#1d1e21', text: '#ffffff', accent: '#f39200', label: 'LUMINEX' }],
    [/netgear/i, { face: '#24272c', text: '#e8eaed', accent: '#6fa8ff', label: 'NETGEAR' }],
    [/ma lighting/i, { face: '#1a1b1d', text: '#f3f3f3', accent: '#f6c500', label: 'MA' }],
    [/blackmagic/i, { face: '#2a2b2e', text: '#f3f3f3', accent: '#ff7a00', label: 'Blackmagicdesign' }],
    [/adam hall/i, { face: '#17181a', text: '#d9dbde', accent: '#9aa0a8', label: '' }],
    [/kock/i, { face: '#1e2024', text: '#f4f3f0', accent: '#f2a93b', label: 'KOCK' }]
  ];
  function brand(d) {
    for (const [re, b] of BRANDS) if (re.test(d.Manufacturer || '')) return b;
    return { face: '#26292e', text: '#eceef1', accent: '#f2a93b', label: /^allgemein$/i.test(d.Manufacturer || '') ? '' : (d.Manufacturer || '').toUpperCase() };
  }
  function shade(hex, amt) {
    const n = parseInt(hex.slice(1), 16);
    const c = [n >> 16, (n >> 8) & 255, n & 255].map((v) => Math.max(0, Math.min(255, Math.round(v + amt))));
    return '#' + c.map((v) => v.toString(16).padStart(2, '0')).join('');
  }
  const light = (hex) => { const n = parseInt(hex.slice(1), 16); return ((n >> 16) * 0.3 + ((n >> 8) & 255) * 0.59 + (n & 255) * 0.11) > 128; };

  /* ---------- gemeinsame Verläufe ---------- */
  function defs() {
    return `<defs>
      <linearGradient id="br-metal" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#6d7178"/><stop offset=".45" stop-color="#c9cdd3"/><stop offset=".55" stop-color="#e3e6ea"/><stop offset="1" stop-color="#7a7e85"/></linearGradient>
      <linearGradient id="br-metal-v" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#e5e8ec"/><stop offset=".5" stop-color="#a9adb4"/><stop offset="1" stop-color="#6b6f76"/></linearGradient>
      <radialGradient id="br-screw" cx=".35" cy=".35" r=".75"><stop offset="0" stop-color="#f4f5f7"/><stop offset=".55" stop-color="#a3a7ad"/><stop offset="1" stop-color="#4a4d52"/></radialGradient>
      <radialGradient id="br-hole" cx=".5" cy=".45" r=".6"><stop offset="0" stop-color="#050505"/><stop offset=".8" stop-color="#151515"/><stop offset="1" stop-color="#2c2c2c"/></radialGradient>
      <linearGradient id="br-sheen" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fff" stop-opacity=".16"/><stop offset=".12" stop-color="#fff" stop-opacity=".05"/><stop offset=".6" stop-color="#000" stop-opacity="0"/><stop offset="1" stop-color="#000" stop-opacity=".28"/></linearGradient>
      <linearGradient id="br-lcd" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#0d2a3d"/><stop offset="1" stop-color="#06131c"/></linearGradient>
      <linearGradient id="br-lcd-amber" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#3a2408"/><stop offset="1" stop-color="#140b02"/></linearGradient>
      <linearGradient id="br-rail" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#3b3f45"/><stop offset=".5" stop-color="#7d828a"/><stop offset="1" stop-color="#3b3f45"/></linearGradient>
      <linearGradient id="br-void" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#050506"/><stop offset=".5" stop-color="#0e0f11"/><stop offset="1" stop-color="#050506"/></linearGradient>
      <filter id="br-shadow" x="-5%" y="-10%" width="110%" height="130%"><feDropShadow dx="0" dy="2" stdDeviation="1.6" flood-color="#000" flood-opacity=".7"/></filter>
      <filter id="br-glow" x="-50%" y="-50%" width="200%" height="200%"><feGaussianBlur stdDeviation="1.2"/></filter>
    </defs>`;
  }

  /* ---------- Stecker ---------- */
  // Größe in mm (Breite, Höhe) inkl. Rand
  function connSize(c) {
    const k = String(c || '').toLowerCase();
    if (k.includes('nl8') || k.includes('ca-com')) return [34, 34];
    if (k.includes('speakon') || k.includes('nl4')) return [30, 30];
    if (k.includes('powercon')) return [32, 32];
    if (k.includes('xlr')) return [25, 25];
    if (k.includes('rj45') || k.includes('ethercon')) return [25, 25];
    if (k.includes('bnc')) return [13, 13];
    if (k.includes('klinke') || k.includes('jack')) return [14, 14];
    if (k.includes('iec')) return [30, 22];
    if (k.includes('sfp')) return [16, 11];
    if (k.includes('usb')) return [16, 10];
    if (k.includes('toslink')) return [12, 12];
    if (k.includes('schuko')) return [40, 40];
    return [18, 14];
  }

  function connector(port, cx, cy, s, light) {
    const k = String(port.Connector || '').toLowerCase();
    const t = `<title>${esc(port.Name)} · ${esc(port.Connector)} · ${esc(port.Signal)} · ${esc(port.Direction)}</title>`;
    const g = (body) => `<g class="conn" data-port="${esc(port.Id)}" transform="translate(${r1(cx)} ${r1(cy)}) scale(${r1(s * 100) / 100})">${body}${t}</g>`;
    const ring = light ? '#5b5f66' : '#0b0b0c';
    if (k.includes('xlr')) {
      const pins = k.includes('5') ? 5 : 3;
      const male = port.Gender === 'Male' || (port.Gender !== 'Female' && port.Direction === 'OUT');
      let s2 = `<circle r="11.5" fill="${ring}"/><circle r="10.4" fill="url(#br-metal-v)"/><circle r="9" fill="url(#br-hole)"/>`;
      const pos = pins === 3 ? [[-3.6, -2.2], [3.6, -2.2], [0, 3.8]] : [[-4.2, -1.2], [4.2, -1.2], [-2.6, 3.6], [2.6, 3.6], [0, -4.4]];
      for (const [x, y] of pos) s2 += male ? `<circle cx="${x}" cy="${y}" r="1.1" fill="#d8d8d8"/>` : `<circle cx="${x}" cy="${y}" r="1.25" fill="#000" stroke="#3a3a3a" stroke-width=".5"/>`;
      if (!male) s2 += `<rect x="-2.4" y="-14" width="4.8" height="3" rx="1" fill="url(#br-metal-v)"/>`;
      else s2 += `<rect x="-1.8" y="-9.4" width="3.6" height="2" fill="#000"/>`;
      return g(s2);
    }
    if (k.includes('rj45') || k.includes('ethercon')) {
      return g(`<circle r="11.5" fill="${ring}"/><circle r="10.4" fill="url(#br-metal-v)"/><circle r="9" fill="#1a1a1b"/>
        <rect x="-5.5" y="-4" width="11" height="8.5" rx=".8" fill="#020202" stroke="#3b3b3b" stroke-width=".6"/><rect x="-2" y="4" width="4" height="1.8" fill="#020202"/>
        <circle cx="-7.5" cy="-7.5" r="1.3" fill="#4cff7a" opacity=".9"/><circle cx="7.5" cy="-7.5" r="1.3" fill="#ffb020" opacity=".7"/>`);
    }
    if (k.includes('nl8') || k.includes('ca-com') || k.includes('speakon') || k.includes('nl4')) {
      const r = k.includes('nl8') || k.includes('ca-com') ? 15 : 13;
      return g(`<circle r="${r + 1}" fill="${ring}"/><circle r="${r}" fill="#2d2f33"/><circle r="${r - 3.2}" fill="#111"/>
        <rect x="-1.4" y="${-r + 1}" width="2.8" height="4" fill="#111"/><circle r="${r - 7}" fill="#2a2a2a" stroke="#000" stroke-width=".8"/>
        <path d="M${-r + 4} 0 A${r - 4} ${r - 4} 0 0 1 ${r - 4} 0" stroke="#4b4e54" stroke-width="1.2" fill="none"/>`);
    }
    if (k.includes('powercon')) {
      const out = port.Direction === 'OUT';
      const col = k.includes('true1') ? (out ? '#8e9399' : '#1c1d1f') : out ? '#b4b8bd' : '#1f56a8';
      return g(`<circle r="14.5" fill="${ring}"/><circle r="13.5" fill="${col}"/><circle r="9.5" fill="#0c0c0c"/>
        <rect x="-1.6" y="-9.8" width="3.2" height="4" fill="${col}"/><circle r="3" fill="#2b2b2b"/><path d="M-8 9 L-11 12" stroke="#000" stroke-width="1.5"/>`);
    }
    if (k.includes('bnc')) {
      return g(`<circle r="6" fill="url(#br-metal-v)" stroke="#2a2a2a" stroke-width=".5"/><circle r="4.2" fill="#d9dbde"/><circle r="3.1" fill="#ffffff" stroke="#888" stroke-width=".4"/><circle r="1" fill="#b38b2e"/>
        <rect x="5.4" y="-.8" width="1.8" height="1.6" fill="#9ea2a8"/><rect x="-7.2" y="-.8" width="1.8" height="1.6" fill="#9ea2a8"/>`);
    }
    if (k.includes('klinke') || k.includes('jack')) {
      return g(`<polygon points="-6,-3.5 -6,3.5 0,7 6,3.5 6,-3.5 0,-7" fill="url(#br-metal-v)" stroke="#333" stroke-width=".4"/><circle r="3.6" fill="#050505"/>`);
    }
    if (k.includes('iec')) {
      return g(`<rect x="-13" y="-9.5" width="26" height="19" rx="2" fill="#0c0c0d" stroke="${ring}"/><polygon points="-10,-6 10,-6 10,2 6,6 -6,6 -10,2" fill="#1d1e20" stroke="#000"/>
        <rect x="-6.5" y="-2" width="1.6" height="4.5" fill="#bcbcbc"/><rect x="-.8" y="-2" width="1.6" height="4.5" fill="#bcbcbc"/><rect x="4.9" y="-2" width="1.6" height="4.5" fill="#bcbcbc"/>`);
    }
    if (k.includes('sfp')) return g(`<rect x="-7.5" y="-5" width="15" height="10" fill="url(#br-metal-v)"/><rect x="-6" y="-3.6" width="12" height="7.2" fill="#050505"/><circle cx="5" cy="-6.2" r="1" fill="#4cff7a"/>`);
    if (k.includes('usb')) return g(k.includes('b') && !k.includes('usb-a') ? `<rect x="-5" y="-4.5" width="10" height="9" rx="1" fill="url(#br-metal-v)"/><rect x="-3.4" y="-3" width="6.8" height="6" fill="#0b0b0b"/><rect x="-2" y="-1.2" width="4" height="2.6" fill="#e9e9e9"/>`
      : `<rect x="-7" y="-3" width="14" height="6" rx=".6" fill="url(#br-metal-v)"/><rect x="-5.8" y="-1.9" width="11.6" height="3.8" fill="#0b0b0b"/><rect x="-5.8" y="-1.9" width="11.6" height="1.6" fill="#1f5fd1"/>`);
    if (k.includes('toslink')) return g(`<rect x="-5.5" y="-5.5" width="11" height="11" rx="1" fill="#141414" stroke="#333"/><rect x="-3.6" y="-3.6" width="7.2" height="7.2" fill="#000"/><circle r="1.4" fill="#d12626" opacity=".8"/>`);
    if (k.includes('schuko')) return g(`<circle r="18" fill="#d8d8d2"/><circle r="15" fill="#c9c9c2" stroke="#9c9c94"/><circle cx="-5" r="2.2" fill="#2a2a2a"/><circle cx="5" r="2.2" fill="#2a2a2a"/><rect x="-1.5" y="-15" width="3" height="4" fill="#9a9a9a"/><rect x="-1.5" y="11" width="3" height="4" fill="#9a9a9a"/>`);
    return g(`<rect x="-8" y="-6" width="16" height="12" rx="2" fill="#151515" stroke="#444"/><text y="2.5" text-anchor="middle" font-size="6" fill="#bbb" font-family="JetBrains Mono,monospace">${esc(String(port.Connector || '?').slice(0, 4))}</text>`);
  }

  // Anschlüsse in Reihen in einen Bereich packen; schrumpft bei Bedarf.
  function packPorts(ports, x0, y0, w, h, s, lightFace) {
    if (!ports.length || w < 10 || h < 10) return { svg: '', used: 0 };
    const sizes = ports.map((p) => connSize(p.Connector).map((v) => v * s));
    let f = 1, rows;
    for (let tries = 0; tries < 14; tries++) {
      rows = [];
      let row = { items: [], w: 0, h: 0 };
      for (let i = 0; i < ports.length; i++) {
        const [cw, ch] = sizes[i].map((v) => v * f);
        if (row.items.length && row.w + cw > w) { rows.push(row); row = { items: [], w: 0, h: 0 }; }
        row.items.push(i); row.w += cw; row.h = Math.max(row.h, ch);
      }
      rows.push(row);
      const total = rows.reduce((a, r) => a + r.h, 0);
      if (total <= h || f < 0.42) break;
      f *= 0.9;
    }
    let out = '', y = y0, used = 0;
    const total = rows.reduce((a, r) => a + r.h, 0);
    y += Math.max(0, (h - total) / 2);
    for (const row of rows) {
      if (y + row.h > y0 + h + 0.5) break;
      let x = x0 + (w - row.w) / 2;
      for (const i of row.items) {
        const [cw] = sizes[i].map((v) => v * f);
        out += connector(ports[i], x + cw / 2, y + row.h / 2, s * f * 0.92, lightFace);
        x += cw; used++;
      }
      y += row.h;
    }
    if (used < ports.length) out += `<text x="${r1(x0 + w - 2)}" y="${r1(y0 + h - 2)}" text-anchor="end" font-size="${r1(Math.max(7, 8 * s * 1.2))}" fill="#f2a93b" font-family="JetBrains Mono,monospace">+${ports.length - used}</text>`;
    return { svg: out, used };
  }

  function vents(x, y, w, h, s, color) {
    if (w < 8 || h < 6) return '';
    const pitch = 4.5 * s, slot = 2.2 * s;
    const rows = Math.max(1, Math.floor((h - 4 * s) / pitch));
    const sx = Math.max(10 * s, Math.min(32 * s, w / 6)), gap = 3 * s;
    const cols = Math.max(1, Math.floor((w + gap) / (sx + gap)));
    const ox = x + (w - (cols * (sx + gap) - gap)) / 2, oy = y + (h - rows * pitch) / 2 + (pitch - slot) / 2;
    let o = '';
    for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++)
      o += `<rect x="${r1(ox + c * (sx + gap))}" y="${r1(oy + r * pitch)}" width="${r1(sx)}" height="${r1(slot)}" rx="${r1(slot / 2)}" fill="${color}"/>`;
    return o;
  }

  function lcd(x, y, w, h, s, lines, amber) {
    const maxLen = Math.max(...lines.map((t) => t.length), 1);
    const fs = Math.max(3.5, Math.min(h / (lines.length + 0.8), 9 * s * 1.3, (w - 5) / (maxLen * 0.62)));
    let o = `<rect x="${r1(x - 1)}" y="${r1(y - 1)}" width="${r1(w + 2)}" height="${r1(h + 2)}" rx="1.5" fill="#050505"/>
      <rect x="${r1(x)}" y="${r1(y)}" width="${r1(w)}" height="${r1(h)}" rx="1" fill="url(#${amber ? 'br-lcd-amber' : 'br-lcd'})"/>`;
    const col = amber ? '#ffb347' : '#7fd3ff';
    lines.forEach((t, i) => { o += `<text x="${r1(x + 3)}" y="${r1(y + (i + 1) * (h / (lines.length + 0.4)))}" font-size="${r1(fs)}" fill="${col}" font-family="JetBrains Mono,monospace">${esc(t)}</text>`; });
    return o + `<rect x="${r1(x)}" y="${r1(y)}" width="${r1(w)}" height="${r1(h * 0.45)}" rx="1" fill="#fff" opacity=".05"/>`;
  }
  const knob = (cx, cy, r) => `<circle cx="${r1(cx)}" cy="${r1(cy + 1)}" r="${r1(r)}" fill="#000" opacity=".5"/><circle cx="${r1(cx)}" cy="${r1(cy)}" r="${r1(r)}" fill="url(#br-screw)"/><circle cx="${r1(cx)}" cy="${r1(cy)}" r="${r1(r * 0.62)}" fill="#25272b"/><line x1="${r1(cx)}" y1="${r1(cy - r * 0.6)}" x2="${r1(cx)}" y2="${r1(cy - r * 0.2)}" stroke="#ddd" stroke-width="1"/>`;
  const led = (cx, cy, r, col) => `<circle cx="${r1(cx)}" cy="${r1(cy)}" r="${r1(r * 2.2)}" fill="${col}" opacity=".25" filter="url(#br-glow)"/><circle cx="${r1(cx)}" cy="${r1(cy)}" r="${r1(r)}" fill="${col}"/>`;


  /* ---------- Rackzubehör (Schubladen, Blenden, Leuchten, Stromverteiler) ---------- */
  function accessoryLook(d, cat, m) {
    if (/strom|licht|zubeh/.test(cat) === false) return null;
    if (/pdu|stromleiste|steckdosen/i.test(m)) return { k: 'pdu', n: parseInt((m.match(/(\d+)\s*×/) || m.match(/pdu\s*(\d+)/i) || [0, 8])[1], 10) || 8, iec: /c13|kaltger/i.test(m), cee: /cee/i.test(m) };
    if (/conditioner|pcl|pcs/i.test(m)) return { k: 'cond', meter: /pro|v\/a/i.test(m), light: /pcl/i.test(m) };
    if (/rack light|leuchte/i.test(m)) return { k: 'light', gn: /gn|schwanenhals/i.test(m), col: /blau|blue/i.test(m) ? '#5aa9ff' : /mc|farbwechsel/i.test(m) ? 'mc' : '#fff6e0' };
    if (/fan/i.test(m)) return { k: 'fan', n: parseInt((m.match(/fan\s*(\d)/i) || m.match(/(\d) lüfter/i) || [0, 1])[1], 10) || 1 };
    if (/drawer|schublade|keyboard/i.test(m)) return { k: 'drawer', lock: !/eco/i.test(m), ergo: /ergo/i.test(m), cl: /c-lock/i.test(m), dbl: /double/i.test(m), kb: /keyboard/i.test(m) };
    if (/tray|fachboden|shelf|bag|kopfhörer/i.test(m)) return { k: 'tray', bag: /bag/i.test(m) };
    if (/breaker|sicherungs/i.test(m)) return { k: 'breaker' };
    if (/rack box|rackbox/i.test(m)) return { k: 'box', vent: /vent/i.test(m), snap: /snap/i.test(m) };
    if (/plexi/i.test(m)) return { k: 'plexi' };
    if (/brush/i.test(m)) return { k: 'brush' };
    if (/\bd(8|12|16|24)\b/i.test(m)) return { k: 'dholes', n: parseInt(m.match(/\bd(8|12|16|24)\b/i)[1], 10) };
    if (/round|lochblech|safety/i.test(m)) return { k: 'round', fine: /fein|safety|vr\)/i.test(m) };
    if (/lüft|vent|horizontal|vertical/i.test(m)) return { k: 'vent', vertical: /vertical/i.test(m) };
    if (/pan|blind|blende|cover|schutzbox/i.test(m)) return { k: 'blank', u: /u pan|u-blende/i.test(m) };
    return null;
  }
  function drawLook(L, d, x, y, W, h, ix, iy, iw, ih, ax, ay, aw, ah, s) {
    let o = '';
    const cx = x + W / 2, cy = y + h / 2;
    const handle = (hx, hy, w) => `<rect x="${r1(hx - w / 2)}" y="${r1(hy - 3 * s + 1)}" width="${r1(w)}" height="${r1(6 * s)}" rx="${r1(3 * s)}" fill="#000" opacity=".5"/><rect x="${r1(hx - w / 2)}" y="${r1(hy - 3 * s)}" width="${r1(w)}" height="${r1(6 * s)}" rx="${r1(3 * s)}" fill="url(#br-metal-v)"/>`;
    const lock = (lx, ly) => `<circle cx="${r1(lx)}" cy="${r1(ly)}" r="${r1(4 * s)}" fill="url(#br-screw)"/><rect x="${r1(lx - 0.6 * s)}" y="${r1(ly - 2.4 * s)}" width="${r1(1.2 * s)}" height="${r1(4.8 * s)}" fill="#2a2a2a"/>`;
    switch (L.k) {
      case 'drawer': {
        const fx = x + 19 * s, fw = W - 38 * s, fy = y + 2 * s, fh = h - 4 * s;
        o += `<rect x="${r1(fx)}" y="${r1(fy)}" width="${r1(fw)}" height="${r1(fh)}" rx="2" fill="#000" opacity=".25"/><rect x="${r1(fx + 1)}" y="${r1(fy + 1)}" width="${r1(fw - 2)}" height="${r1(fh - 2)}" rx="2" fill="none" stroke="#fff" stroke-opacity=".08"/>`;
        if (L.dbl) o += `<line x1="${r1(fx)}" x2="${r1(fx + fw)}" y1="${r1(fy + fh * 0.4)}" y2="${r1(fy + fh * 0.4)}" stroke="#000" stroke-opacity=".7"/>`;
        if (L.ergo) o += `<rect x="${r1(fx + 10 * s)}" y="${r1(fy + fh - 10 * s)}" width="${r1(fw - 20 * s)}" height="${r1(7 * s)}" rx="${r1(2 * s)}" fill="#050505"/>`;
        else o += handle(cx, L.dbl ? fy + fh * 0.7 : cy, Math.min(120 * s, fw * 0.35));
        if (L.dbl) o += handle(cx, fy + fh * 0.2, 60 * s);
        if (L.kb) o += `<rect x="${r1(fx + fw * 0.15)}" y="${r1(fy + 3 * s)}" width="${r1(fw * 0.7)}" height="${r1(4 * s)}" rx="${r1(2 * s)}" fill="#000"/>`;
        if (L.cl) for (let i = 0; i < 3; i++) o += `<rect x="${r1(fx + fw - 40 * s + i * 9 * s)}" y="${r1(cy - 5 * s)}" width="${r1(7 * s)}" height="${r1(10 * s)}" rx="1" fill="url(#br-metal-v)"/><text x="${r1(fx + fw - 36.5 * s + i * 9 * s)}" y="${r1(cy + 3 * s)}" text-anchor="middle" font-size="${r1(7 * s)}" fill="#222" font-family="JetBrains Mono,monospace">${i}</text>`;
        else if (L.lock) o += lock(fx + fw - 22 * s, cy);
        break;
      }
      case 'tray': {
        o += `<rect x="${r1(x + 16 * s)}" y="${r1(y + 1)}" width="${r1(W - 32 * s)}" height="${r1(h - 2)}" fill="url(#br-void)"/>`;
        o += `<rect x="${r1(x + 16 * s)}" y="${r1(y + h - 9 * s)}" width="${r1(W - 32 * s)}" height="${r1(7 * s)}" fill="url(#br-metal-v)" opacity=".9"/>`;
        if (L.bag) o += `<rect x="${r1(x + 40 * s)}" y="${r1(y + 4 * s)}" width="${r1(W - 80 * s)}" height="${r1(h - 15 * s)}" rx="${r1(6 * s)}" fill="#2b2d31" stroke="#111"/><line x1="${r1(x + 40 * s)}" x2="${r1(x + W - 40 * s)}" y1="${r1(y + 12 * s)}" y2="${r1(y + 12 * s)}" stroke="#444" stroke-dasharray="3 2"/>`;
        break;
      }
      case 'vent': {
        if (L.vertical) {
          const n = Math.floor((iw - 20 * s) / (7 * s));
          for (let i = 0; i < n; i++) o += `<rect x="${r1(ix + 10 * s + i * 7 * s)}" y="${r1(iy + 3 * s)}" width="${r1(3 * s)}" height="${r1(ih - 6 * s)}" rx="${r1(1.5 * s)}" fill="#050505"/>`;
        } else o += vents(ix, iy, iw, ih, s, '#050505');
        break;
      }
      case 'round': {
        const pitch = (L.fine ? 5 : 10) * s, r = (L.fine ? 1.6 : 3.6) * s;
        for (let yy = iy + pitch / 2; yy < iy + ih - r; yy += pitch) for (let xx = ix + pitch / 2 + 6 * s; xx < ix + iw - 6 * s; xx += pitch) o += `<circle cx="${r1(xx)}" cy="${r1(yy)}" r="${r1(r)}" fill="#050505"/>`;
        break;
      }
      case 'plexi':
        o += `<rect x="${r1(ix + 6 * s)}" y="${r1(iy)}" width="${r1(iw - 12 * s)}" height="${r1(ih)}" rx="2" fill="#0b1418" opacity=".85" stroke="#4a5a62" stroke-opacity=".6"/><path d="M${r1(ix + iw * 0.2)} ${r1(iy)} l${r1(ih * 0.6)} 0 l${r1(-ih * 0.6)} ${r1(ih)} l${r1(-ih * 0.3)} 0 z" fill="#fff" opacity=".07"/>`;
        break;
      case 'brush': {
        const by = cy - Math.min(ih * 0.3, 8 * s), bh = Math.min(ih * 0.6, 16 * s);
        o += `<rect x="${r1(ix + 30 * s)}" y="${r1(by)}" width="${r1(iw - 60 * s)}" height="${r1(bh)}" rx="${r1(bh / 2)}" fill="#050505"/>`;
        for (let xx = ix + 32 * s; xx < ix + iw - 32 * s; xx += 2.2 * s) o += `<line x1="${r1(xx)}" x2="${r1(xx + 0.6 * s)}" y1="${r1(by + 1)}" y2="${r1(by + bh - 1)}" stroke="#3a3a3a" stroke-width=".6"/>`;
        o += `<line x1="${r1(ix + 30 * s)}" x2="${r1(ix + iw - 30 * s)}" y1="${r1(cy)}" y2="${r1(cy)}" stroke="#000" stroke-width="${r1(1.2 * s)}"/>`;
        break;
      }
      case 'dholes': {
        const rows = h > 50 * s ? 2 : 1, per = Math.ceil(L.n / rows), gap = (iw - 40 * s) / per;
        for (let r = 0; r < rows; r++) for (let i = 0; i < per && r * per + i < L.n; i++) {
          const hx = ix + 20 * s + gap * (i + 0.5), hy = rows === 1 ? cy : iy + ih * (r === 0 ? 0.28 : 0.72);
          o += `<circle cx="${r1(hx)}" cy="${r1(hy)}" r="${r1(12 * s)}" fill="#050505"/><circle cx="${r1(hx - 9.5 * s)}" cy="${r1(hy - 9.5 * s)}" r="${r1(1.4 * s)}" fill="#050505"/><circle cx="${r1(hx + 9.5 * s)}" cy="${r1(hy + 9.5 * s)}" r="${r1(1.4 * s)}" fill="#050505"/>`;
        }
        break;
      }
      case 'fan': {
        const fr = Math.min(ih / 2 - 2 * s, 58 * s), n = L.n;
        for (let i = 0; i < n; i++) {
          const fx = cx + (i - (n - 1) / 2) * (fr * 2 + 12 * s);
          o += `<circle cx="${r1(fx)}" cy="${r1(cy)}" r="${r1(fr)}" fill="#050505"/>`;
          for (let k = 1; k <= 4; k++) o += `<circle cx="${r1(fx)}" cy="${r1(cy)}" r="${r1(fr * k / 4.4)}" fill="none" stroke="#3b3d41" stroke-width="${r1(1.4 * s)}"/>`;
          o += `<line x1="${r1(fx - fr)}" x2="${r1(fx + fr)}" y1="${r1(cy)}" y2="${r1(cy)}" stroke="#3b3d41" stroke-width="${r1(1.2 * s)}"/><line x1="${r1(fx)}" x2="${r1(fx)}" y1="${r1(cy - fr)}" y2="${r1(cy + fr)}" stroke="#3b3d41" stroke-width="${r1(1.2 * s)}"/>`;
        }
        break;
      }
      case 'breaker': {
        const bw = 18 * s, bx = Math.max(ix + 20 * s, ax + 4 * s), n = Math.floor((ix + iw - 20 * s - bx) / bw);
        o += `<rect x="${r1(bx)}" y="${r1(cy - 23 * s)}" width="${r1(n * bw)}" height="${r1(46 * s)}" fill="#050505"/>`;
        for (let i = 0; i < Math.min(n, 12); i++) o += `<rect x="${r1(bx + 1 * s + i * bw)}" y="${r1(cy - 22 * s)}" width="${r1(bw - 2 * s)}" height="${r1(44 * s)}" fill="#e9e9e4"/><rect x="${r1(bx + 5 * s + i * bw)}" y="${r1(cy - 6 * s)}" width="${r1(bw - 10 * s)}" height="${r1(12 * s)}" fill="${i % 4 === 0 ? '#c62828' : '#2f2f2f'}"/>`;
        break;
      }
      case 'box':
        o += `<rect x="${r1(x + 18 * s)}" y="${r1(y + 2 * s)}" width="${r1(W - 36 * s)}" height="${r1(h - 4 * s)}" rx="2" fill="none" stroke="#000" stroke-opacity=".6"/>`;
        if (L.vent) o += vents(x + 60 * s, iy, W - 120 * s, ih, s, '#050505');
        if (L.snap) for (const lx of [x + 30 * s, x + W - 42 * s]) o += `<rect x="${r1(lx)}" y="${r1(cy - 8 * s)}" width="${r1(12 * s)}" height="${r1(16 * s)}" rx="2" fill="url(#br-metal-v)"/>`;
        break;
      case 'blank':
        if (L.u) o += `<rect x="${r1(x + 1)}" y="${r1(y + h - 3 * s)}" width="${r1(W - 2)}" height="${r1(2 * s)}" fill="#000" opacity=".35"/>`;
        break;
      case 'light': {
        if (L.gn) {
          for (const lx of [x + W * 0.33, x + W * 0.67]) o += `<path d="M${r1(lx)} ${r1(cy + 6 * s)} q${r1(-8 * s)} ${r1(-14 * s)} ${r1(10 * s)} ${r1(-16 * s)}" stroke="url(#br-metal-v)" stroke-width="${r1(3 * s)}" fill="none"/><circle cx="${r1(lx + 10 * s)}" cy="${r1(cy - 10 * s)}" r="${r1(3 * s)}" fill="${L.col === 'mc' ? '#ff7ad9' : L.col}" filter="url(#br-glow)"/>`;
        } else {
          const lw = iw * 0.62, lx = cx - lw / 2;
          o += `<rect x="${r1(lx)}" y="${r1(y + h - 9 * s)}" width="${r1(lw)}" height="${r1(5 * s)}" rx="${r1(2 * s)}" fill="#0a0a0a"/>`;
          const n = 24;
          for (let i = 0; i < n; i++) {
            const c = L.col === 'mc' ? `hsl(${i * 15} 90% 65%)` : L.col;
            o += `<circle cx="${r1(lx + (i + 0.5) * lw / n)}" cy="${r1(y + h - 6.5 * s)}" r="${r1(1.4 * s)}" fill="${c}"/>`;
          }
          o += `<rect x="${r1(lx)}" y="${r1(y + h - 6 * s)}" width="${r1(lw)}" height="${r1(10 * s)}" fill="${L.col === 'mc' ? '#ff9de6' : L.col}" opacity=".18" filter="url(#br-glow)"/>`;
        }
        o += `<rect x="${r1(x + W - 60 * s)}" y="${r1(cy - 5 * s)}" width="${r1(16 * s)}" height="${r1(10 * s)}" rx="2" fill="#0a0a0a"/><rect x="${r1(x + W - 58 * s)}" y="${r1(cy - 3.5 * s)}" width="${r1(6 * s)}" height="${r1(7 * s)}" rx="1" fill="#d9d9d9"/>`;
        break;
      }
      case 'pdu': {
        const n = Math.max(1, Math.min(16, L.n));
        const sx0 = ax + 4 * s, sw = Math.min(42 * s, (x + W - 60 * s - sx0) / n);
        const sc = Math.min(s, (ah / 40) * 0.95, sw / (40 * s) * s);
        for (let i = 0; i < n; i++) {
          const conn = L.iec ? 'IEC' : 'Schuko';
          o += connector({ Name: (L.iec ? 'C13 ' : 'Steckdose ') + (i + 1), Connector: conn, Signal: 'Strom', Direction: 'OUT', Id: 'pdu' + i }, sx0 + sw * (i + 0.5), cy, L.iec ? sc * 1.2 : sc, false);
        }
        o += `<rect x="${r1(x + W - 50 * s)}" y="${r1(cy - 7 * s)}" width="${r1(20 * s)}" height="${r1(14 * s)}" rx="2" fill="#111"/><rect x="${r1(x + W - 48 * s)}" y="${r1(cy - 5 * s)}" width="${r1(16 * s)}" height="${r1(10 * s)}" rx="1" fill="#c62828"/>`;
        break;
      }
      case 'cond': {
        o += `<rect x="${r1(cx - 30 * s)}" y="${r1(cy - 9 * s)}" width="${r1(60 * s)}" height="${r1(18 * s)}" rx="2" fill="#050505"/>`;
        if (L.meter) o += `<text x="${r1(cx)}" y="${r1(cy + 4 * s)}" text-anchor="middle" font-size="${r1(11 * s)}" fill="#ff5a3c" font-family="JetBrains Mono,monospace">230V</text>`;
        if (L.light) for (const lx of [x + 40 * s, x + W - 40 * s]) o += `<rect x="${r1(lx - 6 * s)}" y="${r1(y + 2 * s)}" width="${r1(12 * s)}" height="${r1(h - 4 * s)}" rx="2" fill="#2a2b2e"/><circle cx="${r1(lx)}" cy="${r1(y + h - 6 * s)}" r="${r1(2.5 * s)}" fill="#fff6e0" filter="url(#br-glow)"/>`;
        o += `<rect x="${r1(x + W - 70 * s)}" y="${r1(cy - 7 * s)}" width="${r1(20 * s)}" height="${r1(14 * s)}" rx="2" fill="#111"/><rect x="${r1(x + W - 68 * s)}" y="${r1(cy - 5 * s)}" width="${r1(16 * s)}" height="${r1(10 * s)}" rx="1" fill="#c62828"/>`;
        break;
      }
    }
    return o;
  }


  /* ---------- Modellgetreue Fronten ----------
     Anordnung (Displays, Regler, Tasten, Lüftung, Buchsenfeld) je Modell nach Herstellerfotos und Datenblattbeschreibung,
     ohne Logos. Jede Funktion zeichnet auf die Frontplatte und gibt den Bereich für die Buchsen zurück (Anteil 0–1 der Innenbreite). */
  function kit(ix, iy, iw, ih, s) {
    const X = (f) => ix + f * iw, Y = (f) => iy + f * ih, cy = iy + ih / 2;
    const k = {
      X, Y, s,
      screen(f0, f1, lines, col = 'blue', t = 0.12, b = 0.88) { return lcd(X(f0), Y(t), (f1 - f0) * iw, (b - t) * ih, s, lines, col === 'amber'); },
      touch(f0, f1, t = 0.1, b = 0.9) { // farbiger Touchscreen mit Kanalstreifen
        const x0 = X(f0), w = (f1 - f0) * iw, y0 = Y(t), hh = (b - t) * ih;
        let o = `<rect x="${r1(x0 - 1.5)}" y="${r1(y0 - 1.5)}" width="${r1(w + 3)}" height="${r1(hh + 3)}" rx="2" fill="#050505"/><rect x="${r1(x0)}" y="${r1(y0)}" width="${r1(w)}" height="${r1(hh)}" rx="1.5" fill="#0b1622"/>`;
        o += `<rect x="${r1(x0)}" y="${r1(y0)}" width="${r1(w)}" height="${r1(hh * 0.14)}" fill="#1d3550"/>`;
        const n = Math.max(4, Math.floor(w / (9 * s)));
        for (let i = 0; i < n; i++) { const lv = 0.25 + ((i * 37) % 60) / 100; o += `<rect x="${r1(x0 + 3 * s + i * (w - 6 * s) / n)}" y="${r1(y0 + hh * (0.95 - lv * 0.75))}" width="${r1((w - 6 * s) / n * 0.55)}" height="${r1(hh * lv * 0.75)}" fill="${i % 5 === 4 ? '#ff9e3d' : '#3fd07a'}" opacity=".85"/>`; }
        return o + `<rect x="${r1(x0)}" y="${r1(y0)}" width="${r1(w)}" height="${r1(hh * 0.45)}" fill="#fff" opacity=".05"/>`;
      },
      knobs(f0, f1, n, yf = 0.5, rf = 0.28) { let o = ''; for (let i = 0; i < n; i++) o += knob(X(f0 + (f1 - f0) * (i + 0.5) / n), Y(yf), Math.min(rf * ih, (f1 - f0) * iw / n * 0.38)); return o; },
      btns(f0, f1, n, rows = 1, col = '#30333a', lit = []) {
        let o = '';
        const bw = (f1 - f0) * iw / n, bh = Math.min(ih / rows * 0.6, bw * 0.75);
        for (let r = 0; r < rows; r++) for (let i = 0; i < n; i++) {
          const on = lit.includes(r * n + i);
          o += `<rect x="${r1(X(f0) + i * bw + bw * 0.15)}" y="${r1(iy + (r + 0.5) * ih / rows - bh / 2)}" width="${r1(bw * 0.7)}" height="${r1(bh)}" rx="${r1(1.2 * s)}" fill="${on ? '#e8e8e2' : col}" stroke="#000" stroke-opacity=".6"/>`;
        }
        return o;
      },
      leds(f0, f1, n, cols = ['#38f07a'], yf = 0.5) { let o = ''; for (let i = 0; i < n; i++) o += led(X(f0 + (f1 - f0) * (i + 0.5) / n), Y(yf), Math.max(1, 1.2 * s), cols[i % cols.length]); return o; },
      meters(f0, ch, seg = 6) {
        let o = '';
        for (let c = 0; c < ch; c++) for (let l = 0; l < seg; l++)
          o += `<rect x="${r1(X(f0) + c * 4.6 * s)}" y="${r1(Y(0.88) - l * (ih * 0.76 / seg))}" width="${r1(3.2 * s)}" height="${r1(ih * 0.76 / seg * 0.6)}" fill="${l >= seg - 1 ? '#ff4a3a' : l >= seg - 2 ? '#ffc43a' : '#3cf06e'}" opacity="${l < 2 + (c % 3) ? 1 : 0.2}"/>`;
        return o;
      },
      grille(f0, f1) { return vents(X(f0), iy, (f1 - f0) * iw, ih, s, '#050506'); },
      seg(f, text, col = '#ff3b2f') { const w = text.length * 7 * s + 4 * s; return `<rect x="${r1(X(f))}" y="${r1(cy - 6 * s)}" width="${r1(w)}" height="${r1(12 * s)}" rx="1" fill="#120404"/><text x="${r1(X(f) + 2 * s)}" y="${r1(cy + 4 * s)}" font-size="${r1(11 * s)}" fill="${col}" font-family="JetBrains Mono,monospace">${text}</text>`; },
      rocker(f) { return `<rect x="${r1(X(f))}" y="${r1(cy - 7 * s)}" width="${r1(9 * s)}" height="${r1(14 * s)}" rx="1" fill="#0a0a0a"/><rect x="${r1(X(f) + 1.2 * s)}" y="${r1(cy - 5.5 * s)}" width="${r1(6.6 * s)}" height="${r1(6 * s)}" fill="#3a3a3a"/>`; },
      ir(f) { return `<rect x="${r1(X(f))}" y="${r1(cy - 4 * s)}" width="${r1(12 * s)}" height="${r1(8 * s)}" rx="${r1(2 * s)}" fill="#3a0a10" opacity=".9"/>`; },
      wheel(f, rf = 0.36) { const r = Math.min(rf * ih, 11 * s); return `<circle cx="${r1(X(f))}" cy="${r1(cy + 1)}" r="${r1(r)}" fill="#000" opacity=".5"/><circle cx="${r1(X(f))}" cy="${r1(cy)}" r="${r1(r)}" fill="#1d1f23" stroke="#4a4d52"/><circle cx="${r1(X(f) + r * 0.5)}" cy="${r1(cy - r * 0.4)}" r="${r1(r * 0.14)}" fill="#4a4d52"/>`; },
      jack(f) { return connector({ Name: 'Kopfhörer', Connector: 'Klinke 6,3', Signal: 'Analog Audio', Direction: 'OUT', Id: 'hp' }, X(f), cy, s * 0.9, false); },
      usb(f) { return connector({ Name: 'USB', Connector: 'USB-A', Signal: 'USB', Direction: 'I/O', Id: 'usb' }, X(f), cy, s * 0.9, false); },
      text(f, t, col = '#cfd2d6', fs = 6) { return `<text x="${r1(X(f))}" y="${r1(cy + fs * s * 0.35)}" font-size="${r1(fs * s)}" fill="${col}" font-family="Space Grotesk,Inter,sans-serif" font-weight="600">${esc(t)}</text>`; }
    };
    return k;
  }
  // je Kanal: Display, Tasten (Funkempfänger/-sender mit n Kanälen ab f0)
  const chStrips = (k, f0, f1, n, lines, scrCol = 'blue') => {
    let o = ''; const w = (f1 - f0) / n;
    for (let i = 0; i < n; i++) { const a = f0 + i * w; o += k.screen(a, a + w * 0.66, lines(i), scrCol) + k.btns(a + w * 0.68, a + w * 0.95, 2, 2); }
    return o;
  };
  const RIO = (k) => ({ svg: k.rocker(0.005) + k.seg(0.035, '01') + k.leds(0.005, 0.07, 4, ['#38f07a', '#38f07a', '#ffc43a', '#ff4a3a'], 0.82), p: [0.09, 1] });
  const AMP_DB = (ch) => (k) => ({ svg: k.touch(0.26, 0.5) + k.wheel(0.55, 0.3) + k.meters(0.6, ch, 6) + k.grille(0.72, 1) + k.grille(0, 0.22), p: null });
  const AMP_LA = (ch) => (k) => ({ svg: k.screen(0.02, 0.2, ['PRESET 12', 'A -3.0 B -3.0'], 'blue') + k.btns(0.21, 0.3, 2, 2) + k.wheel(0.34, 0.26) + k.meters(0.4, ch, 6) + k.grille(0.5, 1), p: null });
  const MODELS = {
    'real-yamaha-rio3224-d2': RIO, 'real-yamaha-rio1608-d2': RIO, 'real-yamaha-tio1608-d2': RIO,
    'real-ah-dx168': (k) => ({ svg: k.leds(0.01, 0.06, 6, ['#38f07a', '#5aa9ff'], 0.3) + k.leds(0.01, 0.06, 6, ['#38f07a', '#ffc43a'], 0.7), p: [0.08, 1] }),
    'real-midas-dl16': (k) => ({ svg: k.screen(0.0, 0.08, ['ID 1', '48k'], 'blue', 0.15, 0.55) + k.btns(0, 0.08, 3, 1) , p: [0.1, 1] }),
    'real-ah-cdm32': (k) => ({ svg: k.leds(0.005, 0.05, 3, ['#38f07a', '#5aa9ff', '#ffc43a'], 0.15) + k.rocker(0.01), p: [0.07, 1] }),
    'real-behringer-x32-rack': (k) => ({ svg: k.touch(0.0, 0.22, 0.08, 0.62) + k.knobs(0.0, 0.22, 6, 0.82, 0.09) + k.btns(0.23, 0.33, 3, 4) + k.usb(0.35) + k.jack(0.38), p: [0.41, 1] }),
    'real-behringer-wing-rack': (k) => ({ svg: k.touch(0.0, 0.33, 0.06, 0.78) + k.knobs(0.0, 0.33, 4, 0.9, 0.06) + k.btns(0.34, 0.42, 2, 5) + k.usb(0.44), p: [0.47, 1] }),
    'real-shure-ulxd4q': (k) => ({ svg: k.rocker(0.0) + chStrips(k, 0.04, 0.86, 4, (i) => ['CH' + (i + 1) + ' ' + (518 + i * 6.35).toFixed(3), '▮▮▮▯ ▮▮▯']) + k.ir(0.87) + k.wheel(0.95, 0.32), p: null }),
    'real-shure-ad4q': (k) => ({ svg: k.rocker(0.0) + chStrips(k, 0.04, 0.8, 4, (i) => ['CH' + (i + 1) + ' VOX', '▮▮▮▮▯']) + k.jack(0.84) + k.knobs(0.87, 0.9, 1, 0.5, 0.25) + k.wheel(0.95, 0.34), p: null }),
    'real-shure-qlxd4': (k) => ({ svg: k.screen(0.25, 0.65, ['QLXD4 G51', '518.000 MHz']) + k.btns(0.66, 0.8, 2, 2) + k.ir(0.82) + k.rocker(0.93), p: null }),
    'real-sennheiser-ewdx-em4-dante': (k) => ({ svg: k.screen(0.05, 0.4, ['CH1 VOX 518.000', 'CH2 GTR 524.350'], 'blue') + k.wheel(0.46, 0.3) + k.leds(0.52, 0.7, 4, ['#38f07a']) + k.jack(0.78) + k.knobs(0.82, 0.86, 1) + k.rocker(0.93), p: null }),
    'real-sennheiser-em6000': (k) => ({ svg: k.touch(0.05, 0.36, 0.12, 0.88) + k.wheel(0.42, 0.3) + k.btns(0.48, 0.6, 2, 1) + k.jack(0.7) + k.knobs(0.74, 0.78, 1) + k.rocker(0.93), p: null }),
    'real-sennheiser-sr2050-iem': (k) => ({ svg: chStrips(k, 0.05, 0.72, 2, (i) => ['IEM' + (i + 1) + ' 626.000', 'L ▮▮▮▯ R ▮▮▯']) + k.jack(0.8) + k.knobs(0.84, 0.88, 1) + k.rocker(0.93), p: null }),
    'real-shure-p10t': (k) => ({ svg: chStrips(k, 0.04, 0.7, 2, (i) => ['TX' + (i + 1) + ' 470.000', 'ST ▮▮▮▯']) + k.jack(0.76) + k.knobs(0.8, 0.84, 1) + k.rocker(0.93), p: null }),
    'real-shure-ua845uwb': (k) => ({ svg: k.rocker(0.02) + k.leds(0.1, 0.3, 4, ['#38f07a']) + k.text(0.35, 'ANTENNA DISTRIBUTION'), p: null }),
    'real-db-d80': AMP_DB(4), 'real-db-d20': AMP_DB(4), 'real-db-d40': AMP_DB(4),
    'real-lac-la12x': AMP_LA(4), 'real-lac-la4x': AMP_LA(4), 'real-lac-la716': AMP_LA(16),
    'real-labgruppen-plm20k44': (k) => ({ svg: k.screen(0.02, 0.22, ['PLM 20K44', 'Lake ▮▮▮▯'], 'blue') + k.btns(0.23, 0.33, 3, 2) + k.meters(0.36, 4, 6) + k.grille(0.46, 1), p: null }),
    'real-powersoft-x4': (k) => ({ svg: k.screen(0.02, 0.16, ['X4  ARMONIA'], 'blue') + k.leds(0.18, 0.3, 4, ['#38f07a']) + k.grille(0.34, 1), p: null }),
    'real-luminex-gigacore-16xt': (k) => ({ svg: k.screen(0.0, 0.1, ['GC16Xt', 'G1 ▮▮'], 'blue') + k.btns(0.0, 0.1, 3, 1), p: [0.12, 1] }),
    'real-luminex-gigacore-30i': (k) => ({ svg: k.leds(0.0, 0.05, 3, ['#38f07a', '#f39200'], 0.5), p: [0.06, 1] }),
    'real-luminex-luminode-12': (k) => ({ svg: k.screen(0.0, 0.12, ['LumiNode 12', 'sACN ▮▮▮'], 'blue') + k.btns(0.0, 0.12, 3, 1), p: [0.14, 1] }),
    'real-netgear-m4250-10g2f': (k) => ({ svg: k.leds(0.0, 0.06, 3, ['#38f07a', '#ffc43a']), p: [0.08, 1] }),
    'real-yamaha-swr2311p-10g': (k) => ({ svg: k.leds(0.0, 0.06, 3, ['#38f07a', '#ffc43a']), p: [0.08, 1] }),
    'real-ma-gma3-pu-m': (k) => ({ svg: k.touch(0.02, 0.3, 0.1, 0.9) + k.btns(0.32, 0.46, 3, 3) + k.usb(0.5) + k.usb(0.54) + k.grille(0.58, 0.85), p: [0.86, 1] }),
    'real-bmd-videohub-12g-40': (k) => ({ svg: k.touch(0.02, 0.2) + k.btns(0.22, 0.92, 20, 2, '#2d3036', [6, 20]) + k.wheel(0.96, 0.25), p: null }),
    'real-bmd-atem-2me-constellation-hd': (k) => ({ svg: k.touch(0.02, 0.18) + k.btns(0.2, 0.3, 3, 1) + k.leds(0.32, 0.4, 2), p: null }),
    'real-dbx-driverack-pa2': (k) => ({ svg: k.screen(0.25, 0.48, ['PA2  Program 1', 'IN ▮▮▮ OUT ▮▮▮'], 'blue') + k.wheel(0.53, 0.32) + k.btns(0.58, 0.82, 6, 1) + k.rocker(0.93), p: [0.02, 0.2] }),
    'real-clearcom-hms4x': (k) => ({ svg: k.screen(0.12, 0.26, ['CH A  CH B', 'CH C  CH D']) + k.btns(0.28, 0.72, 8, 2, '#30333a', [0, 9]) + k.knobs(0.74, 0.86, 2, 0.5, 0.25), p: [0.0, 0.1] }),
    'real-apc-smt1500rmi2u': (k) => ({ svg: k.grille(0, 0.62) + k.screen(0.66, 0.86, ['ONLINE 230V', 'LOAD 32%'], 'blue', 0.25, 0.75) + k.btns(0.87, 0.97, 2, 1), p: null }),
    'real-swisson-xsp5r': (k) => ({ svg: k.leds(0.0, 0.08, 4, ['#38f07a', '#ffc43a']), p: [0.1, 1] })
  };

  /* ---------- Hauptfunktion ---------- */
  // d: Gerät, side: 'Front'|'Rear', x/y: linke obere Ecke der 19"-Hüllkurve, s: px pro mm, h: Höhe in px
  function face(d, side, x, y, s, h, opts = {}) {
    const b = brand(d);
    const rear = side !== 'Front';
    const faceCol = rear ? shade(b.face, light(b.face) ? -55 : -6) : b.face;
    const isLight = light(faceCol);
    const txt = rear ? (isLight ? '#1d1e20' : '#c8cbd0') : b.text;
    const full = d.Width >= 470;
    const W = Math.min(482.6, d.Width) * s;
    const ear = full ? 15.9 * s : 0;
    const cat = String(d.Category || '').toLowerCase();
    const model = String(d.Model || '').toLowerCase();
    const ports = (d.Ports || []).filter((p) => p.Side === side);
    let o = `<g filter="url(#br-shadow)">`;
    // Grundplatte
    o += `<rect x="${r1(x)}" y="${r1(y)}" width="${r1(W)}" height="${r1(h)}" rx="${r1(1.5 * s + 0.5)}" fill="${faceCol}"/>`;
    o += `<rect x="${r1(x)}" y="${r1(y)}" width="${r1(W)}" height="${r1(h)}" rx="${r1(1.5 * s + 0.5)}" fill="url(#br-sheen)"/>`;
    o += `<rect x="${r1(x + 0.5)}" y="${r1(y + 0.5)}" width="${r1(W - 1)}" height="${r1(h - 1)}" rx="${r1(1.5 * s)}" fill="none" stroke="${isLight ? '#ffffff' : '#ffffff'}" stroke-opacity=".12"/>`;
    o += '</g>';
    // Rackwinkel mit Schrauben
    if (full) {
      const units = Math.max(1, Math.round(h / (44.45 * s)));
      for (const ex of [x, x + W - ear]) {
        o += `<rect x="${r1(ex)}" y="${r1(y)}" width="${r1(ear)}" height="${r1(h)}" fill="${shade(faceCol, isLight ? -12 : 10)}" opacity=".9"/>`;
        const scr = (cy) => `<g transform="translate(${r1(ex + ear / 2)} ${r1(cy)})"><ellipse rx="${r1(4.2 * s)}" ry="${r1(3.3 * s)}" fill="#000" opacity=".6"/><circle r="${r1(3 * s)}" fill="url(#br-screw)"/><line x1="${r1(-2 * s)}" x2="${r1(2 * s)}" stroke="#3b3d40" stroke-width="${r1(0.9 * s + 0.2)}"/></g>`;
        o += scr(y + 6.35 * s);
        if (units > 1) o += scr(y + h - 6.35 * s);
      }
    }
    // Griffe vorn bei schweren Geräten
    let ix = x + ear + 3 * s, iw = W - 2 * ear - 6 * s;
    const handles = !rear && full && d.Units >= 2 && /verst|stagebox|mischpult|video|licht/.test(cat);
    if (handles) {
      const hw = 9 * s, hh = h - 9 * s;
      for (const hx of [x + ear + 2 * s, x + W - ear - 2 * s - hw]) {
        o += `<rect x="${r1(hx + 1)}" y="${r1(y + 4.5 * s + 2)}" width="${r1(hw)}" height="${r1(hh)}" rx="${r1(hw / 2)}" fill="#000" opacity=".55"/>`;
        o += `<rect x="${r1(hx)}" y="${r1(y + 4.5 * s)}" width="${r1(hw)}" height="${r1(hh)}" rx="${r1(hw / 2)}" fill="url(#br-metal)"/>`;
      }
      ix += hw + 3 * s; iw -= 2 * (hw + 3 * s);
    }
    // Bildbereich innen
    const iy = y + 3 * s, ih = h - 6 * s;
    // Beschriftung
    const big = d.Units >= 2;
    const labelW = Math.min(iw * 0.32, (big ? 96 : 84) * s);
    const fsBrand = Math.min(big ? 10.5 * s * 1.25 : 7.6 * s * 1.25, ih * 0.42);
    const fsModel = Math.min(6.6 * s * 1.25, ih * 0.3);
    const fit = (t, fs, k) => { const est = String(t).length * fs * k, max = labelW - 4 * s; return est > max && max > 0 ? ` textLength="${r1(max)}" lengthAdjust="spacingAndGlyphs"` : ''; };
    const ventPlate = /zubeh/.test(cat) && /lüft|vent|round|lochblech|safety|plexi|brush|blindplatte 1 he/i.test(model);
    if (!b.label) { if (!ventPlate || rear) o += `<text x="${r1(ix + 2 * s)}" y="${r1(iy + ih / 2 + fsModel * 0.35)}" font-family="Space Grotesk,Inter,sans-serif" font-weight="600" font-size="${r1(fsModel * 1.15)}" fill="${txt}" opacity=".8"${fit(d.Model, fsModel * 1.15, 0.55)}>${esc(d.Model)}</text>`; }
    else {
    o += `<text x="${r1(ix + 2 * s)}" y="${r1(iy + fsBrand + (big ? 2 * s : 0))}" font-family="Space Grotesk,Inter,sans-serif" font-weight="700" letter-spacing=".04em" font-size="${r1(fsBrand)}" fill="${rear ? txt : b.text}"${fit(b.label, fsBrand, 0.68)}>${esc(b.label)}</text>`;
    o += `<text x="${r1(ix + 2 * s)}" y="${r1(iy + fsBrand + fsModel + (big ? 5 * s : 1.5 * s))}" font-family="JetBrains Mono,monospace" font-size="${r1(fsModel)}" fill="${rear ? txt : b.accent}" opacity=".95"${fit(d.Model, fsModel, 0.6)}>${esc(d.Model)}</text>`;
    if (!rear && /^#/.test(b.accent)) o += `<rect x="${r1(ix + 2 * s)}" y="${r1(iy + fsBrand + 1.3 * s)}" width="${r1(Math.min(labelW - 4 * s, 26 * s))}" height="${r1(0.8 * s)}" fill="${b.accent}" opacity=".85"/>`;
    }
    // Power-LED
    if (!rear && !/zubeh|passiv|strom/.test(cat)) o += led(ix + labelW - 4 * s, iy + ih - 4 * s, Math.max(1.1, 1.3 * s), '#38f07a');
    let ax = ix + labelW, aw = iw - labelW;
    const ay = iy, ah = ih;

    // Kategorien
    const look = accessoryLook(d, cat, model);
    const mf = !rear && MODELS[d.Id];
    if (mf) {
      const m = mf(kit(ax, ay, aw, ah, s));
      o += m.svg;
      if (m.p) { const a0 = ax + m.p[0] * aw; aw = (m.p[1] - m.p[0]) * aw; ax = a0; } else aw = 0;
    } else if (!rear && look) {
      o += drawLook(look, d, x, y, W, h, ix, iy, iw, ih, ax, ay, aw, ah, s);
      aw = 0;
    } else if (!rear) {
      if (/funk/.test(cat)) {
        const ch = Math.max(1, Math.min(4, (d.Ports || []).filter((p) => p.Signal === 'Analog Audio' && p.Direction === 'OUT' && p.Side === 'Rear' && /xlr/i.test(p.Connector)).length || 2));
        const dw = Math.min(64 * s, (aw - 26 * s) / ch - 4 * s);
        for (let i = 0; i < ch; i++) {
          const dx = ax + i * (dw + 4 * s);
          o += lcd(dx, ay + 2 * s, dw, ah - 4 * s, s, [`CH${i + 1} ${(518 + i * 6.35).toFixed(3)}`, `▮▮▮▮▯A ▮▮▮▯B`], false);
        }
        const kx = ax + ch * (dw + 4 * s) + 6 * s;
        o += knob(kx + 6 * s, ay + ah / 2, Math.min(6 * s, ah * 0.36));
        aw = Math.max(0, ax + aw - (kx + 16 * s)); ax = kx + 16 * s;
      } else if (/verst/.test(cat)) {
        const dw = Math.min(70 * s, aw * 0.3);
        o += lcd(ax, ay + 2 * s, dw, Math.min(ah - 4 * s, 38 * s), s, ['A  -12 dB', 'B  -14 dB', 'C  -11 dB', 'D  -18 dB'].slice(0, big ? 4 : 2), true);
        o += knob(ax + dw + 9 * s, ay + ah / 2, Math.min(6.5 * s, ah * 0.34));
        const mx = ax + dw + 20 * s;
        for (let c = 0; c < 4; c++) for (let l = 0; l < (big ? 6 : 3); l++)
          o += `<rect x="${r1(mx + c * 5 * s)}" y="${r1(ay + ah - 4 * s - l * 3.4 * s)}" width="${r1(3.4 * s)}" height="${r1(2.2 * s)}" fill="${l > 4 ? '#ff4a3a' : l > 3 ? '#ffc43a' : '#3cf06e'}" opacity="${l < 3 - (c % 2) ? 1 : 0.22}"/>`;
        const vx = mx + 24 * s;
        o += vents(vx, ay, Math.max(0, ax + aw - vx - (ports.length ? aw * 0.35 : 0)), ah, s, '#060607');
        if (ports.length) { aw = aw * 0.35; ax = ix + iw - aw; } else aw = 0;
      } else if (/mischpult/.test(cat)) {
        const dw = Math.min(110 * s, aw * 0.45);
        o += lcd(ax, ay + 2 * s, dw, ah - 4 * s, s, ['MAIN LR   -6.0', 'CH01  VOX   ▮▮▮▮▯', 'CH02  GTR   ▮▮▮▯▯'], false);
        for (let i = 0; i < 4; i++) o += knob(ax + dw + 10 * s + i * 13 * s, ay + ah * 0.5, Math.min(5 * s, ah * 0.2));
        ax += dw + 60 * s; aw = Math.max(0, aw - dw - 60 * s);
      } else if (/licht/.test(cat) && /grandma|processing|console/i.test(model)) {
        const dw = Math.min(80 * s, aw * 0.38);
        o += lcd(ax, ay + 3 * s, dw, ah * 0.5, s, ['grandMA3 PU', 'Session ONLINE'], false);
        o += vents(ax + dw + 8 * s, ay, aw - dw - 8 * s - (ports.length ? 60 * s : 0), ah, s, '#060607');
        ax = ix + iw - 60 * s; aw = 60 * s;
      } else if (/video/.test(cat)) {
        const dw = Math.min(62 * s, aw * 0.3);
        o += lcd(ax, ay + 3 * s, dw, ah - 6 * s, s, ['SDI 12G', 'IN 01 > OUT 07', 'CAM 1'], false);
        const bx = ax + dw + 8 * s, bs = Math.min(7 * s, (ah - 8 * s) / 3), cols = Math.max(0, Math.min(20, Math.floor((aw - dw - 10 * s - (ports.length ? 60 * s : 0)) / (bs + 2 * s))));
        for (let r = 0; r < 2; r++) for (let c = 0; c < cols; c++) {
          const on = (r === 0 && c === 6) || (r === 1 && c === 0);
          o += `<rect x="${r1(bx + c * (bs + 2 * s))}" y="${r1(ay + ah / 2 - bs - 1.5 * s + r * (bs + 3 * s))}" width="${r1(bs)}" height="${r1(bs)}" rx="${r1(1.2 * s)}" fill="${on ? '#f4f4f0' : '#2d3036'}" stroke="#000" stroke-opacity=".6"/>`;
        }
        if (ports.length) { ax = ix + iw - 60 * s; aw = 60 * s; } else aw = 0;
      } else if (/zubeh/.test(cat)) {
        if (/schublade|drawer/i.test(model)) {
          o += `<rect x="${r1(ix)}" y="${r1(iy)}" width="${r1(iw)}" height="${r1(ih)}" rx="2" fill="none" stroke="#000" stroke-opacity=".6"/>`;
          o += `<rect x="${r1(x + W / 2 - 40 * s)}" y="${r1(y + h / 2 - 3 * s)}" width="${r1(80 * s)}" height="${r1(6 * s)}" rx="${r1(3 * s)}" fill="url(#br-metal-v)"/>`;
        } else if (/lüft|vent/i.test(model)) o += vents(ix, iy, iw, ih, s, '#050505');
        else if (/fachboden|shelf/i.test(model)) o += `<rect x="${r1(ix)}" y="${r1(y + h - 8 * s)}" width="${r1(iw)}" height="${r1(5 * s)}" fill="#000" opacity=".45"/>`;
        aw = 0;
      } else if (/strom/.test(cat) && !ports.length) {
        const n = Math.max(1, Math.min(16, parseInt((model.match(/(\d+)\s*(?:×|x|s|ss)?\b/i) || model.match(/pdu\s*(\d+)/i) || [0, 8])[1], 10) || 8));
        const sw = Math.min(40 * s, aw / n);
        for (let i = 0; i < n; i++) o += connector({ Name: 'Schuko ' + (i + 1), Connector: 'Schuko', Signal: 'Strom', Direction: 'OUT', Id: 'sch' + i }, ax + sw * (i + 0.5), ay + ah / 2, Math.min(s, (ah / 40) * 0.95), false);
        aw = 0;
      }
    } else if (!ports.length || /verst|video|licht|netz/.test(cat)) {
      // Rückseite: Lüftung neben den Anschlüssen
      const need = ports.length ? Math.min(aw, Math.max(aw * 0.55, ports.length * 22 * s / Math.max(1, Math.floor(ah / (26 * s))))) : 0;
      if (aw - need > 30 * s && d.Units >= 1 && !/zubeh/.test(cat)) o += vents(ax, ay, aw - need - 4 * s, ah, s, '#040405');
      ax = ax + aw - need; aw = need;
    }
    // Anschlüsse
    const placed = ports.filter((p) => p.X != null && p.Y != null);
    if (placed.length === ports.length && ports.length && opts.usePositions) {
      for (const p of ports) o += connector(p, x + p.X * W, y + p.Y * h, s * 0.9, isLight);
    } else if (aw > 0) {
      o += packPorts(ports, ax, ay, aw, ah, s, isLight).svg;
    }
    // Typenschild hinten
    if (rear && d.Units >= 1) o += `<text x="${r1(x + W - ear - 4 * s)}" y="${r1(y + h - 3 * s)}" text-anchor="end" font-size="${r1(Math.max(5, 4.5 * s * 1.25))}" fill="${txt}" opacity=".6" font-family="JetBrains Mono,monospace">${d.Units} HE · ${d.Weight != null ? d.Weight + ' kg' : '? kg'}</text>`;
    return o;
  }

  // Verläufe eines SVG-Strings auf eigene IDs umstellen (z. B. für den Druck, wo die App ausgeblendet ist)
  let scopeN = 0;
  function scope(svg) { const pre = 'brp' + (++scopeN) + '-'; return String(svg).replace(/(id="|url\(#)br-/g, '$1' + pre); }
  const api = { face, defs, brand, connector, connSize, scope };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else root.BRFace = api;
})(typeof globalThis !== 'undefined' ? globalThis : this);
