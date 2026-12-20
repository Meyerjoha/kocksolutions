/* Web-Tools als echte Reiter der Website (ohne iframe).
   Jedes Tool bleibt eine eigenständige Seite unter tools/<name>/index.html (Vollbild, PWA, Android-App).
   Auf der Website wird dieselbe Seite in einen Shadow-Root des Reiters geladen: Markup und CSS
   des Tools bleiben dadurch von der Website getrennt (keine doppelten IDs, keine Stil-Konflikte).
   Die Tools fragen ihre Wurzel über KSTools.host('<name>') ab und nutzen sonst das Dokument. */
(function () {
  'use strict';
  const hosts = {};
  const mounting = {};
  const headLinks = new Set();

  // Selektoren der Tool-Stylesheets auf den Shadow-Root umschreiben.
  function scopeCss(css, base) {
    return css
      .replace(/:root\b/g, ':host')
      .replace(/(^|[\s,{}>+~(])(html|body)(?=[\s,{.:#[>+~)])/g, (m, pre) => pre + '.ks-body')
      .replace(/\b100[dsl]?vh\b/g, 'var(--ks-h,100vh)')
      .replace(/url\(\s*(['"]?)(?![a-z][a-z0-9+.-]*:|\/|#)/gi, (m, q) => 'url(' + q + base);
  }

  const BASE_CSS = `
:host{display:block;position:relative;height:var(--ks-h,100vh);contain:layout paint;overflow:hidden;text-align:left}
.ks-body{position:relative;height:100%;margin:0;overflow:auto}
@media print{:host{height:auto;contain:none;overflow:visible}.ks-body{height:auto!important;min-height:0!important;overflow:visible!important}}
`;

  function absolutize(el, base) {
    el.querySelectorAll('[src],[href]').forEach((n) => {
      for (const attr of ['src', 'href']) {
        const v = n.getAttribute(attr);
        if (v && !/^([a-z][a-z0-9+.-]*:|\/|#)/i.test(v)) n.setAttribute(attr, base + v);
      }
    });
  }

  async function mount(name, el) {
    const base = 'tools/' + name + '/';
    const res = await fetch(base + 'index.html', { cache: 'no-cache' });
    if (!res.ok) throw new Error(name + ': ' + res.status);
    const doc = new DOMParser().parseFromString(await res.text(), 'text/html');

    const root = el.shadowRoot || el.attachShadow({ mode: 'open' });
    const styles = [BASE_CSS];
    for (const link of doc.querySelectorAll('link[rel~="stylesheet"], link[rel~="preconnect"]')) {
      const href = link.getAttribute('href') || '';
      if (/^https?:/i.test(href)) {
        // Externe Schriften gehören ins Dokument, damit sie auch im Shadow-Root greifen.
        if (headLinks.has(link.outerHTML)) continue;
        headLinks.add(link.outerHTML);
        document.head.append(link.cloneNode(true));
      } else if (link.rel.includes('stylesheet')) {
        const css = await fetch(base + href, { cache: 'no-cache' }).then((r) => r.text());
        styles.push(scopeCss(css, base));
      }
    }
    doc.querySelectorAll('style').forEach((s) => styles.push(scopeCss(s.textContent, base)));

    const body = document.createElement('div');
    body.className = ('ks-body embedded ' + doc.body.className).trim();
    const scripts = Array.from(doc.body.querySelectorAll('script'));
    scripts.forEach((s) => s.remove());
    absolutize(doc.body, base);
    body.append(...Array.from(doc.body.childNodes).map((n) => document.importNode(n, true)));

    const style = document.createElement('style');
    style.textContent = styles.join('\n');
    root.replaceChildren(style, body);
    hosts[name] = { root, body, base, el };

    // Klassische Skripte eines Tools teilen sich einen eigenen Funktionsbereich,
    // damit ihre globalen Namen nicht mit der Website oder anderen Tools kollidieren.
    const classic = scripts.filter((s) => s.type !== 'module' && s.src);
    if (classic.length) {
      const sources = await Promise.all(classic.map((s) =>
        fetch(base + s.getAttribute('src'), { cache: 'no-cache' }).then((r) => r.text())));
      const code = sources.map((src, i) => '// ' + classic[i].getAttribute('src') + '\n' + src + '\n;').join('\n');
      const run = document.createElement('script');
      run.textContent = '(function(){\n' + code + '\n}).call(window);\n//# sourceURL=' + base + 'bundle.js';
      document.body.append(run);
    }
    for (const s of scripts.filter((x) => x.type === 'module' && x.src)) {
      const run = document.createElement('script');
      run.type = 'module';
      run.src = base + s.getAttribute('src');
      document.body.append(run);
    }
  }

  window.KSTools = {
    host: (name) => hosts[name] || null,
    mount(name, el) {
      if (!mounting[name]) {
        mounting[name] = mount(name, el).catch((err) => {
          delete mounting[name];
          el.textContent = 'Das Tool konnte nicht geladen werden. Bitte Seite neu laden.';
          console.error(err);
        });
      }
      return mounting[name];
    }
  };
})();
