/* =====================================================================
 * Homepage publications rendered from publications.bib
 * ---------------------------------------------------------------------
 * Edit publications.bib only; this script builds the cards, the section
 * counters and the per-paper "BibTeX" buttons automatically.
 * ===================================================================== */
(function () {
  'use strict';
  const BIB_URL = 'publications.bib';
  const OWNER = /^Memi[sş]$/i; // surname highlighted in author lists

  // ---------------- BibTeX parser ----------------
  function parseBib(src) {
    const out = []; let i = 0;
    while ((i = src.indexOf('@', i)) !== -1) {
      const m = /^@(\w+)\s*\{/.exec(src.slice(i));
      if (!m) { i++; continue; }
      const type = m[1].toLowerCase();
      if (type === 'comment' || type === 'string' || type === 'preamble') { i += m[0].length; continue; }
      let j = i + m[0].length, depth = 1;
      while (j < src.length && depth > 0) { const c = src[j]; if (c === '{') depth++; else if (c === '}') depth--; j++; }
      const raw = src.slice(i, j), body = src.slice(i + m[0].length, j - 1);
      const comma = body.indexOf(',');
      const entry = { type, key: body.slice(0, comma).trim(), fields: {}, raw };
      let k = comma + 1;
      while (k < body.length) {
        const fm = /^\s*([\w-]+)\s*=\s*/.exec(body.slice(k));
        if (!fm) break;
        k += fm[0].length;
        let val = '';
        if (body[k] === '{') { let d = 1, s = k + 1; k++; while (k < body.length && d > 0) { if (body[k] === '{') d++; else if (body[k] === '}') d--; k++; } val = body.slice(s, k - 1); }
        else if (body[k] === '"') { const s = k + 1; k++; while (k < body.length && body[k] !== '"') k++; val = body.slice(s, k); k++; }
        else { const s = k; while (k < body.length && body[k] !== ',') k++; val = body.slice(s, k).trim(); }
        entry.fields[fm[1].toLowerCase()] = val.replace(/\s+/g, ' ').trim();
        const nc = body.indexOf(',', k); if (nc === -1) break; k = nc + 1;
      }
      out.push(entry); i = j;
    }
    return out;
  }

  // ---------------- LaTeX -> Unicode ----------------
  const ACC = {
    '"': { a: 'ä', o: 'ö', u: 'ü', A: 'Ä', O: 'Ö', U: 'Ü', e: 'ë', i: 'ï' },
    "'": { a: 'á', e: 'é', i: 'í', o: 'ó', u: 'ú', A: 'Á', E: 'É', I: 'Í', O: 'Ó', U: 'Ú', c: 'ć', s: 'ś', n: 'ń' },
    '`': { a: 'à', e: 'è', i: 'ì', o: 'ò', u: 'ù' },
    '^': { a: 'â', e: 'ê', i: 'î', o: 'ô', u: 'û', A: 'Â', I: 'Î' },
    '~': { n: 'ñ', a: 'ã', o: 'õ', N: 'Ñ' },
    c: { c: 'ç', s: 'ş', C: 'Ç', S: 'Ş', g: 'ģ' },
    u: { g: 'ğ', G: 'Ğ', a: 'ă', A: 'Ă' },
    v: { s: 'š', c: 'č', z: 'ž', S: 'Š', C: 'Č', Z: 'Ž', r: 'ř', e: 'ě' },
    '.': { I: 'İ', z: 'ż', Z: 'Ż' },
    H: { o: 'ő', u: 'ű', O: 'Ő', U: 'Ű' }
  };
  function delatex(s) {
    if (!s) return '';
    s = s.replace(/\\i(?![a-zA-Z])\s?/g, 'ı').replace(/\{\\i\}/g, 'ı');
    s = s.replace(/\\(["'`^~.]|[cuvH](?=[\s{]))\s*\{?\s*([A-Za-zı])\s*\}?/g, (m, a, ch) => (ACC[a] && ACC[a][ch]) || ch);
    s = s.replace(/\\&/g, '&').replace(/\\%/g, '%').replace(/\\_/g, '_').replace(/---/g, '—').replace(/--/g, '–').replace(/~/g, '\u00a0');
    s = s.replace(/\\textit\{([^}]*)\}|\\emph\{([^}]*)\}/g, (m, a, b) => a || b);
    s = s.replace(/[{}]/g, '');
    return s.trim();
  }
  const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

  function authorList(a) {
    return delatex(a).split(/\s+and\s+/).map(p => {
      p = p.trim(); let last, first;
      if (p.includes(',')) { [last, first] = p.split(',').map(x => x.trim()); }
      else { const t = p.split(/\s+/); last = t.pop(); first = t.join(' '); }
      const ini = (first || '').split(/[\s-]+/).filter(Boolean).map(x => /\.$/.test(x) && x.length <= 3 ? x : x[0] + '.').join(' ');
      const txt = `${last}${ini ? ' ' + ini : ''}`;
      return OWNER.test(last) ? `<strong>${esc(txt)}</strong>` : esc(txt);
    }).join(', ');
  }

  // ---------------- Sections ----------------
  const SECTIONS = [
    { id: 'sci', title: 'Articles Indexed SCI / SCI-E / SSCI', icon: 'fa-award', cats: ['sci'] },
    { id: 'esci', title: 'Articles Indexed ESCI &amp; SCOPUS', icon: 'fa-database', cats: ['esci'] },
    { id: 'other', title: 'Articles Indexed Other Indices', icon: 'fa-list-check', cats: ['other'] },
    { id: 'proc', title: 'Book Chapters, Proceedings &amp; Presentations', icon: 'fa-users', cats: ['chapter', 'proceeding', 'abstract', 'poster'] },
    { id: 'thesis', title: 'Theses', icon: 'fa-graduation-cap', cats: ['thesis'] }
  ];
  function category(e) {
    const c = (e.fields.category || '').toLowerCase();
    if (c) return c;
    if (e.type === 'incollection' || e.type === 'inbook') return 'chapter';
    if (e.type === 'inproceedings' || e.type === 'conference') return 'proceeding';
    if (e.type === 'phdthesis' || e.type === 'mastersthesis') return 'thesis';
    return 'other';
  }
  function cardClass(e, cat) {
    if (cat === 'sci') { const q = /Q([1-4])/.exec(e.fields.badges || ''); return q ? 'border-q' + q[1] : 'border-q2'; }
    if (cat === 'esci') return /ESCI/i.test(e.fields.badges || '') ? 'border-esci' : 'border-scopus';
    if (cat === 'other') return 'border-other';
    return { chapter: 'border-chapter', proceeding: 'border-proc', abstract: 'border-abstract', poster: 'border-poster', thesis: 'border-chapter' }[cat] || 'border-other';
  }
  function badgeHtml(b) {
    const t = b.trim(); if (!t) return '';
    let cls = 'pub-badge-q2';
    const q = /Q([1-4])/.exec(t);
    if (q) cls = 'pub-badge-q' + q[1]; else if (/ESCI/i.test(t)) cls = 'pub-badge-esci'; else if (/Scopus/i.test(t)) cls = 'pub-badge-scopus'; else cls = 'pub-badge-q2';
    return `<span class="${cls}">${esc(t)}</span>`;
  }
  function metaLine(e, cat) {
    const f = e.fields, venue = delatex(f.journal || f.booktitle || f.school || f.publisher || '');
    const bits = [];
    if (f.volume) bits.push(esc(delatex(f.volume)) + (f.number ? `(${esc(delatex(f.number))})` : ''));
    else if (f.number) bits.push(`(${esc(delatex(f.number))})`);
    if (f.pages) bits.push((cat === 'sci' || cat === 'esci' || cat === 'other' ? '' : (/[–-]/.test(f.pages) ? 'pp. ' : 'p. ')) + esc(delatex(f.pages)));
    if (f.address) bits.push(esc(delatex(f.address)));
    const yr = f.year ? ` (${/accepted/i.test(f.note || '') ? 'Accepted / ' : ''}${esc(f.year)})` : '';
    return `${authorList(f.author || '')} &bull; <em>${esc(venue)}</em>${bits.length ? ', ' + bits.join(', ') : ''}${yr}`;
  }
  function cleanBib(e) { // BibTeX without the website-only fields
    return e.raw.replace(/^\s*(category|badges|scope|format)\s*=\s*\{[^{}]*\},?\s*$\n?/gim, '').replace(/,(\s*\n\})\s*$/, '$1');
  }

  let ENTRIES = [];
  function render(entries, filter) {
    const host = document.getElementById('publications-list'); if (!host) return;
    const q = (filter && filter.q || '').toLowerCase(), year = filter && filter.year;
    const keep = e => {
      if (year && e.fields.year !== year) return false;
      if (!q) return true;
      return (delatex(e.fields.title) + ' ' + delatex(e.fields.author) + ' ' + delatex(e.fields.journal || e.fields.booktitle || '')).toLowerCase().includes(q);
    };
    const html = SECTIONS.map((S, si) => {
      const all = entries.map((e, idx) => ({ e, idx, cat: category(e) })).filter(x => S.cats.includes(x.cat));
      if (!all.length) return '';
      all.sort((a, b) => (parseInt(b.e.fields.year || 0, 10) - parseInt(a.e.fields.year || 0, 10)) || (a.idx - b.idx));
      const N = all.length;
      const shown = all.map((x, r) => ({ ...x, num: N - r })).filter(x => keep(x.e));
      if (!shown.length) return '';
      const cards = shown.map(({ e, cat, num }) => {
        const f = e.fields, badges = (f.badges || '').split(';').map(badgeHtml).join('');
        const fmt = (cat === 'chapter' || cat === 'proceeding' || cat === 'abstract' || cat === 'poster')
          ? `<span class="format-badge ${{ chapter: 'chapter', proceeding: 'proc', abstract: 'abstract', poster: 'poster' }[cat]}">${esc(f.scope || 'International')} &bull; ${esc(f.format || { chapter: 'Book Chapter', proceeding: 'Full-Text Proceeding', abstract: 'Abstract', poster: 'Poster Presentation' }[cat])}</span>` : '';
        const doi = f.doi ? `<a href="https://doi.org/${esc(f.doi)}" target="_blank" rel="noopener" class="pub-doi">DOI: ${esc(f.doi)}</a>` : '';
        return `<div class="pub-card ${cardClass(e, cat)}"><div class="pub-index">${String(num).padStart(2, '0')}</div><div class="pub-body">
          <div class="pub-title">${esc(delatex(f.title))}</div>
          <div class="pub-meta">${fmt}<span>${metaLine(e, cat)}</span>${badges}${doi}
            <button class="pub-bib-btn" data-bib="${esc(e.key)}" title="Copy BibTeX"><i class="fa-solid fa-quote-right"></i> BibTeX</button></div></div></div>`;
      }).join('');
      const open = filter && (filter.q || filter.year) ? true : si === 0;
      return `<div class="accordion-item ${open ? 'active' : ''}"><button class="accordion-header" onclick="toggleAccordion(this)">
          <span><i class="fa-solid ${S.icon}"></i> ${S.title} <em class="pub-count">${shown.length === N ? N : shown.length + ' / ' + N}</em></span>
          <i class="fa-solid fa-chevron-down acc-icon"></i></button>
          <div class="accordion-content"><div class="pub-grid">${cards}</div></div></div>`;
    }).join('');
    host.innerHTML = html || '<p class="pub-empty">No publication matches the filter.</p>';
    host.querySelectorAll('.accordion-item.active .accordion-content').forEach(el => { el.style.maxHeight = el.scrollHeight + 'px'; });
  }

  function updateMetrics(entries) {
    const tot = entries.length, sci = entries.filter(e => category(e) === 'sci').length;
    const n = document.querySelector('[data-metric="pubs"]'), s = document.querySelector('[data-metric="pubs-sci"]');
    if (n) n.textContent = tot;
    if (s) s.textContent = `${sci} SCI / SCI-E / SSCI`;
  }
  function buildToolbar(entries) {
    const years = Array.from(new Set(entries.map(e => e.fields.year).filter(Boolean))).sort((a, b) => b - a);
    const sel = document.getElementById('pub-year');
    if (sel) sel.innerHTML = '<option value="">All years</option>' + years.map(y => `<option>${y}</option>`).join('');
  }
  function copy(text) {
    const ok = () => { const t = document.getElementById('pub-toast'); if (t) { t.classList.add('show'); setTimeout(() => t.classList.remove('show'), 1800); } };
    if (navigator.clipboard && window.isSecureContext) navigator.clipboard.writeText(text).then(ok);
    else { const ta = document.createElement('textarea'); ta.value = text; document.body.appendChild(ta); ta.select(); try { document.execCommand('copy'); ok(); } catch (e) { } ta.remove(); }
  }
  function start(text) {
    ENTRIES = parseBib(text);
    buildToolbar(ENTRIES); updateMetrics(ENTRIES); render(ENTRIES, {});
    const st = document.getElementById('pub-status'); if (st) st.hidden = true;
  }
  function fallback() {
    const st = document.getElementById('pub-status'); if (!st) return;
    st.hidden = false;
    st.innerHTML = `<i class="fa-solid fa-circle-info"></i> The browser blocked reading <code>publications.bib</code> because the page was opened as a local file.
      On GitHub Pages this works automatically. For a local preview, run <code>preview-local.bat</code> (or any local web server), or
      <label class="pub-load">choose publications.bib<input type="file" accept=".bib,.txt" id="pub-file"></label> to load it once.`;
    document.getElementById('pub-file').addEventListener('change', ev => { const f = ev.target.files[0]; if (!f) return; const r = new FileReader(); r.onload = () => start(r.result); r.readAsText(f, 'utf-8'); });
  }

  document.addEventListener('DOMContentLoaded', () => {
    const host = document.getElementById('publications-list'); if (!host) return;
    document.addEventListener('click', ev => {
      const b = ev.target.closest('[data-bib]'); if (!b) return;
      const e = ENTRIES.find(x => x.key === b.dataset.bib); if (e) copy(cleanBib(e));
    });
    const q = document.getElementById('pub-search'), y = document.getElementById('pub-year');
    const go = () => render(ENTRIES, { q: q ? q.value.trim() : '', year: y ? y.value : '' });
    if (q) q.addEventListener('input', go); if (y) y.addEventListener('change', go);
    if (location.protocol === 'file:') { fallback(); }
    fetch(BIB_URL, { cache: 'no-cache' }).then(r => { if (!r.ok) throw new Error(r.status); return r.text(); }).then(start).catch(fallback);
  });

  // exposed for testing
  window.PUBS = { parseBib, delatex, render, start };
})();
