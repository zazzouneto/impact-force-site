// VitaPulse — funções partilhadas entre a versão Aluno e a versão Personal
let state = loadState();
const HOJE = isoDia(new Date());

const $ = (s, el = document) => el.querySelector(s);
const $$ = (s, el = document) => [...el.querySelectorAll(s)];
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const num = (v, d = 0) => Number(v).toLocaleString('pt-BR', { minimumFractionDigits: d, maximumFractionDigits: d });
const kg = v => num(v, v % 1 ? 1 : 0) + ' kg';
const MESES = ['jan', 'fev', 'mar', 'abr', 'mai', 'jun', 'jul', 'ago', 'set', 'out', 'nov', 'dez'];
const iniciais = n => n.split(' ').map(p => p[0]).slice(0, 2).join('').toUpperCase();
const salvar = () => { saveState(state); if (typeof nuvemAgendar === 'function') nuvemAgendar(); };

// Cada página só abre no modo certo; sem conta, volta à entrada
function exigirModo(modo) {
  if (state.mode !== modo) { location.replace('index.html'); throw new Error('modo'); }
}
function faixaDemo() {
  if (!state.demo) return;
  const d = document.createElement('div'); d.className = 'demo-faixa no-print';
  d.innerHTML = `<span>👀 Está vendo uma <b>demonstração</b> com dados de exemplo.</span><button class="btn btn-sm" id="sair-demo">Criar minha conta</button>`;
  document.body.prepend(d);
  $('#sair-demo').addEventListener('click', () => resetState('index.html?novo'));
}
function abrirModal(html, aoAbrir) {
  const bg = document.createElement('div'); bg.className = 'modal-bg';
  bg.innerHTML = `<div class="modal" role="dialog" aria-modal="true">${html}</div>`;
  const esc_ = e => { if (e.key === 'Escape') fechar(); };
  const fechar = () => { bg.remove(); document.removeEventListener('keydown', esc_); };
  document.addEventListener('keydown', esc_);
  bg.addEventListener('click', e => { if (e.target === bg || e.target.closest('[data-x]')) fechar(); });
  document.body.appendChild(bg);
  if (aoAbrir) aoAbrir(bg.firstElementChild, fechar);
  return fechar;
}

function toast(msg) {
  const t = document.createElement('div'); t.className = 'toast'; t.textContent = msg;
  document.body.appendChild(t); setTimeout(() => t.remove(), 2200);
}

// ---------- Tema & privacidade ----------
function aplicarTema() {
  document.documentElement.dataset.theme = state.theme;
  const b = $('#btn-tema'); if (b) b.textContent = state.theme === 'dark' ? '☀️' : '🌙';
}
function alternarTema() { state.theme = state.theme === 'dark' ? 'light' : 'dark'; salvar(); aplicarTema(); }
function alternarPrivado() {
  document.body.classList.toggle('privado');
  $('#btn-privado').textContent = document.body.classList.contains('privado') ? '🙈' : '👁';
}

// ---------- Abas ----------
let vistaAtual = null;
function ligarAbas(onChange) {
  $$('#tabs button').forEach(b => b.addEventListener('click', () => irPara(b.dataset.view, onChange)));
  irPara(location.hash.slice(1) || $('#tabs button').dataset.view, onChange);
  window.addEventListener('hashchange', () => { const v = location.hash.slice(1); if (v && v !== vistaAtual) irPara(v, onChange); });
}
function irPara(v, onChange) {
  if (!$('#view-' + v)) v = $('#tabs button').dataset.view;
  vistaAtual = v;
  $$('#tabs button').forEach(b => b.classList.toggle('active', b.dataset.view === v));
  $$('.view').forEach(s => { s.hidden = s.id !== 'view-' + v; });
  history.replaceState(null, '', '#' + v);
  window.scrollTo({ top: 0 });
  if (onChange) onChange(v);
}

// ---------- Cálculos ----------
function diaSemana(iso) { return new Date(iso + 'T12:00:00').getDay(); }
function rotuloDia(iso) {
  const d = new Date(iso + 'T12:00:00');
  const nomes = ['domingo', 'segunda', 'terça', 'quarta', 'quinta', 'sexta', 'sábado'];
  const pref = iso === HOJE ? 'Hoje, ' : iso === addDias(HOJE, -1) ? 'Ontem, ' : iso === addDias(HOJE, 1) ? 'Amanhã, ' : '';
  return `${pref}${nomes[d.getDay()]} ${d.getDate()} ${MESES[d.getMonth()]}`;
}
function logDe(al, iso) { return (al.log[iso] = al.log[iso] || { w: [], n: [] }); }

// Itens planejados para um dia: treinos do dia da semana + todas as refeições/suplementos
function planoDoDia(al, iso) {
  if (al.since && iso < al.since) return []; // antes de o aluno começar não há plano
  const dow = diaSemana(iso); const lg = al.log[iso] || { w: [], n: [] };
  const w = al.workouts.filter(x => (x.days || []).includes(dow)).map(x => ({ kind: 'w', item: x, time: x.time || '18:00', done: lg.w.includes(x.id) }));
  const n = al.nutrition.map(x => ({ kind: 'n', item: x, time: x.time, done: lg.n.includes(x.id) }));
  return [...w, ...n].sort((a, b) => a.time.localeCompare(b.time));
}
function aderencia(al, dias = 7, ate = HOJE) {
  let plan = 0, feito = 0;
  for (let i = 0; i < dias; i++) {
    const d = addDias(ate, -i); if (d > HOJE) continue;
    const p = planoDoDia(al, d); plan += p.length; feito += p.filter(x => x.done).length;
  }
  return plan ? Math.round(feito / plan * 100) : 0;
}
function repsNum(r) { const m = String(r).match(/\d+/); return m ? +m[0] : 0; }
function volumeDia(al, iso) {
  const lg = al.log[iso]; if (!lg) return 0;
  return al.workouts.filter(w => lg.w.includes(w.id)).reduce((s, w) => s + w.sets * repsNum(w.reps) * (w.weight || 0), 0);
}
function treinosFeitos(al, dias, ate = HOJE) {
  let c = 0; for (let i = 0; i < dias; i++) { const lg = al.log[addDias(ate, -i)]; if (lg && lg.w.length) c++; } return c;
}
function mediaWatch(al, dias, campo) {
  const vals = []; for (let i = 1; i <= dias; i++) { const w = al.watch[addDias(HOJE, -i)]; if (w) vals.push(w[campo]); }
  return vals.length ? vals.reduce((a, b) => a + b, 0) / vals.length : 0;
}
function pesoAtual(al) { const m = al.measurements.filter(x => x.weight); return m.length ? m[m.length - 1].weight : 0; }
function pesoInicial(al) { const m = al.measurements.filter(x => x.weight); return m.length ? m[0].weight : 0; }
function imc(al) { const h = al.heightCm / 100; return h ? pesoAtual(al) / (h * h) : 0; }
function progressoPeso(al) {
  const ini = pesoInicial(al), at = pesoAtual(al), meta = al.goalWeight;
  if (!ini || !meta) return 0;
  if (ini === meta) return Math.abs(at - meta) < 0.5 ? 100 : 0;
  return Math.max(0, Math.min(100, Math.round((ini - at) / (ini - meta) * 100)));
}
function estadoAderencia(p) {
  return p >= 80 ? { cls: 'ok', txt: 'No caminho certo' } : p >= 60 ? { cls: 'alerta', txt: 'Atenção' } : { cls: 'mal', txt: 'Precisa de apoio' };
}
function barraCls(p) { return p === 0 ? 'zero' : p >= 80 ? '' : p >= 60 ? 'warn' : 'neg'; }
function temPlano(al, dias = 7) { for (let i = 0; i < dias; i++) if (planoDoDia(al, addDias(HOJE, -i)).length) return true; return false; }

// Séries para relatórios: agrupa por dia (semana), semana (mês) ou mês (3/6 meses)
function serieRelatorio(al, periodo) {
  const out = [];
  if (periodo === 'semana') {
    for (let i = 6; i >= 0; i--) { const d = addDias(HOJE, -i); out.push({ lbl: DIAS_SEMANA[diaSemana(d)], vol: volumeDia(al, d), ad: aderencia(al, 1, d), cur: i === 0 }); }
  } else if (periodo === 'mes') {
    for (let k = 3; k >= 0; k--) {
      const fim = addDias(HOJE, -7 * k); let vol = 0; for (let i = 0; i < 7; i++) vol += volumeDia(al, addDias(fim, -i));
      const ini = new Date(addDias(fim, -6) + 'T12:00:00');
      out.push({ lbl: `${ini.getDate()}/${ini.getMonth() + 1}`, vol, ad: aderencia(al, 7, fim), cur: k === 0 });
    }
  } else {
    const n = periodo === '3m' ? 3 : 6; const h = new Date(HOJE + 'T12:00:00');
    for (let k = n - 1; k >= 0; k--) {
      const m = new Date(h.getFullYear(), h.getMonth() - k, 1); let vol = 0, plan = 0, feito = 0;
      const ult = k === 0 ? h.getDate() : new Date(m.getFullYear(), m.getMonth() + 1, 0).getDate();
      for (let dd = 1; dd <= ult; dd++) {
        const iso = isoDia(new Date(m.getFullYear(), m.getMonth(), dd, 12)); vol += volumeDia(al, iso);
        const p = planoDoDia(al, iso); plan += p.length; feito += p.filter(x => x.done).length;
      }
      out.push({ lbl: MESES[m.getMonth()], vol, ad: plan ? Math.round(feito / plan * 100) : 0, cur: k === 0 });
    }
  }
  return out;
}
const DIAS_PERIODO = { semana: 7, mes: 28, '3m': 90, '6m': 180 };

// ---------- Gráficos SVG (sem dependências) ----------
function graficoBarras(el, dados, { fmt = v => num(v), cor = 'var(--brand)' } = {}) {
  const W = 560, H = 220, pl = 8, pb = 26, pt = 22; const max = Math.max(1, ...dados.map(d => d.v));
  const bw = (W - pl * 2) / dados.length;
  const bars = dados.map((d, i) => {
    const h = (H - pb - pt) * d.v / max; const x = pl + i * bw + bw * 0.2; const y = H - pb - h;
    return `<g><rect x="${x}" y="${y}" width="${bw * 0.6}" height="${Math.max(h, 2)}" rx="7" fill="${cor}" opacity="${d.cur ? 1 : 0.45}"><title>${esc(d.lbl)}: ${fmt(d.v)}</title></rect>
      ${d.cur || dados.length <= 7 ? `<text x="${x + bw * 0.3}" y="${y - 6}" text-anchor="middle" style="${d.cur ? 'fill:var(--text);font-weight:650' : ''}">${fmt(d.v)}</text>` : ''}
      <text x="${x + bw * 0.3}" y="${H - 8}" text-anchor="middle">${esc(d.lbl)}</text></g>`;
  }).join('');
  el.innerHTML = `<svg viewBox="0 0 ${W} ${H}" role="img"><line class="grid-l" x1="0" x2="${W}" y1="${H - pb}" y2="${H - pb}"/>${bars}</svg>`;
}
function graficoLinha(el, series, labels, { fmt = v => num(v, 1), meta = null } = {}) {
  if (!labels.length) { el.innerHTML = '<div class="vazio">Ainda sem registros.</div>'; return; }
  const W = 560, H = 220, pl = 36, pr = 14, pb = 26, pt = 14;
  const all = series.flatMap(s => s.v).concat(meta != null ? [meta] : []);
  let min = Math.min(...all), max = Math.max(...all); const pad = (max - min) * 0.15 || 1; min -= pad; max += pad;
  const X = i => pl + (labels.length < 2 ? 0 : i * (W - pl - pr) / (labels.length - 1));
  const Y = v => pt + (H - pt - pb) * (1 - (v - min) / (max - min));
  let g = '';
  for (let k = 0; k <= 3; k++) { const v = min + (max - min) * k / 3; g += `<line class="grid-l" x1="${pl}" x2="${W - pr}" y1="${Y(v)}" y2="${Y(v)}"/><text x="${pl - 6}" y="${Y(v) + 4}" text-anchor="end">${num(v, 0)}</text>`; }
  if (meta != null) g += `<line x1="${pl}" x2="${W - pr}" y1="${Y(meta)}" y2="${Y(meta)}" stroke="var(--warn)" stroke-dasharray="6 5" stroke-width="1.5"/><text x="${W - pr}" y="${Y(meta) - 6}" text-anchor="end" style="fill:var(--warn);font-weight:650">meta ${fmt(meta)}</text>`;
  labels.forEach((l, i) => { g += `<text x="${X(i)}" y="${H - 8}" text-anchor="middle">${esc(l)}</text>`; });
  series.forEach(s => {
    const pts = s.v.map((v, i) => `${X(i)},${Y(v)}`).join(' ');
    g += `<polyline points="${pts}" fill="none" stroke="${s.cor}" stroke-width="2.6" stroke-linejoin="round" stroke-linecap="round"/>`;
    s.v.forEach((v, i) => { g += `<circle cx="${X(i)}" cy="${Y(v)}" r="${i === s.v.length - 1 ? 5 : 3.5}" fill="${s.cor}"><title>${esc(labels[i])}: ${fmt(v)}</title></circle>`; });
    const l = s.v.length - 1; if (l >= 0) g += `<text x="${X(l)}" y="${Y(s.v[l]) - 10}" text-anchor="end" style="fill:var(--text);font-weight:650">${fmt(s.v[l])}</text>`;
  });
  el.innerHTML = `<svg viewBox="0 0 ${W} ${H}" role="img">${g}</svg>`;
}
const rotuloData = iso => { const d = new Date(iso + 'T12:00:00'); return `${d.getDate()} ${MESES[d.getMonth()]}`; };

// ---------- Modal de execução ----------
function detalheEx(w) {
  const cardio = w.muscle === 'Cardio';
  return `${esc(w.muscle)} · ${cardio && w.sets === 1 ? esc(w.reps) : `${w.sets} × ${esc(w.reps)}`}${w.weight ? ' · ' + kg(w.weight) : ''}${w.rest ? ` · descanso ${w.rest >= 60 ? num(w.rest / 60, w.rest % 60 ? 1 : 0) + ' min' : w.rest + ' s'}` : ''}`;
}
function abrirExecucao(w) {
  abrirModal(`<div class="card-head"><h3>${esc(w.name)}</h3><button class="icon-btn" data-x aria-label="Fechar">✕</button></div>
    <div class="ill" id="ill-anim"></div>
    <div class="muted">${detalheEx(w)}</div>
    <p style="margin:0">${esc(w.tips || 'Execute com amplitude completa e respiração controlada.')}</p>`, m => FIGURAS.animar($('#ill-anim', m), w.svg));
}

// ---------- Biblioteca de exercícios ----------
const ICONE_GRUPO = { 'Peitoral': '💪', 'Costas': '🔙', 'Ombros': '🏋️', 'Bíceps': '💪', 'Tríceps': '💪', 'Antebraço': '✊', 'Quadríceps': '🦵', 'Posterior de coxa': '🦵', 'Glúteos': '🍑', 'Panturrilha': '🦶', 'Core': '🎯', 'Cardio': '🫀', 'Funcional': '⚡', 'Mobilidade': '🧘' };
function treinoDaBiblioteca(ex) {
  return { name: ex.n, muscle: ex.g, svg: ex.pose, sets: ex.s, reps: ex.r, rest: ex.rest, tips: ex.dica, weight: 0 };
}
function abrirBiblioteca(aoEscolher) {
  let grupo = 'Todos', busca = '';
  abrirModal(`<div class="card-head"><h3>📚 Biblioteca de exercícios</h3><button class="icon-btn" data-x aria-label="Fechar">✕</button></div>
    <input id="bib-busca" placeholder="Buscar: supino, glúteo, esteira…" autocomplete="off">
    <div class="bib-grupos" id="bib-grupos"></div>
    <div class="bib-lista" id="bib-lista"></div>`, (m, fechar) => {
    m.classList.add('modal-larga');
    const pintar = () => {
      const q = semAcento(busca.trim());
      const lista = BIBLIOTECA.filter(e => (grupo === 'Todos' || e.g === grupo) && (!q || semAcento(e.n + ' ' + e.g + ' ' + e.eq).includes(q)));
      $('#bib-grupos', m).innerHTML = ['Todos', ...GRUPOS_EX].map(g => `<button class="chip ${g === grupo ? 'on' : ''}" data-g="${esc(g)}">${g === 'Todos' ? '' : ICONE_GRUPO[g] + ' '}${esc(g)} <small>${g === 'Todos' ? BIBLIOTECA.length : BIBLIOTECA_GRUPOS[g].length}</small></button>`).join('');
      $('#bib-lista', m).innerHTML = lista.map(e => `<button class="bib-item" data-i="${BIBLIOTECA.indexOf(e)}">
          <span class="bib-ill">${FIGURAS.html(e.pose)}</span>
          <span class="bib-txt"><b>${esc(e.n)}</b><small>${esc(e.g)} · ${esc(e.eq)}</small><small class="bib-presc">${e.g === 'Cardio' && e.s === 1 ? esc(e.r) : `${e.s} × ${esc(e.r)}`}</small></span>
          <span class="bib-add" aria-hidden="true">＋</span></button>`).join('') || '<div class="vazio">Nada encontrado. Tente outra palavra.</div>';
    };
    pintar();
    $('#bib-busca', m).addEventListener('input', e => { busca = e.target.value; pintar(); });
    m.addEventListener('click', e => {
      const g = e.target.closest('[data-g]'); if (g) { grupo = g.dataset.g; pintar(); return; }
      const it = e.target.closest('[data-i]'); if (it) { fechar(); aoEscolher(BIBLIOTECA[+it.dataset.i]); }
    });
    if (matchMedia('(pointer:fine)').matches) setTimeout(() => $('#bib-busca', m).focus(), 30);
  });
}
// Preenche os selects de grupo muscular e de ilustração de um formulário de exercício
function prepararFormEx(form) {
  const g = form.elements.muscle, il = form.elements.svg;
  g.innerHTML = GRUPOS_EX.map(x => `<option>${esc(x)}</option>`).join('');
  const nomes = {}; BIBLIOTECA.forEach(e => { if (!nomes[e.pose]) nomes[e.pose] = e.n; });
  il.innerHTML = Object.keys(nomes).sort((a, b) => nomes[a].localeCompare(nomes[b])).map(k => `<option value="${k}">${esc(nomes[k])}</option>`).join('') + '<option value="generico">Geral</option>';
  il.value = 'generico';
  // escrever o nome de um exercício da biblioteca preenche o resto
  const dl = document.createElement('datalist'); dl.id = 'dl-ex-' + Math.random().toString(36).slice(2, 7);
  dl.innerHTML = BIBLIOTECA.map(e => `<option value="${esc(e.n)}">`).join(''); form.appendChild(dl);
  form.elements.name.setAttribute('list', dl.id);
  form.elements.name.addEventListener('change', () => { const ex = BIBLIOTECA.find(e => e.n === form.elements.name.value); if (ex) preencherFormEx(form, treinoDaBiblioteca(ex)); });
}
function preencherFormEx(form, w) {
  const f = form.elements;
  const garante = (sel, v) => { if (v && ![...sel.options].some(o => o.value === v)) sel.insertAdjacentHTML('beforeend', `<option>${esc(v)}</option>`); };
  garante(f.muscle, w.muscle);
  ['name', 'muscle', 'svg', 'sets', 'reps', 'weight', 'rest', 'tips', 'time'].forEach(k => { if (f[k] && w[k] !== undefined && w[k] !== null) f[k].value = w[k]; });
  if (f.svg && !f.svg.value) f.svg.value = 'generico';
}

// ---------- Kango (conselheiro flutuante) ----------
function montarKango({ saudacao, subtitulo, status, linha, avisos, chips, responder, inicial }) {
  $('#kango-pop')?.remove(); $('#kango-fab')?.remove();
  const fab = document.createElement('button');
  fab.id = 'kango-fab'; fab.className = 'kango-fab no-print'; fab.setAttribute('aria-label', 'Abrir o Kango, seu conselheiro');
  fab.innerHTML = `<span class="kango-avatar"></span>${avisos.length ? `<span class="badge">${avisos.length}</span>` : ''}`;
  const pop = document.createElement('div'); pop.id = 'kango-pop'; pop.className = 'kango-pop no-print'; pop.hidden = true;
  pop.innerHTML = `
    <div class="kp-head"><span class="kango-avatar lg"></span>
      <div><h3>${esc(saudacao)}</h3><div class="muted">${esc(subtitulo)}</div></div>
      <span class="pill ${status.cls}">${esc(status.txt)}</span>
      <button class="icon-btn" data-x aria-label="Fechar">✕</button></div>
    <div class="kp-linha"><span class="muted">${esc(linha.rotulo)}</span><div class="barra ${barraCls(linha.pct)}"><i style="width:${linha.pct}%"></i></div><b>${linha.pct}%</b></div>
    ${avisos.map(a => `<div class="kp-aviso"><span>${a.ico}</span><span>${a.txt}</span></div>`).join('')}
    <div class="chips">${chips.map(c => `<button class="chip" data-q="${esc(c.q)}">${c.ico} ${esc(c.lbl)}</button>`).join('')}</div>
    <div class="chat" id="kango-chat"><div class="msg ai">🦘 ${inicial}</div></div>
    <form class="chat-in" id="kango-form"><input id="kango-in" placeholder="Conte ao Kango o que aconteceu…" autocomplete="off"><button class="btn btn-primary">Enviar</button></form>`;
  document.body.append(pop, fab);
  const enviar = q => {
    if (!q.trim()) return; const chat = $('#kango-chat');
    chat.insertAdjacentHTML('beforeend', `<div class="msg eu">${esc(q)}</div>`);
    setTimeout(() => { chat.insertAdjacentHTML('beforeend', `<div class="msg ai">🦘 ${responder(q)}</div>`); chat.scrollTop = chat.scrollHeight; }, 350);
    chat.scrollTop = chat.scrollHeight;
  };
  fab.addEventListener('click', () => { pop.hidden = !pop.hidden; fab.querySelector('.badge')?.remove(); });
  pop.addEventListener('click', e => {
    if (e.target.closest('[data-x]')) pop.hidden = true;
    const c = e.target.closest('[data-q]'); if (c) enviar(c.dataset.q);
  });
  $('#kango-form').addEventListener('submit', e => { e.preventDefault(); enviar($('#kango-in').value); $('#kango-in').value = ''; });
}
function saudacaoHora() { const h = new Date().getHours(); return h < 12 ? 'Bom dia' : h < 19 ? 'Boa tarde' : 'Boa noite'; }
function hojeExtenso() { return new Date().toLocaleDateString('pt-BR', { weekday: 'long', day: 'numeric', month: 'long' }); }

// ---------- Exportar ----------
function baixar(conteudo, nome, tipo) {
  const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([conteudo], { type: tipo })); a.download = nome; a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 1000);
}
function csvMedidas(al) {
  const lin = [['Data', 'Peso', 'Cintura', 'Peito', 'Quadril', 'Braço', 'Coxa']].concat(al.measurements.map(m => [m.date, m.weight, m.waist, m.chest, m.hip, m.arm, m.thigh]));
  baixar(lin.map(l => l.map(v => v ?? '').join(';')).join('\n'), `vitapulse-${al.name.split(' ')[0].toLowerCase()}-medidas.csv`, 'text/csv');
}

// ---------- Medidas (comum) ----------
function renderMedidas(al, prefixo) {
  const m = al.measurements, at = pesoAtual(al), dif = at - pesoInicial(al);
  $(`#${prefixo}-kpi-peso`).textContent = kg(at);
  $(`#${prefixo}-kpi-meta`).textContent = kg(al.goalWeight);
  $(`#${prefixo}-kpi-imc`).textContent = num(imc(al), 1);
  const d = $(`#${prefixo}-kpi-dif`); d.textContent = (dif > 0 ? '+' : '') + num(dif, 1) + ' kg'; d.className = dif <= 0 ? 'pos' : 'neg';
  $(`#${prefixo}-kpi-dif-nota`).textContent = m.length ? `desde ${rotuloData(m[0].date)}` : '';
  if (!m.length) {
    [`#${prefixo}-graf-peso`, `#${prefixo}-graf-medidas`].forEach(s => { $(s).innerHTML = '<div class="vazio">Registre a primeira avaliação abaixo.</div>'; });
    $(`#${prefixo}-tabela`).innerHTML = ''; return;
  }
  graficoLinha($(`#${prefixo}-graf-peso`), [{ v: m.map(x => x.weight), cor: 'var(--brand)' }], m.map(x => rotuloData(x.date)), { fmt: v => num(v, 1), meta: al.goalWeight });
  const camp = [['waist', 'Cintura', '#e0474c'], ['chest', 'Peito', '#2d7ff9'], ['arm', 'Braço', '#f0a020'], ['thigh', 'Coxa', '#7a1fd6']];
  graficoLinha($(`#${prefixo}-graf-medidas`), camp.map(([k, , c]) => ({ v: m.map(x => x[k] || 0), cor: c })), m.map(x => rotuloData(x.date)), { fmt: v => num(v, 1) });
  $(`#${prefixo}-leg-medidas`).innerHTML = camp.map(([, l, c]) => `<span><i style="background:${c}"></i>${l}</span>`).join('');
  $(`#${prefixo}-tabela`).innerHTML = m.slice().reverse().map(x => `<tr><td>${rotuloData(x.date)}</td><td><b>${num(x.weight, 1)}</b></td><td>${x.waist ?? '—'}</td><td>${x.chest ?? '—'}</td><td>${x.hip ?? '—'}</td><td>${x.arm ?? '—'}</td><td>${x.thigh ?? '—'}</td></tr>`).join('');
}
function ligarFormMedidas(form, getAluno, depois) {
  form.elements.date.value = HOJE;
  form.addEventListener('submit', e => {
    e.preventDefault(); const f = form.elements; const al = getAluno();
    const v = k => f[k].value === '' ? null : parseFloat(f[k].value);
    al.measurements.push({ date: f.date.value || HOJE, weight: v('weight'), waist: v('waist'), chest: v('chest'), hip: v('hip'), arm: v('arm'), thigh: v('thigh') });
    al.measurements.sort((a, b) => a.date.localeCompare(b.date));
    salvar(); form.reset(); f.date.value = HOJE; toast('Avaliação registrada ✓'); depois();
  });
}
const FORM_MEDIDAS = `
  <label>Data<input type="date" name="date"></label>
  <label>Peso (kg)*<input type="number" step="0.1" name="weight" required></label>
  <label>Cintura (cm)<input type="number" step="0.1" name="waist"></label>
  <label>Peito (cm)<input type="number" step="0.1" name="chest"></label>
  <label>Quadril (cm)<input type="number" step="0.1" name="hip"></label>
  <label>Braço (cm)<input type="number" step="0.1" name="arm"></label>
  <label>Coxa (cm)<input type="number" step="0.1" name="thigh"></label>
  <div class="form-actions"><button class="btn btn-primary">Salvar avaliação</button></div>`;
function htmlMedidas(p) {
  return `
  <div class="kpis">
    <div class="kpi"><span>Peso atual</span><strong id="${p}-kpi-peso" class="priv">—</strong></div>
    <div class="kpi"><span>Meta</span><strong id="${p}-kpi-meta" class="priv">—</strong></div>
    <div class="kpi"><span>IMC</span><strong id="${p}-kpi-imc" class="priv">—</strong></div>
    <div class="kpi"><span>Variação total</span><strong id="${p}-kpi-dif" class="priv">—</strong><small id="${p}-kpi-dif-nota"></small></div>
  </div>
  <div class="grid-2">
    <div class="card"><div class="card-head"><h3>Evolução do peso</h3><span class="legend"><span><i style="background:var(--warn)"></i>Meta</span></span></div><div class="chart priv" id="${p}-graf-peso"></div></div>
    <div class="card"><div class="card-head"><h3>Circunferências (cm)</h3><span class="legend" id="${p}-leg-medidas"></span></div><div class="chart priv" id="${p}-graf-medidas"></div></div>
  </div>
  <div class="card"><div class="card-head"><h3>Registrar nova avaliação</h3></div><form class="form-grid" id="${p}-form-medidas">${FORM_MEDIDAS}</form></div>
  <div class="card"><div class="card-head"><h3>Histórico</h3><button class="btn btn-ghost btn-sm" data-csv>📄 Exportar CSV</button></div>
    <div class="table-wrap priv"><table><thead><tr><th>Data</th><th>Peso</th><th>Cintura</th><th>Peito</th><th>Quadril</th><th>Braço</th><th>Coxa</th></tr></thead><tbody id="${p}-tabela"></tbody></table></div></div>`;
}

// ---------- App instalável (PWA) ----------
let pedidoInstalar = null;
window.addEventListener('beforeinstallprompt', e => { e.preventDefault(); pedidoInstalar = e; $$('[data-instalar]').forEach(b => { b.hidden = false; }); });
window.addEventListener('appinstalled', () => { pedidoInstalar = null; $$('[data-instalar]').forEach(b => { b.hidden = true; }); toast('VitaPulse instalado ✓'); });
document.addEventListener('click', e => {
  if (!e.target.closest('[data-instalar]')) return;
  if (pedidoInstalar) { pedidoInstalar.prompt(); pedidoInstalar = null; return; }
  abrirModal(`<div class="card-head"><h3>📲 Instalar o VitaPulse</h3><button class="icon-btn" data-x aria-label="Fechar">✕</button></div>
    <p><b>iPhone (Safari):</b> toque em Compartilhar <span aria-hidden="true">⎋</span> → <b>Adicionar à Tela de Início</b>.</p>
    <p><b>Android (Chrome):</b> menu ⋮ → <b>Instalar app</b>.</p>`);
});
if (/iPhone|iPad/.test(navigator.userAgent) && !navigator.standalone) document.addEventListener('DOMContentLoaded', () => $$('[data-instalar]').forEach(b => { b.hidden = false; }));
if ('serviceWorker' in navigator && location.protocol === 'https:') window.addEventListener('load', () => navigator.serviceWorker.register('sw.js').catch(() => {}));
