// VitaPulse — versão Aluno
exigirModo('student');
const eu = () => state.students[state.me];
let diaSel = HOJE;
let periodo = 'semana';
const TITULOS = { medidas: 'Peso & medidas', relatorios: 'Relatórios', perfil: 'Perfil' };

function renderTopo() {
  const al = eu(); const p = pesoAtual(al); const falta = p - al.goalWeight;
  $('#sb-peso').textContent = p ? kg(p) : '—';
  $('#sb-meta-lbl').textContent = al.goalWeight ? `Meta ${kg(al.goalWeight)}` : 'Meta';
  $('#sb-meta').textContent = !p || !al.goalWeight ? 'defina no Perfil' : Math.abs(falta) < 0.05 ? 'Atingida 🎉' : `faltam ${num(Math.abs(falta), 1)} kg`;
  $('#sb-ader').textContent = temPlano(al) ? aderencia(al) + '%' : '—';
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
  $('#lista-dia').innerHTML = (plano.map(x => itemLi(x)).join('') || '<li class="vazio" style="display:block">Nada planejado para este dia.</li>')
    + (!al.linked && !al.workouts.length ? '<li style="display:block;text-align:center;border:0"><button class="btn btn-primary" data-goto="treino">🦘 Escolher um programa de treino do Kango</button></li>' : '');

  const w = al.watch[diaSel] || {};
  const mp = mediaWatch(al, 7, 'steps'), ms = mediaWatch(al, 7, 'sleep');
  const falta = '<button class="linkbtn" data-registrar style="padding:0;font-size:12.5px">registrar</button>';
  $('#k-passos').textContent = w.steps ? num(w.steps) : '—';
  $('#k-passos-n').innerHTML = w.steps ? (mp ? `média 7 dias: ${num(mp)}` : 'primeiro registro') : falta;
  $('#k-fc').textContent = w.hr ? w.hr + ' bpm' : '—'; $('#k-fc-n').innerHTML = w.hr ? (w.hr <= 60 ? 'excelente' : w.hr <= 75 ? 'normal' : 'elevada') : falta;
  $('#k-sono').textContent = w.sleep ? num(w.sleep, 1) + ' h' : '—';
  $('#k-sono-n').innerHTML = !w.sleep ? falta : ms ? `<span class="${w.sleep >= ms ? 'pos' : 'neg'}">${w.sleep >= ms ? '▲' : '▼'} ${num(Math.abs(w.sleep - ms), 1)} h</span> vs média` : 'primeiro registro';
  $('#k-hrv').textContent = w.hrv ? w.hrv + ' ms' : '—'; $('#k-hrv-n').innerHTML = w.hrv ? (w.hrv >= 55 ? 'boa recuperação' : 'recuperação baixa') : (w.steps || w.sleep ? 'opcional' : falta);

  const vol = []; for (let i = 6; i >= 0; i--) { const d = addDias(diaSel, -i); vol.push({ lbl: DIAS_SEMANA[diaSemana(d)], v: volumeDia(al, d), cur: i === 0 }); }
  graficoBarras($('#g-volume'), vol, { fmt: v => v >= 1000 ? num(v / 1000, 1) + 't' : num(v) });
  const m = al.measurements.slice(-6);
  graficoLinha($('#g-peso'), [{ v: m.map(x => x.weight), cor: 'var(--brand)' }], m.map(x => rotuloData(x.date)), { meta: al.goalWeight });

  const ad = aderencia(al), pp = progressoPeso(al);
  const planSem = []; for (let i = 0; i < 7; i++) { const d = addDias(HOJE, -i); if (d >= (al.since || "") && al.workouts.some(x => (x.days || []).includes(diaSemana(d)))) planSem.push(d); }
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
  $(sel).innerHTML = al.linked && t
    ? `<div class="card-head"><h3>Meu Personal</h3>${state.demo ? '<span class="pill ok">vinculado</span>' : chipNuvem()}</div>
       <div class="aluno" style="cursor:default;grid-template-columns:44px minmax(0,1fr) auto"><span class="ini">${iniciais(t.name || '?')}</span>
       <div class="aluno-nome">${esc(t.name)}<small>${esc(t.cref || 'Personal Trainer')} · vê seus treinos e medidas</small></div>
       <button class="btn btn-ghost btn-sm" data-desvincular>Desvincular</button></div>`
    : `<div class="card-head"><h3>Treinar com um Personal</h3><span class="pill alerta">treinando sozinho</span></div>
       <p class="muted">Peça ao seu Personal o código de acesso (ex.: ABCD-2345). Ele passa a montar seus treinos e acompanhar sua evolução, e seus registros vão junto.</p>
       ${cloudConfigurada() ? '<form class="chat-in" data-vincular><input name="code" class="code-in" placeholder="ABCD-2345" maxlength="9" required autocomplete="off"><button class="btn btn-primary">Vincular</button></form>' : '<p class="muted small">A conexão com o Personal fica disponível quando a nuvem do VitaPulse for ativada.</p>'}`;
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
      <div><h4>${esc(w.name)}</h4><div class="det">${detalheEx(w)}</div>
        ${w.weight ? `<div class="evo ${d > 0 ? 'pos' : 'muted'}">${d > 0 ? `▲ +${num(d, 1)} kg vs anterior` : `anterior: ${kg(w.prevWeight)}`}</div>` : w.carga ? '<div class="evo warn">defina a carga no 1.º treino</div>' : ''}</div>
      <div class="ex-acoes">
        ${w.weight || w.carga ? `<div class="carga"><button data-carga="${w.id}:-2.5" aria-label="Diminuir carga">−</button><strong>${w.weight ? kg(w.weight) : '— kg'}</strong><button data-carga="${w.id}:2.5" aria-label="Aumentar carga">+</button></div>` : `<span class="muted small">${w.muscle === 'Cardio' ? '🫀 cardio' : 'peso corporal'}</span>`}
        <span style="display:flex;gap:4px;align-items:center">${al.linked ? '' : `<button class="icon-btn" data-apagar-ex="${w.id}" title="Remover" aria-label="Remover">🗑</button>`}<button class="btn btn-sm ${done ? 'btn-primary' : ''}" data-tog="w:${w.id}" ${diaSel > HOJE ? 'disabled' : ''}>${done ? '✓ Feito' : 'Concluir'}</button></span>
      </div></div>`;
  }).join('') || `<div class="vazio">${!al.workouts.length ? (al.linked ? 'Seu Personal ainda não montou o treino. Ele aparece aqui assim que for prescrito.' : 'Ainda sem treino. Escolha um programa do Kango acima ou monte o seu em “＋ Exercício”.') : 'Dia de descanso 😴 — aproveite para recuperar.'}</div>`;
  renderProgramas();
  $('#btn-add-ex').hidden = !!al.linked;
  $('#timer').hidden = !lista.length;

  $('#plano-autor').textContent = al.linked && state.trainer ? 'prescrito por ' + state.trainer.name : al.programa ? 'programa do Kango: ' + al.programa.nome : 'plano próprio';
  $('#plano-semana').innerHTML = [1, 2, 3, 4, 5, 6, 0].map(d => {
    const ws = al.workouts.filter(w => (w.days || []).includes(d));
    return `<li><div class="due-day"><b>${DIAS_SEMANA[d]}</b></div><div class="due-tit">${ws.length ? esc(ws.map(w => w.name).join(' · ')) : '<span class="muted">Descanso</span>'}<span class="cat">${ws.length ? [...new Set(ws.map(w => w.muscle))].join(', ') : ''}</span></div><span class="due-v treino" style="border:0">${ws.length ? ws.length + ' ex.' : ''}</span></li>`;
  }).join('');
}

// ---------- PROGRAMAS DO KANGO (quem treina sozinho) ----------
let objetivoProg = null;
const fmtDias = ds => [1, 2, 3, 4, 5, 6, 0].filter(d => ds.includes(d)).map(d => DIAS_SEMANA[d]).join(', ');
function cartaoPrograma(p, recomendado, atual) {
  const n = diasPrograma(p).length;
  return `<div class="prog ${recomendado ? 'rec' : ''}">
    <div class="prog-top"><span class="prog-ico">${ICONE_OBJ[p.objetivo]}</span><div><b>${esc(p.nome)}</b><small>${esc(p.nivel)} · ${n}x por semana · ~${p.minutos} min</small></div>
      ${atual ? '<span class="pill ok">em uso</span>' : recomendado ? '<span class="pill ok">🦘 recomendado</span>' : ''}</div>
    <p class="muted small">${esc(p.desc)}</p>
    <ul class="prog-sess">${p.sessoes.map(s => `<li><b>${fmtDias(s.dias)}</b> · ${esc(s.nome)} <span class="muted">(${s.ex.length} ex.)</span></li>`).join('')}</ul>
    <details class="prog-ex"><summary>Ver exercícios</summary>${p.sessoes.map(s => `<div><b>${esc(s.nome)}</b><ol>${s.ex.map(it => { const [nm, se, re] = Array.isArray(it) ? it : [it]; const b = BIBLIOTECA.find(e => e.n === nm) || {}; return `<li>${esc(nm)} <span class="muted">${esc(String(se || b.s))} × ${esc(re || b.r)}</span></li>`; }).join('')}</ol></div>`).join('')}</details>
    <button class="btn ${atual ? '' : 'btn-primary'}" data-programa="${p.id}">${atual ? 'Recomeçar este programa' : 'Usar este programa'}</button>
  </div>`;
}
function htmlEscolhaProgramas(al) {
  const obj = objetivoProg || (OBJETIVOS_PROG.includes(al.goal) ? al.goal : 'Hipertrofia');
  const lista = PROGRAMAS.filter(p => p.objetivo === obj);
  const rec = lista.find(p => p.nivel === 'Iniciante') || lista[0];
  return `<div class="seg prog-obj">${OBJETIVOS_PROG.map(o => `<button type="button" data-obj="${esc(o)}" class="${o === obj ? 'on' : ''}">${ICONE_OBJ[o]} ${esc(o)}</button>`).join('')}</div>
    <div class="prog-grid">${lista.map(p => cartaoPrograma(p, p === rec && !(al.programa && al.programa.id === p.id), al.programa && al.programa.id === p.id)).join('')}</div>`;
}
function renderProgramas() {
  const al = eu(); const c = $('#card-programas');
  c.hidden = !!al.linked; if (al.linked) return;
  if (al.programa && al.workouts.length) {
    const p = PROGRAMAS.find(x => x.id === al.programa.id);
    c.innerHTML = `<div class="card-head"><h3>🦘 Seu programa: ${esc(al.programa.nome)}</h3><button class="btn btn-sm" data-trocar-programa>Trocar programa</button></div>
      ${p ? `<p class="muted small" style="margin:0">${esc(p.nivel)} · ${diasPrograma(p).length}x por semana (${fmtDias(diasPrograma(p))}) · desde ${rotuloData(al.programa.desde)}</p>` : ''}`;
    return;
  }
  c.innerHTML = `<div class="kp-head" style="grid-template-columns:auto minmax(0,1fr)"><span class="kango-avatar lg"></span>
      <div><h3>${al.workouts.length ? 'Quer um programa pronto?' : 'Vamos começar? Escolha um programa'}</h3><div class="muted small">O Kango montou estes treinos para o seu objetivo. Depois é só ajustar as cargas.</div></div></div>
    ${htmlEscolhaProgramas(al)}`;
}
function escolherPrograma(id) {
  const p = PROGRAMAS.find(x => x.id === id); const al = eu(); if (!p) return;
  abrirModal(`<div class="card-head"><h3>${ICONE_OBJ[p.objetivo]} ${esc(p.nome)}</h3><button class="icon-btn" data-x aria-label="Fechar">✕</button></div>
    <p class="muted" style="margin:0">${diasPrograma(p).length}x por semana: ${fmtDias(diasPrograma(p))}. Pode mudar os dias e os exercícios depois.</p>
    <form class="form-grid" id="f-prog">
      <label>A que horas costuma treinar?<input type="time" name="hora" value="${(al.workouts[0] && al.workouts[0].time) || '18:00'}"></label>
      ${al.workouts.length ? '<label class="full" style="display:flex;gap:8px;align-items:center;color:var(--text)"><input type="checkbox" name="substituir" checked style="width:auto"> Substituir o treino atual (o histórico fica guardado)</label>' : ''}
      <div class="form-actions"><button class="btn btn-primary">Começar programa</button></div>
    </form>`, (m, fechar) => {
    $('#f-prog', m).addEventListener('submit', e => {
      e.preventDefault(); const f = e.target.elements;
      const novos = treinosDoPrograma(p, f.hora.value);
      al.workouts = f.substituir && !f.substituir.checked ? al.workouts.concat(novos) : novos;
      al.programa = { id: p.id, nome: p.nome, desde: HOJE };
      if (OBJETIVOS_PROG.includes(p.objetivo)) al.goal = p.objetivo;
      objetivoProg = null; salvar(); fechar(); irPara('treino', renderTudo); montarKangoAluno();
      toast(`Programa “${p.nome}” pronto ✓ Defina as cargas no primeiro treino.`);
    });
  });
}
function abrirTrocaPrograma() {
  abrirModal(`<div class="card-head"><h3>🦘 Programas do Kango</h3><button class="icon-btn" data-x aria-label="Fechar">✕</button></div><div id="troca-prog"></div>`, (m, fechar) => {
    m.classList.add('modal-larga');
    const pintar = () => { $('#troca-prog', m).innerHTML = htmlEscolhaProgramas(eu()); };
    pintar();
    m.addEventListener('click', e => {
      const o = e.target.closest('[data-obj]'); if (o) { objetivoProg = o.dataset.obj; pintar(); return; }
      const b = e.target.closest('[data-programa]'); if (b) { e.stopPropagation(); fechar(); escolherPrograma(b.dataset.programa); }
    });
  });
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
  const w = al.watch[HOJE];
  $('#sw-info').textContent = w ? `Hoje: ${w.steps ? num(w.steps) + ' passos' : ''}${w.sleep ? ' · ' + num(w.sleep, 1) + ' h de sono' : ''}${w.hr ? ' · FC ' + w.hr + ' bpm' : ''}` : 'Ainda sem registro hoje.';
  $('#perfil-conta').textContent = state.demo ? 'Demonstração (dados de exemplo)' : al.linked ? 'Conectado ao Personal pela nuvem' : 'Só neste aparelho';
  renderCardPersonal('#card-personal-2');
}

// ---------- Kango ----------
function montarKangoAluno() {
  const al = eu(); const ad = aderencia(al); const hj = al.watch[HOJE] || {}; const pend = planoDoDia(al, HOJE).filter(x => !x.done);
  const agora = new Date().toTimeString().slice(0, 5); const avisos = [];
  const nome = x => esc(x.kind === 'w' ? x.item.name : x.item.title);
  const atras = pend.filter(x => x.time < agora), prox = pend.find(x => x.time >= agora);
  if (prox) avisos.push({ ico: '🔔', txt: `Próximo: <b>${nome(prox)}</b> às ${prox.time}.` });
  if (atras.length) avisos.push({ ico: '📝', txt: `${atras.length} ${atras.length > 1 ? 'itens' : 'item'} de hoje ainda por marcar (${atras.slice(0, 2).map(nome).join(', ')}${atras.length > 2 ? '…' : ''}). Já fez? Marque em <b>A fazer</b>.` });
  if (!hj.sleep) avisos.push({ ico: '⌚', txt: 'Registre como dormiu e os passos de hoje para eu ajustar o treino. Toque em <b>Registrar dia</b>.' });
  else if (hj.sleep < 7) avisos.push({ ico: '😴', txt: `Dormiu ${num(hj.sleep, 1)} h. Reduza a carga em 10–15% hoje.` });
  else if (hj.hrv >= 60) avisos.push({ ico: '💪', txt: `HRV de ${hj.hrv} ms: boa recuperação, dia bom para subir carga.` });
  if (!al.workouts.length) avisos.push({ ico: '🏋️', txt: al.linked ? 'Seu treino ainda não foi prescrito pelo Personal.' : `Preparei programas prontos para <b>${esc(al.goal || 'o seu objetivo')}</b>. Veja na aba <b>Treino</b>.` });
  else if (!al.linked && al.workouts.some(w => w.carga && !w.weight)) avisos.push({ ico: '⚖️', txt: 'No primeiro treino, anote a carga de cada exercício com − e +. Assim eu acompanho a sua evolução.' });
  montarKango({
    saudacao: `${saudacaoHora()}, ${al.name.split(' ')[0]}!`,
    subtitulo: `Kango, seu conselheiro · ${hojeExtenso()}`,
    status: estadoAderencia(ad), linha: { rotulo: 'Aderência', pct: ad }, avisos,
    chips: [...(!al.linked ? [{ ico: '📋', lbl: 'Sugira um programa', q: 'Sugira um programa de treino para mim' }] : []), { ico: '😴', lbl: 'Dormi mal', q: 'Dormi mal hoje, como adapto o treino?' }, { ico: '⏱️', lbl: 'Só tenho 20 min', q: 'Só tenho 20 minutos para treinar hoje' }, { ico: '🍕', lbl: 'Fugi da dieta', q: 'Fugi da dieta no almoço, o que faço?' }],
    inicial: 'Teve algum imprevisto no sono, no treino ou na dieta? Conte-me que eu adapto o plano de hoje, sem culpa.',
    responder: q => {
      const t = q.toLowerCase(); const ws = al.workouts.filter(w => (w.days || []).includes(diaSemana(HOJE)));
      if (/dorm|sono|cansad/.test(t)) return `Com pouco sono, mantenha a técnica e baixe a carga 10–15%. Faça ${ws.length ? esc(ws[0].name) : 'o treino'} com 1 série a menos e priorize dormir cedo hoje.`;
      if (/min|tempo|pressa|rápid/.test(t)) return `Treino expresso: ${ws.slice(0, 2).map(w => esc(w.name)).join(' + ') || 'circuito de corpo inteiro'} em bi-set, 3 séries, 45 s de descanso. Dá ~20 min.`;
      if (/dieta|comi|pizza|doce|fugi/.test(t)) return 'Sem stress: uma refeição não estraga a semana. Na próxima, foque em proteína magra e vegetais, e beba bastante água.';
      if (/programa|treino pronto|sugir|montar|ficha|plano/.test(t)) {
        if (al.linked) return 'Quem monta o seu treino é o seu Personal. Fale com ele pelo WhatsApp se quiser mudar algo.';
        const ps = PROGRAMAS.filter(p => p.objetivo === al.goal); const p = ps.find(x => x.nivel === 'Iniciante') || ps[0] || PROGRAMAS[0];
        return `Para ${esc(al.goal || 'você')}, recomendo começar pelo <b>${esc(p.nome)}</b> (${diasPrograma(p).length}x por semana, ~${p.minutos} min). Abra a aba <b>Treino</b> para ver todas as opções.`;
      }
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

// Registro do dia (passos, sono, frequência cardíaca). Integração automática com relógios: em breve.
function registrarDia() {
  const al = eu(); const dia = diaSel > HOJE ? HOJE : diaSel; const w = al.watch[dia] || {};
  abrirModal(`<div class="card-head"><h3>⌚ Registrar ${dia === HOJE ? 'hoje' : rotuloDia(dia).split(',').pop()}</h3><button class="icon-btn" data-x aria-label="Fechar">✕</button></div>
    <p class="muted small" style="margin:0">Copie os números do seu relógio ou celular (Saúde, Google Fit, Garmin…).</p>
    <form class="form-grid" id="f-dia">
      <label>Passos<input type="number" name="steps" min="0" max="100000" inputmode="numeric" value="${w.steps || ''}"></label>
      <label>Sono (horas)<input type="number" name="sleep" min="0" max="24" step="0.1" inputmode="decimal" value="${w.sleep || ''}"></label>
      <label>FC de repouso (bpm)<input type="number" name="hr" min="30" max="200" inputmode="numeric" value="${w.hr || ''}"></label>
      <label>VFC / HRV (ms)<input type="number" name="hrv" min="5" max="300" inputmode="numeric" value="${w.hrv || ''}" placeholder="opcional"></label>
      <div class="form-actions"><button class="btn btn-primary">Salvar</button></div>
    </form>`, (m, fechar) => {
    $('#f-dia', m).addEventListener('submit', e => {
      e.preventDefault(); const f = e.target.elements; const n = k => f[k].value === '' ? 0 : +f[k].value;
      const reg = { steps: Math.round(n('steps')), sleep: Math.round(n('sleep') * 10) / 10, hr: Math.round(n('hr')), hrv: Math.round(n('hrv')) };
      al.watch[dia] = reg;
      if (dia === HOJE) al.smartwatch = { device: 'Registro manual', steps: reg.steps, sleepHours: reg.sleep, restingHr: reg.hr, hrv: reg.hrv, lastSync: 'Hoje, ' + new Date().toTimeString().slice(0, 5) };
      salvar(); fechar(); renderTudo(); montarKangoAluno(); toast('Dia registrado ✓');
    });
  });
}
function novoExercicio() {
  abrirModal(`<div class="card-head"><h3>Novo exercício</h3><button class="icon-btn" data-x aria-label="Fechar">✕</button></div>
    <button type="button" class="btn btn-primary" id="ex-bib">📚 Escolher da biblioteca (${BIBLIOTECA.length} exercícios)</button>
    <form class="form-grid" id="f-ex">
      <label class="full">Exercício<input name="name" required placeholder="Digite ou escolha da biblioteca" autocomplete="off"></label>
      <label>Grupo<select name="muscle"></select></label>
      <label>Ilustração<select name="svg"></select></label>
      <label>Séries<input type="number" name="sets" value="3" min="1"></label>
      <label>Repetições<input name="reps" value="10-12"></label>
      <label>Carga (kg)<input type="number" step="0.5" name="weight" value="0" min="0"></label>
      <label>Descanso (s)<input type="number" name="rest" value="60" min="0" step="15"></label>
      <label>Horário<input type="time" name="time" value="18:00"></label>
      <input type="hidden" name="tips">
      <div class="full"><span class="muted small" style="display:block;margin-bottom:6px;font-weight:500">Dias da semana</span><div class="seg" id="ex-dias">${[1, 2, 3, 4, 5, 6, 0].map(d => `<button type="button" data-d="${d}" class="${[1, 3, 5].includes(d) ? 'on' : ''}">${DIAS_SEMANA[d]}</button>`).join('')}</div></div>
      <div class="form-actions"><button class="btn btn-primary">Adicionar</button></div>
    </form>`, (m, fechar) => {
    prepararFormEx($('#f-ex', m));
    $('#ex-bib', m).addEventListener('click', () => abrirBiblioteca(ex => preencherFormEx($('#f-ex', m), treinoDaBiblioteca(ex))));
    $('#ex-dias', m).addEventListener('click', e => { const b = e.target.closest('button'); if (b) b.classList.toggle('on'); });
    $('#f-ex', m).addEventListener('submit', e => {
      e.preventDefault(); const f = e.target.elements; const days = $$('#ex-dias button.on', m).map(b => +b.dataset.d);
      if (!days.length) return toast('Escolha pelo menos um dia');
      const w = +f.weight.value || 0;
      eu().workouts.push({ id: 'w' + Date.now(), name: f.name.value.trim(), muscle: f.muscle.value, svg: f.svg.value, sets: +f.sets.value || 3, reps: f.reps.value.trim() || '10', weight: w, prevWeight: w, time: f.time.value || '18:00', rest: +f.rest.value || 0, days, tips: f.tips.value });
      salvar(); fechar(); renderTudo(); toast('Exercício adicionado ✓');
    });
  });
}

document.addEventListener('DOMContentLoaded', () => {
  aplicarTema(); faixaDemo();
  window.aoMudarNuvem = () => { if (!eu()) return location.replace('index.html'); renderTudo(); };
  $('#view-medidas').innerHTML = htmlMedidas('m');
  ligarFormMedidas($('#m-form-medidas'), eu, () => { renderTudo(); montarKangoAluno(); });
  ligarTimer();

  document.body.addEventListener('click', e => {
    const t = e.target;
    const tog = t.closest('[data-tog]'); if (tog) { e.stopPropagation(); return alternar(tog.dataset.tog); }
    const c = t.closest('[data-carga]'); if (c) { const [id, d] = c.dataset.carga.split(':'); const w = eu().workouts.find(x => x.id === id); w.prevWeight = w.weight; w.weight = Math.max(0, w.weight + +d); salvar(); return renderTudo(); }
    const ex = t.closest('[data-ex]'); if (ex) return abrirExecucao(eu().workouts.find(x => x.id === ex.dataset.ex));
    const g = t.closest('[data-goto]'); if (g) return irPara(g.dataset.goto, renderTudo);
    if (t.closest('[data-registrar]')) return registrarDia();
    const ob = t.closest('#card-programas [data-obj]'); if (ob) { objetivoProg = ob.dataset.obj; return renderProgramas(); }
    const pg = t.closest('#card-programas [data-programa]'); if (pg) return escolherPrograma(pg.dataset.programa);
    if (t.closest('[data-trocar-programa]')) return abrirTrocaPrograma();
    if (t.closest('[data-apagar-ex]')) { const id = t.closest('[data-apagar-ex]').dataset.apagarEx; const al = eu(); const w = al.workouts.find(x => x.id === id); if (w && confirm(`Remover "${w.name}"?`)) { al.workouts = al.workouts.filter(x => x !== w); salvar(); renderTudo(); } return; }
    if (t.closest('[data-desvincular]')) {
      if (state.demo) { eu().linked = false; salvar(); return renderTudo(); }
      if (!confirm('Desvincular do Personal? Seus registros continuam neste aparelho, mas ele deixa de acompanhar você.')) return;
      nuvemSair().finally(() => { const al = eu(); al.linked = false; state.cloud = null; state.trainer = null; saveState(state); try { localStorage.removeItem('vitapulse_cloud_last'); } catch (e) {} renderTudo(); toast('Desvinculado.'); });
      return;
    }
    if (t.closest('[data-csv]')) return csvMedidas(eu());
  });
  document.body.addEventListener('submit', e => {
    const f = e.target.closest('[data-vincular]'); if (!f) return; e.preventDefault();
    if (state.demo) return toast('Na demonstração não dá para vincular. Crie sua conta primeiro.');
    const btn = f.querySelector('button'); btn.disabled = true;
    nuvemEntrarComCodigo(f.elements.code.value)
      .then(() => { toast('Vinculado a ' + (state.trainer.name || 'seu Personal') + ' ✓'); location.reload(); })
      .catch(err => { btn.disabled = false; toast(mensagemErroNuvem(err)); });
  });

  $('#dia-ant').addEventListener('click', () => { diaSel = addDias(diaSel, -1); renderTudo(); });
  $('#dia-seg').addEventListener('click', () => { if (diaSel < HOJE) { diaSel = addDias(diaSel, 1); renderTudo(); } });
  $('#dia-hoje').addEventListener('click', () => { diaSel = HOJE; renderTudo(); });
  $('#btn-tema').addEventListener('click', alternarTema);
  $('#btn-privado').addEventListener('click', alternarPrivado);
  $('#btn-sync').addEventListener('click', registrarDia);
  $('#btn-sync-2').addEventListener('click', registrarDia);
  $('#btn-add-ex').addEventListener('click', novoExercicio);
  document.body.addEventListener('input', e => { if (e.target.matches('.code-in')) { const c = normCode(e.target.value); e.target.value = c.length > 4 ? fmtCode(c) : c; } });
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
  $('#btn-reset').addEventListener('click', () => {
    if (!confirm(state.demo ? 'Sair da demonstração?' : 'Sair desta conta neste aparelho? ' + (eu().linked ? 'Seus dados continuam com o Personal; para voltar, peça um novo código.' : 'Os dados deste aparelho serão apagados.'))) return;
    nuvemSair().finally(() => resetState('index.html?novo'));
  });

  ligarAbas(renderTudo);
  montarKangoAluno();
  nuvemArrancar();
});
