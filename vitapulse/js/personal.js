// VitaPulse — versão Personal Trainer
const alunos = () => Object.values(state.students).filter(a => a.linked);
let selId = null;
let periodo = 'semana';
let editEx = null;
const sel = () => state.students[selId] || alunos()[0];
const TITULOS = { alunos: 'Visão geral', convites: 'Convites e perfil' };
const CORES = ['#0a9d6a', '#2d7ff9', '#f0a020', '#7a1fd6', '#e0474c', '#13a8c2'];
const corDe = al => CORES[Object.keys(state.students).indexOf(al.id) % CORES.length];

function renderTopo() {
  const as = alunos(); const media = as.length ? Math.round(as.reduce((s, a) => s + aderencia(a), 0) / as.length) : 0;
  $('#sb-alunos').textContent = as.length;
  $('#sb-ader').textContent = media + '%';
  $('#sb-pedidos').textContent = state.trainer.pending.length ? `${state.trainer.pending.length} novo${state.trainer.pending.length > 1 ? 's' : ''}` : 'nenhum';
  $('#pin-txt').textContent = state.trainer.pin;
  const s = $('#sel-aluno');
  if (!as.find(a => a.id === selId)) selId = as[0]?.id || null;
  s.innerHTML = as.map(a => `<option value="${a.id}" ${a.id === selId ? 'selected' : ''}>👤 ${esc(a.name)}</option>`).join('');
  const comAluno = ['prescrever', 'avaliacoes', 'relatorios'].includes(vistaAtual);
  s.hidden = !comAluno || !as.length;
  $('#bar-tit').textContent = comAluno ? ({ prescrever: 'Plano de', avaliacoes: 'Avaliação de', relatorios: 'Relatório de' }[vistaAtual]) : (TITULOS[vistaAtual] || '');
  $('#bar-tit').style.flex = comAluno ? '0 1 auto' : '1';
}

// ---------- ALUNOS ----------
function motivos(al) {
  const r = []; const ad = aderencia(al); const sw = al.smartwatch;
  if (ad < 70) r.push({ txt: `Aderência de ${ad}%`, v: `${ad}%`, cls: 'neg' });
  // treinos planejados que falharam, a contar de ontem para trás (dias de descanso não contam)
  let falt = 0;
  for (let i = 1; i <= 21; i++) {
    const d = addDias(HOJE, -i); if (!al.workouts.some(w => (w.days || []).includes(diaSemana(d)))) continue;
    if ((al.log[d] || { w: [] }).w.length) break; falt++;
  }
  if (falt >= 2) r.push({ txt: `faltou a ${falt} treinos seguidos`, v: `${falt} faltas`, cls: 'warn' });
  if (sw.sleepHours < 6.5) r.push({ txt: `Dormiu ${num(sw.sleepHours, 1)} h · HRV ${sw.hrv} ms`, v: `${num(sw.sleepHours, 1)} h sono`, cls: 'warn' });
  return r;
}
function renderAlunos() {
  const as = alunos();
  const at = as.map(a => ({ a, ms: motivos(a) })).filter(x => x.ms.length);
  $('#atencao').innerHTML = at.map(({ a, ms }) => `<li class="clicavel" data-abrir="${a.id}">
      <span class="ini" style="background:${corDe(a)}">${iniciais(a.name)}</span>
      <div class="due-tit">${esc(a.name)}<span class="cat">${ms.map(m => esc(m.txt)).join(' · ')}</span></div>
      <span class="due-v ${ms[0].cls}">${esc(ms[0].v)}</span>
      <button class="chk" data-msg="${a.id}" title="Enviar mensagem" aria-label="Enviar mensagem a ${esc(a.name)}">💬</button></li>`).join('')
    || '<li class="vazio" style="display:block">Tudo em dia — nenhum aluno precisa de atenção agora. 🎉</li>';
  let feitosHoje = 0, comTreino = 0, check = 0, perdido = 0;
  as.forEach(a => {
    const p = planoDoDia(a, HOJE); const lg = a.log[HOJE] || { w: [], n: [] };
    if (p.some(x => x.kind === 'w')) comTreino++;
    if (lg.w.length) feitosHoje++;
    check += lg.w.length + lg.n.length; perdido += Math.max(0, pesoInicial(a) - pesoAtual(a));
  });
  $('#k-hoje').textContent = `${feitosHoje}/${comTreino}`;
  $('#k-hoje-n').textContent = 'alunos com treino hoje';
  $('#k-check').textContent = check;
  $('#k-peso').textContent = num(perdido, 1) + ' kg';
  $('#k-receita').textContent = num(as.length * 7, 2) + ' €';

  $('#lista-alunos').innerHTML = as.map(a => {
    const ad = aderencia(a);
    return `<div class="aluno" data-abrir="${a.id}"><span class="ini" style="background:${corDe(a)}">${iniciais(a.name)}</span>
      <div class="aluno-nome">${esc(a.name)}<small>${esc(a.goal)} · <span class="priv">${kg(pesoAtual(a))}</span> · ${esc(a.smartwatch.lastSync)}</small></div>
      <div class="barra ${barraCls(ad)}"><i style="width:${ad}%"></i></div>
      <span class="pct ${ad >= 80 ? 'pos' : ad >= 60 ? 'warn' : 'neg'}">${ad}%</span></div>`;
  }).join('') || '<div class="vazio">Ainda sem alunos. Envie seu código de convite na aba Convites.</div>';

  graficoBarras($('#g-ader'), as.map(a => ({ lbl: a.name.split(' ')[0], v: aderencia(a), cur: true })), { fmt: v => v + '%' });
  const vol = []; for (let i = 6; i >= 0; i--) { const d = addDias(HOJE, -i); vol.push({ lbl: DIAS_SEMANA[diaSemana(d)], v: as.reduce((s, a) => s + volumeDia(a, d), 0), cur: i === 0 }); }
  graficoBarras($('#g-vol'), vol, { fmt: v => v >= 1000 ? num(v / 1000, 1) + 't' : num(v) });
}

// ---------- PRESCREVER ----------
function diasSelecionados() { return $$('#dias-ex button.on').map(b => +b.dataset.d); }
function pintarDias(ds) { $('#dias-ex').innerHTML = [1, 2, 3, 4, 5, 6, 0].map(d => `<button type="button" data-d="${d}" class="${ds.includes(d) ? 'on' : ''}">${DIAS_SEMANA[d]}</button>`).join(''); }
function renderPrescrever() {
  const al = sel(); if (!al) { $('#plano-ex').innerHTML = '<div class="vazio">Sem alunos vinculados.</div>'; return; }
  $('#plano-sub').textContent = `${al.workouts.length} exercícios · ${al.goal}`;
  $('#plano-ex').innerHTML = al.workouts.map(w => `<div class="ex">
      <div class="ex-ill" data-ex="${w.id}" title="Ver execução">${EXERCISE_SVGS[w.svg] || EXERCISE_SVGS.generico}</div>
      <div><h4>${esc(w.name)}</h4><div class="det">${esc(w.muscle)} · ${w.sets}×${esc(w.reps)}${w.weight ? ' · ' + kg(w.weight) : ''} · ${esc(w.time || '')}</div>
        <div class="evo muted">${(w.days || []).slice().sort((a, b) => ((a || 7) - (b || 7))).map(d => DIAS_SEMANA[d]).join(' · ') || 'sem dia definido'}</div></div>
      <div class="ex-acoes" style="grid-auto-flow:column"><button class="btn btn-sm" data-editar="${w.id}">✏️ Editar</button><button class="icon-btn" data-apagar="${w.id}" title="Remover" aria-label="Remover">🗑</button></div></div>`).join('')
    || '<div class="vazio">Plano vazio. Adicione o primeiro exercício acima.</div>';
  $('#plano-nutri').innerHTML = al.nutrition.slice().sort((a, b) => a.time.localeCompare(b.time)).map(n => `<li>
      <div class="due-day"><b>${esc(n.time)}</b><small>${n.type === 'Suplemento' ? 'supl.' : 'refeição'}</small></div>
      <div class="due-tit">${esc(n.title)}<span class="cat">${esc(n.details)}</span></div>
      <span class="due-v ${n.type === 'Suplemento' ? 'supl' : 'refeicao'}">${esc(n.type)}</span>
      <button class="icon-btn" data-apagar-n="${n.id}" title="Remover" aria-label="Remover">🗑</button></li>`).join('') || '<li class="vazio" style="display:block">Sem refeições.</li>';
}
function limparFormEx() {
  editEx = null; const f = $('#form-ex'); f.reset(); pintarDias([1, 3, 5]);
  $('#form-ex-tit').textContent = 'Novo exercício'; $('#ex-salvar').textContent = 'Adicionar ao plano'; $('#ex-cancelar').hidden = true;
}
function editarEx(id) {
  const w = sel().workouts.find(x => x.id === id); if (!w) return; editEx = id; const f = $('#form-ex').elements;
  ['name', 'muscle', 'svg', 'sets', 'reps', 'weight', 'time', 'tips'].forEach(k => { f[k].value = w[k] ?? ''; });
  pintarDias(w.days || []);
  $('#form-ex-tit').textContent = 'Editar exercício'; $('#ex-salvar').textContent = 'Salvar alterações'; $('#ex-cancelar').hidden = false;
  $('#card-form-ex').scrollIntoView({ behavior: 'smooth', block: 'center' });
}

// ---------- RELATÓRIOS ----------
function renderRelatorios() {
  const al = sel(); if (!al) return; const s = serieRelatorio(al, periodo); const dias = DIAS_PERIODO[periodo];
  $('#r-ader').textContent = aderencia(al, dias) + '%';
  $('#r-treinos').textContent = treinosFeitos(al, dias);
  $('#r-sono').textContent = num(mediaWatch(al, dias, 'sleep'), 1) + ' h';
  const d = pesoAtual(al) - pesoInicial(al); const rp = $('#r-peso');
  rp.textContent = (d > 0 ? '+' : '') + num(d, 1) + ' kg'; rp.className = 'priv ' + (d <= 0 ? 'pos' : 'neg');
  graficoBarras($('#r-g-vol'), s.map(x => ({ lbl: x.lbl, v: x.vol, cur: x.cur })), { fmt: v => v >= 1000 ? num(v / 1000, 1) + 't' : num(v), cor: corDe(al) });
  graficoBarras($('#r-g-ader'), s.map(x => ({ lbl: x.lbl, v: x.ad, cur: x.cur })), { fmt: v => v + '%', cor: 'var(--info)' });
}

// ---------- CONVITES ----------
function renderConvites() {
  const t = state.trainer; const p = t.pending;
  $('#pedidos-sub').textContent = p.length ? `${p.length} aguardando resposta` : '';
  $('#pedidos').innerHTML = p.map(r => `<li><span class="ini" style="background:var(--muted)">${iniciais(r.name)}</span>
      <div class="due-tit">${esc(r.name)}<span class="cat">${esc(r.goal)} · ${esc(r.date)}</span></div>
      <span style="display:flex;gap:6px"><button class="btn btn-primary btn-sm" data-aceitar="${r.id}">Aceitar</button><button class="btn btn-sm" data-recusar="${r.id}">Recusar</button></span></li>`).join('')
    || '<li class="vazio" style="display:block">Nenhum pedido pendente.</li>';
  $('#pin-grande').textContent = t.pin;
  $('#pin-wa').href = 'https://wa.me/?text=' + encodeURIComponent(`Olá! Baixe o VitaPulse e use meu código ${t.pin} para treinarmos juntos. — ${t.name}`);
  const f = $('#form-trainer').elements; ['name', 'cref', 'pin'].forEach(k => { if (document.activeElement !== f[k]) f[k].value = t[k]; });
}

// ---------- Kango ----------
function montarKangoPersonal() {
  const as = alunos(); const media = as.length ? Math.round(as.reduce((s, a) => s + aderencia(a), 0) / as.length) : 0;
  const avisos = [];
  if (state.trainer.pending.length) avisos.push({ ico: '📩', txt: `${state.trainer.pending.length} pedido(s) de novos alunos aguardando resposta.` });
  as.forEach(a => { const m = motivos(a)[0]; if (m) avisos.push({ ico: '⚠️', txt: `<b>${esc(a.name.split(' ')[0])}</b>: ${esc(m.txt.charAt(0).toLowerCase() + m.txt.slice(1))}.` }); });
  const top = as.slice().sort((a, b) => aderencia(b) - aderencia(a))[0];
  montarKango({
    saudacao: `${saudacaoHora()}, ${state.trainer.name.split(' ')[0]}!`,
    subtitulo: `Kango, seu assistente · ${hojeExtenso()}`,
    status: estadoAderencia(media), linha: { rotulo: 'Aderência média', pct: media }, avisos: avisos.slice(0, 4),
    chips: [{ ico: '📉', lbl: 'Quem está falhando?', q: 'Quem está com aderência baixa?' }, { ico: '🏆', lbl: 'Destaque da semana', q: 'Quem é o destaque da semana?' }, { ico: '🏋️', lbl: 'Sugerir progressão', q: 'Sugira progressão de carga' }],
    inicial: 'Resumi o dia dos seus alunos acima. Me pergunte quem precisa de atenção ou peça sugestões de progressão.',
    responder: q => {
      const t = q.toLowerCase();
      if (/baix|falh|atenç|risco/.test(t)) { const r = as.filter(a => aderencia(a) < 70); return r.length ? `Com aderência abaixo de 70%: ${r.map(a => `<b>${esc(a.name)}</b> (${aderencia(a)}%)`).join(', ')}. Sugiro uma mensagem curta de incentivo e reduzir o volume desta semana.` : 'Ninguém abaixo de 70% esta semana. 👏'; }
      if (/destaq|melhor/.test(t)) return top ? `<b>${esc(top.name)}</b>, com ${aderencia(top)}% de aderência e ${num(Math.max(0, pesoInicial(top) - pesoAtual(top)), 1)} kg perdidos. Vale um elogio!` : 'Ainda sem alunos.';
      if (/progress|carga|subir/.test(t)) { const a = top; if (!a) return 'Ainda sem alunos.'; const w = a.workouts.find(x => x.weight); return w ? `${esc(a.name.split(' ')[0])} completou bem ${esc(w.name)} (${kg(w.weight)}). Sugiro subir 2,5 kg (≈${Math.round(2.5 / w.weight * 100)}%) mantendo as repetições.` : 'Sem cargas registradas para sugerir.'; }
      return `A equipe está com ${media}% de aderência média em ${as.length} alunos.`;
    }
  });
}

// ---------- Orquestração ----------
function renderTudo() {
  renderTopo();
  const v = vistaAtual;
  if (v === 'alunos') renderAlunos();
  if (v === 'prescrever') renderPrescrever();
  if (v === 'avaliacoes' && sel()) renderMedidas(sel(), 'p');
  if (v === 'relatorios') renderRelatorios();
  if (v === 'convites') renderConvites();
}
function abrirAluno(id) { selId = id; irPara('relatorios', renderTudo); }

document.addEventListener('DOMContentLoaded', () => {
  aplicarTema();
  $('#view-avaliacoes').innerHTML = htmlMedidas('p');
  ligarFormMedidas($('#p-form-medidas'), sel, renderTudo);
  pintarDias([1, 3, 5]);

  document.body.addEventListener('click', e => {
    const t = e.target;
    const m = t.closest('[data-msg]'); if (m) { e.stopPropagation(); const a = state.students[m.dataset.msg]; return window.open('https://wa.me/?text=' + encodeURIComponent(`Olá ${a.name.split(' ')[0]}! Vi que a semana está puxada. Bora retomar hoje? Ajustei o treino para ficar mais curto. 💪 — ${state.trainer.name}`), '_blank'); }
    const ab = t.closest('[data-abrir]'); if (ab) return abrirAluno(ab.dataset.abrir);
    const ex = t.closest('[data-ex]'); if (ex) return abrirExecucao(sel().workouts.find(x => x.id === ex.dataset.ex));
    const ed = t.closest('[data-editar]'); if (ed) return editarEx(ed.dataset.editar);
    const ap = t.closest('[data-apagar]'); if (ap) { const al = sel(); const w = al.workouts.find(x => x.id === ap.dataset.apagar); if (confirm(`Remover "${w.name}" do plano de ${al.name}?`)) { al.workouts = al.workouts.filter(x => x !== w); salvar(); renderTudo(); } return; }
    const an = t.closest('[data-apagar-n]'); if (an) { const al = sel(); al.nutrition = al.nutrition.filter(x => x.id !== an.dataset.apagarN); salvar(); return renderTudo(); }
    const ac = t.closest('[data-aceitar]'); if (ac) {
      const tr = state.trainer; const r = tr.pending.find(x => x.id === ac.dataset.aceitar); tr.pending = tr.pending.filter(x => x !== r);
      const id = 'stu' + Date.now(); state.students[id] = novoAluno(id, r.name, r.goal, { since: HOJE, smartwatch: { device: 'Sem relógio', steps: 0, restingHr: 0, sleepHours: 0, hrv: 0, lastSync: 'nunca' }, measurements: [] });
      state.students[id].log[HOJE] = { w: [], n: [] };
      salvar(); renderTudo(); montarKangoPersonal(); return toast(`${r.name} adicionado(a) ✓ — monte o plano em Prescrever`);
    }
    const rc = t.closest('[data-recusar]'); if (rc) { state.trainer.pending = state.trainer.pending.filter(x => x.id !== rc.dataset.recusar); salvar(); renderTudo(); return montarKangoPersonal(); }
    const dd = t.closest('#dias-ex button'); if (dd) return dd.classList.toggle('on');
    if (t.closest('[data-csv]')) return csvMedidas(sel());
  });

  $('#sel-aluno').addEventListener('change', e => { selId = e.target.value; limparFormEx(); renderTudo(); });
  $('#btn-tema').addEventListener('click', alternarTema);
  $('#btn-privado').addEventListener('click', alternarPrivado);
  const copiarPin = () => { navigator.clipboard?.writeText(state.trainer.pin).then(() => toast('Código copiado ✓'), () => toast(state.trainer.pin)); };
  $('#btn-pin').addEventListener('click', copiarPin);
  $('#pin-copiar').addEventListener('click', copiarPin);
  $('#btn-novo-ex').addEventListener('click', () => { irPara('prescrever', renderTudo); limparFormEx(); setTimeout(() => $('#form-ex').elements.name.focus(), 50); });
  $('#ex-cancelar').addEventListener('click', limparFormEx);

  $('#form-ex').addEventListener('submit', e => {
    e.preventDefault(); const f = e.target.elements; const al = sel(); if (!al) return;
    const dados = { name: f.name.value.trim(), muscle: f.muscle.value, svg: f.svg.value, sets: +f.sets.value || 3, reps: f.reps.value.trim() || '10', weight: +f.weight.value || 0, time: f.time.value || '18:00', days: diasSelecionados(), tips: f.tips.value.trim() };
    if (!dados.days.length) return toast('Escolha pelo menos um dia da semana');
    if (editEx) { const w = al.workouts.find(x => x.id === editEx); if (w.weight !== dados.weight) dados.prevWeight = w.weight; Object.assign(w, dados); toast('Exercício atualizado ✓'); }
    else { al.workouts.push({ id: 'w' + Date.now(), prevWeight: dados.weight, ...dados }); toast(`Adicionado ao plano de ${al.name.split(' ')[0]} ✓`); }
    salvar(); limparFormEx(); renderTudo();
  });
  $('#form-nutri').addEventListener('submit', e => {
    e.preventDefault(); const f = e.target.elements; const al = sel(); if (!al) return;
    al.nutrition.push({ id: 'n' + Date.now(), type: f.type.value, time: f.time.value, title: f.title.value.trim(), details: f.details.value.trim() });
    salvar(); e.target.reset(); f.time.value = '12:00'; renderTudo(); toast('Adicionado ✓');
  });
  $('#form-trainer').addEventListener('submit', e => {
    e.preventDefault(); const f = e.target.elements; const t = state.trainer;
    t.name = f.name.value.trim() || t.name; t.cref = f.cref.value.trim(); t.pin = f.pin.value.trim().toUpperCase() || t.pin;
    salvar(); renderTudo(); montarKangoPersonal(); toast('Perfil salvo ✓');
  });
  $('#periodos').addEventListener('click', e => {
    const b = e.target.closest('[data-p]'); if (!b) return; periodo = b.dataset.p;
    $$('#periodos button').forEach(x => x.classList.toggle('on', x === b)); renderRelatorios();
  });
  $('#exp-csv').addEventListener('click', () => csvMedidas(sel()));
  $('#btn-reset').addEventListener('click', () => { if (confirm('Voltar aos dados de demonstração? Isto apaga as alterações feitas.')) resetState(); });

  ligarAbas(renderTudo);
  montarKangoPersonal();
});
