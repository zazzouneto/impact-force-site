// VitaPulse — plano alimentar inicial equilibrado.
// Calcula as calorias (Mifflin-St Jeor × atividade, ajustadas ao objetivo) e a proteína por kg,
// e monta as refeições escalando as porções de alimentos comuns até chegar às metas.
// É um ponto de partida de referência; não substitui um nutricionista.

// Alimentos: [nome, unidade, gramas por unidade, kcal, proteína, carboidrato, gordura] (valores por 100 g)
const ALIMENTOS = {
  ovo: ['ovos', 'un', 50, 143, 12.6, 0.7, 9.5],
  claras: ['claras de ovo', 'un', 33, 52, 10.9, 0.7, 0.2],
  pao: ['fatias de pão integral', 'un', 25, 247, 12, 41, 3.4],
  aveia: ['g de aveia', 'g', 1, 389, 16.9, 66, 6.9],
  banana: ['banana', 'un', 100, 89, 1.1, 23, 0.3],
  fruta: ['fruta (maçã, pera ou laranja)', 'un', 150, 52, 0.3, 14, 0.2],
  frutosVermelhos: ['g de frutos vermelhos', 'g', 1, 50, 0.9, 12, 0.3],
  iogurteGrego: ['g de iogurte grego natural magro', 'g', 1, 59, 10, 3.6, 0.4],
  iogurte: ['g de iogurte natural', 'g', 1, 61, 3.5, 4.7, 3.3],
  leite: ['ml de leite semidesnatado', 'g', 1, 46, 3.3, 4.8, 1.6],
  queijo: ['g de queijo fresco', 'g', 1, 175, 11, 3, 13],
  whey: ['dose de whey protein', 'un', 30, 400, 80, 8, 6],
  frango: ['g de peito de frango grelhado', 'g', 1, 165, 31, 0, 3.6],
  carne: ['g de carne magra grelhada (patinho)', 'g', 1, 190, 30, 0, 7],
  peixe: ['g de peixe branco grelhado', 'g', 1, 105, 22, 0, 1.8],
  salmao: ['g de salmão grelhado', 'g', 1, 208, 20, 0, 13],
  atum: ['g de atum ao natural', 'g', 1, 116, 26, 0, 1],
  tofu: ['g de tofu grelhado', 'g', 1, 144, 15.7, 3.5, 8.7],
  grao: ['g de grão-de-bico cozido', 'g', 1, 164, 8.9, 27, 2.6],
  feijao: ['g de feijão cozido', 'g', 1, 127, 8.7, 22.8, 0.5],
  lentilha: ['g de lentilha cozida', 'g', 1, 116, 9, 20, 0.4],
  arroz: ['g de arroz cozido', 'g', 1, 130, 2.7, 28, 0.3],
  arrozInt: ['g de arroz integral cozido', 'g', 1, 112, 2.3, 24, 0.8],
  massa: ['g de massa integral cozida', 'g', 1, 124, 5.3, 26, 0.5],
  batataDoce: ['g de batata-doce cozida', 'g', 1, 86, 1.6, 20, 0.1],
  batata: ['g de batata cozida', 'g', 1, 87, 1.9, 20, 0.1],
  legumes: ['g de legumes e salada', 'g', 1, 25, 1.5, 4, 0.2],
  azeite: ['colher (sopa) de azeite', 'un', 10, 884, 0, 0, 100],
  abacate: ['g de abacate', 'g', 1, 160, 2, 9, 15],
  castanhas: ['g de frutos secos (amêndoas, nozes)', 'g', 1, 600, 20, 16, 52],
  amendoim: ['colher (sopa) de pasta de amendoim', 'un', 15, 588, 25, 20, 50]
};
// Refeições: cada componente é [alimento, quantidade base, papel]; P = proteína, C = carboidrato, G = gordura, F = fixo
const MODELOS = {
  cafe: [
    { titulo: 'Café da manhã', itens: [['ovo', 2, 'P'], ['pao', 2, 'C'], ['abacate', 40, 'G'], ['fruta', 1, 'F']], extra: 'café ou chá sem açúcar' },
    { titulo: 'Café da manhã', itens: [['iogurteGrego', 170, 'P'], ['aveia', 40, 'C'], ['banana', 1, 'F'], ['castanhas', 15, 'G']], extra: 'canela a gosto' }
  ],
  lancheM: [
    { titulo: 'Lanche da manhã', itens: [['iogurteGrego', 150, 'P'], ['castanhas', 20, 'G']] },
    { titulo: 'Lanche da manhã', itens: [['fruta', 1, 'C'], ['queijo', 40, 'P']] }
  ],
  almoco: {
    tudo: [{ titulo: 'Almoço', itens: [['frango', 140, 'P'], ['arroz', 120, 'C'], ['feijao', 80, 'C'], ['legumes', 150, 'F'], ['azeite', 1, 'G']] },
      { titulo: 'Almoço', itens: [['carne', 130, 'P'], ['batata', 180, 'C'], ['legumes', 150, 'F'], ['azeite', 1, 'G']] }],
    veg: [{ titulo: 'Almoço', itens: [['tofu', 150, 'P'], ['grao', 100, 'P'], ['arrozInt', 120, 'C'], ['legumes', 150, 'F'], ['azeite', 1, 'G']] }]
  },
  lancheT: [
    { titulo: 'Lanche da tarde', itens: [['pao', 2, 'C'], ['queijo', 40, 'P'], ['fruta', 1, 'F']] },
    { titulo: 'Lanche pós-treino', itens: [['whey', 1, 'P'], ['banana', 1, 'C'], ['aveia', 20, 'C'], ['amendoim', 1, 'G']] }
  ],
  jantar: {
    tudo: [{ titulo: 'Jantar', itens: [['peixe', 160, 'P'], ['batataDoce', 150, 'C'], ['legumes', 150, 'F'], ['azeite', 1, 'G']] },
      { titulo: 'Jantar', itens: [['salmao', 130, 'P'], ['massa', 120, 'C'], ['legumes', 150, 'F'], ['azeite', 0.5, 'G']] }],
    veg: [{ titulo: 'Jantar', itens: [['ovo', 2, 'P'], ['lentilha', 120, 'P'], ['batataDoce', 150, 'C'], ['legumes', 150, 'F'], ['azeite', 1, 'G']] }]
  },
  ceia: [{ titulo: 'Ceia', itens: [['iogurte', 170, 'P'], ['frutosVermelhos', 80, 'F'], ['castanhas', 10, 'G']] }]
};
// Percentagem das calorias por refeição, conforme o número de refeições
const DIVISAO = {
  4: [['cafe', 0.25, 30], ['almoco', 0.35, 330], ['lancheT', 0.15, 540], ['jantar', 0.25, 750]],
  5: [['cafe', 0.20, 30], ['lancheM', 0.10, 180], ['almoco', 0.30, 330], ['lancheT', 0.15, 540], ['jantar', 0.25, 750]],
  6: [['cafe', 0.18, 30], ['lancheM', 0.10, 180], ['almoco', 0.28, 330], ['lancheT', 0.14, 540], ['jantar', 0.22, 750], ['ceia', 0.08, 870]]
};
const ATIVIDADE = { sedentario: [1.2, 'Sedentário (pouco ou nenhum exercício)'], leve: [1.375, 'Leve (1 a 3 treinos por semana)'], moderado: [1.55, 'Moderado (3 a 5 treinos por semana)'], intenso: [1.725, 'Intenso (6 a 7 treinos por semana)'] };
const OBJ_DIETA = {
  'Hipertrofia': { kcal: 1.10, prot: 1.8, txt: 'leve excedente calórico (+10%) e proteína alta' },
  'Emagrecimento': { kcal: 0.80, prot: 2.0, txt: 'déficit moderado (−20%) com proteína alta para preservar a massa magra' },
  'Condicionamento': { kcal: 1.00, prot: 1.6, txt: 'calorias de manutenção e mais carboidrato para energia' },
  'Saúde e bem-estar': { kcal: 1.00, prot: 1.4, txt: 'calorias de manutenção e alimentação variada' },
  'Reabilitação': { kcal: 1.00, prot: 1.6, txt: 'calorias de manutenção e proteína adequada para recuperação' }
};

function macrosDe(chave, qtd) {
  const a = ALIMENTOS[chave]; const g = qtd * a[2] / 100;
  return { kcal: a[3] * g, p: a[4] * g, c: a[5] * g, g: a[6] * g };
}
const LIMITE = { pao: 3, fruta: 2, banana: 2, ovo: 4, whey: 1, azeite: 2, amendoim: 2, abacate: 80, castanhas: 40, batataDoce: 350, batata: 350, arroz: 300, arrozInt: 300, massa: 300, aveia: 80 };
function arred(chave, q) {
  const a = ALIMENTOS[chave];
  let v = a[1] === 'un' ? (chave === 'azeite' || chave === 'amendoim' ? Math.max(0.5, Math.round(q * 2) / 2) : Math.max(1, Math.round(q))) : Math.max(10, Math.round(q / 10) * 10);
  return LIMITE[chave] ? Math.min(v, LIMITE[chave]) : v;
}
function somar(itens) { return itens.reduce((t, [k, q]) => { const m = macrosDe(k, q); t.kcal += m.kcal; t.p += m.p; t.c += m.c; t.g += m.g; return t; }, { kcal: 0, p: 0, c: 0, g: 0 }); }

function metasDieta(d) {
  const tmb = 10 * d.peso + 6.25 * d.altura - 5 * d.idade + (d.sexo === 'M' ? 5 : -161);
  const o = OBJ_DIETA[d.objetivo] || OBJ_DIETA['Saúde e bem-estar'];
  const manut = tmb * ATIVIDADE[d.atividade][0];
  let kcal = manut * o.kcal;
  const piso = d.sexo === 'M' ? 1500 : 1200;
  kcal = Math.max(kcal, piso, tmb);                                     // nunca abaixo do metabolismo basal
  // proteína: em quem tem mais peso a perder, calcula sobre um peso de referência (IMC 25)
  const imc = d.peso / Math.pow(d.altura / 100, 2);
  const pesoRef = imc > 30 ? 25 * Math.pow(d.altura / 100, 2) : d.peso;
  return { tmb: Math.round(tmb), manut: Math.round(manut), kcal: Math.round(kcal / 10) * 10, p: Math.round(pesoRef * o.prot), txt: o.txt };
}

function gerarDieta(d) {
  const metas = metasDieta(d);
  const veg = d.dieta === 'veg';
  const div = DIVISAO[d.refeicoes] || DIVISAO[5];
  const [hh, mm] = (d.acordar || '07:00').split(':').map(Number); const base = hh * 60 + mm;
  const treinaTarde = d.objetivo === 'Hipertrofia' || d.objetivo === 'Condicionamento';
  // 1) escolhe os modelos e define a meta de cada refeição
  let refeicoes = div.map(([tipo, frac, off], i) => {
    let ops = MODELOS[tipo]; if (!Array.isArray(ops)) ops = veg ? ops.veg : ops.tudo;
    let m = tipo === 'lancheT' ? ops[treinaTarde && !veg ? 1 : 0] : ops[(i + (d.variacao || 0)) % ops.length];
    if (veg) m = { ...m, itens: m.itens.map(it => (it[0] === 'whey' ? ['iogurteGrego', 200, 'P'] : it)) };
    const min = base + off; const hora = `${String(Math.floor(min / 60) % 24).padStart(2, '0')}:${String(min % 60).padStart(2, '0')}`;
    return { tipo, hora, titulo: m.titulo, extra: m.extra, itens: m.itens.map(x => [...x]), alvo: metas.kcal * frac };
  });
  // 2) ajusta a proteína do dia escalando os alimentos proteicos (P)
  const fP = () => { const t = somar(refeicoes.flatMap(r => r.itens)); return metas.p / Math.max(1, t.p); };
  let f = Math.min(1.8, Math.max(0.6, fP()));
  refeicoes.forEach(r => r.itens.forEach(it => { if (it[2] === 'P') it[1] = it[1] * f; }));
  refeicoes.forEach(r => r.itens.forEach(it => { if (it[2] === 'P') it[1] = arred(it[0], it[1]); }));
  // 3) gorduras: cerca de 27% das calorias, escalando azeite, frutos secos, abacate… (G)
  const todos = () => refeicoes.flatMap(r => r.itens);
  const tG = somar(todos()).g, gG = somar(todos().filter(i => i[2] === 'G')).g;
  const alvoG = metas.kcal * 0.27 / 9;
  if (gG > 0) { const fg = Math.min(3, Math.max(0.4, (alvoG - (tG - gG)) / gG)); todos().forEach(it => { if (it[2] === 'G') it[1] = arred(it[0], it[1] * fg); }); }
  // 4) carboidratos completam as calorias de cada refeição (C)
  refeicoes.forEach(r => {
    const atual = somar(r.itens), carb = somar(r.itens.filter(i => i[2] === 'C'));
    if (carb.kcal > 0) { const fc = Math.min(3, Math.max(0.35, (r.alvo - (atual.kcal - carb.kcal)) / carb.kcal)); r.itens.forEach(it => { if (it[2] === 'C') it[1] *= fc; }); }
    r.itens.forEach(it => { it[1] = arred(it[0], it[1]); });
  });
  // 5) a diferença que sobrar vai para os carboidratos das refeições principais
  for (let volta = 0; volta < 3; volta++) {
    const dif = metas.kcal - somar(todos()).kcal;
    const principais = refeicoes.filter(r => ['almoco', 'jantar', 'cafe', 'lancheT'].includes(r.tipo));
    const carb = somar(principais.flatMap(r => r.itens.filter(i => i[2] === 'C' && ALIMENTOS[i[0]][1] === 'g')));
    if (Math.abs(dif) < 60 || carb.kcal <= 0) break;
    const fc = Math.min(1.8, Math.max(0.6, 1 + dif / carb.kcal));
    principais.forEach(r => r.itens.forEach(it => { if (it[2] === 'C' && ALIMENTOS[it[0]][1] === 'g') it[1] = arred(it[0], it[1] * fc); }));
  }
  refeicoes.forEach(r => { r.tot = somar(r.itens); });
  const tot = somar(refeicoes.flatMap(r => r.itens));
  return { metas, refeicoes, tot: { kcal: Math.round(tot.kcal), p: Math.round(tot.p), c: Math.round(tot.c), g: Math.round(tot.g) } };
}
function textoItem([k, q]) {
  const a = ALIMENTOS[k]; const n = a[0];
  if (a[1] === 'g') return `${q} ${n}`;
  if (k === 'banana' || k === 'fruta') return q === 1 ? `1 ${n}` : `${q} ${n.replace('banana', 'bananas').replace('fruta', 'frutas')}`;
  if (k === 'whey') return q === 1 ? '1 dose de whey protein' : `${q} doses de whey protein`;
  if (k === 'azeite' || k === 'amendoim') return `${String(q).replace('.', ',')} ${q > 1 ? n.replace('colher', 'colheres') : n}`;
  if (k === 'ovo' || k === 'claras') return `${q} ${q === 1 ? n.replace('ovos', 'ovo').replace('claras', 'clara') : n}`;
  return `${q} ${q === 1 ? n.replace('fatias', 'fatia') : n}`;
}
function refeicoesParaPlano(dieta) {
  return dieta.refeicoes.map((r, i) => ({
    id: 'n' + Date.now().toString(36) + i, type: 'Refeição', time: r.hora, title: r.titulo,
    details: r.itens.map(textoItem).join(' · ') + (r.extra ? ' · ' + r.extra : '') + ` (≈ ${Math.round(r.tot.kcal)} kcal · ${Math.round(r.tot.p)} g proteína)`
  }));
}

// ---------- Interface ----------
function idadeDe(al) { return al.idade || 30; }
function abrirGeradorDieta(al, depois, opc = {}) {
  const peso = (typeof pesoAtual === 'function' && pesoAtual(al)) || 70;
  const ant = al.dieta && al.dieta.dados || {};
  const v = (k, padrao) => (ant[k] ?? padrao);
  abrirModal(`<div class="card-head"><h3>🥗 Plano alimentar equilibrado${opc.para ? ` · ${esc(opc.para)}` : ''}</h3><button class="icon-btn" data-x aria-label="Fechar">✕</button></div>
    <p class="muted small" style="margin:0">${opc.para ? 'Calculado a partir dos dados do aluno. Revise as porções antes de enviar.' : 'O Kango calcula as suas calorias e proteína e monta as refeições. Preencha com os seus dados.'}</p>
    <form class="form-grid" id="f-dieta">
      <label>Sexo<select name="sexo"><option value="F" ${v('sexo', al.sexo) === 'F' ? 'selected' : ''}>Feminino</option><option value="M" ${v('sexo', al.sexo) === 'M' ? 'selected' : ''}>Masculino</option></select></label>
      <label>Idade<input type="number" name="idade" min="14" max="99" value="${v('idade', idadeDe(al))}" required></label>
      <label>Peso (kg)<input type="number" name="peso" step="0.1" min="30" max="300" value="${num(peso, 1).replace(',', '.')}" required></label>
      <label>Altura (cm)<input type="number" name="altura" min="120" max="230" value="${al.heightCm || v('altura', 170)}" required></label>
      <label class="full">Atividade física<select name="atividade">${Object.entries(ATIVIDADE).map(([k, [, t]]) => `<option value="${k}" ${v('atividade', 'moderado') === k ? 'selected' : ''}>${t}</option>`).join('')}</select></label>
      <label>Objetivo<select name="objetivo">${Object.keys(OBJ_DIETA).map(o => `<option ${(v('objetivo', al.goal) || 'Saúde e bem-estar') === o ? 'selected' : ''}>${o}</option>`).join('')}</select></label>
      <label>Alimentação<select name="dieta"><option value="tudo">Come de tudo</option><option value="veg" ${v('dieta') === 'veg' ? 'selected' : ''}>Vegetariana (ovos e laticínios)</option></select></label>
      <label>Refeições por dia<select name="refeicoes">${[4, 5, 6].map(n => `<option ${+v('refeicoes', 5) === n ? 'selected' : ''}>${n}</option>`).join('')}</select></label>
      <label>Acorda às<input type="time" name="acordar" value="${v('acordar', '07:00')}"></label>
      <div class="form-actions"><button class="btn btn-primary">Calcular plano</button></div>
    </form>
    <div id="dieta-res"></div>`, (m, fechar) => {
    m.classList.add('modal-larga');
    let ultima = null, dados = null, variacao = 0;
    const mostrar = () => {
      ultima = gerarDieta({ ...dados, variacao });
      const t = ultima.tot, mt = ultima.metas; const pct = x => Math.round(x / Math.max(1, t.kcal) * 100);
      $('#dieta-res', m).innerHTML = `<div class="dieta-metas">
          <div><span>Calorias</span><b>${num(t.kcal)}</b><small>meta ${num(mt.kcal)} kcal</small></div>
          <div><span>Proteína</span><b>${t.p} g</b><small>${pct(t.p * 4)}% · meta ${mt.p} g</small></div>
          <div><span>Carboidratos</span><b>${t.c} g</b><small>${pct(t.c * 4)}%</small></div>
          <div><span>Gorduras</span><b>${t.g} g</b><small>${pct(t.g * 9)}%</small></div></div>
        <p class="muted small" style="margin:0">Metabolismo basal ≈ ${num(mt.tmb)} kcal · gasto diário ≈ ${num(mt.manut)} kcal · estratégia: ${esc(mt.txt)}.</p>
        <ul class="due-list no-check">${refeicoesParaPlano(ultima).map(r => `<li><div class="due-day"><b>${r.time}</b><small>refeição</small></div><div class="due-tit">${esc(r.title)}<span class="cat">${esc(r.details)}</span></div><span></span></li>`).join('')}</ul>
        <p class="aviso-nuvem small" style="margin:0">ℹ️ Plano de referência calculado por fórmulas. Em caso de doença, gravidez, restrições alimentares ou acompanhamento clínico, siga a orientação de um nutricionista.</p>
        <div class="form-actions" style="display:flex;gap:8px;justify-content:flex-end;flex-wrap:wrap">
          <button type="button" class="btn" id="d-var">🔄 Outras opções de refeição</button>
          <label style="display:flex;gap:6px;align-items:center;color:var(--text)"><input type="checkbox" id="d-sup" style="width:auto" ${al.nutrition.some(n => n.type === 'Suplemento') ? 'checked' : ''}> manter suplementos atuais</label>
          <button type="button" class="btn btn-primary" id="d-usar">Usar este plano</button></div>`;
      $('#d-var', m).onclick = () => { variacao++; mostrar(); };
      $('#d-usar', m).onclick = () => {
        const sup = $('#d-sup', m).checked ? al.nutrition.filter(n => n.type === 'Suplemento') : [];
        al.nutrition = refeicoesParaPlano(ultima).concat(sup).sort((a, b) => a.time.localeCompare(b.time));
        al.dieta = { kcal: ultima.tot.kcal, p: ultima.tot.p, c: ultima.tot.c, g: ultima.tot.g, metaKcal: ultima.metas.kcal, metaP: ultima.metas.p, desde: HOJE, dados,
          refeicoes: ultima.refeicoes.map(r => ({ hora: r.hora, titulo: r.titulo, itens: r.itens.map(([k, q]) => [k, q]) })) };
        al.sexo = dados.sexo; al.idade = dados.idade; if (!al.heightCm) al.heightCm = dados.altura;
        salvar(); fechar(); depois(ultima);
      };
      $('#dieta-res', m).scrollIntoView({ behavior: 'smooth', block: 'start' });
    };
    $('#f-dieta', m).addEventListener('submit', e => {
      e.preventDefault(); const f = e.target.elements;
      dados = { sexo: f.sexo.value, idade: +f.idade.value, peso: +f.peso.value, altura: +f.altura.value, atividade: f.atividade.value, objetivo: f.objetivo.value, dieta: f.dieta.value, refeicoes: +f.refeicoes.value, acordar: f.acordar.value };
      variacao = 0; mostrar();
    });
  });
}
function htmlMetasDieta(al) {
  const d = al.dieta; if (!d) return '';
  return `<div class="dieta-metas"><div><span>Calorias</span><b>${num(d.kcal)}</b><small>kcal por dia</small></div><div><span>Proteína</span><b>${d.p} g</b><small>por dia</small></div><div><span>Carboidratos</span><b>${d.c} g</b><small>por dia</small></div><div><span>Gorduras</span><b>${d.g} g</b><small>por dia</small></div></div>`;
}

// ---------- Lista de compras ----------
// [nome na lista, secção do mercado, tipo ('g' peso, 'ml' volume, 'un' unidades), fator cozido→cru, embalagem [tamanho, nome]]
const COMPRA = {
  ovo: ['Ovos', 'Ovos e laticínios', 'un', 1, [12, 'dúzia']],
  claras: ['Ovos (para as claras)', 'Ovos e laticínios', 'un', 1, [12, 'dúzia']],
  iogurteGrego: ['Iogurte grego natural magro', 'Ovos e laticínios', 'g', 1, [500, 'pote de 500 g']],
  iogurte: ['Iogurte natural', 'Ovos e laticínios', 'g', 1, [125, 'iogurte de 125 g']],
  leite: ['Leite semidesnatado', 'Ovos e laticínios', 'ml', 1, [1000, 'litro']],
  queijo: ['Queijo fresco', 'Ovos e laticínios', 'g', 1, [250, 'embalagem de 250 g']],
  frango: ['Peito de frango', 'Carnes, peixes e tofu', 'g', 1.33],
  carne: ['Carne magra (patinho)', 'Carnes, peixes e tofu', 'g', 1.35],
  peixe: ['Peixe branco (pescada, bacalhau fresco…)', 'Carnes, peixes e tofu', 'g', 1.25],
  salmao: ['Salmão', 'Carnes, peixes e tofu', 'g', 1.2],
  tofu: ['Tofu', 'Carnes, peixes e tofu', 'g', 1, [200, 'bloco de 200 g']],
  atum: ['Atum ao natural (lata)', 'Mercearia', 'g', 1, [80, 'lata (80 g escorrido)']],
  arroz: ['Arroz (cru)', 'Mercearia', 'g', 0.4, [1000, 'pacote de 1 kg']],
  arrozInt: ['Arroz integral (cru)', 'Mercearia', 'g', 0.4, [1000, 'pacote de 1 kg']],
  massa: ['Massa integral (crua)', 'Mercearia', 'g', 0.45, [500, 'pacote de 500 g']],
  feijao: ['Feijão seco', 'Mercearia', 'g', 0.4, [500, 'pacote de 500 g']],
  grao: ['Grão-de-bico seco', 'Mercearia', 'g', 0.4, [500, 'pacote de 500 g']],
  lentilha: ['Lentilhas secas', 'Mercearia', 'g', 0.4, [500, 'pacote de 500 g']],
  aveia: ['Aveia em flocos', 'Mercearia', 'g', 1, [500, 'pacote de 500 g']],
  pao: ['Pão integral de forma', 'Mercearia', 'un', 1, [18, 'pacote (≈18 fatias)']],
  azeite: ['Azeite', 'Mercearia', 'ml', 1, [750, 'garrafa de 750 ml']],
  castanhas: ['Frutos secos (amêndoas, nozes)', 'Mercearia', 'g', 1, [200, 'pacote de 200 g']],
  amendoim: ['Pasta de amendoim', 'Mercearia', 'g', 1, [350, 'frasco de 350 g']],
  whey: ['Whey protein', 'Suplementos', 'un', 1, [33, 'embalagem de 1 kg (≈33 doses)']],
  banana: ['Bananas', 'Frutas', 'un', 1],
  fruta: ['Fruta da época (maçã, pera, laranja)', 'Frutas', 'un', 1],
  frutosVermelhos: ['Frutos vermelhos congelados', 'Frutas', 'g', 1, [300, 'saco de 300 g']],
  abacate: ['Abacate', 'Frutas', 'g', 1.35, [200, 'abacate médio']],
  batataDoce: ['Batata-doce', 'Legumes e verduras', 'g', 1.1],
  batata: ['Batatas', 'Legumes e verduras', 'g', 1.1],
  legumes: ['Legumes e salada variados (brócolos, cenoura, alface, tomate…)', 'Legumes e verduras', 'g', 1.1]
};
const SECOES = ['Carnes, peixes e tofu', 'Ovos e laticínios', 'Frutas', 'Legumes e verduras', 'Mercearia', 'Suplementos', 'Outros'];
const ICONE_SECAO = { 'Carnes, peixes e tofu': '🥩', 'Ovos e laticínios': '🥚', 'Frutas': '🍎', 'Legumes e verduras': '🥦', 'Mercearia': '🛒', 'Suplementos': '💊', 'Outros': '📝' };
// Palavras para reconhecer alimentos em planos escritos à mão
const PALAVRAS = [['batata-doce', 'batataDoce'], ['batata doce', 'batataDoce'], ['arroz integral', 'arrozInt'], ['iogurte grego', 'iogurteGrego'], ['frutos vermelhos', 'frutosVermelhos'], ['pasta de amendoim', 'amendoim'],
  ['grão', 'grao'], ['grao', 'grao'], ['frango', 'frango'], ['patinho', 'carne'], ['carne', 'carne'], ['bife', 'carne'], ['salmão', 'salmao'], ['salmao', 'salmao'], ['atum', 'atum'], ['peixe', 'peixe'], ['pescada', 'peixe'], ['tofu', 'tofu'],
  ['clara', 'claras'], ['omelete', 'ovo'], ['ovo', 'ovo'], ['pão', 'pao'], ['pao', 'pao'], ['panqueca de aveia', 'aveia'], ['aveia', 'aveia'], ['banana', 'banana'], ['maçã', 'fruta'], ['pera', 'fruta'], ['laranja', 'fruta'], ['fruta', 'fruta'],
  ['iogurte', 'iogurte'], ['leite', 'leite'], ['queijo', 'queijo'], ['whey', 'whey'], ['feijão', 'feijao'], ['feijao', 'feijao'], ['lentilha', 'lentilha'], ['massa', 'massa'], ['macarrão', 'massa'], ['arroz', 'arroz'], ['batata', 'batata'],
  ['legume', 'legumes'], ['salada', 'legumes'], ['brócol', 'legumes'], ['quinoa', null], ['azeite', 'azeite'], ['abacate', 'abacate'], ['amêndoa', 'castanhas'], ['noz', 'castanhas'], ['castanha', 'castanhas'], ['amendoim', 'amendoim']];
// Porção típica quando o texto não diz a quantidade
const PORCAO = { frango: 150, carne: 150, peixe: 160, salmao: 130, atum: 80, tofu: 150, ovo: 2, claras: 3, pao: 2, aveia: 40, banana: 1, fruta: 1, iogurte: 170, iogurteGrego: 170, leite: 200, queijo: 40, whey: 1,
  feijao: 80, grao: 80, lentilha: 80, massa: 120, arroz: 120, arrozInt: 120, batata: 150, batataDoce: 150, legumes: 150, azeite: 1, abacate: 50, castanhas: 20, amendoim: 1, frutosVermelhos: 80 };

// Lê "150 g de frango · 2 ovos · arroz" e devolve [[chave, quantidade], …] e o que não reconheceu
function lerRefeicao(texto) {
  const itens = [], outros = [];
  String(texto || '').replace(/\(≈[^)]*\)/g, '').split(/·|,|\+|;|\be\b(?=\s)/i).map(x => x.trim()).filter(Boolean).forEach(seg => {
    const t = seg.toLowerCase();
    const hit = PALAVRAS.find(([p]) => t.includes(p));
    if (!hit) { if (!/café|chá|água|canela|a gosto|sem açúcar/.test(t)) outros.push(seg); return; }
    const k = hit[1]; if (!k) { outros.push(seg); return; }
    const m = t.match(/(\d+(?:[.,]\d+)?)\s*(kg|g|ml|l\b)?/); let q = PORCAO[k] || 1;
    if (m) {
      const n = parseFloat(m[1].replace(',', '.')); const u = m[2];
      const a = ALIMENTOS[k];
      if (a[1] === 'un') q = u === 'g' ? n / a[2] : n;                 // "2 ovos" ou "100 g de pão"
      else q = u === 'kg' || u === 'l' ? n * 1000 : n;
    }
    itens.push([k, q]);
  });
  return { itens, outros };
}
function itensDoPlano(al) {
  const d = al.dieta;
  if (d && d.refeicoes && d.refeicoes.length) return { itens: d.refeicoes.flatMap(r => r.itens), outros: [], sup: al.nutrition.filter(n => n.type === 'Suplemento') };
  const ref = al.nutrition.filter(n => n.type !== 'Suplemento').map(n => lerRefeicao(n.details || n.title));
  return { itens: ref.flatMap(r => r.itens), outros: ref.flatMap(r => r.outros), sup: al.nutrition.filter(n => n.type === 'Suplemento') };
}
const fmtPeso = g => (g >= 1000 ? `${num(g / 1000, g % 1000 ? 1 : 0)} kg` : `${Math.round(g / 10) * 10} g`);
const fmtVol = ml => (ml >= 1000 ? `${num(ml / 1000, ml % 1000 ? 1 : 0)} L` : `${Math.round(ml / 10) * 10} ml`);
function listaDeCompras(al, dias) {
  const { itens, outros, sup } = itensDoPlano(al);
  const soma = {};
  itens.forEach(([k, q]) => { if (COMPRA[k]) soma[k] = (soma[k] || 0) + q * dias; });
  const linhas = Object.entries(soma).map(([k, q]) => {
    const [nome, secao, tipo, fator, emb] = COMPRA[k]; const a = ALIMENTOS[k];
    let qtd, extra = '';
    if (tipo === 'un') { const n = Math.ceil(q - 0.01); qtd = k === 'whey' ? `${n} doses` : k === 'pao' ? `${n} fatias` : `${n}`; if (emb) { const e = Math.ceil(n / emb[0]); extra = k === 'ovo' || k === 'claras' ? `${num(n / 12, n % 12 ? 1 : 0)} dúzia${n > 12 ? 's' : ''}` : `${e} × ${emb[1]}`; } }
    else {
      let base = a[1] === 'un' ? q * a[2] : q;                              // colheres de azeite → ml / g
      base *= fator;
      qtd = tipo === 'ml' ? fmtVol(base) : fmtPeso(base);
      if (k === 'abacate') extra = `≈ ${Math.max(1, Math.ceil(base / 200))} abacate${base > 200 ? 's' : ''}`;
      else if (emb) { const e = Math.max(1, Math.ceil(base / emb[0])); extra = `${e} × ${emb[1]}`; }
      if (fator !== 1 && fator < 1) extra = (extra ? extra + ' · ' : '') + 'peso cru/seco';
      if (fator > 1 && k !== 'abacate') extra = (extra ? extra + ' · ' : '') + 'peso cru';
    }
    return { id: k, nome, secao, qtd, extra };
  });
  sup.forEach(s => linhas.push({ id: 'sup-' + s.title, nome: s.title, secao: 'Suplementos', qtd: `${dias} doses`, extra: s.details || '' }));
  [...new Set(outros)].forEach(o => linhas.push({ id: 'o-' + o, nome: o, secao: 'Outros', qtd: '', extra: 'conforme o plano' }));
  return SECOES.map(sec => ({ sec, linhas: linhas.filter(l => l.secao === sec).sort((a, b) => a.nome.localeCompare(b.nome)) })).filter(g => g.linhas.length);
}
function textoLista(al, dias, grupos, marcados) {
  return `🛒 Lista de compras VitaPulse · ${al.name.split(' ')[0]} · ${dias} dias\n` + grupos.map(g => `\n${ICONE_SECAO[g.sec]} ${g.sec}\n` + g.linhas.map(l => `${marcados[l.id] ? '☑' : '☐'} ${l.nome}${l.qtd ? ' — ' + l.qtd : ''}${l.extra ? ' (' + l.extra + ')' : ''}`).join('\n')).join('\n');
}
function abrirListaCompras(al) {
  if (!al.nutrition.length) return toast('Ainda não há plano alimentar para gerar a lista.');
  const chave = 'vitapulse_compras_' + al.id;
  let marcados = {}; try { marcados = JSON.parse(localStorage.getItem(chave) || '{}'); } catch (e) {}
  let dias = 7;
  abrirModal(`<div class="card-head"><h3>🛒 Lista de compras</h3><button class="icon-btn" data-x aria-label="Fechar">✕</button></div>
    <div class="card-head"><div class="seg" id="lc-dias">${[3, 7, 14].map(d => `<button type="button" data-d="${d}" class="${d === dias ? 'on' : ''}">${d} dias</button>`).join('')}</div>
      <span class="muted small">para o plano de ${esc(al.name.split(' ')[0])}</span></div>
    <div id="lc-lista" class="lc"></div>
    <p class="muted small" style="margin:0">Quantidades já em peso cru (arroz, massa e leguminosas secas; carnes e peixes antes de cozinhar). Ajuste à sua despensa.</p>
    <div style="display:flex;gap:8px;flex-wrap:wrap;justify-content:flex-end">
      <button type="button" class="btn btn-sm" id="lc-limpar">↺ Desmarcar tudo</button>
      <button type="button" class="btn btn-sm" id="lc-copiar">📋 Copiar</button>
      <a class="btn btn-sm" id="lc-whats" target="_blank" rel="noopener">💬 WhatsApp</a>
      <button type="button" class="btn btn-sm btn-primary" id="lc-print">🖨️ Imprimir</button></div>`, m => {
    m.classList.add('modal-larga');
    let grupos = [];
    const guardar = () => { try { localStorage.setItem(chave, JSON.stringify(marcados)); } catch (e) {} };
    const pintar = () => {
      grupos = listaDeCompras(al, dias);
      $('#lc-lista', m).innerHTML = grupos.map(g => `<div class="lc-sec"><h4>${ICONE_SECAO[g.sec]} ${esc(g.sec)}</h4>${g.linhas.map(l => `<label class="lc-item ${marcados[l.id] ? 'ok' : ''}"><input type="checkbox" data-id="${esc(l.id)}" ${marcados[l.id] ? 'checked' : ''}><span class="lc-nome">${esc(l.nome)}${l.extra ? `<small>${esc(l.extra)}</small>` : ''}</span><b>${esc(l.qtd)}</b></label>`).join('')}</div>`).join('') || '<div class="vazio">Não encontrei alimentos no plano.</div>';
      $('#lc-whats', m).href = 'https://wa.me/?text=' + encodeURIComponent(textoLista(al, dias, grupos, marcados));
    };
    pintar();
    $('#lc-dias', m).addEventListener('click', e => { const b = e.target.closest('[data-d]'); if (!b) return; dias = +b.dataset.d; $$('#lc-dias button', m).forEach(x => x.classList.toggle('on', x === b)); pintar(); });
    $('#lc-lista', m).addEventListener('change', e => { const c = e.target.closest('[data-id]'); if (!c) return; marcados[c.dataset.id] = c.checked; if (!c.checked) delete marcados[c.dataset.id]; guardar(); c.closest('.lc-item').classList.toggle('ok', c.checked); $('#lc-whats', m).href = 'https://wa.me/?text=' + encodeURIComponent(textoLista(al, dias, grupos, marcados)); });
    $('#lc-limpar', m).onclick = () => { marcados = {}; guardar(); pintar(); };
    $('#lc-copiar', m).onclick = () => { const t = textoLista(al, dias, grupos, marcados); navigator.clipboard?.writeText(t).then(() => toast('Lista copiada ✓'), () => toast('Não consegui copiar')); };
    $('#lc-print', m).onclick = () => {
      const w = window.open('', '_blank'); if (!w) return toast('Permita janelas pop-up para imprimir.');
      w.document.write(`<!doctype html><meta charset="utf-8"><title>Lista de compras</title><style>body{font-family:system-ui,sans-serif;padding:24px;max-width:720px;margin:auto}h1{font-size:20px}h2{font-size:15px;margin:18px 0 6px;border-bottom:1px solid #ddd;padding-bottom:4px}li{list-style:none;padding:3px 0}small{color:#666}</style>
        <h1>🛒 Lista de compras · ${esc(al.name)} · ${dias} dias</h1>${grupos.map(g => `<h2>${ICONE_SECAO[g.sec]} ${esc(g.sec)}</h2><ul style="padding:0">${g.linhas.map(l => `<li>☐ ${esc(l.nome)}${l.qtd ? ' — <b>' + esc(l.qtd) + '</b>' : ''} ${l.extra ? '<small>(' + esc(l.extra) + ')</small>' : ''}</li>`).join('')}</ul>`).join('')}<p><small>Gerada pelo Kango · VitaPulse</small></p>`);
      w.document.close(); w.focus(); w.print();
    };
  });
}
