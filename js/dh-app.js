/* =====================================================================
 * Decision Hub – user interface
 * Everything runs locally; no network requests are made with user data.
 * ===================================================================== */
(function () {
  'use strict';
  const REG = window.DH_REG, SDM = window.DH_SDM.SDM, MC = window.DH_MCDM, DATA = window.DH_DATA;
  const $ = (s, el = document) => el.querySelector(s);
  const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

  // ------------------------------------------------------------------
  // Math rendering
  // ------------------------------------------------------------------
  function tex(s, display = true) {
    if (window.katex) {
      try { return window.katex.renderToString(s, { displayMode: display, throwOnError: false, strict: 'ignore' }); } catch (e) { /* fall through */ }
    }
    return `<code class="dh-tex-fallback">${esc(s)}</code>`;
  }
  function renderInline(el) {
    if (window.renderMathInElement && el) {
      window.renderMathInElement(el, { delimiters: [{ left: '\\(', right: '\\)', display: false }, { left: '\\[', right: '\\]', display: true }], throwOnError: false, strict: 'ignore' });
    }
  }

  // ------------------------------------------------------------------
  // Utilities
  // ------------------------------------------------------------------
  function mulberry32(a) { return function () { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
  let rand = mulberry32(2026);
  const r2 = () => Math.round(rand() * 100) / 100;
  const fmt = (x, d = 4) => {
    if (x === null || x === undefined) return '—';
    if (Number.isNaN(x)) return 'NaN';
    if (!Number.isFinite(x)) return x > 0 ? '∞' : '−∞';
    if (x !== 0 && Math.abs(x) < 1e-4) return x.toExponential(3);
    return x.toFixed(d);
  };
  const rankOf = (v, desc = true) => v.map(x => 1 + v.filter(y => (desc ? y > x : y < x)).length);
  function toast(msg, kind = 'ok') {
    const t = $('#dh-toast'); t.textContent = msg; t.className = 'dh-toast show ' + kind;
    clearTimeout(toast._t); toast._t = setTimeout(() => { t.className = 'dh-toast'; }, 2600);
  }
  function copyText(s, okMsg) {
    const done = () => toast(okMsg || 'Copied to clipboard');
    if (navigator.clipboard && window.isSecureContext) navigator.clipboard.writeText(s).then(done, () => fallbackCopy(s, done));
    else fallbackCopy(s, done);
  }
  function fallbackCopy(s, done) {
    const ta = document.createElement('textarea'); ta.value = s; ta.style.position = 'fixed'; ta.style.opacity = '0';
    document.body.appendChild(ta); ta.select(); try { document.execCommand('copy'); done(); } catch (e) { toast('Copy failed', 'err'); } ta.remove();
  }
  function download(name, text, type = 'text/plain') {
    const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([text], { type })); a.download = name;
    document.body.appendChild(a); a.click(); setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 500);
  }
  function msg(text, kind = 'info') { const m = $('#dh-msg'); m.innerHTML = text ? `<i class="fa-solid ${kind === 'err' ? 'fa-triangle-exclamation' : 'fa-circle-info'}"></i> ${text}` : ''; m.className = 'dh-msg ' + kind; }
  function parseIdx(str, N) {
    const s = String(str || '').trim();
    if (!s || s.toLowerCase() === 'all') return Array.from({ length: N }, (_, i) => i + 1);
    const out = [];
    for (const part of s.split(/[,;\s]+/).filter(Boolean)) {
      const m = part.match(/^(\d+)\s*[-–:]\s*(\d+)$/);
      if (m) { const a = +m[1], b = +m[2]; for (let k = Math.min(a, b); k <= Math.max(a, b); k++) out.push(k); }
      else if (/^\d+$/.test(part)) out.push(+part);
      else throw new Error(`Cannot read index “${part}”.`);
    }
    for (const k of out) if (k < 1 || k > N) throw new Error(`Index ${k} is outside 1…${N}.`);
    if (!out.length) throw new Error('The index set is empty.');
    return out;
  }
  function parsePairs(str, n1, n2) {
    const out = [];
    for (const part of String(str).split(/[,;]+/).map(x => x.trim()).filter(Boolean)) {
      const m = part.match(/^\(?\s*(\d+)\s*[-–:\s]\s*(\d+)\s*\)?$/);
      if (!m) throw new Error(`Cannot read pair “${part}”. Use j-k.`);
      const j = +m[1], k = +m[2];
      if (j < 1 || j > n1 || k < 1 || k > n2) throw new Error(`Pair ${j}-${k} is out of range.`);
      out.push([j, k]);
    }
    if (!out.length) throw new Error('Give at least one pair.');
    return out;
  }
  function parseGrid(text) { // CSV/TSV/space -> number matrix (strings kept for TFN cells)
    return text.trim().split(/\r?\n/).map(l => l.trim()).filter(Boolean)
      .map(l => (l.includes('\t') ? l.split('\t') : (l.includes(';') ? l.split(';') : l.split(/[,\s]+/))).map(x => x.trim()));
  }
  const num = x => { const v = parseFloat(String(x).replace(',', '.')); return v; };

  // ------------------------------------------------------------------
  // State
  // ------------------------------------------------------------------
  const st = {
    key: 'sMBR01', fam: 'all', q: '',
    sdm: { m: 4, n: 4, t: 3, ns: [], G: 2, U: 2, mats: [], alt: [], par: [], mnames: [], active: 0, params: {} },
    ahp: null, dec: null, fahp: null, ftop: null, hyb: null,
    last: null
  };
  const meta = () => REG.ALL[st.key];

  // ------------------------------------------------------------------
  // Catalogue
  // ------------------------------------------------------------------
  const FAMS = [
    { id: 'all', label: 'All' }, { id: 'classical', label: 'Classical' }, { id: 'fuzzy', label: 'Fuzzy' },
    { id: 'sdm', label: 'Soft (fpfs)' }, { id: 'hybrid', label: 'Hybrid' }
  ];
  const FAM_LABEL = { classical: 'Classical MCDM', fuzzy: 'Fuzzy MCDM', sdm: 'Soft Decision-Making', hybrid: 'Hybrid Decision Models' };
  const FAM_ICON = { classical: 'fa-scale-balanced', fuzzy: 'fa-wave-square', sdm: 'fa-layer-group', hybrid: 'fa-diagram-project' };

  function renderStats() {
    const c = f => Object.values(REG.ALL).filter(o => o.family === f && !o.upcoming).length;
    $('#dh-stats').innerHTML = [
      ['classical', 'classical MCDM'], ['fuzzy', 'fuzzy MCDM'], ['sdm', 'soft decision-making'], ['hybrid', 'hybrid model']
    ].map(([f, l]) => `<div><b>${c(f)}</b><span>${l}${c(f) > 1 && f === 'hybrid' ? 's' : ''}</span></div>`).join('');
  }
  function renderFamilyTabs() {
    $('#dh-family-tabs').innerHTML = FAMS.map(f => `<button role="tab" class="${st.fam === f.id ? 'on' : ''}" data-fam="${f.id}">${f.label}</button>`).join('');
  }
  function matches(o) {
    if (st.fam !== 'all' && o.family !== st.fam) return false;
    if (!st.q) return true;
    const q = st.q.toLowerCase();
    return (o.key + ' ' + (o.name || '') + ' ' + (o.desc || '')).toLowerCase().includes(q);
  }
  function renderCatalog() {
    const list = $('#dh-method-list');
    const sections = [];
    const item = o => `<button class="dh-item ${o.key === st.key ? 'on' : ''} ${o.upcoming ? 'soon' : ''}" data-key="${esc(o.key)}" title="${esc((o.desc || '').replace(/\\\(|\\\)/g, ''))}">
        <span class="dh-item-name">${esc(o.name || o.key)}${o.star ? ' <i class="fa-solid fa-star" title="Recommended starting point"></i>' : ''}</span>
        ${o.upcoming ? '<span class="dh-pill soon">soon</span>' : ''}
      </button>`;
    for (const fam of ['classical', 'fuzzy', 'sdm', 'hybrid']) {
      if (fam === 'sdm') {
        const groups = Object.keys(REG.GROUPS).map(g => {
          const items = REG.SDM_METHODS.filter(o => o.group === g && matches(o));
          return items.length ? `<div class="dh-subhead">${esc(REG.GROUPS[g])}<span>${items.length}</span></div>${items.map(item).join('')}` : '';
        }).join('');
        if (groups) sections.push(`<div class="dh-sec"><div class="dh-sechead"><i class="fa-solid ${FAM_ICON.sdm}"></i> ${FAM_LABEL.sdm}</div>${groups}
          <div class="dh-note-soon"><i class="fa-regular fa-clock"></i> ifpifs-matrix (intuitionistic) versions are in preparation.</div></div>`);
      } else {
        const items = REG.OTHER_METHODS.filter(o => o.family === fam && matches(o));
        if (items.length) sections.push(`<div class="dh-sec"><div class="dh-sechead"><i class="fa-solid ${FAM_ICON[fam]}"></i> ${FAM_LABEL[fam]}</div>${items.map(item).join('')}</div>`);
      }
    }
    list.innerHTML = sections.join('') || '<p class="dh-empty">No method matches your search.</p>';
  }

  // ------------------------------------------------------------------
  // Method header and model
  // ------------------------------------------------------------------
  function inputLabel(o) {
    return ({ single: 'One fpfs-matrix', square: 'One square fpfs-matrix', two: 'Two fpfs-matrices', three: 'Three fpfs-matrices', stack: 't fpfs-matrices (equal size)',
      cell: 't fpfs-matrices', grid: 'Groups × universes', pairwise: 'Pairwise comparison matrix', decision: 'Decision matrix', fpairwise: 'Fuzzy pairwise matrix',
      fdecision: 'Linguistic decision matrix', hybrid: 'Delphi matrix + weights', none: '' })[o.input] || '';
  }
  function renderHead() {
    const o = meta(), ref = o.ref ? REG.REFS[o.ref] : null;
    const famPill = `<span class="dh-pill fam-${o.family}"><i class="fa-solid ${FAM_ICON[o.family]}"></i> ${FAM_LABEL[o.family]}</span>`;
    const extra = o.family === 'sdm'
      ? `<p class="dh-small"><i class="fa-solid fa-code"></i> Ported line by line from the MATLAB reference code of the configuration paper below. The short name encodes the original authors and year of the method.</p>` : '';
    const gh = o.key === 'DELPHI-AHP-PEM' ? `<a class="dh-btn ghost" href="https://github.com/sametmemis/DELPHI-AHP-PEM" target="_blank" rel="noopener"><i class="fa-brands fa-github"></i> MATLAB code</a>` : '';
    $('#dh-method-head').innerHTML = `
      <div class="dh-head-top">
        <div>
          <div class="dh-pills">${famPill}<span class="dh-pill">${esc(inputLabel(o))}</span>${o.published ? '<span class="dh-pill pub"><i class="fa-solid fa-check"></i> Published</span>' : ''}${o.upcoming ? '<span class="dh-pill soon">Under review</span>' : ''}</div>
          <h2 class="dh-method-title">${esc(o.name || o.key)}</h2>
          <p class="dh-desc">${o.desc || ''}</p>
          ${extra}
        </div>
      </div>
      ${ref ? `<div class="dh-ref"><div class="dh-ref-text"><i class="fa-solid fa-quote-left"></i> ${esc(ref.text)}</div>
        <div class="dh-ref-actions"><button class="dh-btn ghost sm" data-act="bib"><i class="fa-regular fa-copy"></i> BibTeX</button><button class="dh-btn ghost sm" data-act="apa"><i class="fa-regular fa-copy"></i> APA</button>${gh}</div></div>` : ''}`;
    renderInline($('#dh-method-head'));
  }
  function renderModel() {
    const o = meta(), body = $('#dh-model-body');
    if (!o.tex || !o.tex.length) { $('#dh-model').hidden = true; return; }
    $('#dh-model').hidden = false;
    let html = o.tex.map(t => `<div class="dh-eq">${tex(t)}</div>`).join('');
    if (o.family === 'sdm') {
      html = `<p class="dh-small">Notation: \\([a_{ij}]_{m\\times n}\\) with weights \\(a_{0j}=\\mu(x_j)\\) in row \\(0\\); alternatives \\(i,k\\in\\{1,\\dots,m-1\\}\\); parameters \\(j\\in\\{1,\\dots,n\\}\\); \\(\\chi\\) is the indicator function.</p>` + html +
        `<p class="dh-small">Optimal alternative(s): \\(\\{u_i : dm_i=\\max_k dm_k\\}\\).</p>`;
    }
    if (o.key === 'FAHP') {
      html += `<table class="dh-mini"><thead><tr><th>Saaty value</th><th>TFN \\((l,m,u)\\)</th></tr></thead><tbody>${[1, 2, 3, 4, 5, 6, 7, 8, 9].map(v => `<tr><td>${v}</td><td>(${DATA.saatyTFN(v).join(', ')})</td></tr>`).join('')}<tr><td>\\(1/v\\)</td><td>\\((1/u, 1/m, 1/l)\\)</td></tr></tbody></table>`;
    }
    if (o.key === 'FTOPSIS') {
      html += `<div class="dh-two-col"><table class="dh-mini"><thead><tr><th colspan="2">Ratings</th></tr></thead><tbody>${Object.keys(DATA.RATING).map(k => `<tr><td><b>${k}</b> ${DATA.RATING_NAME[k]}</td><td>(${DATA.RATING[k].join(', ')})</td></tr>`).join('')}</tbody></table>
        <table class="dh-mini"><thead><tr><th colspan="2">Weights</th></tr></thead><tbody>${Object.keys(DATA.WEIGHT).map(k => `<tr><td><b>${k}</b> ${DATA.WEIGHT_NAME[k]}</td><td>(${DATA.WEIGHT[k].join(', ')})</td></tr>`).join('')}</tbody></table></div>`;
    }
    body.innerHTML = html;
    renderInline(body);
  }

  // ------------------------------------------------------------------
  // SDM data model
  // ------------------------------------------------------------------
  function sdmShapes(o) {
    const S = st.sdm;
    const counts = { single: 1, square: 1, two: 2, three: 3 };
    let k, perN;
    if (o.input in counts) { k = counts[o.input]; perN = (o.input === 'two' || o.input === 'three') && !o.sameSize; }
    else if (o.input === 'stack') { k = S.t; perN = false; }
    else if (o.input === 'cell') { k = S.t; perN = true; }
    else if (o.input === 'grid') { const G = o.fixedGroups || S.G; return Array.from({ length: G * S.U }, (_, q) => ({ rows: S.m + 1, cols: S.ns[Math.floor(q / S.U)] || S.n })); }
    if (o.input === 'square') S.n = S.m;
    return Array.from({ length: k }, (_, q) => ({ rows: S.m + 1, cols: perN ? (S.ns[q] || S.n) : S.n }));
  }
  function fillValue() { return r2(); }
  function ensureSdm() {
    const o = meta(), S = st.sdm, shapes = sdmShapes(o);
    if (o.input === 'grid') { const G = o.fixedGroups || S.G; S.G = G; }
    S.mats = shapes.map((sh, q) => {
      const old = S.mats[q] || [];
      return Array.from({ length: sh.rows }, (_, i) => Array.from({ length: sh.cols }, (_, j) => (old[i] && old[i][j] !== undefined) ? old[i][j] : fillValue()));
    });
    S.alt = Array.from({ length: S.m }, (_, i) => S.alt[i] || `u${i + 1}`);
    S.par = shapes.map((sh, q) => Array.from({ length: sh.cols }, (_, j) => (S.par[q] && S.par[q][j]) || `x${j + 1}`));
    S.mnames = shapes.map((_, q) => {
      if (o.input === 'grid') { const U = S.U; return `G${Math.floor(q / U) + 1} · U${(q % U) + 1}`; }
      return (o.input === 'two' || o.input === 'three') ? 'fpfs-matrix ' + ['a', 'b', 'c'][q] : `Matrix ${q + 1}`;
    });
    if (S.active >= S.mats.length) S.active = 0;
  }
  function sdmExample(seed = 7) {
    rand = mulberry32(seed);
    const S = st.sdm; S.mats = []; ensureSdm();
    rand = mulberry32(Date.now() & 0xffff);
  }

  // ------------------------------------------------------------------
  // Dimension controls
  // ------------------------------------------------------------------
  function numCtl(id, label, val, min, max, help) {
    return `<label class="dh-dim" title="${esc(help || '')}"><span>${label}</span><input type="number" id="${id}" value="${val}" min="${min}" max="${max}" step="1"></label>`;
  }
  function renderDims() {
    const o = meta(), d = $('#dh-dims'); let h = '';
    if (o.family === 'sdm') {
      const S = st.sdm;
      h += numCtl('dim-m', 'Alternatives', S.m, 1, 40, 'Number of alternatives (m−1)');
      if (o.input === 'square') h += `<span class="dh-dim-note">n = number of alternatives</span>`;
      else if (o.input === 'grid') {
        h += numCtl('dim-n', 'Parameters per group', S.n, 1, 12);
        if (!o.fixedGroups) h += numCtl('dim-G', 'Groups', S.G, 1, 4);
        h += numCtl('dim-U', 'Universes', S.U, 2, 4);
      } else if (!(o.input === 'cell' || ((o.input === 'two' || o.input === 'three') && !o.sameSize))) h += numCtl('dim-n', 'Parameters', S.n, 1, 40);
      if (o.input === 'stack' || o.input === 'cell') h += numCtl('dim-t', 'Matrices (t)', S.t, o.minT || 2, 12);
    } else if (o.input === 'pairwise' || o.input === 'fpairwise') {
      const A = o.input === 'pairwise' ? st.ahp : st.fahp;
      h += numCtl('dim-c', 'Criteria', A.n, 2, 15);
    } else if (o.input === 'decision' || o.input === 'fdecision') {
      const A = o.input === 'decision' ? st.dec : st.ftop;
      h += numCtl('dim-m', 'Alternatives', A.m, 2, 40) + numCtl('dim-n', 'Criteria', A.n, 1, 30);
    } else if (o.input === 'hybrid') {
      const A = st.hyb;
      h += numCtl('dim-m', 'Alternatives', A.m, 1, 60) + numCtl('dim-n', 'Experts / firms', A.n, 1, 40)
        + `<button class="dh-btn ghost sm" data-act="toy"><i class="fa-solid fa-chalkboard"></i> Illustrative example (Section 4.3.1)</button>`;
    }
    d.innerHTML = h;
  }

  // ------------------------------------------------------------------
  // SDM matrix editor
  // ------------------------------------------------------------------
  function renderTabs() {
    const o = meta(), t = $('#dh-mtabs');
    if (o.family !== 'sdm' || st.sdm.mats.length <= 1) { t.innerHTML = ''; return; }
    const S = st.sdm;
    t.innerHTML = S.mnames.map((nm, q) => `<button class="${q === S.active ? 'on' : ''}" data-tab="${q}"><i class="fa-solid fa-table"></i> ${esc(nm)}</button>`).join('');
  }
  function cellInput(v, attrs, extraCls = '') {
    const bad = !(v >= 0 && v <= 1);
    return `<input class="dh-cell ${bad ? 'bad' : ''} ${extraCls}" type="number" step="0.01" min="0" max="1" value="${Number.isFinite(v) ? v : ''}" ${attrs}>`;
  }
  function renderSdmTable() {
    const o = meta(), S = st.sdm, q = S.active, A = S.mats[q], names = S.par[q];
    const perN = o.input === 'cell' || ((o.input === 'two' || o.input === 'three') && !o.sameSize) || o.input === 'grid';
    let hint = 'Row \\(a_{0j}\\) contains the parameter weights \\(\\mu(x_j)\\); every entry must lie in \\([0,1]\\). Tip: paste a block copied from Excel directly into any cell.';
    if (o.input === 'grid') hint = 'Each tab is the fpfs-matrix of one group over one universe. Alternatives of universe \\(U_k\\) are labelled with the letter of the universe.';
    $('#dh-hint').innerHTML = hint; renderInline($('#dh-hint'));
    let colCtl = '';
    if (perN && o.input !== 'grid') colCtl = `<div class="dh-inline-ctl">${numCtl('dim-nq', `Parameters in ${esc(S.mnames[q])}`, A[0].length, 1, 30)}</div>`;
    const altLabel = i => o.input === 'grid' ? `${String.fromCharCode(97 + (q % S.U))}${i + 1}` : S.alt[i];
    let h = `${colCtl}<table class="dh-grid"><thead><tr><th class="corner">${o.input === 'grid' ? esc(S.mnames[q]) : ''}</th>`;
    names.forEach((nm, j) => { h += `<th><input class="dh-lbl" data-par="${j}" value="${esc(nm)}" aria-label="Parameter ${j + 1} name"></th>`; });
    h += `</tr></thead><tbody><tr class="dh-wrow"><th><span class="dh-wlabel">${tex('\\mu(x_j)', false)} <small>weights</small></span></th>`;
    A[0].forEach((v, j) => { h += `<td>${cellInput(v, `data-r="0" data-c="${j}"`, 'w')}</td>`; });
    h += '</tr>';
    for (let i = 1; i < A.length; i++) {
      const lab = o.input === 'grid' ? `<span class="dh-fixed-lbl">${altLabel(i - 1)}</span>` : `<input class="dh-lbl" data-alt="${i - 1}" value="${esc(S.alt[i - 1])}" aria-label="Alternative ${i} name">`;
      h += `<tr><th>${lab}</th>`;
      A[i].forEach((v, j) => { h += `<td>${cellInput(v, `data-r="${i}" data-c="${j}"`)}</td>`; });
      h += '</tr>';
    }
    h += '</tbody></table>';
    $('#dh-table-wrap').innerHTML = h;
  }

  // ------------------------------------------------------------------
  // Parameters
  // ------------------------------------------------------------------
  function sdmN() { const S = st.sdm; return S.mats[0] ? S.mats[0][0].length : S.n; }
  function paramDefault(p) {
    const S = st.sdm, n = sdmN(), t = S.mats.length;
    if (p.type === 'number' || p.type === 'select') return p.def;
    if (p.type === 'idx') return 'all';
    if (p.type === 'vecN') return Array(n).fill(p.def === 'uniform' ? +(1 / n).toFixed(4) : p.def);
    if (p.type === 'vecT') return Array(t).fill(p.def === 'uniform' ? +(1 / t).toFixed(4) : p.def);
    if (p.type === 'vecAlt') return Array(S.m).fill(p.def);
    if (p.type === 'pairs') { const k = Math.min(S.mats[0][0].length, S.mats[1] ? S.mats[1][0].length : 1); return Array.from({ length: k }, (_, i) => `${i + 1}-${i + 1}`).join(', '); }
    if (p.type === 'idxPerMatrix') return Array(t).fill('');
    return p.def;
  }
  function ensureParams() {
    const o = meta(), S = st.sdm, P = S.params[o.key] = S.params[o.key] || {};
    const n = sdmN(), t = S.mats.length;
    for (const p of (o.params || [])) {
      let v = P[p.key];
      const want = p.type === 'vecN' ? n : p.type === 'vecT' ? t : p.type === 'vecAlt' ? S.m : p.type === 'idxPerMatrix' ? t : null;
      if (v === undefined || (want !== null && (!Array.isArray(v) || v.length !== want))) {
        const d = paramDefault(p);
        if (Array.isArray(v) && Array.isArray(d)) v = d.map((x, i) => (v[i] !== undefined ? v[i] : x)); else v = d;
      }
      P[p.key] = v;
    }
    return P;
  }
  function renderParams() {
    const o = meta(), box = $('#dh-params');
    if (o.family !== 'sdm' || !(o.params && o.params.length)) {
      if (o.key === 'VIKOR') { box.innerHTML = `<div class="dh-param"><label>${tex('v', false)} <small>(weight of the group-utility strategy)</small></label><input type="number" step="0.05" min="0" max="1" id="vik-v" value="${st.dec.v}"></div>`; renderInline(box); return; }
      box.innerHTML = ''; return;
    }
    const P = ensureParams(), S = st.sdm;
    box.innerHTML = '<h3><i class="fa-solid fa-sliders"></i> Method parameters</h3>' + o.params.map(p => {
      const v = P[p.key], help = p.help ? `<small class="dh-help">${esc(p.help)}</small>` : '';
      let ctl = '';
      if (p.type === 'number') ctl = `<input type="number" data-p="${p.key}" step="${p.step || 0.05}" value="${v}">`;
      else if (p.type === 'select') ctl = `<select data-p="${p.key}">${p.options.map(x => `<option ${x === v ? 'selected' : ''}>${x}</option>`).join('')}</select>`;
      else if (p.type === 'idx' || p.type === 'pairs') ctl = `<input type="text" data-p="${p.key}" value="${esc(v)}" spellcheck="false">`;
      else if (p.type === 'idxPerMatrix') ctl = `<div class="dh-vec">${v.map((x, k) => `<label><span>${esc(S.mnames[k])}</span><input type="text" data-p="${p.key}" data-i="${k}" value="${esc(x)}" placeholder="none"></label>`).join('')}</div>`;
      else { // vectors
        const labels = p.type === 'vecN' ? S.par[0] : p.type === 'vecT' ? S.mnames : S.alt;
        ctl = `<div class="dh-vec">${v.map((x, k) => `<label><span>${esc(labels[k] || k + 1)}</span><input type="number" step="0.05" data-p="${p.key}" data-i="${k}" value="${x}"></label>`).join('')}</div>`;
      }
      return `<div class="dh-param"><label>${p.label}</label>${ctl}${help}</div>`;
    }).join('');
    renderInline(box);
  }
  function readSdmParams() {
    const o = meta(), P = ensureParams(), S = st.sdm, out = {};
    const n = sdmN();
    for (const p of (o.params || [])) {
      const v = P[p.key];
      if (p.type === 'number') { const x = num(v); if (!Number.isFinite(x)) throw new Error(`Parameter ${p.key} must be a number.`); out[p.key] = x; }
      else if (p.type === 'select') out[p.key] = v;
      else if (p.type === 'idx') { const N = p.of === 'prodN' ? S.mats.reduce((a, M) => a * M[0].length, 1) : n; out[p.key] = parseIdx(v, N); }
      else if (p.type === 'pairs') out[p.key] = parsePairs(v, S.mats[0][0].length, S.mats[1][0].length);
      else if (p.type === 'idxPerMatrix') out[p.key] = v.map((s, k) => String(s).trim() ? parseIdx(s, S.mats[k][0].length) : []);
      else out[p.key] = v.map(x => { const y = num(x); if (!Number.isFinite(y)) throw new Error(`Vector ${p.key} contains a non-numeric entry.`); return y; });
    }
    if (o.key === 'AT18' && !(out.lambda > 0 && out.lambda < 1)) throw new Error('λ must lie strictly between 0 and 1.');
    return out;
  }

  // ------------------------------------------------------------------
  // Classical / fuzzy / hybrid editors
  // ------------------------------------------------------------------
  function initClassical() {
    const ex = DATA.AHP_EX;
    const n = ex.criteria.length;
    const ahpM = Array.from({ length: n }, (_, i) => Array.from({ length: n }, (_, j) => i === j ? 1 : (i < j ? ex.upper[i][j - i - 1] : 1 / ex.upper[j][i - j - 1])));
    st.ahp = { n, names: ex.criteria.slice(), A: ahpM };
    st.fahp = { n, names: ex.criteria.slice(), A: ahpM.map(r => r.slice()) };
    const T = DATA.TOPSIS_EX;
    st.dec = { m: T.X.length, n: T.X[0].length, alt: T.alternatives.slice(), crit: T.criteria.slice(), X: T.X.map(r => r.slice()), w: T.w.slice(), types: T.types.slice(), v: 0.5 };
    const F = DATA.FTOPSIS_EX;
    st.ftop = { m: F.R.length, n: F.R[0].length, alt: F.alternatives.slice(), crit: F.criteria.slice(), R: F.R.map(r => r.slice()), W: F.W.slice(), types: F.types.slice() };
    loadToy();
  }
  function loadToy() {
    const g = DATA.GHRM_TOY;
    st.hyb = { m: 3, n: 3, alt: ['u1', 'u2', 'u3'], exp: ['E1', 'E2', 'E3'], D: g.D.map(r => r.slice()), W: g.W.slice(), H: g.H.slice(), tag: 'toy' };
  }
  function resizeSquare(A, n) {
    const out = Array.from({ length: n }, (_, i) => Array.from({ length: n }, (_, j) => (A[i] && A[i][j] !== undefined) ? A[i][j] : 1));
    for (let i = 0; i < n; i++) for (let j = 0; j < i; j++) out[i][j] = 1 / out[j][i];
    for (let i = 0; i < n; i++) out[i][i] = 1;
    return out;
  }
  const saatyText = v => v >= 1 ? String(Math.round(v)) : `1/${Math.round(1 / v)}`;
  function nearestSaaty(v) { let best = 1, d = Infinity; for (const s of DATA.SAATY) { const e = Math.abs(Math.log(s) - Math.log(v)); if (e < d) { d = e; best = s; } } return best; }
  function renderPairwise(fuzzy) {
    const A = fuzzy ? st.fahp : st.ahp, n = A.n;
    $('#dh-hint').innerHTML = fuzzy
      ? 'Choose how much more important the row criterion is than the column criterion. Each Saaty value is converted to a triangular fuzzy number; the lower triangle is filled with reciprocals automatically.'
      : 'Choose how much more important the row criterion is than the column criterion (Saaty 1–9 scale). The lower triangle holds the reciprocals automatically.';
    let h = '<table class="dh-grid pw"><thead><tr><th class="corner"></th>' + A.names.map((nm, j) => `<th><input class="dh-lbl" data-crit="${j}" value="${esc(nm)}"></th>`).join('') + '</tr></thead><tbody>';
    for (let i = 0; i < n; i++) {
      h += `<tr><th><span class="dh-fixed-lbl">${esc(A.names[i])}</span></th>`;
      for (let j = 0; j < n; j++) {
        if (i === j) h += '<td class="diag">1</td>';
        else if (i < j) {
          const cur = nearestSaaty(A.A[i][j]);
          h += `<td><select class="dh-saaty" data-i="${i}" data-j="${j}">${DATA.SAATY.map(s => `<option value="${s}" ${s === cur ? 'selected' : ''}>${saatyText(s)}${DATA.SAATY_LABEL[s] ? ' · ' + DATA.SAATY_LABEL[s] : ''}</option>`).join('')}</select>${fuzzy ? `<small class="dh-tfn">(${DATA.saatyTFN(cur).map(x => fmt(x, 2)).join(', ')})</small>` : ''}</td>`;
        } else {
          const v = A.A[i][j];
          h += `<td class="recip">${saatyText(1 / v) === '1' ? '1' : (v >= 1 ? saatyText(v) : saatyText(v))}${fuzzy ? `<small class="dh-tfn">(${DATA.saatyTFN(v).map(x => fmt(x, 2)).join(', ')})</small>` : ''}</td>`;
        }
      }
      h += '</tr>';
    }
    $('#dh-table-wrap').innerHTML = h + '</tbody></table>';
  }
  function renderDecision() {
    const A = st.dec;
    $('#dh-hint').innerHTML = 'Enter the performance of each alternative on each criterion (any real scale), the criterion weights and whether larger values are better (benefit) or worse (cost). Weights are normalised to sum to one.';
    let h = '<table class="dh-grid"><thead><tr><th class="corner"></th>' + A.crit.map((nm, j) => `<th><input class="dh-lbl" data-crit="${j}" value="${esc(nm)}"></th>`).join('') + '</tr></thead><tbody>';
    h += '<tr class="dh-wrow"><th><span class="dh-wlabel">Weight</span></th>' + A.w.map((v, j) => `<td><input class="dh-cell w" type="number" step="0.01" data-w="${j}" value="${v}"></td>`).join('') + '</tr>';
    h += '<tr class="dh-trow"><th><span class="dh-wlabel">Type</span></th>' + A.types.map((v, j) => `<td><select data-type="${j}"><option value="benefit" ${v === 'benefit' ? 'selected' : ''}>benefit ↑</option><option value="cost" ${v === 'cost' ? 'selected' : ''}>cost ↓</option></select></td>`).join('') + '</tr>';
    A.X.forEach((r, i) => { h += `<tr><th><input class="dh-lbl" data-alt="${i}" value="${esc(A.alt[i])}"></th>` + r.map((v, j) => `<td><input class="dh-cell" type="number" step="any" data-r="${i}" data-c="${j}" value="${v}"></td>`).join('') + '</tr>'; });
    $('#dh-table-wrap').innerHTML = h + '</tbody></table>';
  }
  function parseTFN(s, scale) {
    const t = String(s || '').trim(); if (!t) return null;
    const k = t.toUpperCase();
    if (scale[k]) return scale[k].slice();
    const m = t.replace(/[()\[\]]/g, '').split(/[;,\s]+/).filter(Boolean).map(num);
    if (m.length === 3 && m.every(Number.isFinite) && m[0] <= m[1] && m[1] <= m[2]) return m;
    return null;
  }
  function renderFDecision() {
    const A = st.ftop;
    $('#dh-hint').innerHTML = 'Type a linguistic term (e.g. <b>G</b>, <b>VG</b>; weights: <b>H</b>, <b>VH</b>) or a triangular fuzzy number as <code>l,m,u</code>. The scales are listed under “Mathematical model”.';
    const dl = `<datalist id="dl-rating">${Object.keys(DATA.RATING).map(k => `<option value="${k}">${DATA.RATING_NAME[k]}</option>`).join('')}</datalist><datalist id="dl-weight">${Object.keys(DATA.WEIGHT).map(k => `<option value="${k}">${DATA.WEIGHT_NAME[k]}</option>`).join('')}</datalist>`;
    let h = dl + '<table class="dh-grid"><thead><tr><th class="corner"></th>' + A.crit.map((nm, j) => `<th><input class="dh-lbl" data-crit="${j}" value="${esc(nm)}"></th>`).join('') + '</tr></thead><tbody>';
    h += '<tr class="dh-wrow"><th><span class="dh-wlabel">Weight</span></th>' + A.W.map((v, j) => `<td><input class="dh-cell txt ${parseTFN(v, DATA.WEIGHT) ? '' : 'bad'}" list="dl-weight" data-fw="${j}" value="${esc(v)}"></td>`).join('') + '</tr>';
    h += '<tr class="dh-trow"><th><span class="dh-wlabel">Type</span></th>' + A.types.map((v, j) => `<td><select data-type="${j}"><option value="benefit" ${v === 'benefit' ? 'selected' : ''}>benefit ↑</option><option value="cost" ${v === 'cost' ? 'selected' : ''}>cost ↓</option></select></td>`).join('') + '</tr>';
    A.R.forEach((r, i) => { h += `<tr><th><input class="dh-lbl" data-alt="${i}" value="${esc(A.alt[i])}"></th>` + r.map((v, j) => `<td><input class="dh-cell txt ${parseTFN(v, DATA.RATING) ? '' : 'bad'}" list="dl-rating" data-r="${i}" data-c="${j}" value="${esc(v)}"></td>`).join('') + '</tr>'; });
    $('#dh-table-wrap').innerHTML = h + '</tbody></table>';
  }
  function renderHybrid() {
    const A = st.hyb;
    $('#dh-hint').innerHTML = 'Rows are alternatives (e.g. practices), columns are experts or firms. The first row holds each expert’s experience \\(W\\); the last column holds the AHP weight \\(H\\) (= \\(pea_i\\)) of each alternative. Delphi scores can be on any positive scale (the paper uses a 7-point Likert scale).';
    renderInline($('#dh-hint'));
    let h = '<table class="dh-grid hyb"><thead><tr><th class="corner"></th>' + A.exp.map((nm, j) => `<th><input class="dh-lbl" data-exp="${j}" value="${esc(nm)}"></th>`).join('') + `<th class="hcol">${tex('H', false)} <small>AHP</small></th></tr></thead><tbody>`;
    h += `<tr class="dh-wrow"><th><span class="dh-wlabel">${tex('W', false)} <small>experience</small></span></th>` + A.W.map((v, j) => `<td><input class="dh-cell w" type="number" step="any" data-w="${j}" value="${v}"></td>`).join('') + '<td class="hcol"></td></tr>';
    A.D.forEach((r, i) => {
      h += `<tr><th><input class="dh-lbl wide" data-alt="${i}" value="${esc(A.alt[i])}"></th>` + r.map((v, j) => `<td><input class="dh-cell" type="number" step="any" data-r="${i}" data-c="${j}" value="${v}"></td>`).join('')
        + `<td class="hcol"><input class="dh-cell h" type="number" step="any" data-h="${i}" value="${+A.H[i].toFixed(6)}"></td></tr>`;
    });
    $('#dh-table-wrap').innerHTML = h + '</tbody></table>';
  }

  // ------------------------------------------------------------------
  // Main render
  // ------------------------------------------------------------------
  function renderWorkspace() {
    const o = meta();
    $('#dh-results').hidden = true; $('#dh-compare').hidden = true; msg('');
    $('#dh-data-card').hidden = !!o.upcoming;
    $('#dh-compare-btn').hidden = o.family !== 'sdm';
    if (o.upcoming) return;
    if (o.family === 'sdm') { ensureSdm(); renderDims(); renderTabs(); renderSdmTable(); renderParams(); return; }
    $('#dh-mtabs').innerHTML = '';
    renderDims();
    if (o.input === 'pairwise') renderPairwise(false);
    else if (o.input === 'fpairwise') renderPairwise(true);
    else if (o.input === 'decision') renderDecision();
    else if (o.input === 'fdecision') renderFDecision();
    else if (o.input === 'hybrid') renderHybrid();
    renderParams();
  }
  function selectMethod(key, push = true) {
    if (!REG.ALL[key]) key = 'sMBR01';
    st.key = key;
    renderCatalog(); renderHead(); renderModel(); renderWorkspace();
    if (push) history.replaceState(null, '', '#method=' + encodeURIComponent(key));
  }

  // ------------------------------------------------------------------
  // Results rendering
  // ------------------------------------------------------------------
  function resultTable(headers, rows, opts = {}) {
    const bar = opts.barCol;
    return `<div class="dh-table-wrap"><table class="dh-rtable"><thead><tr>${headers.map(h => `<th>${h}</th>`).join('')}${bar !== undefined ? '<th class="barh"></th>' : ''}</tr></thead><tbody>` +
      rows.map(r => `<tr class="${r.best ? 'best' : ''}">${r.cells.map((c, k) => `<td class="${k === 0 ? 'rk' : ''}">${c}</td>`).join('')}${bar !== undefined ? `<td class="barc"><span class="bar" style="width:${Math.max(0, Math.min(1, r.bar)) * 100}%"></span></td>` : ''}</tr>`).join('') +
      '</tbody></table></div>';
  }
  function resultShell(title, winnerHtml, body, csv) {
    const o = meta(), box = $('#dh-results');
    box.hidden = false;
    box.innerHTML = `<div class="dh-card-title"><h2><i class="fa-solid fa-ranking-star"></i> ${title}</h2>
        <div class="dh-toolbar"><button class="dh-btn ghost sm" data-act="copy-res"><i class="fa-regular fa-copy"></i> Copy table</button>
        <button class="dh-btn ghost sm" data-act="csv"><i class="fa-solid fa-file-csv"></i> CSV</button>
        ${o.ref ? '<button class="dh-btn ghost sm" data-act="bib"><i class="fa-solid fa-quote-right"></i> Cite</button>' : ''}</div></div>
      <div class="dh-winner"><i class="fa-solid fa-trophy"></i><div>${winnerHtml}</div></div>${body}`;
    st.last = { csv };
    renderInline(box);
    box.scrollIntoView({ behavior: 'smooth', block: 'start' });
  }
  function labelFor(r, i) {
    const o = meta(), S = st.sdm;
    if (r.labelKind === 'matrix') return S.mnames[i];
    if (r.labelKind === 'tuple') return '(' + r.labels[i].map((x, u) => `${String.fromCharCode(97 + u)}${x}`).join(', ') + ')';
    return S.alt[i];
  }
  function showSdmResult(r) {
    const o = meta();
    const key = r.dm ? r.dm : r.s;
    const ranks = rankOf(key);
    const order = key.map((_, i) => i).sort((a, b) => ranks[a] - ranks[b] || a - b);
    const optNames = r.labelKind === 'tuple' ? r.op.map(t => '(' + t.map((x, u) => `${String.fromCharCode(97 + u)}${x}`).join(', ') + ')') : r.op.map(i => labelFor(r, i - 1));
    const winner = `<span class="dh-wlab">Optimal ${r.labelKind === 'matrix' ? 'matrix' : 'alternative'}${optNames.length > 1 ? 's' : ''}</span><strong>${optNames.map(esc).join(', ')}</strong>${r.dm ? `<span class="dh-wval">${tex('dm=' + fmt(r.dm[order[0]]), false)}</span>` : ''}`;
    const mx = Math.max(...key.filter(Number.isFinite)), mn = Math.min(0, ...key.filter(Number.isFinite));
    const rows = order.map(i => ({ best: ranks[i] === 1, bar: r.dm ? r.dm[i] : (mx - mn ? (key[i] - mn) / (mx - mn) : 1), cells: [ranks[i], esc(labelFor(r, i)), fmt(r.s[i]), r.dm ? fmt(r.dm[i]) : '—'] }));
    let body = resultTable(['Rank', r.labelKind === 'matrix' ? 'Matrix' : 'Alternative', tex('s_i', false), tex('dm_i', false)], rows, { barCol: 3 });
    const nonfinite = r.s.some(x => !Number.isFinite(x));
    if (nonfinite) body = `<div class="dh-warn"><i class="fa-solid fa-triangle-exclamation"></i> Some scores are not finite (division by zero or log of zero in the reference formula). This usually happens with zero weights or zero columns; the MATLAB code returns the same values.</div>` + body;
    if (r.extra) body += extraBlock(r.extra);
    const csv = [['Rank', 'Alternative', 's', 'dm']].concat(order.map(i => [ranks[i], labelFor(r, i), r.s[i], r.dm ? r.dm[i] : ''])) ;
    resultShell(`Results · ${esc(o.name || o.key)}`, winner, body, csv);
  }
  function extraBlock(extra) {
    const parts = [];
    const vec = (name, v) => `<div class="dh-extra-item"><span>${name}</span><code>[${v.map(x => fmt(x)).join(', ')}]</code></div>`;
    if (extra.weights) parts.push(vec('Derived parameter weights', extra.weights));
    if (extra.expertWeights) parts.push(vec('Derived expert weights', extra.expertWeights));
    if (extra.beta) parts.push(vec('Cluster-based significance β', extra.beta));
    if (extra.threshold) parts.push(vec('Thresholds (column means)', extra.threshold));
    if (extra.R) parts.push(`<div class="dh-extra-item"><span>Selected parameters R</span><code>{${extra.R.join(', ')}}</code></div>`);
    if (extra.L !== undefined && typeof extra.L === 'number') parts.push(`<div class="dh-extra-item"><span>Clustering level L</span><code>${fmt(extra.L)}</code></div>`);
    if (extra.distance) parts.push(vec('Distances to the optimum', extra.distance));
    if (extra.aggregated) parts.push(`<div class="dh-extra-item"><span>Aggregated matrix c (rows: weights, alternatives)</span><code>${extra.aggregated.map(r => '[' + r.map(x => fmt(x)).join(', ') + ']').join('<br>')}</code></div>`);
    return parts.length ? `<details class="dh-extra"><summary>Intermediate values</summary>${parts.join('')}</details>` : '';
  }

  // ------------------------------------------------------------------
  // Compute
  // ------------------------------------------------------------------
  function validateSdm(mats) {
    for (const [q, A] of mats.entries()) for (let i = 0; i < A.length; i++) for (let j = 0; j < A[i].length; j++) {
      const v = A[i][j];
      if (!Number.isFinite(v)) throw new Error(`Empty or invalid cell in ${st.sdm.mnames[q] || 'matrix'} (row ${i}, column ${j + 1}).`);
      if (v < 0 || v > 1) throw new Error(`All fpfs-matrix entries must lie in [0, 1]; check ${st.sdm.mnames[q] || 'matrix'} (row ${i}, column ${j + 1}).`);
    }
  }
  function sdmArgs(o) {
    const S = st.sdm;
    if (o.input === 'grid') { const G = o.fixedGroups || S.G; return Array.from({ length: G }, (_, g) => S.mats.slice(g * S.U, (g + 1) * S.U)); }
    return S.mats;
  }
  function computeSdm() {
    const o = meta(), S = st.sdm;
    validateSdm(S.mats);
    if (o.minN && S.mats.some(M => M[0].length < o.minN)) throw new Error(`${o.key} needs at least ${o.minN} parameters.`);
    const p = readSdmParams();
    const r = o.call(sdmArgs(o), p);
    showSdmResult(r);
  }
  function computeAHP(fuzzy) {
    const A = fuzzy ? st.fahp : st.ahp, o = meta();
    if (!fuzzy) {
      const r = MC.AHP(A.A);
      const order = r.weights.map((_, i) => i).sort((a, b) => r.weights[b] - r.weights[a]);
      const rows = order.map(i => ({ best: r.rank[i] === 1, bar: r.weights[i] / Math.max(...r.weights), cells: [r.rank[i], esc(A.names[i]), fmt(r.weights[i]), (r.weights[i] * 100).toFixed(2) + '%'] }));
      const badge = r.consistent ? '<span class="dh-ok"><i class="fa-solid fa-circle-check"></i> consistent</span>' : '<span class="dh-bad"><i class="fa-solid fa-circle-xmark"></i> revise judgements (CR &gt; 0.10)</span>';
      const stats = `<div class="dh-kpis"><div><span>${tex('\\lambda_{\\max}', false)}</span><b>${fmt(r.lambdaMax)}</b></div><div><span>CI</span><b>${fmt(r.CI)}</b></div><div><span>RI</span><b>${fmt(r.RI, 2)}</b></div><div><span>CR</span><b>${fmt(r.CR)}</b>${badge}</div></div>`;
      const body = stats + resultTable(['Rank', 'Criterion', tex('w_i', false), 'Share'], rows, { barCol: 2 }) +
        `<button class="dh-btn ghost sm" data-act="copy-w"><i class="fa-regular fa-copy"></i> Copy weights (one per line)</button>`;
      st.lastWeights = r.weights;
      resultShell('Results · AHP', `<span class="dh-wlab">Most important criterion</span><strong>${esc(A.names[order[0]])}</strong><span class="dh-wval">${tex('w=' + fmt(r.weights[order[0]]), false)}</span>`, body,
        [['Rank', 'Criterion', 'Weight']].concat(order.map(i => [r.rank[i], A.names[i], r.weights[i]])).concat([[], ['lambda_max', r.lambdaMax], ['CI', r.CI], ['RI', r.RI], ['CR', r.CR]]));
      return;
    }
    const M = A.A.map(row => row.map(v => DATA.saatyTFN(v)));
    const r = MC.FAHP(M);
    const order = r.weights.map((_, i) => i).sort((a, b) => r.weights[b] - r.weights[a]);
    const rows = order.map(i => ({ best: r.rank[i] === 1, bar: r.weights[i] / (Math.max(...r.weights) || 1), cells: [r.rank[i], esc(A.names[i]), `(${r.S[i].map(x => fmt(x)).join(', ')})`, fmt(r.d[i]), fmt(r.weights[i])] }));
    let body = `<div class="dh-kpis"><div><span>CR of the crisp (middle) matrix</span><b>${fmt(r.crispCR)}</b>${r.crispCR <= 0.1 ? '<span class="dh-ok"><i class="fa-solid fa-circle-check"></i> ≤ 0.10</span>' : '<span class="dh-bad"><i class="fa-solid fa-circle-xmark"></i> &gt; 0.10</span>'}</div></div>`;
    if (r.zeroWeights) body += `<div class="dh-warn"><i class="fa-solid fa-triangle-exclamation"></i> ${r.zeroWeights} criterion/criteria received zero weight. This is a known property of the extent analysis (Wang, Luo &amp; Hua, 2008); interpret with care.</div>`;
    body += resultTable(['Rank', 'Criterion', tex('\\tilde S_i', false), tex('d_i', false), tex('w_i', false)], rows, { barCol: 4 });
    st.lastWeights = r.weights;
    body += `<button class="dh-btn ghost sm" data-act="copy-w"><i class="fa-regular fa-copy"></i> Copy weights (one per line)</button>`;
    resultShell('Results · Fuzzy AHP', `<span class="dh-wlab">Most important criterion</span><strong>${esc(A.names[order[0]])}</strong><span class="dh-wval">${tex('w=' + fmt(r.weights[order[0]]), false)}</span>`, body,
      [['Rank', 'Criterion', 'S_l', 'S_m', 'S_u', 'd', 'w']].concat(order.map(i => [r.rank[i], A.names[i], ...r.S[i], r.d[i], r.weights[i]])));
  }
  function readDecision() {
    const A = st.dec;
    A.X.forEach((r, i) => r.forEach((v, j) => { if (!Number.isFinite(v)) throw new Error(`Empty cell: ${A.alt[i]}, ${A.crit[j]}.`); }));
    A.w.forEach((v, j) => { if (!(v >= 0)) throw new Error(`Weight of ${A.crit[j]} must be non-negative.`); });
    if (!(A.w.reduce((a, b) => a + b, 0) > 0)) throw new Error('At least one weight must be positive.');
  }
  function computeTOPSIS() {
    readDecision(); const A = st.dec;
    const r = MC.TOPSIS(A.X, A.w, A.types);
    const order = r.C.map((_, i) => i).sort((a, b) => r.C[b] - r.C[a]);
    const rows = order.map(i => ({ best: r.rank[i] === 1, bar: r.C[i], cells: [r.rank[i], esc(A.alt[i]), fmt(r.Dp[i]), fmt(r.Dn[i]), fmt(r.C[i])] }));
    resultShell('Results · TOPSIS', `<span class="dh-wlab">Best alternative</span><strong>${esc(A.alt[order[0]])}</strong><span class="dh-wval">${tex('C_i=' + fmt(r.C[order[0]]), false)}</span>`,
      resultTable(['Rank', 'Alternative', tex('D_i^+', false), tex('D_i^-', false), tex('C_i', false)], rows, { barCol: 4 }),
      [['Rank', 'Alternative', 'D+', 'D-', 'C']].concat(order.map(i => [r.rank[i], A.alt[i], r.Dp[i], r.Dn[i], r.C[i]])));
  }
  function computeVIKOR() {
    readDecision(); const A = st.dec;
    const v = num(A.v); if (!(v >= 0 && v <= 1)) throw new Error('v must lie in [0, 1].');
    const r = MC.VIKOR(A.X, A.w, A.types, v);
    const order = r.Q.map((_, i) => i).sort((a, b) => r.Q[a] - r.Q[b]);
    const mq = Math.max(...r.Q) || 1;
    const rows = order.map(i => ({ best: r.compromise.includes(i), bar: 1 - r.Q[i] / mq, cells: [r.rankQ[i], esc(A.alt[i]), fmt(r.S[i]), fmt(r.R[i]), fmt(r.Q[i]), `${r.rankS[i]} / ${r.rankR[i]}`] }));
    const cond = `<div class="dh-kpis"><div><span>C1 acceptable advantage (${tex('DQ=' + fmt(r.DQ), false)})</span><b>${r.C1 ? 'satisfied' : 'not satisfied'}</b></div><div><span>C2 acceptable stability</span><b>${r.C2 ? 'satisfied' : 'not satisfied'}</b></div></div>`;
    resultShell('Results · VIKOR', `<span class="dh-wlab">Compromise solution</span><strong>${r.compromise.map(i => esc(A.alt[i])).join(', ')}</strong><span class="dh-wval">lower \\(Q\\) is better</span>`,
      cond + resultTable(['Rank (Q)', 'Alternative', tex('S_i', false), tex('R_i', false), tex('Q_i', false), 'Rank S / R'], rows, { barCol: 5 }),
      [['Rank Q', 'Alternative', 'S', 'R', 'Q', 'Rank S', 'Rank R']].concat(order.map(i => [r.rankQ[i], A.alt[i], r.S[i], r.R[i], r.Q[i], r.rankS[i], r.rankR[i]])));
  }
  function computeFTOPSIS() {
    const A = st.ftop;
    const R = A.R.map((r, i) => r.map((v, j) => { const t = parseTFN(v, DATA.RATING); if (!t) throw new Error(`Cannot read rating “${v}” (${A.alt[i]}, ${A.crit[j]}).`); return t; }));
    const W = A.W.map((v, j) => { const t = parseTFN(v, DATA.WEIGHT); if (!t) throw new Error(`Cannot read weight “${v}” of ${A.crit[j]}.`); return t; });
    const r = MC.FTOPSIS(R, W, A.types);
    const order = r.CC.map((_, i) => i).sort((a, b) => r.CC[b] - r.CC[a]);
    const rows = order.map(i => ({ best: r.rank[i] === 1, bar: r.CC[i] / (Math.max(...r.CC) || 1), cells: [r.rank[i], esc(A.alt[i]), fmt(r.Dp[i]), fmt(r.Dn[i]), fmt(r.CC[i])] }));
    resultShell('Results · Fuzzy TOPSIS', `<span class="dh-wlab">Best alternative</span><strong>${esc(A.alt[order[0]])}</strong><span class="dh-wval">${tex('CC_i=' + fmt(r.CC[order[0]]), false)}</span>`,
      resultTable(['Rank', 'Alternative', tex('d_i^*', false), tex('d_i^-', false), tex('CC_i', false)], rows, { barCol: 4 }),
      [['Rank', 'Alternative', 'd*', 'd-', 'CC']].concat(order.map(i => [r.rank[i], A.alt[i], r.Dp[i], r.Dn[i], r.CC[i]])));
  }
  function computeHybrid() {
    const A = st.hyb;
    A.D.forEach((r, i) => r.forEach((v, j) => { if (!Number.isFinite(v) || v < 0) throw new Error(`Invalid Delphi score at ${A.alt[i]}, ${A.exp[j]}.`); }));
    A.W.forEach((v, j) => { if (!Number.isFinite(v) || v < 0) throw new Error(`Invalid experience value for ${A.exp[j]}.`); });
    A.H.forEach((v, i) => { if (!Number.isFinite(v) || v < 0) throw new Error(`Invalid AHP weight for ${A.alt[i]}.`); });
    const r = MC.DELPHI_AHP_PEM(A.D, A.W, A.H);
    const ahpRank = rankOf(A.H);
    const order = r.dm.map((_, i) => i).sort((a, b) => r.rank[a] - r.rank[b] || a - b);
    const rows = order.map(i => {
      const d = ahpRank[i] - r.rank[i];
      return { best: r.rank[i] === 1, bar: r.dm[i], cells: [r.rank[i], esc(A.alt[i]), fmt(r.s[i]), fmt(r.dm[i]), ahpRank[i], d === 0 ? '<span class="dh-delta">0</span>' : `<span class="dh-delta ${d > 0 ? 'up' : 'down'}">${d > 0 ? '▲' : '▼'} ${Math.abs(d)}</span>`] };
    });
    let body = '';
    body += resultTable(['Rank', 'Alternative', tex('s_i', false), tex('dm_i', false), 'AHP rank', 'Δ vs AHP'], rows, { barCol: 3 });
    body += `<details class="dh-extra"><summary>Intermediate values (Algorithm 1)</summary>
      <div class="dh-extra-item"><span>${tex('\\hat W = W/\\max W', false)}</span><code>[${r.W1.map(x => fmt(x)).join(', ')}]</code></div>
      <div class="dh-extra-item"><span>${tex('pep_j', false)}</span><code>[${r.pep.map(x => fmt(x)).join(', ')}]</code></div>
      <div class="dh-extra-item"><span>Feature-fuzzified matrix ${tex('B', false)}</span><code>${r.B.map(row => '[' + row.map(x => fmt(x)).join(', ') + ']').join('<br>')}</code></div></details>`;
    body += `<div class="dh-robust"><h3><i class="fa-solid fa-shield-heart"></i> Robustness analysis</h3>
      <p class="dh-small">Monte Carlo perturbation as in the paper: each input is multiplied by \\((1+p\\,\\varepsilon)\\) with \\(\\varepsilon\\sim N(0,1)\\); \\(H\\) is re-normalised, the columns of \\(D\\) keep their original sums. The ranking is compared with the baseline by Spearman's \\(\\rho\\).</p>
      <div class="dh-robust-ctl"><label>Perturb <select id="rb-target"><option value="H">AHP weights H</option><option value="D">Delphi matrix D</option></select></label>
      <label>p <input id="rb-p" type="number" value="0.10" step="0.01" min="0" max="1"></label>
      <label>Iterations <input id="rb-it" type="number" value="500" step="100" min="50" max="5000"></label>
      <label>Seed <input id="rb-seed" type="number" value="1" step="1"></label>
      <button class="dh-btn ghost sm" data-act="robust"><i class="fa-solid fa-play"></i> Run</button></div><div id="rb-out"></div></div>`;
    resultShell('Results · DELPHI-AHP-PEM', `<span class="dh-wlab">Optimal alternative${r.op.length > 1 ? 's' : ''}</span><strong>${r.op.map(i => esc(A.alt[i - 1])).join(', ')}</strong><span class="dh-wval">${tex('dm=1', false)}</span>`, body,
      [['Rank', 'Alternative', 's', 'dm', 'AHP rank']].concat(order.map(i => [r.rank[i], A.alt[i], r.s[i], r.dm[i], ahpRank[i]])));
  }
  function runRobust() {
    const A = st.hyb, target = $('#rb-target').value, p = num($('#rb-p').value), it = Math.round(num($('#rb-it').value)), seed = Math.round(num($('#rb-seed').value));
    if (!(p >= 0 && p <= 1) || !(it >= 10 && it <= 20000)) { toast('Check p and the number of iterations', 'err'); return; }
    const r = MC.robustness(A.D, A.W, A.H, target, p, it, seed);
    const order = r.meanShift.map((_, i) => i);
    $('#rb-out').innerHTML = `<div class="dh-kpis"><div><span>mean ρ</span><b>${fmt(r.meanRho)}</b></div><div><span>min ρ</span><b>${fmt(r.minRho)}</b></div><div><span>share ρ ≥ 0.95</span><b>${(r.share95 * 100).toFixed(1)}%</b></div></div>` +
      resultTable(['#', 'Alternative', 'mean |Δrank|', 'max |Δrank|', 'stability'], order.map(i => ({ bar: r.stability[i], cells: [i + 1, esc(A.alt[i]), fmt(r.meanShift[i], 3), r.maxShift[i], fmt(r.stability[i], 3)] })), { barCol: 4 });
  }

  function compute() {
    const o = meta(); msg('');
    try {
      if (o.family === 'sdm') computeSdm();
      else if (o.key === 'AHP') computeAHP(false);
      else if (o.key === 'FAHP') computeAHP(true);
      else if (o.key === 'TOPSIS') computeTOPSIS();
      else if (o.key === 'VIKOR') computeVIKOR();
      else if (o.key === 'FTOPSIS') computeFTOPSIS();
      else if (o.key === 'DELPHI-AHP-PEM') computeHybrid();
    } catch (e) { msg(esc(e.message), 'err'); $('#dh-results').hidden = true; }
  }

  // Compare every SDM method with the same input layout on the current data
  function compareGroup() {
    const o = meta(), S = st.sdm;
    try { validateSdm(S.mats); } catch (e) { msg(esc(e.message), 'err'); return; }
    const sameSize = S.mats.every(M => M[0].length === S.mats[0][0].length);
    const peers = REG.SDM_METHODS.filter(x => x.input === o.input && (!x.fixedGroups || x.fixedGroups === (o.fixedGroups || S.G)));
    const rows = [];
    const saved = st.key;
    for (const x of peers) {
      if (x.sameSize && !sameSize) { rows.push({ x, err: 'needs equal sizes' }); continue; }
      if (x.minN && S.mats.some(M => M[0].length < x.minN)) { rows.push({ x, err: `needs ≥ ${x.minN} parameters` }); continue; }
      st.key = x.key;
      try { const p = readSdmParams(); const r = x.call(sdmArgs(x), p); rows.push({ x, r }); } catch (e) { rows.push({ x, err: e.message }); }
    }
    st.key = saved;
    const okRows = rows.filter(r => r.r && r.r.labelKind !== 'matrix');
    const N = okRows.length ? okRows[0].r.s.length : 0;
    const lab = i => okRows[0].r.labelKind === 'tuple' ? '(' + okRows[0].r.labels[i].map((x, u) => `${String.fromCharCode(97 + u)}${x}`).join(', ') + ')' : S.alt[i];
    const wins = new Array(N).fill(0);
    okRows.forEach(({ r }) => r.op.forEach(k => { if (typeof k === 'number') wins[k - 1]++; else { const idx = r.labels.findIndex(t => t.join() === k.join()); if (idx >= 0) wins[idx]++; } }));
    let h = `<div class="dh-card-title"><h2><i class="fa-solid fa-code-compare"></i> Comparison · ${esc(REG.GROUPS[o.group] || '')}</h2>
      <div class="dh-toolbar"><button class="dh-btn ghost sm" data-act="cmp-csv"><i class="fa-solid fa-file-csv"></i> CSV</button></div></div>
      <p class="dh-small">Each method is run on the current data with its default (or currently set) parameters. Cells show the rank of each alternative (1 = best).</p>
      <div class="dh-wins">${wins.map((w, i) => w ? `<span><b>${esc(lab(i))}</b> optimal in ${w} of ${okRows.length}</span>` : '').join('')}</div>
      <div class="dh-table-wrap"><table class="dh-rtable cmp"><thead><tr><th>Method</th>${Array.from({ length: N }, (_, i) => `<th>${esc(lab(i))}</th>`).join('')}</tr></thead><tbody>`;
    const csv = [['Method'].concat(Array.from({ length: N }, (_, i) => lab(i)))];
    rows.forEach(({ x, r, err }) => {
      if (err || !r || r.labelKind === 'matrix') { h += `<tr class="muted"><td><button class="dh-link" data-key="${x.key}">${x.key}</button></td><td colspan="${N}">${esc(err || 'ranks matrices, not alternatives')}</td></tr>`; return; }
      const rk = rankOf(r.dm || r.s);
      h += `<tr><td><button class="dh-link" data-key="${x.key}">${x.key}</button></td>${rk.map(v => `<td class="heat h${Math.min(v, 6)}">${v}</td>`).join('')}</tr>`;
      csv.push([x.key].concat(rk));
    });
    h += '</tbody></table></div>';
    const box = $('#dh-compare'); box.innerHTML = h; box.hidden = false; st.lastCmp = csv;
    box.scrollIntoView({ behavior: 'smooth', block: 'start' });
  }

  // ------------------------------------------------------------------
  // Paste / import / export
  // ------------------------------------------------------------------
  function exportInput() {
    const o = meta();
    let data;
    if (o.family === 'sdm') data = { method: o.key, alternatives: st.sdm.alt, parameters: st.sdm.par, matrices: st.sdm.mats, params: st.sdm.params[o.key] || {} };
    else if (o.input === 'pairwise') data = { method: o.key, criteria: st.ahp.names, matrix: st.ahp.A };
    else if (o.input === 'fpairwise') data = { method: o.key, criteria: st.fahp.names, matrix: st.fahp.A };
    else if (o.input === 'decision') data = { method: o.key, alternatives: st.dec.alt, criteria: st.dec.crit, X: st.dec.X, weights: st.dec.w, types: st.dec.types };
    else if (o.input === 'fdecision') data = { method: o.key, alternatives: st.ftop.alt, criteria: st.ftop.crit, ratings: st.ftop.R, weights: st.ftop.W, types: st.ftop.types };
    else if (o.input === 'hybrid') data = { method: o.key, alternatives: st.hyb.alt, experts: st.hyb.exp, D: st.hyb.D, W: st.hyb.W, H: st.hyb.H };
    download(`decision-hub-${o.key}.json`, JSON.stringify(data, null, 1), 'application/json');
  }
  function openPaste() {
    const o = meta();
    let hint = '';
    if (o.family === 'sdm') hint = `Paste the fpfs-matrix for <b>${esc(st.sdm.mnames[st.sdm.active] || 'the matrix')}</b>: first row = parameter weights, following rows = alternatives (values in [0,1]). The size adapts to the pasted block. A JSON file saved with “Save input” restores everything.`;
    else if (o.input === 'decision') hint = 'Paste the decision matrix (alternatives in rows, criteria in columns). Weights and types stay as they are.';
    else if (o.input === 'fdecision') hint = 'Paste the linguistic ratings (alternatives in rows, criteria in columns), e.g. G, VG, MG or l,m,u in separate cells.';
    else if (o.input === 'pairwise' || o.input === 'fpairwise') hint = 'Paste a full n×n pairwise comparison matrix (values like 3 or 1/3). Entries are snapped to the Saaty scale.';
    else if (o.input === 'hybrid') hint = 'Paste the Delphi matrix D (alternatives in rows, experts in columns). Optionally add H as an extra last column. W and H can also be pasted cell by cell.';
    $('#dh-dialog-hint').innerHTML = hint; $('#dh-paste').value = ''; $('#dh-paste-target').textContent = '';
    $('#dh-dialog').showModal();
  }
  function applyPaste(text) {
    const o = meta(); text = String(text || '').trim(); if (!text) return;
    if (text[0] === '{') { applyJSON(JSON.parse(text)); return; }
    const G = parseGrid(text);
    if (o.family === 'sdm') {
      const M = G.map(r => r.map(num)); const n = M[0].length;
      if (M.length < 2 || M.some(r => r.length !== n)) throw new Error('The pasted block must be rectangular with at least two rows.');
      const S = st.sdm, q = S.active;
      S.mats[q] = M; S.m = M.length - 1;
      if (o.input === 'square') S.n = n; else if (!(o.input === 'cell' || ((o.input === 'two' || o.input === 'three') && !o.sameSize))) S.n = n; else S.ns[q] = n;
      S.mats = S.mats.map((A, k) => k === q ? A : A); ensureSdm(); renderWorkspace(); toast('Matrix pasted');
    } else if (o.input === 'decision') {
      const M = G.map(r => r.map(num)); const A = st.dec; A.m = M.length; A.n = M[0].length; A.X = M; fixDec(); renderWorkspace(); toast('Matrix pasted');
    } else if (o.input === 'fdecision') {
      const A = st.ftop; A.R = G.map(r => r.slice()); A.m = G.length; A.n = G[0].length; fixFtop(); renderWorkspace(); toast('Ratings pasted');
    } else if (o.input === 'pairwise' || o.input === 'fpairwise') {
      const vals = G.map(r => r.map(s => { const m = s.match(/^\s*(\d+(?:[.,]\d+)?)\s*\/\s*(\d+(?:[.,]\d+)?)\s*$/); return m ? num(m[1]) / num(m[2]) : num(s); }));
      const n = vals.length; if (vals.some(r => r.length !== n)) throw new Error('A pairwise matrix must be square.');
      const A = o.input === 'pairwise' ? st.ahp : st.fahp; A.n = n; A.names = Array.from({ length: n }, (_, i) => A.names[i] || `C${i + 1}`);
      A.A = resizeSquare(vals.map((r, i) => r.map((v, j) => i < j ? nearestSaaty(v) : v)), n); renderWorkspace(); toast('Matrix pasted');
    } else if (o.input === 'hybrid') {
      const M = G.map(r => r.map(num)); const A = st.hyb;
      const withH = M.length === A.m && M[0].length === A.n + 1;
      A.D = M.map(r => withH ? r.slice(0, -1) : r); if (withH) A.H = M.map(r => r[r.length - 1]);
      A.m = A.D.length; A.n = A.D[0].length; A.tag = 'user'; fixHyb(); renderWorkspace(); toast('Data pasted');
    }
  }
  function applyJSON(d) {
    if (d.method && REG.ALL[d.method]) st.key = d.method;
    const o = meta();
    if (o.family === 'sdm' && d.matrices) {
      const S = st.sdm; S.mats = d.matrices; S.m = d.matrices[0].length - 1; S.n = d.matrices[0][0].length; S.ns = d.matrices.map(M => M[0].length);
      if (o.input === 'stack' || o.input === 'cell') S.t = d.matrices.length;
      if (d.alternatives) S.alt = d.alternatives; if (d.parameters) S.par = d.parameters; if (d.params) S.params[o.key] = d.params;
    } else if (o.input === 'pairwise' && d.matrix) { st.ahp = { n: d.matrix.length, names: d.criteria || [], A: d.matrix }; st.ahp.names = Array.from({ length: st.ahp.n }, (_, i) => st.ahp.names[i] || `C${i + 1}`); }
    else if (o.input === 'fpairwise' && d.matrix) { st.fahp = { n: d.matrix.length, names: d.criteria || [], A: d.matrix }; st.fahp.names = Array.from({ length: st.fahp.n }, (_, i) => st.fahp.names[i] || `C${i + 1}`); }
    else if (o.input === 'decision' && d.X) { Object.assign(st.dec, { X: d.X, m: d.X.length, n: d.X[0].length, alt: d.alternatives || [], crit: d.criteria || [], w: d.weights || [], types: d.types || [] }); fixDec(); }
    else if (o.input === 'fdecision' && d.ratings) { Object.assign(st.ftop, { R: d.ratings, m: d.ratings.length, n: d.ratings[0].length, alt: d.alternatives || [], crit: d.criteria || [], W: d.weights || [], types: d.types || [] }); fixFtop(); }
    else if (o.input === 'hybrid' && d.D) { st.hyb = { D: d.D, W: d.W, H: d.H, m: d.D.length, n: d.D[0].length, alt: d.alternatives || [], exp: d.experts || [], tag: 'user' }; fixHyb(); }
    selectMethod(st.key); toast('Input restored');
  }
  function fixDec() { const A = st.dec; A.alt = Array.from({ length: A.m }, (_, i) => A.alt[i] || `A${i + 1}`); A.crit = Array.from({ length: A.n }, (_, j) => A.crit[j] || `C${j + 1}`); A.w = Array.from({ length: A.n }, (_, j) => A.w[j] !== undefined ? A.w[j] : 1); A.types = Array.from({ length: A.n }, (_, j) => A.types[j] || 'benefit'); A.X = Array.from({ length: A.m }, (_, i) => Array.from({ length: A.n }, (_, j) => (A.X[i] && A.X[i][j] !== undefined) ? A.X[i][j] : Math.round(10 + rand() * 90))); }
  function fixFtop() { const A = st.ftop, terms = Object.keys(DATA.RATING); A.alt = Array.from({ length: A.m }, (_, i) => A.alt[i] || `A${i + 1}`); A.crit = Array.from({ length: A.n }, (_, j) => A.crit[j] || `C${j + 1}`); A.W = Array.from({ length: A.n }, (_, j) => A.W[j] || 'M'); A.types = Array.from({ length: A.n }, (_, j) => A.types[j] || 'benefit'); A.R = Array.from({ length: A.m }, (_, i) => Array.from({ length: A.n }, (_, j) => (A.R[i] && A.R[i][j] !== undefined) ? A.R[i][j] : terms[2 + Math.floor(rand() * 5)])); }
  function fixHyb() { const A = st.hyb; A.alt = Array.from({ length: A.m }, (_, i) => A.alt[i] || `u${i + 1}`); A.exp = Array.from({ length: A.n }, (_, j) => A.exp[j] || `E${j + 1}`); A.W = Array.from({ length: A.n }, (_, j) => A.W[j] !== undefined ? A.W[j] : 10); A.H = Array.from({ length: A.m }, (_, i) => A.H[i] !== undefined ? A.H[i] : +(1 / A.m).toFixed(4)); A.D = Array.from({ length: A.m }, (_, i) => Array.from({ length: A.n }, (_, j) => (A.D[i] && A.D[i][j] !== undefined) ? A.D[i][j] : 1 + Math.floor(rand() * 7))); }

  // ------------------------------------------------------------------
  // Toolbar actions
  // ------------------------------------------------------------------
  function act(a, el) {
    const o = meta();
    if (a === 'bib' && o.ref) return copyText(REG.REFS[o.ref].bib, 'BibTeX copied');
    if (a === 'apa' && o.ref) return copyText(REG.REFS[o.ref].text, 'Reference copied');
    if (a === 'copy-res' && st.last) return copyText(st.last.csv.map(r => r.join('\t')).join('\n'), 'Table copied (paste into Excel)');
    if (a === 'csv' && st.last) return download(`decision-hub-${o.key}-results.csv`, st.last.csv.map(r => r.map(x => /[",;\n]/.test(String(x)) ? `"${String(x).replace(/"/g, '""')}"` : x).join(',')).join('\n'), 'text/csv');
    if (a === 'cmp-csv' && st.lastCmp) return download(`decision-hub-compare-${o.group}.csv`, st.lastCmp.map(r => r.join(',')).join('\n'), 'text/csv');
    if (a === 'copy-w' && st.lastWeights) return copyText(st.lastWeights.map(x => x.toPrecision(10)).join('\n'), 'Weights copied');
    if (a === 'robust') return runRobust();
    if (a === 'export') return exportInput();
    if (a === 'paste') return openPaste();
    if (a === 'toy') { loadToy(); renderWorkspace(); return toast('Illustrative example loaded'); }
    if (a === 'example' || a === 'random' || a === 'clear') {
      const seed = a === 'example' ? 7 : (Date.now() & 0xffffff);
      if (o.family === 'sdm') {
        if (a === 'clear') st.sdm.mats = st.sdm.mats.map(M => M.map(r => r.map(() => 0)));
        else { rand = mulberry32(seed); st.sdm.mats = []; ensureSdm(); }
      } else if (o.input === 'pairwise' || o.input === 'fpairwise') {
        const A = o.input === 'pairwise' ? st.ahp : st.fahp;
        if (a === 'example') { initClassical(); }
        else { rand = mulberry32(seed); for (let i = 0; i < A.n; i++) for (let j = i + 1; j < A.n; j++) A.A[i][j] = a === 'clear' ? 1 : DATA.SAATY[Math.floor(rand() * DATA.SAATY.length)]; A.A = resizeSquare(A.A, A.n); }
      } else if (o.input === 'decision') {
        if (a === 'example') { const v = st.dec.v; initClassical(); st.dec.v = v; }
        else { rand = mulberry32(seed); st.dec.X = st.dec.X.map(r => r.map(() => a === 'clear' ? 0 : Math.round(10 + rand() * 90))); }
      } else if (o.input === 'fdecision') {
        if (a === 'example') initClassical();
        else { rand = mulberry32(seed); const terms = Object.keys(DATA.RATING); st.ftop.R = st.ftop.R.map(r => r.map(() => a === 'clear' ? '' : terms[Math.floor(rand() * terms.length)])); }
      } else if (o.input === 'hybrid') {
        if (a === 'example') loadToy();
        else { rand = mulberry32(seed); st.hyb.D = st.hyb.D.map(r => r.map(() => a === 'clear' ? 0 : 1 + Math.floor(rand() * 7))); st.hyb.tag = 'user'; }
      }
      rand = mulberry32(Date.now() & 0xffff);
      renderWorkspace();
    }
  }

  // ------------------------------------------------------------------
  // Events
  // ------------------------------------------------------------------
  function onDimChange(id, v) {
    const o = meta(); v = Math.max(1, Math.round(v));
    if (o.family === 'sdm') {
      const S = st.sdm;
      if (id === 'dim-m') S.m = Math.min(v, 40);
      if (id === 'dim-n') { S.n = Math.min(v, 40); S.ns = S.ns.map(() => S.n); S.mats = S.mats.map(M => M.map(r => r.slice(0, S.n))); }
      if (id === 'dim-t') S.t = Math.max(o.minT || 2, Math.min(v, 12));
      if (id === 'dim-G') S.G = Math.min(v, 4);
      if (id === 'dim-U') S.U = Math.max(2, Math.min(v, 4));
      if (id === 'dim-nq') { S.ns[S.active] = Math.min(v, 30); S.mats[S.active] = S.mats[S.active].map(r => r.slice(0, v)); }
      if (id === 'dim-G' || id === 'dim-U') S.mats = [];
      ensureSdm(); renderWorkspace(); return;
    }
    if (o.input === 'pairwise' || o.input === 'fpairwise') {
      const A = o.input === 'pairwise' ? st.ahp : st.fahp; A.n = Math.max(2, Math.min(v, 15));
      A.names = Array.from({ length: A.n }, (_, i) => A.names[i] || `C${i + 1}`); A.A = resizeSquare(A.A, A.n);
    } else if (o.input === 'decision') { const A = st.dec; if (id === 'dim-m') A.m = Math.max(2, v); else A.n = v; fixDec(); }
    else if (o.input === 'fdecision') { const A = st.ftop; if (id === 'dim-m') A.m = Math.max(2, v); else A.n = v; fixFtop(); }
    else if (o.input === 'hybrid') { const A = st.hyb; if (id === 'dim-m') A.m = v; else A.n = v; A.tag = 'user'; A.D = A.D.slice(0, A.m).map(r => r.slice(0, A.n)); A.W = A.W.slice(0, A.n); A.H = A.H.slice(0, A.m); fixHyb(); }
    renderWorkspace();
  }

  function bind() {
    document.addEventListener('click', e => {
      const b = e.target.closest('[data-act]'); if (b) { e.preventDefault(); act(b.dataset.act, b); return; }
      const k = e.target.closest('[data-key]'); if (k) { selectMethod(k.dataset.key); if (window.innerWidth < 980) $('#dh-workspace').scrollIntoView({ behavior: 'smooth' }); return; }
      const f = e.target.closest('[data-fam]'); if (f) { st.fam = f.dataset.fam; renderFamilyTabs(); renderCatalog(); return; }
      const t = e.target.closest('[data-tab]'); if (t) { st.sdm.active = +t.dataset.tab; renderTabs(); renderSdmTable(); return; }
    });
    $('#dh-search').addEventListener('input', e => { st.q = e.target.value.trim(); renderCatalog(); });
    $('#dh-compute').addEventListener('click', compute);
    $('#dh-compare-btn').addEventListener('click', compareGroup);
    $('#dh-dims').addEventListener('change', e => { if (e.target.id && e.target.type === 'number') onDimChange(e.target.id, num(e.target.value)); });
    $('#dh-table-wrap').addEventListener('change', e => { if (e.target.id === 'dim-nq') onDimChange('dim-nq', num(e.target.value)); });

    // table edits
    $('#dh-table-wrap').addEventListener('input', e => {
      const el = e.target, o = meta(), d = el.dataset;
      if (el.id === 'dim-nq') return;
      if (o.family === 'sdm') {
        const S = st.sdm;
        if (d.par !== undefined) { S.par[S.active][+d.par] = el.value; return; }
        if (d.alt !== undefined) { S.alt[+d.alt] = el.value; return; }
        if (d.r !== undefined) { const v = num(el.value); S.mats[S.active][+d.r][+d.c] = v; el.classList.toggle('bad', !(v >= 0 && v <= 1)); }
        return;
      }
      if (o.input === 'pairwise' || o.input === 'fpairwise') { const A = o.input === 'pairwise' ? st.ahp : st.fahp; if (d.crit !== undefined) A.names[+d.crit] = el.value; return; }
      if (o.input === 'decision') { const A = st.dec; if (d.crit !== undefined) A.crit[+d.crit] = el.value; else if (d.alt !== undefined) A.alt[+d.alt] = el.value; else if (d.w !== undefined) A.w[+d.w] = num(el.value); else if (d.r !== undefined) A.X[+d.r][+d.c] = num(el.value); return; }
      if (o.input === 'fdecision') {
        const A = st.ftop; if (d.crit !== undefined) A.crit[+d.crit] = el.value; else if (d.alt !== undefined) A.alt[+d.alt] = el.value;
        else if (d.fw !== undefined) { A.W[+d.fw] = el.value; el.classList.toggle('bad', !parseTFN(el.value, DATA.WEIGHT)); }
        else if (d.r !== undefined) { A.R[+d.r][+d.c] = el.value; el.classList.toggle('bad', !parseTFN(el.value, DATA.RATING)); }
        return;
      }
      if (o.input === 'hybrid') {
        const A = st.hyb;
        if (d.exp !== undefined) A.exp[+d.exp] = el.value; else if (d.alt !== undefined) A.alt[+d.alt] = el.value;
        else if (d.w !== undefined) A.W[+d.w] = num(el.value); else if (d.h !== undefined) A.H[+d.h] = num(el.value); else if (d.r !== undefined) A.D[+d.r][+d.c] = num(el.value);
      }
    });
    $('#dh-table-wrap').addEventListener('change', e => {
      const el = e.target, o = meta(), d = el.dataset;
      if (el.classList.contains('dh-saaty')) {
        const A = o.input === 'pairwise' ? st.ahp : st.fahp, i = +d.i, j = +d.j, v = num(el.value);
        A.A[i][j] = v; A.A[j][i] = 1 / v; renderWorkspace(); return;
      }
      if (d.type !== undefined) { (o.input === 'decision' ? st.dec : st.ftop).types[+d.type] = el.value; }
    });
    // Excel-style block paste into a cell
    $('#dh-table-wrap').addEventListener('paste', e => {
      const el = e.target; if (!el.classList || !el.classList.contains('dh-cell')) return;
      const text = (e.clipboardData || window.clipboardData).getData('text');
      if (!/[\t\n]/.test(text.trim())) return;
      e.preventDefault();
      const G = parseGrid(text), o = meta(), d = el.dataset;
      const r0 = +d.r, c0 = +d.c;
      if (o.family === 'sdm' && d.r !== undefined) {
        const A = st.sdm.mats[st.sdm.active];
        G.forEach((row, i) => row.forEach((v, j) => { if (A[r0 + i] && A[r0 + i][c0 + j] !== undefined) A[r0 + i][c0 + j] = num(v); }));
        renderSdmTable();
      } else if (o.input === 'decision' && d.r !== undefined) { G.forEach((row, i) => row.forEach((v, j) => { const X = st.dec.X; if (X[r0 + i] && X[r0 + i][c0 + j] !== undefined) X[r0 + i][c0 + j] = num(v); })); renderDecision(); }
      else if (o.input === 'fdecision' && d.r !== undefined) { G.forEach((row, i) => row.forEach((v, j) => { const X = st.ftop.R; if (X[r0 + i] && X[r0 + i][c0 + j] !== undefined) X[r0 + i][c0 + j] = v; })); renderFDecision(); }
      else if (o.input === 'hybrid' && d.r !== undefined) { G.forEach((row, i) => row.forEach((v, j) => { const X = st.hyb.D; if (X[r0 + i] && X[r0 + i][c0 + j] !== undefined) X[r0 + i][c0 + j] = num(v); })); st.hyb.tag = 'user'; renderHybrid(); }
      else if (o.input === 'hybrid' && d.h !== undefined) { const h0 = +d.h; G.forEach((row, i) => { if (st.hyb.H[h0 + i] !== undefined) st.hyb.H[h0 + i] = num(row[0]); }); renderHybrid(); }
      else if (o.input === 'hybrid' && d.w !== undefined) { const w0 = +d.w; G[0].forEach((v, j) => { if (st.hyb.W[w0 + j] !== undefined) st.hyb.W[w0 + j] = num(v); }); renderHybrid(); }
      toast('Block pasted');
    });
    // Enter moves down
    $('#dh-table-wrap').addEventListener('keydown', e => {
      if (e.key !== 'Enter' || !e.target.classList.contains('dh-cell')) return;
      e.preventDefault();
      const td = e.target.closest('td'), tr = td.parentElement, idx = Array.from(tr.children).indexOf(td);
      const next = tr.nextElementSibling && tr.nextElementSibling.children[idx];
      const inp = next && next.querySelector('input'); if (inp) { inp.focus(); inp.select(); }
    });
    // parameters
    $('#dh-params').addEventListener('input', e => {
      const el = e.target, o = meta();
      if (el.id === 'vik-v') { st.dec.v = el.value; return; }
      const key = el.dataset.p; if (!key) return;
      const P = st.sdm.params[o.key];
      if (el.dataset.i !== undefined) P[key][+el.dataset.i] = el.value; else P[key] = el.value;
    });
    $('#dh-params').addEventListener('change', e => { const el = e.target, o = meta(); if (el.tagName === 'SELECT' && el.dataset.p) st.sdm.params[o.key][el.dataset.p] = el.value; });
    // dialog
    $('#dh-dialog').addEventListener('close', () => {
      if ($('#dh-dialog').returnValue !== 'ok') return;
      try { applyPaste($('#dh-paste').value); } catch (err) { msg(esc(err.message), 'err'); }
    });
    $('#dh-file').addEventListener('change', e => {
      const f = e.target.files[0]; if (!f) return;
      const rd = new FileReader(); rd.onload = () => { $('#dh-paste').value = rd.result; $('#dh-paste-target').textContent = f.name; }; rd.readAsText(f);
    });
    window.addEventListener('hashchange', () => { const k = readHash(); if (k && k !== st.key) selectMethod(k, false); });
  }
  function readHash() { const m = location.hash.match(/method=([^&]+)/); return m ? decodeURIComponent(m[1]) : null; }

  // ------------------------------------------------------------------
  // Init
  // ------------------------------------------------------------------
  function init() {
    initClassical();
    rand = mulberry32(7); ensureSdm(); rand = mulberry32(Date.now() & 0xffff);
    renderStats(); renderFamilyTabs(); bind();
    selectMethod(readHash() || 'sMBR01', false);
    renderInline(document.querySelector('.dh-about'));
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init); else init();
})();
