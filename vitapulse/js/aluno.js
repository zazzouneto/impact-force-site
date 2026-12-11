// VitaPulse — versão Aluno
const eu = () => state.students[state.me];
let diaSel = HOJE;
let periodo = 'semana';
const TITULOS = { medidas: 'Peso & medidas', relatorios: 'Relatórios', perfil: 'Perfil' };

function renderTopo() {
  const al = eu(); const p = pesoAtual(al); const falta = p - al.goalWeight;
  $('#sb-peso').textContent = kg(p);
  $('#sb-meta-lbl').textContent = `Meta ${kg(al.goalWeight)}`;
  $('#sb-meta').textContent = Math.abs(falta) < 0.05 ? 'Atingida 🎉' : `faltam ${num(Math.abs(falta), 1)} kg`;
  $('#sb-ader').textContent = aderencia(al) + '%';
  $('#dia-lbl').textContent = rotuloDia(diaSel);
  $('#dia-seg').disabled = diaSel >= HOJE;
}

// ---------- HOJE ----------
function itemLi(x, comCheck = true) {
  const it = x.item;
  if (x.kind === 'w') {
    return `<li class="${x.done ? 'feito' : ''} clicavel" data-ex="${it.id}">
      <div class="due-day"><b>${x.time}</b><small>treino</small></div>
      <div class="due-tit">${esc(it.name)}<span class="cat">${esc(it.muscle)}</span></div>
      <span class="due-v treino">${it.sets}×${esc(it.reps)}${it.weight ? ' · ' + kg(it.weight) : ''}</span>
      ${comCheck ? `<button class="chk ${x.done ? 'on' : ''}" data-tog="w:${it.id}" aria-label="Marcar como feito">${x.done ? '✓' : ''}</button>` : ''}</li>`;
  }
  const sup = it.type === 'Suplemento';
  return `<li class="${x.done ? 'feito' : ''}">
    <div class="due-day"><b>${esc(it.time)}</b><small>${sup ? 'supl.' : 'refeição'}</small></div>
    <div class="due-tit">${esc(it.title)}<span class="cat">${esc(it.details)}</span></div>
    <span class="due-v ${sup ? 'supl' : 'refeicao'}">${sup ? 'Suplemento' : 'Refeição'}</span>
    ${comCheck ? `<button class="chk ${x.done ? 'on' : ''}" data-tog="n:${it.id}" aria-label="Marcar como feito">${x.done ? '✓' : ''}</button>` : ''}</li>`;
}
function alternar(chave) {
  if (diaSel > HOJE) return;
  const [k, id] = chave.split(':'); const lg = logDe(eu(), diaSel); const arr = lg[k];
  const i = arr.indexOf(id); i >= 0 ? arr.splice(i, 1) : arr.push(id);
  salvar(); renderTudo();
}

function renderHoje() {
  const al = eu(); const plano = planoDoDia(al, diaSel); const feitos = plano.filter(x => x.done).length;
  $('#afazer-sub').textContent = plano.length ? `${feitos} de ${plano.length} feitos` : '';
  $('#lista-dia').innerHTML = plano.map(x => itemLi(x)).join('') || '<li class="vazio" style="display:block">Nada planejado para este dia.</li>';

  const sw = al.smartwatch; const w = diaSel === HOJE ? { steps: sw.steps, sleep: sw.sleepHours } : (al.watch[diaSel] || { steps: 0, sleep: 0 });
  const mp = mediaWatch(al, 7, 'steps'), ms = mediaWatch(al, 7, 'sleep');
  $('#k-passos').textContent = num(w.steps);
  $('#k-passos-n').innerHTML = `média 7 dias: ${num(mp)}`;
  $('#k-fc').textContent = sw.restingHr + ' bpm'; $('#k-fc-n').textContent = sw.restingHr <= 60 ? 'excelente' : 'normal';
  $('#k-sono').textContent = num(w.sleep, 1) + ' h';
  $('#k-sono-n').innerHTML = `<span class="${w.sleep >= ms ? 'pos' : 'neg'}">${w.sleep >= ms ? '▲' : '▼'} ${num(Math.abs(w.sleep - ms), 1)} h</span> vs média`;
  $('#k-hrv').textContent = sw.hrv + ' ms'; $('#k-hrv-n').textContent = sw.hrv >= 55 ? 'boa recuperação' : 'recuperação baixa';

  const vol = []; for (let i = 6; i >= 0; i--) { const d = addDias(diaSel, -i); vol.push({ lbl: DIAS_SEMANA[diaSemana(d)], v: volumeDia(al, d), cur: i === 0 }); }
  graficoBarras($('#g-volume'), vol, { fmt: v => v >= 1000 ? num(v / 1000, 1) + 't' : num(v) });
  const m = al.measurements.slice(-6);
  graficoLinha($('#g-peso'), [{ v: m.map(x => x.weight), cor: 'var(--brand)' }], m.map(x => rotuloData(x.date)), { meta: al.goalWeight });

  const ad = aderencia(al), pp = progressoPeso(al);
  const planSem = []; for (let i = 0; i < 7; i++) { const d = addDias(HOJE, -i); if (al.workouts.some(x => (x.days || []).includes(diaSemana(d)))) planSem.push(d); }
  const tf = planSem.filter(d => (al.log[d] || { w: [] }).w.length).length;
  const passosPct = Math.min(100, Math.round(mp / 10000 * 100));
  const metas = [
    { t: `Peso: ${kg(pesoInicial(al))} → ${kg(al.goalWeight)}`, p: pp, d: `${kg(pesoAtual(al))} hoje · ${num(Math.abs(pesoInicial(al) - pesoAtual(al)), 1)} kg já perdidos` },
    { t: 'Aderência semanal (meta 80%)', p: ad, d: `${ad}% do plano cumprido nos últimos 7 dias` },
    { t: 'Treinos da semana', p: planSem.length ? Math.round(tf / planSem.length * 100) : 0, d: `${tf} de ${planSem.length} dias de treino feitos` },
    { t: 'Passos diários (meta 10 000)', p: passosPct, d: `média de ${num(mp)} passos` }
  ];
  $('#metas').innerHTML = metas.map(x => `<div class="meta"><div class="meta-top"><span>${esc(x.t)}</span><b>${x.p}%</b></div><div class="barra ${barraCls(x.p)}"><i style="width:${x.p}%"></i></div><span class="muted small priv">${esc(x.d)}</span></div>`).join('');
  renderCardPersonal('#card-personal');
}

function renderCardPersonal(sel) {
  const al = eu(), t = state.trainer;
  $(sel).innerHTML = al.linked
    ? `<div class="card-head"><h3>Meu Personal</h3><span class="pill ok">vinculado</span></div>
       <div class="aluno" style="cursor:default;grid-template-columns:44px minmax(0,1fr) auto"><span class="ini">${iniciais(t.name)}</span>
       <div class="aluno-nome">${esc(t.name)}<small>${esc(t.cref)} · código ${esc(t.pin)}</small></div>
       <button class="btn btn-ghost btn-sm" data-desvincular>Desvincular</button></div>`
    : `<div class="card-head"><h3>Treinar com um Personal</h3><span class="pill alerta">modo autônomo</span></div>
       <p class="muted">Peça o código ao seu Personal (ex.: VP-2026) para ele acompanhar os seus treinos e medidas.</p>
       <form class="chat-in" data-vincular><input name="pin" placeholder="Código do Personal" required><button class="btn btn-primary">Vincular</button></form>`;
}

// ---------- TREINO ----------
function renderTreino() {
  const al = eu(); const dow = diaSemana(diaSel); const lg = al.log[diaSel] || { w: [] };
  const lista = al.workouts.filter(w => (w.days || []).includes(dow));
  $('#treino-tit').textContent = diaSel === HOJE ? 'Treino de hoje' : 'Treino de ' + rotuloDia(diaSel).split(',').pop().trim();
  $('#treino-sub').textContent = lista.length ? `${lista.filter(w => lg.w.includes(w.id)).length} de ${lista.length} concluídos` : '';
  $('#ex-lista').innerHTML = lista.map(w => {
    const done = lg.w.includes(w.id); const d = w.weight - w.prevWeight;
    return `<div class="ex" style="${done ? 'opacity:.6' : ''}">
      <div class="ex-ill" data-ex="${w.id}" title="Ver execução">${EXERCISE_SVGS[w.svg] || EXERCISE_SVGS.generico}</div>
      <div><h4>${esc(w.name)}</h4><div class="det">${esc(w.muscle)} · ${w.sets} séries × ${esc(w.reps)}</div>
        ${w.weight ? `<div class="evo ${d > 0 ? 'pos' : 'muted'}">${d > 0 ? `▲ +${num(d, 1)} kg vs anterior` : `anterior: ${kg(w.prevWeight)}`}</div>` : ''}</div>
      <div class="ex-acoes">
        ${w.weight ? `<div class="carga"><button data-carga="${w.id}:-2.5" aria-label="Diminuir carga">−</button><strong>${kg(w.weight)}</strong><button data-carga="${w.id}:2.5" aria-label="Aumentar carga">+</button></div>` : '<span class="muted small">peso corporal</span>'}
        <button class="btn btn-sm ${done ? 'btn-primary' : ''}" data-tog="w:${w.id}" ${diaSel > HOJE ? 'disabled' : ''}>${done ? '✓ Feito' : 'Concluir'}</button>
      </div></div>`;
  }).join('') || '<div class="vazio">Dia de descanso 😴 — aproveite para recuperar.</div>';
  $('#timer').hidden = !lista.length;

  $('#plano-autor').textContent = al.linked ? 'prescrito por ' + state.trainer.name : 'plano próprio';
  $('#plano-semana').innerHTML = [1, 2, 3, 4, 5, 6, 0].map(d => {
    const ws = al.workouts.filter(w => (w.days || []).includes(d));
    return `<li><div class="due-day"><b>${DIAS_SEMANA[d]}</b></div><div class="due-tit">${ws.length ? esc(ws.map(w => w.name).join(' · ')) : '<span class="muted">Descanso</span>'}<span class="cat">${ws.length ? [...new Set(ws.map(w => w.muscle))].join(', ') : ''}</span></div><span class="due-v treino" style="border:0">${ws.length ? ws.length + ' ex.' : ''}</span></li>`;
  }).join('');
}

// ---------- NUTRIÇÃO ----------
function renderNutricao() {
  const al = eu(); const plano = planoDoDia(al, diaSel).filter(x => x.kind === 'n');
  const ref = plano.filter(x => x.item.type !== 'Suplemento'), sup = plano.filter(x => x.item.type === 'Suplemento');
  $('#n-ref').textContent = `${ref.filter(x => x.done).length}/${ref.length}`;
  $('#n-sup').textContent = `${sup.filter(x => x.done).length}/${sup.length}`;
  let p = 0, f = 0; for (let i = 0; i < 7; i++) { const lg = al.log[addDias(HOJE, -i)] || { n: [] }; p += al.nutrition.length; f += lg.n.filter(id => al.nutrition.some(n => n.id === id)).length; }
  $('#n-ader').textContent = (p ? Math.round(f / p * 100) : 0) + '%';
  $('#lista-nutri').innerHTML = plano.map(x => itemLi(x)).join('') || '<li class="vazio" style="display:block">Sem refeições no plano.</li>';
}

// ---------- RELATÓRIOS ----------
function renderRelatorios() {
  const al = eu(); const s = serieRelatorio(al, periodo); const dias = DIAS_PERIODO[periodo];
  $('#r-ader').textContent = aderencia(al, dias) + '%';
  $('#r-treinos').textContent = treinosFeitos(al, dias);
  $('#r-sono').textContent = num(mediaWatch(al, dias, 'sleep'), 1) + ' h';
  $('#r-passos').textContent = num(mediaWatch(al, dias, 'steps'));
  graficoBarras($('#r-g-vol'), s.map(x => ({ lbl: x.lbl, v: x.vol, cur: x.cur })), { fmt: v => v >= 1000 ? num(v / 1000, 1) + 't' : num(v) });
  graficoBarras($('#r-g-ader'), s.map(x => ({ lbl: x.lbl, v: x.ad, cur: x.cur })), { fmt: v => v + '%', cor: 'var(--info)' });
}

// ---------- PERFIL ----------
function renderPerfil() {
  const al = eu(); const f = $('#form-perfil').elements;
  ['name', 'goal', 'heightCm', 'goalWeight'].forEach(k => { if (document.activeElement !== f[k]) f[k].value = al[k]; });
  $('#sw-info').textContent = `${al.smartwatch.device} · última sincronização: ${al.smartwatch.lastSync}`;
  renderCardPersonal('#card-personal-2');
}

// ---------- Kango ----------
function montarKangoAluno() {
  const al = eu(); const ad = aderencia(al); const sw = al.smartwatch; const pend = planoDoDia(al, HOJE).filter(x => !x.done);
  const agora = new Date().toTimeString().slice(0, 5); const avisos = [];
  const nome = x => esc(x.kind === 'w' ? x.item.name : x.item.title);
  const atras = pend.filter(x => x.time < agora), prox = pend.find(x => x.time >= agora);
  if (prox) avisos.push({ ico: '🔔', txt: `Próximo: <b>${nome(prox)}</b> às ${prox.time}.` });
  if (atras.length) avisos.push({ ico: '📝', txt: `${atras.length} ${atras.length > 1 ? 'itens' : 'item'} de hoje ainda por marcar (${atras.slice(0, 2).map(nome).join(', ')}${atras.length > 2 ? '…' : ''}). Já fez? Marque em <b>A fazer</b>.` });
  if (sw.sleepHours < 7) avisos.push({ ico: '😴', txt: `Dormiu ${num(sw.sleepHours, 1)} h. Reduza a carga em 10–15% hoje.` });
  else if (sw.hrv >= 60) avisos.push({ ico: '💪', txt: `HRV de ${sw.hrv} ms: boa recuperação, dia bom para subir carga.` });
  montarKango({
    saudacao: `${saudacaoHora()}, ${al.name.split(' ')[0]}!`,
    subtitulo: `Kango, seu conselheiro · ${hojeExtenso()}`,
    status: estadoAderencia(ad), linha: { rotulo: 'Aderência', pct: ad }, avisos,
    chips: [{ ico: '😴', lbl: 'Dormi mal', q: 'Dormi mal hoje, como adapto o treino?' }, { ico: '⏱️', lbl: 'Só tenho 20 min', q: 'Só tenho 20 minutos para treinar hoje' }, { ico: '🍕', lbl: 'Fugi da dieta', q: 'Fugi da dieta no almoço, o que faço?' }],
    inicial: 'Teve algum imprevisto no sono, no treino ou na dieta? Conte-me que eu adapto o plano de hoje, sem culpa.',
    responder: q => {
      const t = q.toLowerCase(); const ws = al.workouts.filter(w => (w.days || []).includes(diaSemana(HOJE)));
      if (/dorm|sono|cansad/.test(t)) return `Com pouco sono, mantenha a técnica e baixe a carga 10–15%. Faça ${ws.length ? esc(ws[0].name) : 'o treino'} com 1 série a menos e priorize dormir cedo hoje.`;
      if (/min|tempo|pressa|rápid/.test(t)) return `Treino expresso: ${ws.slice(0, 2).map(w => esc(w.name)).join(' + ') || 'circuito de corpo inteiro'} em bi-set, 3 séries, 45 s de descanso. Dá ~20 min.`;
      if (/dieta|comi|pizza|doce|fugi/.test(t)) return 'Sem stress: uma refeição não estraga a semana. Na próxima, foque em proteína magra e vegetais, e beba bastante água.';
      if (/dor|lesão|machuc/.test(t)) return 'Se houver dor aguda, pare o exercício e fale com o seu Personal. Hoje, troque por mobilidade e cardio leve.';
      return `Entendido! A sua aderência está em ${ad}%. ${ad >= 80 ? 'Continue assim 💪' : 'Vamos focar em cumprir o treino e as refeições principais de hoje.'}`;
    }
  });
}

// ---------- Cronómetro ----------
let tSeg = 60, tInt = null;
function ligarTimer() {
  const pintar = () => { $('#timer-v').textContent = tSeg + 's'; $('#timer-play').textContent = tInt ? '⏸' : '▶'; };
  $('#timer-play').addEventListener('click', () => {
    if (tInt) { clearInterval(tInt); tInt = null; } else tInt = setInterval(() => { tSeg--; if (tSeg <= 0) { clearInterval(tInt); tInt = null; tSeg = 60; toast('⏱️ Descanso terminado — próxima série!'); try { navigator.vibrate?.(300); } catch (e) {} } pintar(); }, 1000);
    pintar();
  });
  $('#timer-reset').addEventListener('click', () => { clearInterval(tInt); tInt = null; tSeg = 60; pintar(); });
}

// ---------- Orquestração ----------
function renderTudo() {
  renderTopo();
  const v = vistaAtual;
  const comDia = ['hoje', 'treino', 'nutricao'].includes(v);
  $('#datebar').hidden = !comDia; $('#titlebar').hidden = comDia; $('#title-lbl').textContent = TITULOS[v] || '';
  if (v !== 'treino') $('#timer').hidden = true;
  if (v === 'hoje') renderHoje();
  if (v === 'treino') renderTreino();
  if (v === 'nutricao') renderNutricao();
  if (v === 'medidas') renderMedidas(eu(), 'm');
  if (v === 'relatorios') renderRelatorios();
  if (v === 'perfil') renderPerfil();
}

function sincronizar() {
  const sw = eu().smartwatch; sw.steps += Math.floor(Math.random() * 450 + 100); sw.lastSync = 'Agora mesmo';
  salvar(); renderTudo(); toast('⌚ Smartwatch sincronizado');
}

document.addEventListener('DOMContentLoaded', () => {
  aplicarTema();
  $('#view-medidas').innerHTML = htmlMedidas('m');
  ligarFormMedidas($('#m-form-medidas'), eu, () => { renderTudo(); montarKangoAluno(); });
  ligarTimer();

  document.body.addEventListener('click', e => {
    const t = e.target;
    const tog = t.closest('[data-tog]'); if (tog) { e.stopPropagation(); return alternar(tog.dataset.tog); }
    const c = t.closest('[data-carga]'); if (c) { const [id, d] = c.dataset.carga.split(':'); const w = eu().workouts.find(x => x.id === id); w.prevWeight = w.weight; w.weight = Math.max(0, w.weight + +d); salvar(); return renderTudo(); }
    const ex = t.closest('[data-ex]'); if (ex) return abrirExecucao(eu().workouts.find(x => x.id === ex.dataset.ex));
    const g = t.closest('[data-goto]'); if (g) return irPara(g.dataset.goto, renderTudo);
    if (t.closest('[data-desvincular]')) { eu().linked = false; salvar(); return renderTudo(); }
    if (t.closest('[data-csv]')) return csvMedidas(eu());
  });
  document.body.addEventListener('submit', e => {
    const f = e.target.closest('[data-vincular]'); if (!f) return; e.preventDefault();
    const pin = f.elements.pin.value.trim().toUpperCase();
    if (pin !== state.trainer.pin) return toast('Código não encontrado. Confirme com seu Personal.');
    eu().linked = true; salvar(); renderTudo(); toast('Vinculado a ' + state.trainer.name + ' ✓');
  });

  $('#dia-ant').addEventListener('click', () => { diaSel = addDias(diaSel, -1); renderTudo(); });
  $('#dia-seg').addEventListener('click', () => { if (diaSel < HOJE) { diaSel = addDias(diaSel, 1); renderTudo(); } });
  $('#dia-hoje').addEventListener('click', () => { diaSel = HOJE; renderTudo(); });
  $('#btn-tema').addEventListener('click', alternarTema);
  $('#btn-privado').addEventListener('click', alternarPrivado);
  $('#btn-sync').addEventListener('click', sincronizar);
  $('#btn-sync-2').addEventListener('click', sincronizar);
  $('#btn-peso').addEventListener('click', () => {
    const v = prompt('Peso de hoje (kg):', num(pesoAtual(eu()), 1)); if (v == null) return;
    const n = parseFloat(v.replace(',', '.')); if (!n || n < 20 || n > 400) return toast('Peso inválido');
    const al = eu(); const ult = al.measurements[al.measurements.length - 1];
    if (ult && ult.date === HOJE) ult.weight = n; else al.measurements.push({ date: HOJE, weight: n });
    salvar(); renderTudo(); toast('Peso registrado ✓');
  });
  $('#form-nutri').addEventListener('submit', e => {
    e.preventDefault(); const f = e.target.elements;
    eu().nutrition.push({ id: 'n' + Date.now(), type: f.type.value, time: f.time.value, title: f.title.value.trim(), details: f.details.value.trim() });
    salvar(); e.target.reset(); f.time.value = '16:00'; renderTudo(); toast('Adicionado ao plano ✓');
  });
  $('#form-perfil').addEventListener('submit', e => {
    e.preventDefault(); const f = e.target.elements; const al = eu();
    al.name = f.name.value.trim() || al.name; al.goal = f.goal.value.trim();
    al.heightCm = +f.heightCm.value || al.heightCm; al.goalWeight = +f.goalWeight.value || al.goalWeight;
    salvar(); renderTudo(); montarKangoAluno(); toast('Dados salvos ✓');
  });
  $('#periodos').addEventListener('click', e => {
    const b = e.target.closest('[data-p]'); if (!b) return; periodo = b.dataset.p;
    $$('#periodos button').forEach(x => x.classList.toggle('on', x === b)); renderRelatorios();
  });
  $('#exp-csv').addEventListener('click', () => csvMedidas(eu()));
  $('#exp-json').addEventListener('click', () => baixar(JSON.stringify(eu(), null, 2), 'vitapulse-backup.json', 'application/json'));
  $('#btn-reset').addEventListener('click', () => { if (confirm('Apagar os seus registros e voltar aos dados de demonstração?')) resetState(); });

  ligarAbas(renderTudo);
  montarKangoAluno();
});
