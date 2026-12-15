// Shared player (adapted from sort-algorithm-visualizations): controls, pseudocode and iteration views.
// Each page supplies its steps and main visual.
const ALGOS = {}; // filled by the files in algos/
const $ = id => document.getElementById(id);
const LANGS = [['cpp', 'C++'], ['java', 'Java'], ['python', 'Python']];
let cfg, run, at = 0, timer = null;

function startPlayer(config) {
  cfg = config;
  const TOGGLE = `<button class="side-toggle" id="sideToggle" type="button" aria-expanded="true" aria-label="Collapse panel" title="Collapse panel"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="m9 5 7 7-7 7"/></svg></button>`;
  const ASK = `<div class="ask side-ask" id="ask" hidden><b>Common question</b><p class="ask-q" id="askQ"></p><p id="askA"></p></div>`;
  const PANEL = `
    <div class="side-top">
    <div class="seg">
      <button id="tabForm" aria-pressed="false">Formulas</button>
      <button id="tabCx" aria-pressed="false"${cfg.complexity ? '' : ' hidden'}>Complexity</button>
      <button id="tabSteps" aria-pressed="true">Steps</button>
      <button id="tabList" aria-pressed="false"${cfg.hideList ? ' hidden' : ''}>Iterations</button>
      <button id="tabViz" aria-pressed="false"${cfg.hideTable ? ' hidden' : ''}>${cfg.tableLabel || 'Table'}</button>
      <button id="tabCode" aria-pressed="false">Pseudocode</button>
      <button id="tabSrc" aria-pressed="false">Code</button>
    </div>
    </div>
    ${cfg.stepsInPlayer ? `<div class="side-now"><div class="now-text" aria-live="polite"><small id="nowMeta"></small><span id="nowText"></span><p class="next" id="nowNext"></p></div></div>` : ''}
    <div class="pane" id="paneSteps">${cfg.guide}</div>
    <div class="pane" id="paneForm" hidden>${cfg.formulas || ''}</div>
    <div class="pane" id="paneCx" hidden>${cfg.complexity || ''}</div>
    <div class="pane pane-trace" id="paneCode" hidden>
      <div class="code listing" id="code"></div>
      <div class="src-view" id="srcView" hidden>
        <div class="seg lang" id="langs" role="group" aria-label="Programming language">
          ${LANGS.map(([id, name]) => `<button type="button" data-lang="${id}">${name}</button>`).join('')}
        </div>
        <div class="code listing" id="src"></div>
      </div>
      <div class="vars">
        <p class="label">Variables</p>
        <div class="chips" id="vars"></div>
        <p class="label">${cfg.stackLabel || 'Call stack'}</p>
        <ul class="stack" id="stack"></ul>
      </div>
    </div>
    <div class="pane" id="paneList" hidden><ol class="rows" id="rows"></ol></div>
    <div class="pane" id="paneViz" hidden>
      <div class="overview" id="overview"></div>
    </div>`;
  const shell = document.createElement('div');
  shell.className = (cfg.right ? 'app has-right' : 'app') + (cfg.stepsInPlayer ? ' sip' : '');
  shell.innerHTML = `
  <main class="main">
    <div class="head">
      <div class="head-l">
        <p class="eyebrow"><a class="back" href="${cfg.backHref || 'index.html'}">← ${cfg.backLabel || 'All visualizations'}</a></p>
        <h1 class="title-row">${cfg.title}${cfg.tag ? `<span class="tag">${cfg.tag}</span>` : ''}</h1>
      </div>
      <div class="seg ex" id="examples" role="group" aria-label="Example">
        ${cfg.examples.map((e, i) => `<button type="button" data-i="${i}">${e.name}</button>`).join('')}
      </div>
    </div>
    ${cfg.problem ? `<section class="card problem${cfg.right ? ' compact' : ''}" id="problem"></section>` : ''}
    <section class="card now">
      <div class="now-body">
        ${cfg.stepsInPlayer ? '<div class="now-steps" id="nowSteps"></div>' : `<div class="now-text" aria-live="polite"><small id="nowMeta"></small><span id="nowText"></span><p class="next" id="nowNext"></p></div>`}
        ${cfg.right ? ASK : ''}
      </div>
      <div class="controls">
        <div class="transport">
          <button id="restart" class="tbtn"><span>Restart</span><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3 12a9 9 0 1 0 3-6.7L3 8"/><path d="M3 3v5h5"/></svg></button>
          <button id="back" class="tbtn" title="Left arrow"><span>Back</span><svg viewBox="0 0 24 24" aria-hidden="true"><path d="m15 5-7 7 7 7"/></svg></button>
          <button id="play" class="tbtn primary" title="Space"></button>
          <button id="next" class="tbtn" title="Right arrow"><span>Next</span><svg viewBox="0 0 24 24" aria-hidden="true"><path d="m9 5 7 7-7 7"/></svg></button>
        </div>
        <label class="field grow">
          <span class="count" id="count"></span>
          <input id="scrub" type="range" min="0" value="0">
        </label>
        <div class="field">
          <span id="speedL">Speed</span>
          <div id="speed" class="speed-seg" role="radiogroup" aria-labelledby="speedL">
            <label><input type="radio" name="speed" value="1500">Slow</label>
            <label><input type="radio" name="speed" value="800" checked>Normal</label>
            <label><input type="radio" name="speed" value="250">Fast</label>
          </div>
        </div>
      </div>
    </section>
    ${cfg.sections}
  </main>
  ${cfg.right
    // the side bar switches between the page's own view (work + tree) and the steps / code tabs
    // with a side bar, the problem sits at its top so the main column fits on one screen
    ? `<aside class="side right">${TOGGLE}
        <div class="side-switch seg" id="sideSwitch" role="group" aria-label="Side panel">
          <button type="button" data-p="work" aria-pressed="true">${cfg.workLabel || 'Work &amp; tree'}</button>
          <button type="button" data-p="panel" aria-pressed="false">${cfg.panelLabel || 'Steps &amp; code'}</button>
        </div>
        <div class="side-work" id="sideWork">${cfg.right}</div>
        <div class="side-panel" id="sidePanel" hidden>${PANEL}</div></aside>`
    : `<aside class="side">${TOGGLE}${ASK}${PANEL}</aside>`}`;
  document.body.prepend(shell);

  $('code').innerHTML = cfg.pseudo.map((t, i) =>
    `<div data-line="${i + 1}"><b>${i + 1}</b><span>${t.replace(/</g, '&lt;') || ' '}</span></div>`).join('');
  showLanguage(savedLanguage());
  $('langs').onclick = e => { const b = e.target.closest('button'); if (b) showLanguage(b.dataset.lang); };

  $('play').onclick = () => timer ? stop() : start();
  $('next').onclick = () => { stop(); go(at + 1); };
  $('back').onclick = () => { stop(); go(at - 1); };
  $('restart').onclick = () => { stop(); go(0); };
  $('scrub').oninput = e => { stop(); go(+e.target.value); };
  $('speed').onchange = () => { if (timer) { stop(); start(); } };
  // collapsible side panel, remembered between visits
  const setSide = open => {
    shell.classList.toggle('collapsed', !open);
    $('sideToggle').setAttribute('aria-expanded', open);
    $('sideToggle').title = $('sideToggle').ariaLabel = open ? 'Collapse panel' : 'Expand panel';
    try { localStorage.setItem('sideOpen', open ? '1' : '0'); } catch {}
  };
  $('sideToggle').onclick = () => setSide(shell.classList.contains('collapsed'));
  setSide((() => { try { return localStorage.getItem('sideOpen') !== '0'; } catch { return true; } })());
  if (cfg.right) $('sideSwitch').onclick = e => {
    const b = e.target.closest('button');
    if (!b) return;
    document.querySelectorAll('#sideSwitch button').forEach(x => x.setAttribute('aria-pressed', x === b));
    $('sideWork').hidden = b.dataset.p !== 'work';
    $('sidePanel').hidden = b.dataset.p !== 'panel';
  };
  $('tabSteps').onclick = () => setView('steps');
  $('tabCode').onclick = () => setView('code');
  $('tabSrc').onclick = () => setView('src');
  $('tabForm').onclick = () => setView('form');
  $('tabCx').onclick = () => setView('cx');
  $('tabViz').onclick = () => setView('viz');
  $('tabList').onclick = () => setView('list');
  if (cfg.formulas) setView('form'); // Formulas is the first sub-tab, so it opens first
  $('rows').onclick = e => { const b = e.target.closest('button'); if (b) { stop(); go(+b.dataset.i); } };
  $('examples').onclick = e => { const b = e.target.closest('button'); if (b) load(+b.dataset.i); };
  document.addEventListener('keydown', e => {
    if (['INPUT', 'SELECT'].includes(e.target.tagName) && e.target.type !== 'range') return;
    if (e.key === 'ArrowRight') { e.preventDefault(); $('next').click(); }
    if (e.key === 'ArrowLeft') { e.preventDefault(); $('back').click(); }
    if (e.key === ' ' && e.target.tagName !== 'BUTTON') { e.preventDefault(); $('play').click(); }
  });

  load(0);
}

function load(i) {
  const ex = cfg.examples[i];
  document.querySelectorAll('#examples button').forEach(b => b.setAttribute('aria-pressed', +b.dataset.i === i));
  stop();
  run = cfg.build(ex.data);
  run.id = (load.n = (load.n || 0) + 1); // a new matrix can have the same number of steps: boxes are sized per run
  if (cfg.problem) $('problem').innerHTML = cfg.problem(ex, run);
  at = 0;
  $('scrub').max = run.steps.length - 1;
  $('rows').innerHTML = run.steps.map((s, i) => `<li><button data-i="${i}" class="${s.major ? 'major' : ''}">
    <span class="n">${i + 1}</span><span>${s.line ? `Line ${s.line}: ` : ''}${s.text}</span><code>${s.output}</code></button></li>`).join('');
  render();
}


// the player box's name, then the pseudocode line on the same line
const esc = t => t.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
const metaOf = s => `<b class="now-name">Iterations</b>${s.line ? `Line ${s.line}: ${esc(cfg.pseudo[s.line - 1].trim())}` : 'Done'}`;
function render() {
  const s = run.steps[at];
  $('count').textContent = `Iteration ${at + 1} of ${run.steps.length}`;
  $('scrub').value = at;
  $('back').disabled = at === 0;
  $('next').disabled = at === run.steps.length - 1;
  $('nowMeta').innerHTML = metaOf(s);
  $('nowText').innerHTML = s.text; // step text is ours and may hold <sub>
  const nx = run.steps[at + 1];
  $('nowNext').innerHTML = nx ? `<b>Next:</b> ${nx.text}` : '<b>Next:</b> nothing. That was the last step.';
  $('ask').hidden = !s.ask;
  if (s.ask) { $('askQ').textContent = s.ask[0]; $('askA').innerHTML = s.ask[1]; /* answers are our own strings; some carry sub/sup markup */ }

  document.querySelectorAll('#code .on').forEach(e => e.classList.remove('on'));
  if (s.line) {
    const line = document.querySelector(`#code [data-line="${s.line}"]`);
    line.classList.add('on');
    keepVisible(line, $('code'));
  }
  markSource(s.line);
  $('vars').innerHTML = Object.entries(s.vars).map(([k, v]) => `<span>${k} = ${v}</span>`).join('');
  $('stack').innerHTML = s.stack.length ? s.stack.map(c => `<li>${c}</li>`).join('') : '<li>(empty)</li>';

  document.querySelectorAll('#rows .on').forEach(e => e.classList.remove('on'));
  const row = document.querySelector(`#rows [data-i="${at}"]`);
  row.classList.add('on');
  keepVisible(row, $('paneList'));

  $('overview').innerHTML = cfg.overview(run, s);
  cfg.render(s);
  if (fitNow.key !== run.id + ':' + innerWidth) fitNow();
}

// the now box gets one fixed height: the tallest any step of this example needs at this width.
// Every step's text goes through a hidden copy first, so Back / Next never move.
function fitNow() {
  const body = document.querySelector('.now-body');
  if (body && !body.querySelector('.now-text')) return; // stepsInPlayer: the card holds the Steps box, which has a fixed height
  if (!body || !run || !body.clientWidth) return; // hidden (Your own before Begin): measure once it shows
  fitNow.key = run.id + ':' + innerWidth;
  body.style.height = '';
  const probe = body.cloneNode(true);
  probe.querySelectorAll('[id], [aria-live]').forEach(e => { e.removeAttribute('id'); e.removeAttribute('aria-live'); });
  probe.style.cssText = `position:absolute;visibility:hidden;pointer-events:none;left:0;top:0;width:${body.clientWidth}px;height:auto;min-height:0`;
  body.parentElement.appendChild(probe);
  const [meta, text, next] = probe.querySelector('.now-text').children, ask = probe.querySelector('.ask');
  const aq = ask && ask.querySelector('.ask-q'), aa = aq && aq.nextElementSibling;
  let h = 0;
  run.steps.forEach((s, i) => {
    meta.innerHTML = metaOf(s);
    text.innerHTML = s.text;
    const nx = run.steps[i + 1];
    next.innerHTML = nx ? `<b>Next:</b> ${nx.text}` : '<b>Next:</b> nothing. That was the last step.';
    if (ask) { ask.hidden = !s.ask; if (s.ask) { aq.textContent = s.ask[0]; aa.innerHTML = s.ask[1]; } }
    h = Math.max(h, probe.offsetHeight);
  });
  probe.remove();
  body.style.height = Math.ceil(h) + 'px';
}
addEventListener('resize', () => requestAnimationFrame(() => run && fitNow()));
document.fonts?.ready.then(() => run && fitNow());

// a card that changes height every step makes Safari jump the page: let it grow within one example, never shrink
function holdHeight(el) {
  if (!el) return;
  const key = run && run.id + ':' + innerWidth + ':' + el.clientWidth; // a new width (window or side panel) lets the card shrink again
  if (el._hold !== key) { el._hold = key; el.style.minHeight = ''; }
  requestAnimationFrame(() => { el.style.minHeight = Math.max(parseFloat(el.style.minHeight) || 0, el.offsetHeight) + 'px'; });
}

function keepVisible(row, pane, edge = false) {
  if (pane.hidden || pane.offsetParent === null) return;
  const r = row.getBoundingClientRect(), p = pane.getBoundingClientRect();
  // edge: scroll only as far as needed (Work cards); otherwise the highlighted line sits in the middle (the file's ends clamp)
  if (!edge) { pane.scrollTop += (r.top + r.height / 2) - (p.top + p.height / 2); return; }
  if (r.top < p.top) pane.scrollTop -= p.top - r.top + 8;
  else if (r.bottom > p.bottom) pane.scrollTop += r.bottom - p.bottom + 8;
}

function savedLanguage() {
  try {
    const saved = localStorage.getItem('codeLanguage');
    return LANGS.some(([id]) => id === saved) ? saved : 'cpp';
  } catch { return 'cpp'; }
}

function showLanguage(lang) {
  try { localStorage.setItem('codeLanguage', lang); } catch {}
  document.querySelectorAll('#langs button').forEach(b => b.setAttribute('aria-pressed', b.dataset.lang === lang));
  const lines = cfg.code[lang].replace(/^\n/, '').split('\n');
  $('src').innerHTML = lines.map((l, i) => {
    const bar = l.indexOf('|');
    const text = l.slice(bar + 1).replace(/&/g, '&amp;').replace(/</g, '&lt;');
    return `<div data-src="${l.slice(0, bar) || 0}"><b>${i + 1}</b><span>${text || ' '}</span></div>`;
  }).join('');
  $('src').scrollTop = 0;
  if (run) markSource(run.steps[at].line);
}

function markSource(line) {
  document.querySelectorAll('#src .on').forEach(e => e.classList.remove('on'));
  if (!line) return;
  const src = document.querySelectorAll(`#src [data-src="${line}"]`);
  src.forEach(e => e.classList.add('on'));
  if (src.length) keepVisible(src[0], $('src'));
}

function go(i) { at = Math.max(0, Math.min(run.steps.length - 1, i)); render(); }
function setPlay(playing) {
  $('play').innerHTML = playing
    ? '<span>Pause</span><svg viewBox="0 0 24 24" aria-hidden="true"><rect x="6" y="5" width="4" height="14" rx="1"/><rect x="14" y="5" width="4" height="14" rx="1"/></svg>'
    : '<span>Play</span><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M7 5v14l12-7z"/></svg>';
}
function stop() { clearInterval(timer); timer = null; setPlay(false); }
function start() {
  if (at === run.steps.length - 1) go(0);
  setPlay(true);
  timer = setInterval(() => { if (at >= run.steps.length - 1) stop(); else go(at + 1); }, +$('speed').querySelector(':checked').value);
}
function setView(v) {
  $('tabSteps').setAttribute('aria-pressed', v === 'steps');
  $('paneSteps').hidden = v !== 'steps';
  $('tabForm').setAttribute('aria-pressed', v === 'form');
  $('paneForm').hidden = v !== 'form';
  $('tabCx').setAttribute('aria-pressed', v === 'cx');
  $('paneCx').hidden = v !== 'cx';
  $('tabCode').setAttribute('aria-pressed', v === 'code');
  $('tabSrc').setAttribute('aria-pressed', v === 'src');
  $('tabList').setAttribute('aria-pressed', v === 'list');
  $('tabViz').setAttribute('aria-pressed', v === 'viz');
  $('paneCode').hidden = !['code', 'src'].includes(v);
  $('code').hidden = v !== 'code';
  $('srcView').hidden = v !== 'src';
  $('paneList').hidden = v !== 'list';
  $('paneViz').hidden = v !== 'viz';
  const box = { code: 'code', src: 'src', list: 'rows' }[v];
  const on = box && document.querySelector(`#${box} .on`);
  if (on) on.scrollIntoView({ block: 'center' });
}

// Colors the "now" card with the color of the recipe step the current line belongs to.
function markNow(recipe, line) {
  const step = recipe.find(r => r.lines && r.lines.includes(line));
  document.querySelector('.now').className = 'card now' + (step ? ' c-' + step.c : '');
}

// a red outline that draws itself around el, counterclockwise, then fades
// keep: the line stays as the element's outline instead of fading
function traceBox(el, pad = 3, keep = false) {
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  el.querySelector('.trace')?.remove();
  const w = el.offsetWidth + 2 * pad, h = el.offsetHeight + 2 * pad, r = (parseFloat(getComputedStyle(el).borderTopLeftRadius) || 0) + pad;
  const p = 2 * (w + h) - (8 - 2 * Math.PI) * r;
  el.insertAdjacentHTML('beforeend', `<svg class="trace" aria-hidden="true" style="left:${-pad - 1}px;top:${-pad - 1}px;width:${w}px;height:${h}px"><rect x="1" y="1" width="${w - 2}" height="${h - 2}" rx="${r}" stroke-dasharray="${p} ${p}"/></svg>`);
  const svg = el.lastElementChild;
  // a negative offset grows the line backward from the path's start: down the left side first
  svg.firstElementChild.animate([{ strokeDashoffset: -p }, { strokeDashoffset: 0 }], { duration: keep ? 1100 : 900, delay: keep ? 300 : 0, easing: 'ease-in-out', fill: 'both' });
  if (!keep) svg.animate([{ opacity: 1 }, { opacity: 1, offset: .75 }, { opacity: 0 }], { duration: 1500, fill: 'forwards' }).onfinish = () => svg.remove();
}
