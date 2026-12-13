// VitaPulse — versão Personal Trainer
exigirModo('trainer');
const alunos = () => Object.values(state.students).sort((a, b) => a.name.localeCompare(b.name));
let selId = null;
let periodo = 'semana';
let editEx = null;
const sel = () => state.students[selId] || alunos()[0];
const TITULOS = { alunos: 'Visão geral', conta: 'Alunos & conta' };
const CORES = ['#0a9d6a', '#2d7ff9', '#f0a020', '#7a1fd6', '#e0474c', '#13a8c2'];
const corDe = al => CORES[Object.keys(state.students).indexOf(al.id) % CORES.length];

function renderTopo() {
  const as = alunos(); const media = as.length ? Math.round(as.reduce((s, a) => s + aderencia(a), 0) / as.length) : 0;
  $('#sb-alunos').textContent = as.length;
  $('#sb-ader').textContent = media + '%';
  $('#sb-pedidos').textContent = `${as.filter(a => (a.log[HOJE] || { w: [] }).w.length).length} de ${as.length}`;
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
  const r = []; const ad = aderencia(al); const hj = al.watch[HOJE] || {};
  if (!al.workouts.length) return [{ txt: 'Ainda sem treino prescrito', v: 'montar treino', cls: 'warn' }];
  if (temPlano(al) && ad < 70) r.push({ txt: `Aderência de ${ad}%`, v: `${ad}%`, cls: 'neg' });
  // treinos planejados que falharam, a contar de ontem para trás (dias de descanso não contam)
  let falt = 0;
  for (let i = 1; i <= 21; i++) {
    const d = addDias(HOJE, -i); if (d < (al.since || "")) break; if (!al.workouts.some(w => (w.days || []).includes(diaSemana(d)))) continue;
    if ((al.log[d] || { w: [] }).w.length) break; falt++;
  }
  if (falt >= 2) r.push({ txt: `faltou a ${falt} treinos seguidos`, v: `${falt} faltas`, cls: 'warn' });
  if (hj.sleep && hj.sleep < 6.5) r.push({ txt: `Dormiu ${num(hj.sleep, 1)} h${hj.hrv ? ' · HRV ' + hj.hrv + ' ms' : ''}`, v: `${num(hj.sleep, 1)} h sono`, cls: 'warn' });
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
    || `<li class="vazio" style="display:block">${as.length ? 'Tudo em dia — nenhum aluno precisa de atenção agora. 🎉' : 'Quando tiver alunos, quem precisar de atenção aparece aqui.'}</li>`;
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
  const mes = HOJE.slice(0, 7);
  $('#k-receita').textContent = as.reduce((n, a) => n + a.measurements.filter(m => m.date.startsWith(mes)).length, 0);

  $('#lista-alunos').innerHTML = as.map(a => {
    const ad = aderencia(a);
    return `<div class="aluno" data-abrir="${a.id}"><span class="ini" style="background:${corDe(a)}">${iniciais(a.name)}</span>
      <div class="aluno-nome">${esc(a.name)}<small>${esc(a.goal)} · <span class="priv">${pesoAtual(a) ? kg(pesoAtual(a)) : 'sem peso'}</span> · ${ultimaAtividade(a)}</small></div>
      <div class="barra ${barraCls(ad)}"><i style="width:${ad}%"></i></div>
      <span class="pct ${!temPlano(a) ? 'muted' : ad >= 80 ? 'pos' : ad >= 60 ? 'warn' : 'neg'}">${temPlano(a) ? ad + '%' : '—'}</span></div>`;
  }).join('') || '<div class="vazio">Ainda sem alunos. <button class="linkbtn" data-goto="conta">Cadastrar o primeiro</button></div>';

  graficoBarras($('#g-ader'), as.map(a => ({ lbl: a.name.split(' ')[0], v: aderencia(a), cur: true })), { fmt: v => v + '%' });
  const vol = []; for (let i = 6; i >= 0; i--) { const d = addDias(HOJE, -i); vol.push({ lbl: DIAS_SEMANA[diaSemana(d)], v: as.reduce((s, a) => s + volumeDia(a, d), 0), cur: i === 0 }); }
  graficoBarras($('#g-vol'), vol, { fmt: v => v >= 1000 ? num(v / 1000, 1) + 't' : num(v) });
}

function ultimaAtividade(al) {
  if (!state.demo && !al.linked) return 'ainda não entrou no app';
  for (let i = 0; i <= 60; i++) { const d = addDias(HOJE, -i); const lg = al.log[d]; if ((lg && (lg.w.length || lg.n.length)) || al.watch[d]) return i === 0 ? 'ativo hoje' : i === 1 ? 'ativo ontem' : `ativo há ${i} dias`; }
  return 'sem registros';
}

// ---------- PRESCREVER ----------
function diasSelecionados() { return $$('#dias-ex button.on').map(b => +b.dataset.d); }
function pintarDias(ds) { $('#dias-ex').innerHTML = [1, 2, 3, 4, 5, 6, 0].map(d => `<button type="button" data-d="${d}" class="${ds.includes(d) ? 'on' : ''}">${DIAS_SEMANA[d]}</button>`).join(''); }
function renderPrescrever() {
  const al = sel(); if (!al) { $('#plano-ex').innerHTML = '<div class="vazio">Cadastre um aluno em <button class="linkbtn" data-goto="conta">Alunos &amp; conta</button> para montar o plano.</div>'; $('#plano-nutri').innerHTML = ''; return; }
  $('#plano-sub').textContent = `${al.workouts.length} exercícios · ${al.goal}`;
  $('#plano-ex').innerHTML = al.workouts.map(w => `<div class="ex">
      <div class="ex-ill" data-ex="${w.id}" title="Ver execução">${EXERCISE_SVGS[w.svg] || EXERCISE_SVGS.generico}</div>
      <div><h4>${esc(w.name)}</h4><div class="det">${detalheEx(w)} · ${esc(w.time || '')}</div>
        <div class="evo muted">${(w.days || []).slice().sort((a, b) => ((a || 7) - (b || 7))).map(d => DIAS_SEMANA[d]).join(' · ') || 'sem dia definido'}</div></div>
      <div class="ex-acoes" style="grid-auto-flow:column"><button class="btn btn-sm" data-editar="${w.id}">✏️ Editar</button><button class="icon-btn" data-apagar="${w.id}" title="Remover" aria-label="Remover">🗑</button></div></div>`).join('')
    || '<div class="vazio">Plano vazio. Adicione o primeiro exercício acima.</div>';
  $('#p-dieta-metas').innerHTML = al.dieta ? htmlMetasDieta(al) : '';
  $('#plano-nutri').innerHTML = al.nutrition.slice().sort((a, b) => a.time.localeCompare(b.time)).map(n => `<li>
      <div class="due-day"><b>${esc(n.time)}</b><small>${n.type === 'Suplemento' ? 'supl.' : 'refeição'}</small></div>
      <div class="due-tit">${esc(n.title)}<span class="cat">${esc(n.details)}</span></div>
      <span class="due-v ${n.type === 'Suplemento' ? 'supl' : 'refeicao'}">${esc(n.type)}</span>
      <button class="icon-btn" data-apagar-n="${n.id}" title="Remover" aria-label="Remover">🗑</button></li>`).join('') || '<li class="vazio" style="display:block">Sem refeições.</li>';
}
function limparFormEx() {
  editEx = null; const f = $('#form-ex'); f.reset(); f.elements.svg.value = 'generico'; pintarDias([1, 3, 5]);
  $('#form-ex-tit').textContent = 'Novo exercício'; $('#ex-salvar').textContent = 'Adicionar ao plano'; $('#ex-cancelar').hidden = true;
}
function editarEx(id) {
  const w = sel().workouts.find(x => x.id === id); if (!w) return; editEx = id; const f = $('#form-ex').elements;
  preencherFormEx($('#form-ex'), Object.assign({ rest: '' }, w));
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

// ---------- ALUNOS & CONTA ----------
function renderConta() {
  const t = state.trainer; const as = alunos();
  $('#aviso-nuvem').hidden = state.demo || cloudConfigurada();
  $('#lista-acessos').innerHTML = as.map(a => `<li>
      <span class="ini" style="background:${corDe(a)}">${iniciais(a.name)}</span>
      <div class="due-tit">${esc(a.name)}<span class="cat">${esc(a.goal || '')} · ${a.linked ? '✓ conectado no app' : 'aguardando entrar com o código'}</span></div>
      <span style="display:flex;gap:6px;align-items:center"><button class="btn btn-sm ${a.linked ? '' : 'btn-primary'}" data-codigo="${a.id}">🔑 ${a.linked ? 'Novo código' : 'Código de acesso'}</button><button class="icon-btn" data-remover="${a.id}" title="Remover aluno" aria-label="Remover ${esc(a.name)}">🗑</button></span></li>`).join('')
    || '<li class="vazio" style="display:block">Ainda sem alunos. Cadastre o primeiro acima.</li>';
  const f = $('#form-trainer').elements; ['name', 'cref'].forEach(k => { if (document.activeElement !== f[k]) f[k].value = t[k] || ''; });
  $('#conta-estado').innerHTML = state.demo ? 'demonstração' : state.cloud ? chipNuvem() : 'só neste aparelho';
  $('#btn-outro-aparelho').hidden = state.demo || !cloudConfigurada();
}
function mostrarCodigo(titulo, sid, msgWhats) {
  if (state.demo) return toast('Na demonstração não há códigos. Crie sua conta para convidar alunos.');
  if (!cloudConfigurada()) return toast('Os códigos de acesso funcionam assim que a nuvem do VitaPulse for ativada.');
  if (!state.cloud) return toast('Conectando à nuvem… tente de novo em instantes.');
  abrirModal(`<div class="card-head"><h3>${esc(titulo)}</h3><button class="icon-btn" data-x aria-label="Fechar">✕</button></div>
    <div class="convite" id="conv"><div class="muted">Gerando código…</div></div>`, m => {
    nuvemGerarCodigo(sid).then(({ code, exp }) => {
      const url = APP_URL + '?c=' + code; const c = fmtCode(code);
      const validade = new Date(exp).toLocaleDateString('pt-BR', { day: 'numeric', month: 'long' });
      $('#conv', m).innerHTML = `<div class="qr" id="qr"></div><div class="codigo">${c}</div>
        <p class="muted small" style="margin:0">Aponte a câmera do celular para o QR ou abra <b>${esc(APP_URL.replace(/^https?:\/\//, ''))}</b> e digite o código. Válido até ${validade}.</p>
        <div style="display:flex;gap:8px;flex-wrap:wrap;justify-content:center"><button class="btn btn-sm" id="c-copiar">📋 Copiar link</button><a class="btn btn-sm btn-primary" target="_blank" rel="noopener" href="https://wa.me/?text=${encodeURIComponent(msgWhats(c, url))}">💬 Enviar por WhatsApp</a></div>`;
      desenharQR($('#qr', m), url);
      $('#c-copiar', m).addEventListener('click', () => navigator.clipboard?.writeText(url).then(() => toast('Link copiado ✓'), () => toast(url)));
    }).catch(err => { $('#conv', m).innerHTML = `<p class="muted">${esc(mensagemErroNuvem(err))}</p>`; console.warn(err); });
  });
}

// ---------- Kango ----------
function montarKangoPersonal() {
  const as = alunos(); const media = as.length ? Math.round(as.reduce((s, a) => s + aderencia(a), 0) / as.length) : 0;
  const avisos = [];
  if (!as.length) avisos.push({ ico: '👋', txt: 'Comece cadastrando seu primeiro aluno em <b>Alunos &amp; conta</b>.' });
  const semApp = as.filter(a => !a.linked && !state.demo); if (semApp.length) avisos.push({ ico: '🔑', txt: `${semApp.length} aluno(s) ainda sem entrar no app. Envie o código de acesso.` });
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
  if (v === 'conta') renderConta();
}
function abrirAluno(id) { selId = id; irPara('relatorios', renderTudo); }

document.addEventListener('DOMContentLoaded', () => {
  aplicarTema(); faixaDemo();
  window.aoMudarNuvem = () => { renderTudo(); montarKangoPersonal(); };
  $('#view-avaliacoes').innerHTML = htmlMedidas('p');
  ligarFormMedidas($('#p-form-medidas'), sel, renderTudo);
  pintarDias([1, 3, 5]);
  prepararFormEx($('#form-ex'));
  const daBiblioteca = () => abrirBiblioteca(ex => {
    preencherFormEx($('#form-ex'), treinoDaBiblioteca(ex));
    $('#card-form-ex').scrollIntoView({ behavior: 'smooth', block: 'start' });
    toast(`${ex.n}: ajuste carga e dias e adicione ao plano`);
  });
  $('#btn-biblioteca').addEventListener('click', daBiblioteca);
  $('#btn-programas').addEventListener('click', () => { const al = sel(); if (!al) return toast('Cadastre um aluno primeiro'); abrirProgramas(al, p => { renderTudo(); toast(`${p.nome} aplicado ao plano de ${al.name.split(' ')[0]} ✓`); }, { para: al.name.split(' ')[0] }); });
  $('#btn-compras').addEventListener('click', () => { const al = sel(); if (al) abrirListaCompras(al); });
  $('#btn-dieta').addEventListener('click', () => { const al = sel(); if (!al) return toast('Cadastre um aluno primeiro'); abrirGeradorDieta(al, d => { renderTudo(); toast(`Plano de ${num(d.tot.kcal)} kcal enviado a ${al.name.split(' ')[0]} ✓`); }, { para: al.name.split(' ')[0] }); });

  document.body.addEventListener('click', e => {
    const t = e.target;
    const m = t.closest('[data-msg]'); if (m) { e.stopPropagation(); const a = state.students[m.dataset.msg]; return window.open('https://wa.me/?text=' + encodeURIComponent(`Olá ${a.name.split(' ')[0]}! Vi que a semana está puxada. Bora retomar hoje? Ajustei o treino para ficar mais curto. 💪 — ${state.trainer.name}`), '_blank'); }
    const ab = t.closest('[data-abrir]'); if (ab) return abrirAluno(ab.dataset.abrir);
    const g = t.closest('[data-goto]'); if (g) return irPara(g.dataset.goto, renderTudo);
    const ex = t.closest('[data-ex]'); if (ex) return abrirExecucao(sel().workouts.find(x => x.id === ex.dataset.ex));
    const ed = t.closest('[data-editar]'); if (ed) return editarEx(ed.dataset.editar);
    const ap = t.closest('[data-apagar]'); if (ap) { const al = sel(); const w = al.workouts.find(x => x.id === ap.dataset.apagar); if (confirm(`Remover "${w.name}" do plano de ${al.name}?`)) { al.workouts = al.workouts.filter(x => x !== w); salvar(); renderTudo(); } return; }
    const an = t.closest('[data-apagar-n]'); if (an) { const al = sel(); al.nutrition = al.nutrition.filter(x => x.id !== an.dataset.apagarN); salvar(); return renderTudo(); }
    const cd = t.closest('[data-codigo]'); if (cd) { const a = state.students[cd.dataset.codigo]; return mostrarCodigo(`Acesso de ${a.name.split(' ')[0]}`, a.id, (c, url) => `Olá ${a.name.split(' ')[0]}! Montei seu treino no VitaPulse. Abra ${url} (ou entre com o código ${c}) para começar. 💪 — ${state.trainer.name}`); }
    const rm = t.closest('[data-remover]'); if (rm) { const a = state.students[rm.dataset.remover]; if (confirm(`Remover ${a.name}? O plano, as medidas e o histórico dele serão apagados.`)) { delete state.students[a.id]; salvar(); renderTudo(); montarKangoPersonal(); } return; }
    const dd = t.closest('#dias-ex button'); if (dd) return dd.classList.toggle('on');
    if (t.closest('[data-csv]')) return csvMedidas(sel());
  });

  $('#sel-aluno').addEventListener('change', e => { selId = e.target.value; limparFormEx(); renderTudo(); });
  $('#btn-tema').addEventListener('click', alternarTema);
  $('#btn-privado').addEventListener('click', alternarPrivado);
  $('#btn-pin').addEventListener('click', () => { irPara('conta', renderTudo); setTimeout(() => $('#form-aluno').elements.name.focus(), 50); });
  $('#btn-outro-aparelho').addEventListener('click', () => mostrarCodigo('Conectar outro aparelho seu', TRAINER_SID, (c, url) => `Código VitaPulse: ${c} — ${url}`));
  $('#form-aluno').addEventListener('submit', e => {
    e.preventDefault(); const f = e.target.elements; const id = 's' + rcode(10).toLowerCase();
    const al = novoAluno(id, f.name.value.trim(), f.goal.value, { heightCm: +f.heightCm.value || 0, goalWeight: +f.goalWeight.value || 0 });
    if (+f.weight.value) al.measurements.push({ date: HOJE, weight: +f.weight.value });
    state.students[id] = al; selId = id; salvar(); e.target.reset(); renderTudo(); montarKangoPersonal();
    toast(`${al.name.split(' ')[0]} cadastrado(a) ✓ — monte o treino em Prescrever`);
  });
  $('#btn-novo-ex').addEventListener('click', () => { irPara('prescrever', renderTudo); limparFormEx(); if (sel()) daBiblioteca(); });
  $('#ex-cancelar').addEventListener('click', limparFormEx);

  $('#form-ex').addEventListener('submit', e => {
    e.preventDefault(); const f = e.target.elements; const al = sel(); if (!al) return;
    const dados = { name: f.name.value.trim(), muscle: f.muscle.value, svg: f.svg.value, sets: +f.sets.value || 3, reps: f.reps.value.trim() || '10', weight: +f.weight.value || 0, time: f.time.value || '18:00', rest: +f.rest.value || 0, days: diasSelecionados(), tips: f.tips.value.trim() };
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
    t.name = f.name.value.trim() || t.name; t.cref = f.cref.value.trim();
    salvar(); renderTudo(); montarKangoPersonal(); toast('Perfil salvo ✓');
  });
  $('#periodos').addEventListener('click', e => {
    const b = e.target.closest('[data-p]'); if (!b) return; periodo = b.dataset.p;
    $$('#periodos button').forEach(x => x.classList.toggle('on', x === b)); renderRelatorios();
  });
  $('#exp-csv').addEventListener('click', () => csvMedidas(sel()));
  $('#btn-reset').addEventListener('click', () => {
    if (!confirm(state.demo ? 'Sair da demonstração?' : state.cloud ? 'Sair da conta neste aparelho? Os dados continuam na nuvem; para voltar, gere um código em outro aparelho seu.' : 'Sair? Os alunos e planos guardados só neste aparelho serão apagados.')) return;
    nuvemSair().finally(() => resetState('index.html?novo'));
  });

  ligarAbas(renderTudo);
  montarKangoPersonal();
  // conta criada sem internet (ou antes de a nuvem existir): cria-a na nuvem agora
  if (!state.demo && !state.cloud && cloudConfigurada()) nuvemCriarPersonal().then(nuvemArrancar).catch(e => console.warn('[VitaPulse nuvem]', e));
  else nuvemArrancar();
});
