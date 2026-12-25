/* FigureForge — browser-only research visualization MVP.
 * Data parsing, profiling, recommendation and chart rendering run in the user's browser.
 */
(function () {
  'use strict';

  const $ = (id) => document.getElementById(id);
  const MAX_FILE_BYTES = 20 * 1024 * 1024;
  const state = {
    headers: [], rows: [], fileName: '', textFrequency: false, profile: [],
    selectedFigure: 'scatter', palette: 'journal', lastFigureReady: false,
    colors: {
      journal: ['#315A7D', '#D47C42', '#4C967F', '#8A78B8', '#C45E65', '#6D8297'],
      ocean: ['#145B73', '#278CA0', '#70B7B0', '#A8D5C8', '#E2CBA3', '#D18B62'],
      earth: ['#6D563D', '#A77A4E', '#C4A36B', '#69816B', '#9AAB8B', '#BC6E53'],
      vivid: ['#526DF5', '#E65D76', '#10A6A0', '#F2A541', '#8B6CDA', '#4A91C5'],
      monochrome: ['#202A35', '#4D5B68', '#75818C', '#9CA6AF', '#BCC4CB', '#D5DADF']
    },
    settings: {}
  };

  const FIGURES = [
    { id: 'scatter', name: 'Scatter plot', category: 'relationship', icon: '◌', desc: 'Explore association between two numerical variables.' },
    { id: 'line', name: 'Line / time series', category: 'temporal', icon: '⌁', desc: 'Show changes across ordered or temporal observations.' },
    { id: 'bar', name: 'Bar chart', category: 'comparison', icon: '▥', desc: 'Compare values or category summaries.' },
    { id: 'bar_h', name: 'Horizontal bar', category: 'comparison', icon: '▤', desc: 'Compare category values with readable long labels.' },
    { id: 'grouped_bar', name: 'Grouped bar', category: 'comparison', icon: '▥', desc: 'Compare multiple groups within each category.' },
    { id: 'stacked_bar', name: 'Stacked bar', category: 'composition', icon: '▥', desc: 'Show component contributions within categories.' },
    { id: 'area', name: 'Area chart', category: 'temporal', icon: '◢', desc: 'Show magnitude over an ordered sequence.' },
    { id: 'stacked_area', name: 'Stacked area', category: 'composition', icon: '◢', desc: 'Show cumulative group composition over time.' },
    { id: 'histogram', name: 'Histogram', category: 'distribution', icon: '▥', desc: 'Inspect the frequency distribution of a numeric variable.' },
    { id: 'box', name: 'Box plot', category: 'distribution', icon: '▣', desc: 'Compare medians, spread and potential outliers.' },
    { id: 'violin', name: 'Violin plot', category: 'distribution', icon: '◖', desc: 'Compare distribution shape and density.' },
    { id: 'strip', name: 'Strip / dot plot', category: 'distribution', icon: '⁙', desc: 'Show individual observations across groups.' },
    { id: 'pie', name: 'Pie chart', category: 'composition', icon: '◔', desc: 'Show parts of a whole for a small number of categories.' },
    { id: 'donut', name: 'Donut chart', category: 'composition', icon: '◉', desc: 'Show category proportions with a central hole.' },
    { id: 'heatmap_corr', name: 'Correlation heatmap', category: 'relationship', icon: '▦', desc: 'Summarize pairwise Pearson correlations among numeric variables.' },
    { id: 'pairplot', name: 'Scatter matrix', category: 'multivariate', icon: '▦', desc: 'Explore pairwise relationships among numeric variables.' },
    { id: 'bubble', name: 'Bubble plot', category: 'relationship', icon: '◉', desc: 'Encode a third numeric variable through marker size.' },
    { id: 'ecdf', name: 'ECDF', category: 'distribution', icon: '⌁', desc: 'Compare cumulative distributions without binning.' },
    { id: 'scatter3d', name: '3D scatter', category: 'multivariate', icon: '◇', desc: 'Explore three numeric dimensions in 3D.' },
    { id: 'parallel', name: 'Parallel coordinates', category: 'multivariate', icon: '╫', desc: 'Compare multivariate numeric profiles.' },
    { id: 'radar', name: 'Radar / spider', category: 'multivariate', icon: '⬡', desc: 'Compare normalized profiles across several dimensions.' },
    { id: 'word_frequency', name: 'Word frequency', category: 'text', icon: 'Aa', desc: 'Show the most frequent terms in plain-text material.' },
    { id: 'treemap', name: 'Treemap', category: 'composition', icon: '▦', desc: 'Show hierarchical or category-level composition.' },
    { id: 'sunburst', name: 'Sunburst', category: 'composition', icon: '◉', desc: 'Show nested category composition.' },
    { id: 'sankey', name: 'Sankey flow', category: 'composition', icon: '⇢', desc: 'Show flows between source and destination categories.' },
    { id: 'waterfall', name: 'Waterfall', category: 'comparison', icon: '▥', desc: 'Show sequential positive and negative contributions.' },
    { id: 'funnel', name: 'Funnel', category: 'comparison', icon: '▽', desc: 'Show values across ordered stages.' },
    { id: 'hist2d', name: '2D histogram', category: 'relationship', icon: '▦', desc: 'Show joint density of two numeric variables.' },
    { id: 'contour', name: 'Density contour', category: 'relationship', icon: '◎', desc: 'Show density structure in a bivariate distribution.' },
    { id: 'geo_scatter', name: 'Coordinate map', category: 'spatial', icon: '⌖', desc: 'Plot observations using longitude and latitude.' },
    { id: 'candlestick', name: 'Candlestick', category: 'temporal', icon: '▥', desc: 'Display open, high, low and close values over time.' },
    { id: 'errorbar', name: 'Mean with error bars', category: 'comparison', icon: '⊥', desc: 'Compare group means with standard-deviation intervals.' }
  ];

  const STOP_WORDS = new Set(('a an the and or but if then than this that these those is are was were be been being to of in on for from by with as at it its into about over under after before between through during not no yes we they them their our your you i he she his her which who what when where why how can could should would may might will shall do does did have has had also such very more most less some any each other same different using used use based study research result results figure data method methods analysis paper paper presented show shows shown').split(/\s+/));

  function toast(message) {
    const el = $('toast');
    el.textContent = message;
    el.classList.add('show');
    clearTimeout(toast._timer);
    toast._timer = setTimeout(() => el.classList.remove('show'), 2600);
  }

  function setError(message) {
    const box = $('uploadError');
    box.textContent = message || '';
    box.classList.toggle('visible', Boolean(message));
    box.setAttribute('role', 'alert');
  }

  function describeImportError(error) {
    if (error instanceof SyntaxError) return `The file could not be parsed as valid JSON or table data. ${error.message}`;
    return error && error.message ? error.message : 'The file could not be read. Check its format and try again.';
  }

  function safeText(value) {
    if (value === null || value === undefined) return '';
    if (value instanceof Date) return Number.isNaN(value.getTime()) ? '' : value.toISOString().slice(0, 10);
    return String(value).trim();
  }

  function detectDelimiter(text) {
    const lines = text.split(/\r?\n/).filter(line => line.trim()).slice(0, 8);
    if (lines.length < 2) return null;
    const candidates = [',', '\t', ';', '|'];
    let best = null, bestScore = 0;
    for (const d of candidates) {
      const counts = lines.map(line => countDelimiterOutsideQuotes(line, d));
      const average = counts.reduce((a, b) => a + b, 0) / counts.length;
      const variance = counts.reduce((a, b) => a + Math.pow(b - average, 2), 0) / counts.length;
      const score = average > 0 ? average - variance * 0.35 : 0;
      if (score > bestScore) { bestScore = score; best = d; }
    }
    return bestScore > 0.35 ? best : null;
  }

  function countDelimiterOutsideQuotes(line, delimiter) {
    let quote = false, count = 0;
    for (let i = 0; i < line.length; i++) {
      if (line[i] === '"') {
        if (quote && line[i + 1] === '"') i++;
        else quote = !quote;
      } else if (line[i] === delimiter && !quote) count++;
    }
    return count;
  }

  function parseDelimited(text, delimiter) {
    const out = [];
    let row = [], cell = '', quoted = false;
    for (let i = 0; i < text.length; i++) {
      const ch = text[i];
      if (ch === '"') {
        if (quoted && text[i + 1] === '"') { cell += '"'; i++; }
        else quoted = !quoted;
      } else if (ch === delimiter && !quoted) {
        row.push(cell); cell = '';
      } else if ((ch === '\n' || ch === '\r') && !quoted) {
        if (ch === '\r' && text[i + 1] === '\n') i++;
        row.push(cell); cell = '';
        if (row.some(v => String(v).trim() !== '')) out.push(row);
        row = [];
      } else cell += ch;
    }
    if (quoted) throw new Error('The table contains an unclosed quotation mark. Check the CSV quoting and try again.');
    row.push(cell);
    if (row.some(v => String(v).trim() !== '')) out.push(row);
    return out;
  }

  function parseNumber(value) {
    if (typeof value === 'number' && Number.isFinite(value)) return value;
    if (value === null || value === undefined || value === '') return null;
    const raw = String(value).trim();
    if (!raw || /^[-–—]$/.test(raw)) return null;
    let normalized = raw.replace(/\s/g, '');
    normalized = normalized.replace(/%$/, '');
    if (normalized.includes(',')) {
      if (/^[-+]?\d{1,3}(,\d{3})+(\.\d+)?([eE][-+]?\d+)?$/.test(normalized)) normalized = normalized.replace(/,/g, '');
      else return null; // Do not silently reinterpret decimal-comma values as thousands.
    }
    if (!/^[-+]?(?:\d+\.?\d*|\.\d+)(?:e[-+]?\d+)?$/i.test(normalized)) return null;
    const number = Number(normalized);
    return Number.isFinite(number) ? number : null;
  }

  function matrixToDataset(matrix, name) {
    const firstNonEmpty = matrix.findIndex(r => Array.isArray(r) && r.some(v => safeText(v) !== ''));
    if (firstNonEmpty < 0) throw new Error('The file appears to be empty.');
    const headerRow = matrix[firstNonEmpty].map((v, i) => safeText(v) || `Column ${i + 1}`);
    const seen = new Map();
    const headers = headerRow.map((h, i) => {
      const base = h || `Column ${i + 1}`;
      const count = (seen.get(base) || 0) + 1; seen.set(base, count);
      return count > 1 ? `${base}_${count}` : base;
    });
    const rawRows = matrix.slice(firstNonEmpty + 1).map(r => headers.map((_, i) => r && r[i] !== undefined ? r[i] : null))
      .filter(r => r.some(v => safeText(v) !== ''));
    if (!headers.some(Boolean)) throw new Error('No usable column headers were found in the first non-empty row.');
    if (!rawRows.length) throw new Error('A header row was found, but there are no data rows below it.');
    const normalizedRows = rawRows.map(row => row.map(v => {
      if (v === undefined || v === null || safeText(v) === '') return null;
      const num = parseNumber(v);
      return num !== null ? num : safeText(v);
    }));
    return { headers, rows: normalizedRows, fileName: name || 'pasted-data', textFrequency: false };
  }

  function jsonToDataset(parsed, name) {
    if (parsed && parsed.type === 'FeatureCollection' && Array.isArray(parsed.features)) {
      const features = parsed.features;
      const properties = features.map(f => ({ ...(f.properties || {}), __geometry_type: f.geometry?.type || '', __longitude: f.geometry?.type === 'Point' ? f.geometry.coordinates?.[0] : null, __latitude: f.geometry?.type === 'Point' ? f.geometry.coordinates?.[1] : null }));
      return objectsToDataset(properties, name);
    }
    if (Array.isArray(parsed)) {
      if (!parsed.length) throw new Error('The JSON array is empty.');
      if (parsed.every(v => v && typeof v === 'object' && !Array.isArray(v))) return objectsToDataset(parsed, name);
      if (parsed.every(Array.isArray)) return matrixToDataset(parsed, name);
      return matrixToDataset([['Value'], ...parsed.map(v => [v])], name);
    }
    if (parsed && typeof parsed === 'object') {
      if (Array.isArray(parsed.data)) return jsonToDataset(parsed.data, name);
      return objectsToDataset([parsed], name);
    }
    throw new Error('JSON must contain an array, object, or GeoJSON FeatureCollection.');
  }

  function objectsToDataset(objects, name) {
    const keySet = new Set();
    objects.forEach(o => Object.keys(o || {}).forEach(k => keySet.add(k)));
    const headers = Array.from(keySet);
    if (!headers.length) throw new Error('No columns were found in this JSON file.');
    const rows = objects.map(o => headers.map(k => {
      const v = o ? o[k] : null;
      if (v === null || v === undefined || typeof v === 'object') return v == null ? null : JSON.stringify(v);
      const num = parseNumber(v);
      return num !== null && typeof v !== 'boolean' ? num : safeText(v);
    }));
    return { headers, rows, fileName: name || 'data.json', textFrequency: false };
  }

  function plainTextToFrequency(text, name) {
    const terms = text.toLocaleLowerCase().match(/[\p{L}\p{N}][\p{L}\p{N}'’-]*/gu) || [];
    const counts = new Map();
    for (const term of terms) {
      const clean = term.replace(/^['’-]+|['’-]+$/g, '');
      if (clean.length < 3 || STOP_WORDS.has(clean) || /^\d+$/.test(clean)) continue;
      counts.set(clean, (counts.get(clean) || 0) + 1);
    }
    const rows = Array.from(counts.entries()).sort((a, b) => b[1] - a[1]).slice(0, 200);
    if (!rows.length) throw new Error('No meaningful words were detected in this text.');
    return { headers: ['Word', 'Frequency'], rows, fileName: name || 'text-frequency.txt', textFrequency: true };
  }

  async function readFile(file) {
    setError('');
    if (!file || !file.name) throw new Error('Choose a file first.');
    if (file.size > MAX_FILE_BYTES) throw new Error('This version supports files up to 20 MB. Try a smaller file or a reduced dataset.');
    if (file.size === 0) throw new Error('The selected file is empty. Choose a file that contains data.');
    const ext = file.name.split('.').pop().toLowerCase();
    const supported = ['csv','tsv','txt','xlsx','xls','json','geojson'];
    if (!supported.includes(ext)) throw new Error(`Unsupported file type: .${ext}. Use CSV, TSV, TXT, XLSX, XLS, JSON or GeoJSON.`);
    let dataset;
    if (['xlsx', 'xls'].includes(ext)) {
      if (!window.XLSX) throw new Error('Spreadsheet reader did not load. Check your internet connection and reload the page.');
      const buffer = await file.arrayBuffer();
      const workbook = XLSX.read(buffer, { type: 'array', cellDates: true });
      if (!workbook.SheetNames || !workbook.SheetNames.length) throw new Error('No worksheet was found in this spreadsheet.');
      const firstSheetName = workbook.SheetNames[0];
      const sheet = workbook.Sheets[firstSheetName];
      if (!sheet) throw new Error(`The first worksheet (${firstSheetName}) could not be read.`);
      dataset = matrixToDataset(XLSX.utils.sheet_to_json(sheet, { header: 1, defval: null, raw: true }), file.name);
    } else {
      const text = (await file.text()).replace(/^\uFEFF/, '');
      if (ext === 'json' || ext === 'geojson') {
        const parsed = JSON.parse(text);
        if (parsed && parsed.app === 'FigureForge' && parsed.dataset?.headers && parsed.dataset?.rows) { restoreProject(parsed, file.name); return; }
        dataset = jsonToDataset(parsed, file.name);
      } else {
        const delimiter = detectDelimiter(text);
        if (!delimiter && ['csv','tsv'].includes(ext)) {
          const lines = text.replace(/^\uFEFF/, '').split(/\r?\n/).filter(line => line.trim()).map(line => [line]);
          dataset = matrixToDataset(lines, file.name);
        } else if (!delimiter) dataset = plainTextToFrequency(text, file.name);
        else dataset = matrixToDataset(parseDelimited(text, delimiter), file.name);
      }
    }
    setDataset(dataset);
  }

  function setDataset(dataset) {
    if (!dataset || !Array.isArray(dataset.headers) || !dataset.headers.length || !Array.isArray(dataset.rows) || !dataset.rows.length) throw new Error('The imported dataset must include a header row and at least one observation.');
    if (dataset.rows.some(row => !Array.isArray(row))) throw new Error('Some rows in this dataset are not valid table rows.');
    state.headers = dataset.headers.map((h,i) => safeText(h) || `Column ${i+1}`);
    state.rows = dataset.rows.map(row => state.headers.map((_,i) => row[i] === undefined || row[i] === '' ? null : row[i]));
    state.fileName = dataset.fileName;
    state.textFrequency = !!dataset.textFrequency;
    state.profile = profileDataset();
    state.lastFigureReady = false;
    $('fileChip').textContent = state.fileName;
    setError('');
    $('uploadPanel').classList.add('has-data');
    $('dataSection').classList.remove('hidden');
    $('recommendSection').classList.remove('hidden');
    $('editorSection').classList.remove('hidden');
    renderProfile();
    renderRecommendations();
    setupEditor();
    $('dataSection').scrollIntoView({ behavior: 'smooth', block: 'start' });
    toast(`Loaded ${state.rows.length.toLocaleString()} rows from ${state.fileName}`);
  }

  function profileDataset() {
    const rowCount = state.rows.length, colCount = state.headers.length;
    return state.headers.map((name, index) => {
      const values = state.rows.map(r => r[index]);
      const nonEmpty = values.filter(v => v !== null && v !== undefined && v !== '').length;
      const numeric = values.filter(v => typeof v === 'number' && Number.isFinite(v)).length;
      const dateLike = values.filter(v => typeof v === 'string' && isDateLike(v)).length;
      const unique = new Set(values.filter(v => v !== null && v !== undefined && v !== '').map(v => String(v))).size;
      let type = 'categorical';
      if (numeric / Math.max(nonEmpty, 1) >= 0.75) type = 'numeric';
      else if (dateLike / Math.max(nonEmpty, 1) >= 0.7) type = 'date';
      else if (unique > Math.min(80, Math.max(15, rowCount * 0.65))) type = 'text';
      return { name, index, type, nonEmpty, missing: rowCount - nonEmpty, unique, numericShare: nonEmpty ? numeric / nonEmpty : 0 };
    });
  }

  function isDateLike(value) {
    if (!value || typeof value !== 'string') return false;
    if (/^\d{4}$/.test(value.trim())) return false;
    return /^\d{4}[-/]\d{1,2}[-/]\d{1,2}$/.test(value.trim()) || /^\d{1,2}[-/]\d{1,2}[-/]\d{2,4}$/.test(value.trim()) || !Number.isNaN(Date.parse(value));
  }

  function renderProfile() {
    const numericCols = state.profile.filter(p => p.type === 'numeric').length;
    const categoricalCols = state.profile.filter(p => p.type === 'categorical').length;
    const missing = state.profile.reduce((sum, p) => sum + p.missing, 0);
    const duplicates = countDuplicateRows();
    const metrics = [
      ['Observations', state.rows.length.toLocaleString(), 'Parsed data rows'],
      ['Variables', state.headers.length.toLocaleString(), `${numericCols} numeric · ${categoricalCols} categorical`],
      ['Missing cells', missing.toLocaleString(), state.rows.length * state.headers.length ? `${(missing / (state.rows.length * state.headers.length) * 100).toFixed(1)}% of all cells` : 'No cells'],
      ['Duplicate rows', duplicates.toLocaleString(), 'Exact row matches']
    ];
    $('metricGrid').innerHTML = metrics.map(m => `<div class="metric-card"><span>${m[0]}</span><strong>${m[1]}</strong><small>${m[2]}</small></div>`).join('');
    $('columnList').innerHTML = state.profile.map(p => {
      const typeLabel = p.type.charAt(0).toUpperCase() + p.type.slice(1);
      const badgeClass = p.type === 'numeric' ? 'type-numeric' : p.type === 'date' ? 'type-date' : p.type === 'text' ? 'type-text' : '';
      return `<div class="column-item"><div class="column-main"><div class="column-name" title="${escapeHtml(p.name)}">${escapeHtml(p.name)}</div><div class="column-meta">${p.nonEmpty} values · ${p.unique} unique · ${p.missing} missing</div></div><span class="type-badge ${badgeClass}">${typeLabel}</span></div>`;
    }).join('');
    const previewRows = state.rows.slice(0, 8);
    $('previewCount').textContent = `${state.rows.length.toLocaleString()} ROWS`;
    let table = `<table class="data-table"><thead><tr>${state.headers.map(h => `<th>${escapeHtml(h)}</th>`).join('')}</tr></thead><tbody>`;
    table += previewRows.map(row => `<tr>${row.map(v => `<td title="${escapeHtml(safeText(v))}">${escapeHtml(safeText(v) || '—')}</td>`).join('')}</tr>`).join('');
    table += '</tbody></table>';
    $('previewTable').innerHTML = table;
    let notes = [];
    if (missing) notes.push(`${missing} missing cells detected; check whether missingness affects your analysis.`);
    if (duplicates) notes.push(`${duplicates} exact duplicate rows detected; do not remove them automatically without checking their meaning.`);
    if (!numericCols) notes.push('No numeric columns detected. Categorical and text-frequency figures may still be available.');
    if (state.rows.length < 5) notes.push('Very few observations are available; many statistical visualizations will be unstable or misleading.');
    if (!notes.length) notes.push('Basic structure looks parseable. This is a technical profile, not a statistical validation of the dataset.');
    $('qualityNote').textContent = 'Quality check: ' + notes.join(' ');
  }

  function countDuplicateRows() {
    const seen = new Set(); let duplicates = 0;
    for (const row of state.rows) {
      const key = JSON.stringify(row);
      if (seen.has(key)) duplicates++;
      else seen.add(key);
    }
    return duplicates;
  }

  function getTypeColumns(type) { return state.profile.filter(p => p.type === type).map(p => p.name); }
  function recommendFigures() {
    const numeric = getTypeColumns('numeric');
    const categorical = getTypeColumns('categorical');
    const dates = getTypeColumns('date');
    const names = state.headers;
    const hasLon = names.some(h => /(?:^|_)(lon|lng|longitude)$/i.test(h));
    const hasLat = names.some(h => /(?:^|_)(lat|latitude)$/i.test(h));
    const recs = [];
    const add = (id, reason, match = 'GOOD FIT') => {
      const f = FIGURES.find(item => item.id === id);
      if (f && !recs.some(item => item.id === id)) recs.push({ ...f, reason, match });
    };

    if (state.textFrequency) {
      add('word_frequency', 'Your text was converted into transparent term counts. Review the stop-word list before interpreting results.', 'TEXT DATA');
      add('bar_h', 'A ranked horizontal bar chart makes frequent terms easier to compare.', 'TEXT DATA');
      return recs;
    }
    if (hasLon && hasLat) add('geo_scatter', 'Longitude and latitude fields were detected. This plots point locations, not an interpolated surface.', 'SPATIAL FIT');
    const timeField = dates[0] || numeric.find(name => /year|date|time|month|day/i.test(name));
    if (timeField && numeric.length) add('line', 'A date, year, or sequence-like variable and a numeric measure can show temporal change.', 'TEMPORAL FIT');
    if (numeric.length >= 2) {
      add('scatter', 'Two numeric variables support a direct relationship plot.', 'STRONG FIT');
      add('heatmap_corr', 'Multiple numeric variables allow pairwise Pearson correlation inspection.', 'STRONG FIT');
      add('hist2d', 'Two numeric variables can show joint frequency density.', 'GOOD FIT');
      add('contour', 'A bivariate density contour can reveal concentration patterns.', 'GOOD FIT');
      add('pairplot', 'A small set of numeric variables can be explored pairwise.', 'GOOD FIT');
    }
    if (numeric.length >= 3) {
      add('bubble', 'A third numeric variable can encode marker size.', 'GOOD FIT');
      add('scatter3d', 'Three numeric dimensions support a 3D exploratory plot.', 'EXPLORATORY');
      add('parallel', 'Several numeric columns can be compared on parallel axes.', 'EXPLORATORY');
      add('radar', 'A normalized mean profile can compare a few numeric indicators.', 'EXPLORATORY');
    }
    if (numeric.length) {
      add('histogram', 'Inspect the distribution of a numeric variable before choosing inferential methods.', 'START HERE');
      add('ecdf', 'Show the cumulative distribution without selecting histogram bins.', 'GOOD FIT');
      add('box', categorical.length ? 'Compare numeric distributions across categories.' : 'Summarize median, spread and potential outliers.', 'GOOD FIT');
      if (categorical.length) {
        add('violin', 'Compare the distribution shapes across categories.', 'GOOD FIT');
        add('errorbar', 'Show category means with standard-deviation intervals; check sample sizes.', 'GOOD FIT');
        add('bar', 'Compare a numeric summary across categories.', 'GOOD FIT');
      }
    }
    if (categorical.length) {
      add('bar_h', 'Show category counts or values with readable labels.', 'GOOD FIT');
      add('pie', 'Use only for a small number of mutually exclusive parts of one whole.', 'CAUTION');
      add('donut', 'A compact composition alternative for a small number of categories.', 'CAUTION');
      add('treemap', 'Compare category-level positive values or counts.', 'GOOD FIT');
    }
    if (categorical.length >= 2 && numeric.length) {
      add('sunburst', 'Two categorical levels and non-negative values can show nested composition.', 'SPECIALIZED');
      add('sankey', 'Two categorical fields and positive flow values can represent transitions.', 'SPECIALIZED');
    }
    return recs.slice(0, 10);
  }

  function renderRecommendations() {
    const recs = recommendFigures();
    $('recommendCount').textContent = `${recs.length} SUGGESTIONS`;
    $('recommendGrid').innerHTML = recs.map((r, i) => `<button type="button" class="recommend-card ${i === 0 ? 'selected' : ''}" data-figure="${r.id}"><span class="rec-top"><span class="rec-icon">${r.icon}</span><span class="rec-match">${r.match}</span></span><strong>${r.name}</strong><span class="rec-desc">${r.desc}</span><span class="rec-reason">${r.reason}</span><span class="rec-action">Use this figure →</span></button>`).join('');
    $('recommendGrid').querySelectorAll('.recommend-card').forEach(card => card.addEventListener('click', () => selectFigure(card.dataset.figure, card)));
  }

  function populateSelect(select, options, selected, allowBlank) {
    const first = allowBlank ? '<option value="">— None —</option>' : '';
    select.innerHTML = first + options.map(o => `<option value="${escapeAttr(o)}">${escapeHtml(o)}</option>`).join('');
    if (selected && options.includes(selected)) select.value = selected;
    else if (!allowBlank && options.length) select.value = options[0];
  }

  function setupEditor() {
    const numeric = getTypeColumns('numeric'), date = getTypeColumns('date'), cat = getTypeColumns('categorical'), text = getTypeColumns('text');
    const xOptions = state.headers.slice();
    const detectedLon = state.headers.find(h => /(?:^|_)(lon|lng|longitude)$/i.test(h));
    const detectedLat = state.headers.find(h => /(?:^|_)(lat|latitude)$/i.test(h));
    const defaultX = numeric.length >= 2 ? numeric[0] : (date[0] || cat[0] || numeric[0] || text[0] || state.headers[0]);
    populateSelect($('xField'), xOptions, detectedLon || defaultX, false);
    populateSelect($('yField'), numeric, numeric.length >= 2 ? numeric[1] : numeric[0], true);
    populateSelect($('groupField'), cat.concat(text), cat[1] || '', true);
    populateSelect($('zField'), numeric, numeric[2] || '', true);
    $('figureType').innerHTML = FIGURES.map(f => `<option value="${f.id}">${f.name}</option>`).join('');
    $('figureType').value = state.textFrequency ? 'word_frequency' : recommendFigures()[0]?.id || (numeric.length ? 'histogram' : 'bar_h');
    $('chartTitle').value = state.textFrequency ? 'Most frequent terms' : (recommendFigures()[0]?.name || 'Research figure');
    $('xTitle').value = '';
    $('yTitle').value = '';
    renderPalettes();
    state.selectedFigure = $('figureType').value;
    selectFigure(state.selectedFigure, null, false);
  }

  function renderPalettes() {
    const names = Object.keys(state.colors);
    $('palettePicker').innerHTML = names.map(name => `<button type="button" class="palette-dot ${state.palette === name ? 'selected' : ''}" data-palette="${name}" title="${name}" style="background:linear-gradient(135deg,${state.colors[name][0]} 0 50%,${state.colors[name][2]} 50% 100%)"></button>`).join('');
    $('palettePicker').querySelectorAll('button').forEach(btn => btn.addEventListener('click', () => { state.palette = btn.dataset.palette; renderPalettes(); renderFigure(); }));
  }

  function selectFigure(id, card, shouldScroll = true) {
    state.selectedFigure = id;
    $('figureType').value = id;
    const numeric = getTypeColumns('numeric');
    const categorical = getTypeColumns('categorical');
    const dates = getTypeColumns('date');
    const lon = state.headers.find(h => /(?:^|_)(lon|lng|longitude)$/i.test(h));
    const lat = state.headers.find(h => /(?:^|_)(lat|latitude)$/i.test(h));
    const set = (elementId, value) => { if (value !== undefined && value !== null && Array.from($(elementId).options).some(o => o.value === value)) $(elementId).value = value; };

    if (['scatter','hist2d','contour','bubble','scatter3d'].includes(id)) {
      set('xField', numeric[0]); set('yField', numeric[1]);
      if (id === 'bubble' || id === 'scatter3d') set('zField', numeric[2]);
    } else if (['histogram','ecdf'].includes(id)) {
      set('yField', numeric[0]); set('groupField', '');
    } else if (['box','violin','strip','errorbar'].includes(id)) {
      set('xField', categorical[0] || numeric[0]); set('yField', numeric[0]); set('groupField', '');
    } else if (['bar','bar_h','grouped_bar','stacked_bar','area','stacked_area'].includes(id)) {
      set('xField', categorical[0] || dates[0] || numeric[0]); set('yField', numeric[0]);
      if (id === 'grouped_bar' || id === 'stacked_bar' || id === 'stacked_area') set('groupField', categorical[1] || '');
      else set('groupField', '');
    } else if (['pie','donut','treemap'].includes(id)) {
      set('xField', categorical[0] || state.headers[0]); set('yField', numeric[0] || ''); set('groupField', '');
    } else if (['sunburst','sankey'].includes(id)) {
      set('xField', categorical[0] || state.headers[0]); set('groupField', categorical[1] || ''); set('yField', numeric[0] || '');
    } else if (id === 'line') {
      const xName = dates[0] || (numeric.length >= 2 ? numeric[0] : categorical[0]);
      set('xField', xName); set('yField', numeric.find(n => n !== xName) || numeric[0]);
    } else if (id === 'geo_scatter') {
      if (lon) set('xField', lon); if (lat) set('yField', lat);
    } else if (id === 'word_frequency') {
      set('xField', state.headers.includes('Word') ? 'Word' : state.headers[0]);
      set('yField', state.headers.includes('Frequency') ? 'Frequency' : numeric[0]);
    } else if (['waterfall','funnel'].includes(id)) {
      set('xField', categorical[0] || dates[0] || state.headers[0]); set('yField', numeric[0] || ''); set('groupField', '');
    } else if (id === 'candlestick') {
      set('xField', dates[0] || state.headers[0]); set('groupField', '');
    }

    const recommendedCard = card || Array.from($('recommendGrid').querySelectorAll('.recommend-card')).find(c => c.dataset.figure === id);
    $('recommendGrid').querySelectorAll('.recommend-card').forEach(c => c.classList.toggle('selected', c === recommendedCard));
    if (shouldScroll) $('editorSection').scrollIntoView({ behavior: 'smooth', block: 'start' });
    renderFigure();
  }

  function getColumnValues(name) {
    const idx = state.headers.indexOf(name);
    if (idx < 0) return [];
    return state.rows.map(r => r[idx]);
  }
  function finitePairs(x, y) {
    const pairs = [];
    for (let i = 0; i < Math.min(x.length, y.length); i++) {
      const yy = parseNumber(y[i]);
      if (x[i] !== null && x[i] !== '' && yy !== null) pairs.push({ x: x[i], y: yy, i });
    }
    return pairs;
  }
  function uniqueValues(values) { return Array.from(new Set(values.filter(v => v !== null && v !== undefined && v !== '').map(v => String(v)))); }
  function groupedRows(x, y, group) {
    const groups = new Map();
    for (let i = 0; i < state.rows.length; i++) {
      const xv = x[i], yv = parseNumber(y[i]), gv = group ? String(group[i] ?? 'Unspecified') : 'All observations';
      if (xv === null || xv === '' || yv === null) continue;
      if (!groups.has(gv)) groups.set(gv, []);
      groups.get(gv).push({ x: xv, y: yv, i });
    }
    return groups;
  }
  function aggregateByCategory(x, y, group, mode) {
    const map = new Map();
    for (let i = 0; i < state.rows.length; i++) {
      const xv = String(x[i] ?? 'Missing'), yv = parseNumber(y[i]);
      const gv = group ? String(group[i] ?? 'Unspecified') : 'Value';
      if (yv === null) continue;
      const key = `${xv}|||${gv}`;
      if (!map.has(key)) map.set(key, { x: xv, g: gv, values: [] });
      map.get(key).values.push(yv);
    }
    const result = Array.from(map.values()).map(o => ({ x:o.x, g:o.g, y: mode === 'sum' ? o.values.reduce((a,b)=>a+b,0) : o.values.reduce((a,b)=>a+b,0)/o.values.length, sd: standardDeviation(o.values), n:o.values.length }));
    return result;
  }
  function standardDeviation(values) {
    if (values.length < 2) return 0;
    const mean = values.reduce((a,b)=>a+b,0)/values.length;
    return Math.sqrt(values.reduce((a,b)=>a+Math.pow(b-mean,2),0)/(values.length-1));
  }
  function correlation(a, b) {
    const p = finitePairs(a, b); if (p.length < 3) return null;
    const mx = p.reduce((s,o)=>s+parseNumber(o.x),0)/p.length, my = p.reduce((s,o)=>s+o.y,0)/p.length;
    let num=0,dx=0,dy=0;
    p.forEach(o=>{const xx=parseNumber(o.x)-mx,yy=o.y-my;num+=xx*yy;dx+=xx*xx;dy+=yy*yy;});
    return dx && dy ? num/Math.sqrt(dx*dy) : null;
  }
  function currentSettings() {
    return {
      type: $('figureType').value,
      x: $('xField').value,
      y: $('yField').value,
      group: $('groupField').value && $('groupField').value !== $('xField').value ? $('groupField').value : '',
      z: $('zField').value,
      title: $('chartTitle').value,
      xTitle: $('xTitle').value,
      yTitle: $('yTitle').value,
      font: $('fontFamily').value,
      fontSize: clamp(Number($('fontSize').value) || 14, 8, 30),
      width: clamp(Number($('plotWidth').value) || 1100, 400, 2200),
      height: clamp(Number($('plotHeight').value) || 700, 300, 1600),
      showLegend: $('showLegend').checked,
      showGrid: $('showGrid').checked,
      showPoints: $('showPoints').checked,
      palette: state.palette
    };
  }
  function clamp(v, min, max) { return Math.max(min, Math.min(max, v)); }

  function buildTraces(s) {
    const x = getColumnValues(s.x), y = getColumnValues(s.y), group = s.group ? getColumnValues(s.group) : null, z = s.z ? getColumnValues(s.z) : [];
    const colors = state.colors[state.palette];
    const numericNames = getTypeColumns('numeric');
    const traces = [];
    const type = s.type;

    if (type === 'word_frequency') {
      const wordCol = state.headers.indexOf('Word') >= 0 ? 'Word' : s.x;
      const freqCol = state.headers.indexOf('Frequency') >= 0 ? 'Frequency' : s.y;
      const words = getColumnValues(wordCol), freqs = getColumnValues(freqCol);
      if (!words.length || !freqs.length) throw new Error('Word frequency needs a Word column and a numeric Frequency column. Load plain text or map both fields.');
      const pairs = words.map((w,i)=>({w:String(w),f:parseNumber(freqs[i])})).filter(o=>o.f!==null).sort((a,b)=>b.f-a.f).slice(0,40);
      traces.push({type:'bar',x:pairs.map(o=>o.f),y:pairs.map(o=>o.w),orientation:'h',marker:{color:colors[0]},hovertemplate:'%{y}: %{x}<extra></extra>'});
      return { traces, kind:'cartesian', xLabel:'Frequency', yLabel:'Term' };
    }

    if (type === 'heatmap_corr') {
      const cols = numericNames.slice(0, 18);
      if (cols.length < 2) throw new Error('Correlation heatmap requires at least two numeric columns.');
      const zmat = cols.map(a => cols.map(b => correlation(getColumnValues(a),getColumnValues(b))));
      traces.push({type:'heatmap',x:cols,y:cols,z:zmat,zmin:-1,zmax:1,colorscale:[[0,'#315a7d'],[0.5,'#f4f5f7'],[1,'#c55e65']],colorbar:{title:'r'},hovertemplate:'%{y} × %{x}<br>r = %{z:.3f}<extra></extra>'});
      return { traces, kind:'cartesian', xLabel:'Variable', yLabel:'Variable' };
    }
    if (type === 'pairplot') {
      const cols = numericNames.slice(0, 6);
      if (cols.length < 2) throw new Error('Scatter matrix requires at least two numeric columns.');
      const completeRows = state.rows.filter(row => cols.every(label => parseNumber(row[state.headers.indexOf(label)]) !== null));
      if (completeRows.length < 3) throw new Error('Scatter matrix needs at least three rows with complete numeric values across the selected variables.');
      traces.push({type:'splom',dimensions:cols.map(label=>({label,values:completeRows.map(row=>parseNumber(row[state.headers.indexOf(label)]))})),marker:{color:colors[0],size:5,opacity:.6,line:{width:.3,color:'#fff'}},diagonal:{visible:true}});
      return { traces, kind:'cartesian', xLabel:'', yLabel:'' };
    }
    if (type === 'parallel') {
      const cols = numericNames.slice(0, 12);
      if (cols.length < 2) throw new Error('Parallel coordinates require at least two numeric columns.');
      const completeRows = state.rows.filter(row => cols.every(label => parseNumber(row[state.headers.indexOf(label)]) !== null));
      if (completeRows.length < 2) throw new Error('Parallel coordinates needs at least two rows with complete numeric values across the selected variables.');
      traces.push({type:'parcoords',dimensions:cols.map(label=>({label,values:completeRows.map(row=>parseNumber(row[state.headers.indexOf(label)]))})),line:{color:colors[0]}});
      return { traces, kind:'cartesian', xLabel:'Dimensions', yLabel:'' };
    }
    if (type === 'scatter3d') {
      const zName = s.z || numericNames.find(n => n !== s.x && n !== s.y) || '';
      const zValues = zName ? getColumnValues(zName) : [];
      if (![s.x,s.y,zName].every(n => state.profile.some(p => p.name === n && p.type === 'numeric'))) throw new Error('3D scatter needs three numeric variables. Choose X, Y and Z from numeric columns.');
      const triples = state.rows.map((r,i)=>({x:parseNumber(r[state.headers.indexOf(s.x)]),y:parseNumber(r[state.headers.indexOf(s.y)]),z:parseNumber(zValues[i])})).filter(o=>o.x!==null&&o.y!==null&&o.z!==null);
      if (triples.length < 3) throw new Error('At least three complete X–Y–Z observations are needed.');
      traces.push({type:'scatter3d',mode:'markers',x:triples.map(o=>o.x),y:triples.map(o=>o.y),z:triples.map(o=>o.z),marker:{size:5,color:colors[0],opacity:.8},hovertemplate:'X %{x}<br>Y %{y}<br>Z %{z}<extra></extra>'});
      return { traces, kind:'scene', xLabel:s.x, yLabel:s.y };
    }
    if (type === 'geo_scatter') {
      const lonName = state.headers.find(h=>/(?:^|_)(lon|lng|longitude)$/i.test(h)) || s.x;
      const latName = state.headers.find(h=>/(?:^|_)(lat|latitude)$/i.test(h)) || s.y;
      const locations = state.rows.map(r=>({lon:parseNumber(r[state.headers.indexOf(lonName)]),lat:parseNumber(r[state.headers.indexOf(latName)])})).filter(o=>o.lon!==null&&o.lat!==null&&o.lon>=-180&&o.lon<=180&&o.lat>=-90&&o.lat<=90);
      if (!locations.length) throw new Error('No valid longitude/latitude coordinates found. Longitude must be −180 to 180 and latitude −90 to 90.');
      traces.push({type:'scattergeo',mode:'markers',lon:locations.map(o=>o.lon),lat:locations.map(o=>o.lat),text:locations.map(o=>`${lonName}: ${o.lon}<br>${latName}: ${o.lat}`),marker:{size:7,color:colors[0],opacity:.8},name:'Observations'});
      return { traces, kind:'geo', xLabel:'Longitude', yLabel:'Latitude' };
    }
    if (type === 'histogram') {
      const values = (y.length ? y : x).map(parseNumber).filter(v=>v!==null);
      if (!values.length) throw new Error('The selected column contains no usable numeric values.');
      traces.push({type:'histogram',x:values,marker:{color:colors[0]},opacity:.85,nbinsx:Math.min(35,Math.max(8,Math.round(Math.sqrt(values.length))))});
      return { traces, kind:'cartesian', xLabel:s.y || s.x, yLabel:'Frequency' };
    }
    if (type === 'box' || type === 'violin' || type === 'strip') {
      const valueName = s.y || s.x;
      const valueIndex = state.headers.indexOf(valueName);
      const categoryName = s.group || (getTypeColumns('categorical').includes(s.x) ? s.x : '');
      const categoryIndex = categoryName ? state.headers.indexOf(categoryName) : -1;
      if (valueIndex < 0) throw new Error('Choose a numeric variable for the distribution figure.');
      if (categoryIndex >= 0) {
        const groupValues = uniqueValues(getColumnValues(categoryName)).slice(0, 18);
        groupValues.forEach((g, i) => {
          const vals = state.rows.filter(r => String(r[categoryIndex] ?? 'Missing') === g).map(r => parseNumber(r[valueIndex])).filter(v => v !== null);
          if (!vals.length) return;
          if (type === 'strip') traces.push({type:'scatter',mode:'markers',x:Array(vals.length).fill(g),y:vals,name:g,marker:{color:colors[i%colors.length],size:7,opacity:.72},jitter:.28,showlegend:false});
          else traces.push({type, y:vals, name:g, boxpoints:'outliers', meanline:{visible:true}, marker:{color:colors[i%colors.length],size:5}, line:{color:colors[i%colors.length],width:1.5}});
        });
        return { traces, kind:'cartesian', xLabel:categoryName, yLabel:valueName };
      }
      const vals = getColumnValues(valueName).map(parseNumber).filter(v => v !== null);
      if (!vals.length) throw new Error('The selected column contains no usable numeric values.');
      if (type === 'strip') traces.push({type:'scatter',mode:'markers',x:Array(vals.length).fill(valueName),y:vals,name:valueName,marker:{color:colors[0],size:7,opacity:.72}});
      else traces.push({type, y:vals, name:valueName, boxpoints:'outliers', meanline:{visible:true}, marker:{color:colors[0],size:5}, line:{color:colors[0],width:1.5}});
      return { traces, kind:'cartesian', xLabel:type === 'strip' ? 'Observations' : '', yLabel:valueName };
    }

    if (type === 'pie' || type === 'donut') {
      const ag = aggregateByCategory(x, y.length ? y : x.map(()=>1), null, 'sum');
      const counts = y.length ? ag : uniqueValues(x).map(k=>({x:k,y:x.filter(v=>String(v)===k).length}));
      if (counts.some(o => !Number.isFinite(o.y) || o.y < 0)) throw new Error('Pie and donut charts require non-negative values.');
      if (!counts.length) throw new Error('No category values are available for this figure.');
      if (counts.reduce((sum,o)=>sum+o.y,0) <= 0) throw new Error('Pie and donut charts need a positive total.');
      traces.push({type:'pie',labels:counts.map(o=>o.x),values:counts.map(o=>o.y),hole:type==='donut'?.48:0,sort:false,textinfo:'label+percent',marker:{colors},hovertemplate:'%{label}: %{value}<br>%{percent}<extra></extra>'});
      return { traces, kind:'pie', xLabel:'', yLabel:'' };
    }
    if (type === 'sankey') {
      if (!group || !y.length) throw new Error('For a Sankey diagram, assign X = source category, Group = target category, and Y = numeric flow value.');
      const sources = x.map(v => String(v ?? 'Missing')), targets = group.map(v => String(v ?? 'Missing')), values = y.map(parseNumber);
      const nodes = Array.from(new Set(sources.concat(targets)));
      const links = [];
      if (values.some(v => v !== null && v < 0)) throw new Error('Sankey flow values must be non-negative. Negative values are not converted to absolute values.');
      for (let i=0;i<Math.min(sources.length,targets.length);i++) if(values[i]!==null && values[i] > 0) links.push({source:nodes.indexOf(sources[i]),target:nodes.indexOf(targets[i]),value:values[i]});
      if (!links.length) throw new Error('No positive flow values were found.');
      traces.push({type:'sankey',node:{label:nodes,pad:14,thickness:16,line:{color:'#d8dfe8',width:.5}},link:{source:links.map(o=>o.source),target:links.map(o=>o.target),value:links.map(o=>o.value),color:'rgba(82,109,245,.28)'}});
      return { traces, kind:'sankey', xLabel:'', yLabel:'' };
    }
    if (type === 'sunburst') {
      if (!group) throw new Error('Assign a Group / Color categorical column for the second hierarchy level.');
      const vals = y.length ? y : x.map(()=>1);
      const xIndex = state.headers.indexOf(s.x), groupIndex = state.headers.indexOf(s.group);
      const parents = new Map();
      const children = new Map();
      for (let i = 0; i < state.rows.length; i++) {
        const xv = String(state.rows[i][xIndex] ?? 'Missing');
        const gv = String(state.rows[i][groupIndex] ?? 'Missing');
        const value = parseNumber(vals[i]);
        if (value === null) continue;
        if (value < 0) throw new Error('Sunburst requires non-negative values.');
        parents.set(xv, (parents.get(xv) || 0) + value);
        const key = `${xv}|||${gv}`;
        children.set(key, (children.get(key) || 0) + value);
      }
      const total = Array.from(parents.values()).reduce((a,b)=>a+b,0);
      if (total <= 0) throw new Error('Sunburst needs a positive total value.');
      const labels = ['All'], ids = ['root'], parentIds = [''], values = [total];
      for (const [cat, value] of parents.entries()) {
        ids.push(`cat:${cat}`); labels.push(cat); parentIds.push('root'); values.push(value);
      }
      for (const [key, value] of children.entries()) {
        const [cat, child] = key.split('|||');
        ids.push(`child:${key}`); labels.push(child); parentIds.push(`cat:${cat}`); values.push(value);
      }
      traces.push({type:'sunburst',ids,labels,parents:parentIds,values,branchvalues:'total',maxdepth:3});
      return { traces, kind:'pie', xLabel:'', yLabel:'' };
    }
    if (type === 'treemap') {
      const ag = aggregateByCategory(x,y.length?y:x.map(()=>1),null,'sum');
      if (ag.some(o => o.y < 0)) throw new Error('Treemap areas require non-negative values.');
      if (ag.reduce((sum,o)=>sum+o.y,0) <= 0) throw new Error('Treemap needs a positive total value.');
      traces.push({type:'treemap',labels:ag.map(o=>o.x),parents:ag.map(()=>''),values:ag.map(o=>o.y),textinfo:'label+percent entry',marker:{colors}});
      return { traces, kind:'pie', xLabel:'', yLabel:'' };
    }
    if (type === 'candlestick') {
      const findCol=(regex)=>state.headers.find(h=>regex.test(h));
      const openCol=findCol(/^open$/i), highCol=findCol(/^high$/i), lowCol=findCol(/^low$/i), closeCol=findCol(/^close$/i);
      if(!openCol||!highCol||!lowCol||!closeCol) throw new Error('Candlestick requires columns named Open, High, Low and Close (plus a date or sequence column).');
      traces.push({type:'candlestick',x:x,open:getColumnValues(openCol).map(parseNumber),high:getColumnValues(highCol).map(parseNumber),low:getColumnValues(lowCol).map(parseNumber),close:getColumnValues(closeCol).map(parseNumber)});
      return {traces,kind:'cartesian',xLabel:s.x,yLabel:'Value'};
    }

    const hasY = y.length > 0;
    if (!hasY && !['bar','bar_h','pie','donut','treemap','sunburst'].includes(type)) throw new Error('Choose a numeric Y / Value column for this figure.');
    const groups = groupedRows(x, y.length?y:x.map(()=>1), group);
    if (type === 'errorbar') {
      if (!hasY) throw new Error('Mean with error bars requires a numeric Y / Value column.');
      const agg = aggregateByCategory(x, y, group, 'mean');
      const groupNames = uniqueValues(group || []);
      if (group && groupNames.length) groupNames.slice(0,12).forEach((g,i)=>{
        const arr=agg.filter(o=>o.g===g);
        traces.push({type:'bar',name:g,x:arr.map(o=>o.x),y:arr.map(o=>o.y),marker:{color:colors[i%colors.length]},error_y:{type:'data',array:arr.map(o=>o.sd),visible:true}});
      });
      else traces.push({type:'bar',name:s.y,x:agg.map(o=>o.x),y:agg.map(o=>o.y),marker:{color:colors[0]},error_y:{type:'data',array:agg.map(o=>o.sd),visible:true}});
      return {traces,kind:'cartesian',xLabel:s.x,yLabel:`Mean ${s.y} ± SD`};
    }
    if (['grouped_bar','stacked_bar','stacked_area'].includes(type) && !group) {
      throw new Error(`${type === 'grouped_bar' ? 'Grouped bar' : type === 'stacked_bar' ? 'Stacked bar' : 'Stacked area'} requires a Group / Color variable. Choose a categorical group column.`);
    }
    if (['bar','bar_h','grouped_bar','stacked_bar','area','stacked_area','waterfall','funnel'].includes(type)) {
      const agg = aggregateByCategory(x, y.length?y:x.map(()=>1), group, ['stacked_bar','stacked_area'].includes(type) ? 'sum' : 'mean');
      const categories = uniqueValues(x);
      const groupNames = uniqueValues(group || []);
      if (['grouped_bar','stacked_bar','stacked_area'].includes(type) && groupNames.length < 2) {
        throw new Error('This grouped figure needs at least two distinct groups in the selected Group / Color variable.');
      }
      if (type === 'waterfall') {
        const arr = agg.filter(o=>!group || o.g==='Value');
        traces.push({type:'waterfall',x:arr.map(o=>o.x),y:arr.map(o=>o.y),measure:arr.map(()=> 'relative'),increasing:{marker:{color:colors[2]}},decreasing:{marker:{color:colors[1]}},totals:{marker:{color:colors[0]}}});
      } else if (type === 'funnel') {
        if (agg.some(o => o.y < 0)) throw new Error('Funnel values must be non-negative.');
        traces.push({type:'funnel',y:agg.map(o=>o.x),x:agg.map(o=>o.y),textinfo:'value+percent initial',marker:{color:colors[0]}});
      } else if (group && ['bar','grouped_bar','stacked_bar','stacked_area'].includes(type)) {
        groupNames.slice(0,12).forEach((g,i)=>{
          const arr=agg.filter(o=>o.g===g);
          const map=new Map(arr.map(o=>[o.x,o.y]));
          if(type==='stacked_area') traces.push({type:'scatter',mode:'lines',stackgroup:'one',name:g,x:categories,y:categories.map(c=>map.has(c)?map.get(c):0),line:{color:colors[i%colors.length]}});
          else traces.push({type:'bar',name:g,x:categories,y:categories.map(c=>map.has(c)?map.get(c):0),marker:{color:colors[i%colors.length]}});
        });
      } else {
        const arr=agg.filter(o=>!group || o.g==='Value');
        const vals = arr.length ? arr : agg;
        const isLine=['line','area'].includes(type);
        if (type === 'bar_h') {
          traces.push({type:'bar',orientation:'h',name:s.y||'Count',x:vals.map(o=>o.y),y:vals.map(o=>o.x),marker:{color:colors[0]},error_x:type==='errorbar'?{type:'data',array:vals.map(o=>o.sd),visible:true}:undefined});
        } else {
          traces.push({type:isLine?'scatter':'bar',mode:isLine?'lines':'',fill:type==='area'?'tozeroy':undefined,name:s.y||'Value',x:vals.map(o=>o.x),y:vals.map(o=>o.y),marker:{color:colors[0]},line:{color:colors[0],width:2},error_y:type==='errorbar'?{type:'data',array:vals.map(o=>o.sd),visible:true}:undefined});
        }
      }
      return { traces, kind:'cartesian', xLabel:['bar_h','word_frequency','funnel'].includes(type)?(s.y||'Count'):s.x, yLabel:['bar_h','word_frequency','funnel'].includes(type)?s.x:(s.y || 'Count') };
    }
    if (type === 'radar') {
      const cols = numericNames.slice(0, 8);
      if (cols.length < 3) throw new Error('Radar plots need at least three numeric variables.');
      const means=cols.map(c=>{const vals=getColumnValues(c).map(parseNumber).filter(v=>v!==null);return vals.length?vals.reduce((a,b)=>a+b,0)/vals.length:0;});
      const min=Math.min(...means), max=Math.max(...means);
      if (max === min) throw new Error('All numeric column means are identical; a radar profile would be uninformative.');
      const normalized=means.map(v=>(v-min)/(max-min));
      traces.push({type:'scatterpolar',r:normalized.concat(normalized[0]),theta:cols.concat(cols[0]),fill:'toself',name:'Normalized mean profile',line:{color:colors[0]},fillcolor:'rgba(49,90,125,.18)'});
      return { traces, kind:'polar', xLabel:'', yLabel:'' };
    }
    if (type === 'ecdf') {
      const vals=(y.length?y:x).map(parseNumber).filter(v=>v!==null).sort((a,b)=>a-b);
      if (vals.length < 2) throw new Error('ECDF needs at least two numeric observations.');
      traces.push({type:'scatter',mode:'lines',x:vals,y:vals.map((v,i)=>(i+1)/vals.length),line:{shape:'hv',color:colors[0],width:2},name:'ECDF'});
      return {traces,kind:'cartesian',xLabel:s.y||s.x,yLabel:'Cumulative proportion'};
    }
    if (type === 'hist2d' || type === 'contour') {
      if (!state.profile.find(p=>p.name===s.x && p.type==='numeric') || !state.profile.find(p=>p.name===s.y && p.type==='numeric')) throw new Error('This figure requires numeric columns for both X and Y. Select two numeric variables.');
      const pairs=finitePairs(x,y);
      if (pairs.length < 3) throw new Error('At least three complete X–Y observations are needed.');
      traces.push({type:type==='hist2d'?'histogram2d':'histogram2dcontour',x:pairs.map(o=>parseNumber(o.x)),y:pairs.map(o=>o.y),colorscale:[[0,'#f4f6fb'],[.5,colors[2]],[1,colors[0]]],colorbar:{title:type==='hist2d'?'Count':'Density'}});
      return {traces,kind:'cartesian',xLabel:s.x,yLabel:s.y};
    }
    if (type === 'bubble') {
      if (!state.profile.find(p=>p.name===s.x && p.type==='numeric') || !state.profile.find(p=>p.name===s.y && p.type==='numeric')) throw new Error('Bubble plots require numeric X and Y variables.');
      if (s.z && !state.profile.find(p=>p.name===s.z && p.type==='numeric')) throw new Error('The bubble-size variable must be numeric. Choose a numeric Z / Size column or clear it.');
      const pairs=finitePairs(x,y);
      const zVals=z.length?pairs.map(o=>parseNumber(z[o.i])):pairs.map(()=>8);
      if (pairs.length < 3) throw new Error('Bubble plots need at least three complete X–Y observations.');
      traces.push({type:'scatter',mode:'markers',x:pairs.map(o=>parseNumber(o.x)),y:pairs.map(o=>o.y),marker:{size:zVals.map(v=>v===null?8:clamp(Math.sqrt(Math.abs(v))*5,6,42)),color:colors[0],opacity:.68,line:{width:1,color:'#fff'}},text:pairs.map(o=>`Row ${o.i+1}`),name:'Observations'});
      return {traces,kind:'cartesian',xLabel:s.x,yLabel:s.y};
    }
    if (type === 'scatter' || type === 'line') {
      if (!hasY) throw new Error('Scatter and line figures need a numeric Y / Value variable.');
      const completePairCount = finitePairs(x,y).length;
      if (completePairCount < 2) throw new Error('At least two complete X–Y observations are needed.');
      if (group) {
        Array.from(groups.entries()).slice(0,16).forEach(([g,arr],i)=>{
          const sorted=type==='line'?arr.slice().sort((a,b)=>{const an=parseNumber(a.x),bn=parseNumber(b.x);if(an!==null&&bn!==null)return an-bn;const av=Date.parse(a.x),bv=Date.parse(b.x);return Number.isFinite(av)&&Number.isFinite(bv)?av-bv:String(a.x).localeCompare(String(b.x),undefined,{numeric:true});}):arr;
          traces.push({type:'scatter',mode:type==='line'?(s.showPoints?'lines+markers':'lines'):(s.showPoints?'markers':'markers'),name:g,x:sorted.map(o=>o.x),y:sorted.map(o=>o.y),marker:{color:colors[i%colors.length],size:7,opacity:.78},line:{color:colors[i%colors.length],width:2}});
        });
      } else {
        const pairs=finitePairs(x,y);
        const sorted=type==='line'?pairs.slice().sort((a,b)=>{const an=parseNumber(a.x),bn=parseNumber(b.x);if(an!==null&&bn!==null)return an-bn;const av=Date.parse(a.x),bv=Date.parse(b.x);return Number.isFinite(av)&&Number.isFinite(bv)?av-bv:String(a.x).localeCompare(String(b.x),undefined,{numeric:true});}):pairs;
        traces.push({type:'scatter',mode:type==='line'?(s.showPoints?'lines+markers':'lines'):'markers',x:sorted.map(o=>o.x),y:sorted.map(o=>o.y),name:'Observations',marker:{color:colors[0],size:7,opacity:.78},line:{color:colors[0],width:2}});
      }
      return {traces,kind:'cartesian',xLabel:s.x,yLabel:s.y};
    }
    throw new Error('This figure type is in the atlas but is not yet available in the current renderer.');
  }

  function buildLayout(s, meta) {
    const font={family:s.font,size:s.fontSize,color:'#263449'};
    const layout={
      title:{text:escapeHtml(s.title||'Research figure'),x:.02,xanchor:'left',font:{family:s.font,size:s.fontSize+3,color:'#1c2a3f'}},
      height:s.height,autosize:true,paper_bgcolor:'#ffffff',plot_bgcolor:'#ffffff',font,
      margin:{l:72,r:38,t:76,b:72},showlegend:s.showLegend,legend:{orientation:'h',y:-.22,x:0,font:{size:s.fontSize-2}},
      hoverlabel:{font:{family:s.font,size:s.fontSize-1}},
      xaxis:{title:{text:escapeHtml(s.xTitle||meta.xLabel||'')},showgrid:s.showGrid,gridcolor:'#e9edf3',zerolinecolor:'#cbd4df',linecolor:'#cbd4df',ticks:'outside',automargin:true},
      yaxis:{title:{text:escapeHtml(s.yTitle||meta.yLabel||'')},showgrid:s.showGrid,gridcolor:'#e9edf3',zerolinecolor:'#cbd4df',linecolor:'#cbd4df',ticks:'outside',automargin:true}
    };
    if(meta.kind==='pie') { delete layout.xaxis; delete layout.yaxis; layout.margin={l:25,r:25,t:65,b:35}; layout.legend={orientation:'h',y:-.1}; }
    if(meta.kind==='polar') { delete layout.xaxis;delete layout.yaxis;layout.polar={radialaxis:{visible:true,range:[0,1],showline:false,gridcolor:'#e9edf3'},angularaxis:{gridcolor:'#e9edf3'}}; }
    if(meta.kind==='geo') { delete layout.xaxis;delete layout.yaxis;layout.geo={scope:'world',fitbounds:'locations',showland:true,landcolor:'#eef1f5',showocean:true,oceancolor:'#f8fafc',showcoastlines:true,coastlinecolor:'#ccd5df',projection:{type:'natural earth'}};layout.margin={l:15,r:15,t:65,b:20}; }
    if(meta.kind==='scene') { delete layout.xaxis;delete layout.yaxis;layout.scene={xaxis:{title:s.xTitle||meta.xLabel,showbackground:false,gridcolor:'#e9edf3'},yaxis:{title:s.yTitle||meta.yLabel,showbackground:false,gridcolor:'#e9edf3'},zaxis:{title:s.z||'Z',showbackground:false,gridcolor:'#e9edf3'}}; }
    if(meta.kind==='sankey') { delete layout.xaxis;delete layout.yaxis;layout.margin={l:20,r:20,t:65,b:20}; }
    if(['heatmap_corr','pairplot','parallel'].includes(s.type)) { layout.margin={l:95,r:35,t:70,b:85}; }
    if(s.type==='bar_h'||s.type==='word_frequency'||s.type==='funnel') { layout.yaxis={...layout.yaxis,automargin:true}; }
    if(['stacked_bar','stacked_area'].includes(s.type)) layout.barmode='stack';
    if(s.type==='grouped_bar' || (s.type==='bar' && s.group)) layout.barmode='group';
    if(s.type==='bar_h') layout.barmode='group';
    return layout;
  }

  function figureGuidance(type) {
    const notes = {
      scatter: 'Interpret association, not causation. Check linearity, influential points, and whether observations are independent.',
      line: 'Confirm the X variable is ordered in time or sequence. Check gaps, repeated dates, and temporal autocorrelation.',
      histogram: 'The bin count affects the apparent distribution. Inspect skewness and outliers; do not infer normality from appearance alone.',
      box: 'The box summarizes median and quartiles. Confirm group sample sizes and the rule used to identify outliers.',
      violin: 'Density shape depends on smoothing. Inspect group sample sizes and consider showing individual observations.',
      errorbar: 'Whiskers are sample standard deviations (SD), not standard errors or confidence intervals. Check group n.',
      heatmap_corr: 'Cells show pairwise Pearson r. Correlation is not causation and can be sensitive to outliers and nonlinearity.',
      pie: 'Use only for mutually exclusive categories that form one meaningful whole; keep the number of slices small.',
      donut: 'Use only for mutually exclusive categories that form one meaningful whole; keep the number of slices small.',
      stacked_bar: 'Stacked bars use summed values. Check whether summation is meaningful and whether negative values are present.',
      stacked_area: 'Stacked areas use summed values. Use only when cumulative composition is meaningful and categories are comparable.',
      radar: 'Values are min–max normalized column means. This exploratory view is sensitive to scaling and should not replace formal multivariate analysis.',
      geo_scatter: 'This plots point coordinates only. It is not a density surface, interpolated map, or spatial-statistical analysis.',
      sankey: 'Link widths represent supplied non-negative flow values. Check that source and target categories describe a valid flow system.',
      sunburst: 'Nested areas represent non-negative totals. Confirm that the hierarchy and category levels are substantively meaningful.',
      waterfall: 'Bars use mean values by category as relative contributions. Confirm the sequence and sign convention before interpretation.',
      funnel: 'Stages are shown in the order they appear in the input. Ensure the stages are ordered and values are non-increasing when that is expected.',
      bubble: 'Bubble area is not automatically calibrated for perception. Check the size variable and avoid interpreting overlapping markers as exact values.',
      candlestick: 'This is an OHLC-style display. Confirm the data represent ordered open, high, low, and close observations.'
    };
    return notes[type] || 'Check axis units, observation independence, aggregation, missingness, sample size, and the assumptions implied by this visual encoding.';
  }

  let renderToken = 0;
  async function renderFigure() {
    if (!state.rows.length) return;
    if (!window.Plotly) {
      $('plot').innerHTML = '<div class="empty-plot"><span>!</span><strong>Chart library is unavailable</strong><small>Check your internet connection and reload the page.</small></div>';
      $('figureStatus').textContent = 'Library not loaded';
      state.lastFigureReady = false;
      return;
    }
    const token = ++renderToken;
    try {
      const s = currentSettings();
      state.settings = s;
      state.selectedFigure = s.type;
      const built = buildTraces(s);
      if (!built.traces.length) throw new Error('No valid observations are available for this figure. Check the selected variables.');
      const layout = buildLayout(s, built);
      const config = {responsive:true, displaylogo:false, modeBarButtonsToRemove:['select2d','lasso2d','autoScale2d'], toImageButtonOptions:{format:'png',filename:safeFileName(s.title || 'figureforge-figure'),height:s.height,width:s.width,scale:3}};
      $('figureStatus').textContent = 'Drawing figure…';
      await Plotly.react('plot', built.traces, layout, config);
      if (token !== renderToken) return;
      state.lastFigureReady = true;
      $('figureStatus').textContent = `${FIGURES.find(f=>f.id===s.type)?.name || s.type} · ${state.rows.length.toLocaleString()} rows`;
      $('figureChecklist').textContent = figureGuidance(s.type);
    } catch (err) {
      if (token !== renderToken) return;
      const message = err && err.message ? err.message : 'Check the selected variables and try again.';
      $('plot').innerHTML = `<div class="empty-plot"><span>!</span><strong>Figure could not be created</strong><small>${escapeHtml(message)}</small></div>`;
      $('figureStatus').textContent = 'Needs review';
      state.lastFigureReady = false;
    }
  }

  function escapeHtml(value) {
    return String(value ?? '').replace(/[&<>"']/g, ch => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[ch]));
  }
  function escapeAttr(value) { return escapeHtml(value).replace(/`/g,'&#96;'); }

  async function exportImage(format) {
    if (!state.lastFigureReady || !window.Plotly) { toast('Create a figure before exporting.'); return; }
    const s = state.settings;
    try {
      await Plotly.downloadImage('plot', {format, filename:safeFileName(s.title || 'figureforge-figure'), width:s.width, height:s.height, scale:format === 'png' ? 3 : 1});
      toast(`${format.toUpperCase()} export started.`);
    } catch (error) {
      toast(`Export failed: ${error && error.message ? error.message : 'try SVG or reduce the figure size.'}`);
    }
  }
  function safeFileName(name) { return String(name).toLowerCase().replace(/[^a-z0-9]+/g,'-').replace(/^-|-$/g,'').slice(0,60)||'figureforge-figure'; }
  function downloadText(text, name, mime) {
    const blob=new Blob([text],{type:mime||'text/plain;charset=utf-8'});
    const url=URL.createObjectURL(blob);const a=document.createElement('a');a.href=url;a.download=name;document.body.appendChild(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),1000);
  }
  function downloadCleanedCsv() {
    if(!state.rows.length)return;
    const q=v=>{const s=safeText(v);return /[",\n\r]/.test(s)?`"${s.replace(/"/g,'""')}"`:s;};
    const csv=[state.headers.map(q).join(','),...state.rows.map(r=>r.map(q).join(','))].join('\r\n');
    downloadText(csv,`${safeFileName(state.fileName.replace(/\.[^.]+$/,''))}-cleaned.csv`,'text/csv;charset=utf-8');
  }
  function saveProject() {
    if(!state.rows.length){toast('Load a dataset before saving a project.');return;}
    const payload={app:'FigureForge',version:'0.4',savedAt:new Date().toISOString(),dataset:{headers:state.headers,rows:state.rows,fileName:state.fileName,textFrequency:state.textFrequency},settings:state.settings||currentSettings(),palette:state.palette};
    downloadText(JSON.stringify(payload,null,2),`${safeFileName(state.fileName)}-figureforge-project.json`,'application/json');
    toast('Project JSON downloaded. Keep it to reopen the dataset and settings.');
  }
  function restoreProject(parsed, fallbackName) {
    if (!parsed || parsed.app !== 'FigureForge' || !parsed.dataset || !Array.isArray(parsed.dataset.headers) || !Array.isArray(parsed.dataset.rows) || !parsed.dataset.headers.length) throw new Error('This JSON is not a valid FigureForge project file.');
    if (parsed.dataset.rows.some(row => !Array.isArray(row))) throw new Error('The saved project contains an invalid data row.');
    setDataset({ ...parsed.dataset, fileName: parsed.dataset.fileName || fallbackName });
    if (!parsed.settings) return;
    const s = parsed.settings;
    const validType = FIGURES.some(f => f.id === s.type) ? s.type : 'scatter';
    $('figureType').value = validType;
    ['x','y','group','z'].forEach(k => {
      const id = k === 'group' ? 'groupField' : k === 'z' ? 'zField' : `${k}Field`;
      const el = $(id);
      if (s[k] && Array.from(el.options).some(o => o.value === s[k])) el.value = s[k];
    });
    $('chartTitle').value = s.title || 'Research figure';
    $('xTitle').value = s.xTitle || '';
    $('yTitle').value = s.yTitle || '';
    $('fontFamily').value = s.font || 'Arial';
    $('fontSize').value = s.fontSize || 14;
    $('plotWidth').value = s.width || 1100;
    $('plotHeight').value = s.height || 700;
    $('showLegend').checked = s.showLegend !== false;
    $('showGrid').checked = s.showGrid !== false;
    $('showPoints').checked = s.showPoints !== false;
    if (parsed.palette && state.colors[parsed.palette]) { state.palette = parsed.palette; renderPalettes(); }
    selectFigure(validType, null, false);
    toast('FigureForge project restored.');
  }

  function loadSample() {
    const data=[
      ['Year','Segment','Erosion_m_yr','Accretion_m_yr','Elevation_m','Population_km2'],
      [1990,'North',-2.1,0.4,3.2,420],[1995,'North',-2.7,0.5,3.1,455],[2000,'North',-3.2,0.3,3.0,490],[2005,'North',-2.5,0.7,2.9,540],[2010,'North',-3.8,0.2,2.7,610],[2015,'North',-4.1,0.4,2.6,690],[2020,'North',-3.6,0.8,2.5,760],[2025,'North',-4.7,0.5,2.3,840],
      [1990,'Central',-1.2,1.1,4.4,310],[1995,'Central',-1.5,1.3,4.3,340],[2000,'Central',-2.0,1.2,4.1,380],[2005,'Central',-1.8,1.5,4.0,420],[2010,'Central',-2.4,1.4,3.8,470],[2015,'Central',-2.8,1.6,3.7,520],[2020,'Central',-3.0,1.7,3.5,580],[2025,'Central',-3.4,1.5,3.4,640],
      [1990,'South',-0.7,1.8,5.2,220],[1995,'South',-0.9,2.0,5.1,240],[2000,'South',-1.1,2.1,5.0,270],[2005,'South',-1.0,2.3,4.9,300],[2010,'South',-1.4,2.4,4.8,340],[2015,'South',-1.6,2.7,4.7,390],[2020,'South',-1.9,2.5,4.6,430],[2025,'South',-2.1,2.9,4.5,480]
    ];
    setDataset(matrixToDataset(data,'sample-coastal-environment.csv'));
  }

  function renderAtlas() {
    const q=($('atlasSearch').value||'').toLowerCase();
    const cat=$('atlasCategory').value;
    const filtered=FIGURES.filter(f=>(cat==='all'||f.category===cat) && `${f.name} ${f.desc} ${f.category}`.toLowerCase().includes(q));
    $('atlasGrid').innerHTML=filtered.map(f=>`<button type="button" class="atlas-card" data-figure="${f.id}"><span class="atlas-icon">${f.icon}</span><strong>${f.name}</strong><small>${f.desc}</small><span class="atlas-category">${f.category}</span></button>`).join('') || '<div class="panel" style="padding:20px;color:#8491a5">No figure types match this search.</div>';
    $('atlasGrid').querySelectorAll('.atlas-card').forEach(card=>card.addEventListener('click',()=>{
      if(!state.rows.length){toast('Load data first, then choose this figure.');return;}
      $('workspaceSection').classList.remove('hidden');$('atlasSection').classList.add('hidden');$('guideSection').classList.add('hidden');
      document.querySelectorAll('.nav-item[data-section]').forEach(n=>n.classList.toggle('active',n.dataset.section==='workspace'));
      selectFigure(card.dataset.figure);
    }));
  }

  function switchSection(name) {
    ['workspace','atlas','guide'].forEach(section=>{
      $(`${section}Section`).classList.toggle('hidden',section!==name);
      $(`${section}Section`).classList.toggle('active-section',section===name);
    });
    document.querySelectorAll('.nav-item[data-section]').forEach(n=>n.classList.toggle('active',n.dataset.section===name));
    $('breadcrumbCurrent').textContent=name==='workspace'?'Figure studio':name==='atlas'?'Figure atlas':'Data guide';
    if(name==='atlas')renderAtlas();
  }

  // Event wiring — one import path for both the file picker and drag-and-drop.
  async function handleImport(file) {
    if (!file) return;
    const dropzone = $('dropzone');
    const heading = dropzone.querySelector('strong');
    const previousHeading = heading ? heading.textContent : '';
    dropzone.classList.add('is-loading');
    if (heading) heading.textContent = `Reading ${file.name}…`;
    setError('');
    try {
      await readFile(file);
    } catch (error) {
      const message = describeImportError(error);
      setError(message);
      toast(message.length > 100 ? `${message.slice(0, 97)}…` : message);
    } finally {
      dropzone.classList.remove('is-loading', 'drag-over');
      if (heading) heading.textContent = previousHeading || 'Drop your file here';
    }
  }

  $('fileInput').addEventListener('change', async event => {
    const input = event.currentTarget;
    const file = input.files && input.files[0];
    try { await handleImport(file); }
    finally { input.value = ''; }
  });
  $('dropzone').addEventListener('dragenter', event => {
    event.preventDefault();
    event.stopPropagation();
    $('dropzone').classList.add('drag-over');
  });
  $('dropzone').addEventListener('dragover', event => {
    event.preventDefault();
    event.stopPropagation();
    if (event.dataTransfer) event.dataTransfer.dropEffect = 'copy';
    $('dropzone').classList.add('drag-over');
  });
  $('dropzone').addEventListener('dragleave', event => {
    if (!event.relatedTarget || !$('dropzone').contains(event.relatedTarget)) $('dropzone').classList.remove('drag-over');
  });
  $('dropzone').addEventListener('drop', async event => {
    event.preventDefault();
    event.stopPropagation();
    const file = event.dataTransfer && event.dataTransfer.files && event.dataTransfer.files[0];
    await handleImport(file);
  });
  $('parsePasteBtn').addEventListener('click', () => {
    const text = $('pasteInput').value.trim();
    if (!text) { setError('Paste a table or text first.'); return; }
    try {
      const delimiter = detectDelimiter(text);
      const dataset = delimiter
        ? matrixToDataset(parseDelimited(text, delimiter), 'pasted-data.txt')
        : plainTextToFrequency(text, 'pasted-text.txt');
      setDataset(dataset);
      setError('');
    } catch (error) {
      setError(describeImportError(error));
    }
  });
  $('replaceDataBtn').addEventListener('click',()=>{$('uploadPanel').scrollIntoView({behavior:'smooth'});});
  $('loadSampleBtn').addEventListener('click',loadSample);
  $('heroSampleBtn').addEventListener('click',loadSample);
  $('saveProjectBtn').addEventListener('click',saveProject);
  $('updateFigureBtn').addEventListener('click',renderFigure);
  $('resetSettingsBtn').addEventListener('click',()=>{if(state.rows.length)setupEditor();});
  $('figureType').addEventListener('change', e => selectFigure(e.target.value, null));
  ['xField','yField','groupField','zField','chartTitle','xTitle','yTitle','fontFamily','fontSize','plotWidth','plotHeight','showLegend','showGrid','showPoints'].forEach(id=>{
    $(id).addEventListener('change',()=>{if(state.rows.length)renderFigure();});
  });
  $('exportSvgBtn').addEventListener('click',()=>exportImage('svg'));
  $('exportPngBtn').addEventListener('click',()=>exportImage('png'));
  $('printPdfBtn').addEventListener('click',()=>{if(!state.lastFigureReady){toast('Create a figure before printing.');return;}window.print();});
  $('downloadDataBtn').addEventListener('click',downloadCleanedCsv);
  $('atlasSearch').addEventListener('input',renderAtlas);
  $('atlasCategory').addEventListener('change',renderAtlas);
  document.querySelectorAll('.nav-item[data-section]').forEach(btn=>btn.addEventListener('click',()=>switchSection(btn.dataset.section)));
  $('helpBtn').addEventListener('click',()=> $('helpDialog').showModal());
  $('closeHelpBtn').addEventListener('click',()=> $('helpDialog').close());
  $('helpOkBtn').addEventListener('click',()=> $('helpDialog').close());


  window.addEventListener('unhandledrejection', event => {
    const message = event.reason && event.reason.message ? event.reason.message : 'An unexpected asynchronous error occurred.';
    setError(message);
  });

  renderAtlas();
  switchSection('workspace');
  if (!window.Plotly) { $('figureStatus').textContent = 'Chart library not loaded'; toast('Chart library did not load. Check your internet connection.'); }
  if (!window.XLSX) { const note = $('qualityNote'); if (note) note.textContent = 'Spreadsheet support is unavailable until the SheetJS library loads. CSV and text files can still be used.'; }
})();
