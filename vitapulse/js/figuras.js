// VitaPulse — ilustrações dos exercícios.
// Cada exercício é uma pose de um atleta (vista lateral, virado para a direita) em dois
// momentos do movimento (a → b). O desenho é gerado em SVG por cinemática simples:
// ângulos absolutos de cada segmento (0° = para baixo, 90° = para a frente, 180° = para cima).
(function () {
  const COR = {
    pele: '#f1c09a', peleF: '#d69c74', camisa: '#0a9d6a', camisaF: '#067452', short: '#1f2a37', shortF: '#111827',
    tenis: '#f8fafc', sola: '#334155', cabelo: '#3b2a20', faixa: '#14c48a',
    ferro: '#334155', anilha: '#1e293b', aro: '#ef4444', banco: '#94a3b8', estofo: '#475569', chao: '#e2e8f0', maquina: '#cbd5e1'
  };
  const LEN = { tronco: 42, braco: 24, ante: 22, coxa: 33, perna: 31, pe: 11 };
  const rad = a => a * Math.PI / 180;
  const vec = (a, l) => [Math.sin(rad(a)) * l, Math.cos(rad(a)) * l];   // 0 = baixo, 90 = frente
  const add = (p, v) => [p[0] + v[0], p[1] + v[1]];
  const f1 = n => Math.round(n * 10) / 10;
  const L = (a, b, c, w) => `<line x1="${f1(a[0])}" y1="${f1(a[1])}" x2="${f1(b[0])}" y2="${f1(b[1])}" stroke="${c}" stroke-width="${w}" stroke-linecap="round"/>`;
  const Ci = (p, r, c, extra = '') => `<circle cx="${f1(p[0])}" cy="${f1(p[1])}" r="${r}" fill="${c}" ${extra}/>`;
  const mix = (a, b, t) => a + (b - a) * t;

  // Dois segmentos (IK): da raiz até ao alvo, dobrando para o lado `dobra` (+1 / -1)
  function ik(raiz, alvo, l1, l2, dobra) {
    const dx = alvo[0] - raiz[0], dy = alvo[1] - raiz[1];
    const d = Math.min(Math.max(Math.hypot(dx, dy), 1), l1 + l2 - 0.01);
    const base = Math.atan2(dx, dy) * 180 / Math.PI;
    const alfa = Math.acos(Math.min(1, Math.max(-1, (l1 * l1 + d * d - l2 * l2) / (2 * l1 * d)))) * 180 / Math.PI;
    const a1 = base + dobra * alfa; const meio = add(raiz, vec(a1, l1));
    return [a1, Math.atan2(alvo[0] - meio[0], alvo[1] - meio[1]) * 180 / Math.PI];
  }
  function resolverAlvo(ref, J) {
    if (Array.isArray(ref)) return ref;
    if (ref.c) return [ref.c[0] + Math.cos(rad(ref.a)) * ref.r, ref.c[1] + Math.sin(rad(ref.a)) * ref.r];
    const base = { cab: J.cab, ombro: J.ombro, hip: J.hip }[ref.de]; return add(base, ref.d || [0, 0]);
  }
  function juntas(p) {
    const hip = p.hip;
    const tv = [Math.sin(rad(p.t)), -Math.cos(rad(p.t))];               // tronco: 0 = para cima
    const ombro = add(hip, [tv[0] * LEN.tronco, tv[1] * LEN.tronco]);
    const cab = add(ombro, [tv[0] * 14, tv[1] * 14]);
    const J = { hip, ombro, cab, tv };
    const braco = (a) => {
      let ang = a;
      if (a && !Array.isArray(a)) ang = ik(ombro, resolverAlvo(a.to, J), LEN.braco, LEN.ante + 3, a.dobra ?? -1);
      const c = add(ombro, vec(ang[0], LEN.braco)); const m = add(c, vec(ang[1], LEN.ante)); return { c, m, mao: add(m, vec(ang[1], 3)) };
    };
    const perna = (l) => {
      let ang = l, peA = Array.isArray(l) ? (l[2] ?? 90) : (l.pe ?? 90);
      if (!Array.isArray(l)) ang = ik(hip, resolverAlvo(l.to, J), LEN.coxa, LEN.perna, l.dobra ?? 1);
      const j = add(hip, vec(ang[0], LEN.coxa)); const t = add(j, vec(ang[1], LEN.perna)); const pe = add(t, vec(peA, LEN.pe)); return { j, t, pe };
    };
    J.aN = braco(p.aN); J.aF = braco(p.aF || p.aN); J.lN = perna(p.lN); J.lF = perna(p.lF || p.lN);
    return J;
  }

  function membroPerna(hip, l, near) {
    const sh = near ? COR.short : COR.shortF, pe = near ? COR.pele : COR.peleF;
    const meio = [mix(hip[0], l.j[0], 0.62), mix(hip[1], l.j[1], 0.62)];
    return L(hip, meio, sh, 16) + L(meio, l.j, pe, 13) + L(l.j, l.t, pe, 11)
      + L(l.t, l.pe, COR.tenis, 8) + L([l.t[0] - 1, l.t[1] + 3], [l.pe[0], l.pe[1] + 3], COR.sola, 3);
  }
  function membroBraco(ombro, a, near) {
    const ca = near ? COR.camisa : COR.camisaF, pe = near ? COR.pele : COR.peleF;
    const meio = [mix(ombro[0], a.c[0], 0.45), mix(ombro[1], a.c[1], 0.45)];
    return L(ombro, meio, ca, 13) + L(meio, a.c, pe, 10) + L(a.c, a.m, pe, 8.5) + Ci(a.mao, 4.6, pe);
  }
  function cabeca(J) {
    const c = J.cab, tv = J.tv, ang = Math.atan2(tv[0], -tv[1]) * 180 / Math.PI;
    return L(J.ombro, add(J.ombro, [tv[0] * 7, tv[1] * 7]), COR.pele, 8)
      + `<g transform="translate(${f1(c[0])} ${f1(c[1])}) rotate(${f1(ang)})">`
      + `<ellipse cx="1" cy="0" rx="9.5" ry="10.5" fill="${COR.pele}"/>`
      + `<path d="M-9.5 -1 C-10 -9 -3 -13 3 -12 C8 -11 10 -7 9.6 -3 L-1 -4 Z" fill="${COR.cabelo}"/>`
      + `<rect x="-10" y="-5.5" width="20.2" height="3.6" rx="1.8" fill="${COR.faixa}"/>`
      + `<circle cx="5.4" cy="0.4" r="1.2" fill="#1f2937"/><path d="M9.6 1.5 L11.2 3.5 L9.4 4.2" fill="${COR.peleF}"/>`
      + `<ellipse cx="-2.5" cy="1.5" rx="2.2" ry="2.8" fill="${COR.peleF}"/></g>`;
  }
  function tronco(J) {
    const pescoco = add(J.ombro, [J.tv[0] * 2, J.tv[1] * 2]);
    return L(J.hip, pescoco, COR.camisa, 25) + L(J.hip, add(J.hip, [J.tv[0] * 6, J.tv[1] * 6]), COR.short, 25);
  }

  // ---------- equipamentos ----------
  const ponto = (J, ref) => Array.isArray(ref) ? ref : ({ hN: J.aN.mao, hF: J.aF.mao, pN: J.lN.pe, pF: J.lF.pe, tN: J.lN.t, joN: J.lN.j, ombro: J.ombro, hip: J.hip, cab: J.cab }[ref]);
  const meioMaos = J => [mix(J.aN.mao[0], J.aF.mao[0], 0.5), mix(J.aN.mao[1], J.aF.mao[1], 0.5)];
  function anilha(p, r = 15) {
    return Ci(p, r, COR.anilha) + `<circle cx="${f1(p[0])}" cy="${f1(p[1])}" r="${r - 3}" fill="none" stroke="${COR.aro}" stroke-width="2"/>` + Ci(p, 3.2, '#94a3b8');
  }
  function haltere(p, r = 7) { return Ci(p, r, COR.anilha) + `<circle cx="${f1(p[0])}" cy="${f1(p[1])}" r="${r - 2}" fill="none" stroke="${COR.aro}" stroke-width="1.6"/>` + Ci(p, 2, '#94a3b8'); }
  function eq(e, J, k) {
    switch (e.t) {
      case 'chao': return `<rect x="8" y="${e.y ?? 136}" width="224" height="5" rx="2.5" fill="${COR.chao}"/>`;
      case 'tapete': return `<rect x="${e.x}" y="${e.y}" width="${e.w}" height="5" rx="2.5" fill="#a7f3d0"/>`;
      case 'banco': return `<rect x="${e.x}" y="${e.y}" width="${e.w}" height="9" rx="4" fill="${COR.estofo}"/>` + (e.pes === false ? '' : `<rect x="${e.x + 8}" y="${e.y + 9}" width="6" height="${e.h ?? 30}" fill="${COR.banco}"/><rect x="${e.x + e.w - 14}" y="${e.y + 9}" width="6" height="${e.h ?? 30}" fill="${COR.banco}"/>`);
      case 'bancoInc': { const p = e.p1, q = e.p2; return L(p, q, COR.estofo, 10) + `<rect x="${Math.min(p[0], q[0]) + 6}" y="${Math.max(p[1], q[1])}" width="6" height="${e.h ?? 28}" fill="${COR.banco}"/><rect x="${Math.max(p[0], q[0]) - 12}" y="${Math.max(p[1], q[1])}" width="6" height="${e.h ?? 28}" fill="${COR.banco}"/>`; }
      case 'rect': return `<rect x="${e.x}" y="${e.y}" width="${e.w}" height="${e.h}" rx="${e.r ?? 3}" fill="${e.c || COR.maquina}"/>`;
      case 'linha': return L(e.a, e.b, e.c || COR.maquina, e.w || 5);
      case 'barra': { const p0 = e.at ? ponto(J, e.at) : meioMaos(J); const p = [p0[0] + (e.dx || 0), p0[1] + (e.dy || 0)]; return anilha(p, e.r || 15); }
      case 'barraFixa': return `<rect x="${e.x - 3}" y="${e.y - 3}" width="6" height="${150}" fill="${COR.maquina}"/>` + L([e.x - 30, e.y], [e.x + 60, e.y], COR.ferro, 5);
      case 'halter': return (e.so !== 'N' ? haltere(J.aF.mao, e.r) : '') + (e.so !== 'F' ? haltere(J.aN.mao, e.r) : '');
      case 'kb': { const p = ponto(J, 'hN'); return `<path d="M${f1(p[0] - 6)} ${f1(p[1] + 2)} q6 -12 12 0" fill="none" stroke="${COR.anilha}" stroke-width="3.5"/>` + Ci([p[0], p[1] + 11], 10, COR.anilha); }
      case 'cabo': { const a = e.de, b = ponto(J, e.ate || 'hN'); return `<rect x="${e.colX ?? a[0] - 5}" y="4" width="10" height="132" rx="3" fill="${COR.maquina}"/>` + Ci(a, 5, COR.ferro) + L(a, b, '#64748b', 2) + (e.pega === false ? '' : L([b[0] - 6, b[1]], [b[0] + 6, b[1]], COR.ferro, 4)); }
      case 'polia': { const a = e.de, b = ponto(J, e.ate || 'hN'); return Ci(a, 5, COR.ferro) + L(a, b, '#64748b', 2); }
      case 'bola': { const p = e.at ? ponto(J, e.at) : meioMaos(J); return Ci(p, e.r || 11, e.c || '#f97316') + `<path d="M${f1(p[0] - (e.r || 11))} ${f1(p[1])} h${2 * (e.r || 11)}" stroke="#7c2d12" stroke-width="1.4"/>`; }
      case 'caixa': return `<rect x="${e.x}" y="${e.y}" width="${e.w}" height="${136 - e.y}" rx="4" fill="#fbbf24"/><rect x="${e.x}" y="${e.y}" width="${e.w}" height="5" rx="2" fill="#f59e0b"/>`;
      case 'esteira': return `<rect x="40" y="128" width="170" height="9" rx="4.5" fill="${COR.ferro}"/>` + L([196, 128], [206, 58], COR.maquina, 6) + L([196, 60], [180, 64], COR.maquina, 5) + `<rect x="198" y="48" width="18" height="12" rx="3" fill="${COR.estofo}"/>`;
      case 'bike': return Ci([176, 116], 17, 'none', `stroke="${COR.ferro}" stroke-width="5"`) + L([108, 92], [176, 116], COR.maquina, 7) + L([108, 92], [100, 132], COR.maquina, 7) + L([86, 134], [190, 134], COR.maquina, 6)
        + L([176, 116], [186, 62], COR.maquina, 6) + L([186, 62], [170, 58], COR.ferro, 5) + `<rect x="96" y="88" width="24" height="7" rx="3.5" fill="${COR.estofo}"/>` + Ci([132, 112], 7, COR.ferro);
      case 'remo': return L([30, 128], [214, 128], COR.maquina, 6) + `<rect x="${f1(J.hip[0] - 14)}" y="${f1(J.hip[1] + 3)}" width="28" height="8" rx="4" fill="${COR.estofo}"/>` + `<rect x="196" y="92" width="22" height="38" rx="8" fill="${COR.ferro}"/>` + L([206, 104], ponto(J, 'hN'), '#64748b', 2) + L([172, 112], [176, 128], COR.maquina, 4);
      case 'corda': { const a = J.aN.mao, y = 186 - (k || 0) * 30; return `<path d="M${f1(a[0])} ${f1(a[1])} C ${f1(a[0] + 34)} ${y}, ${f1(a[0] - 70)} ${y}, ${f1(a[0] - 4)} ${f1(a[1] + 1)}" fill="none" stroke="#0ea5e9" stroke-width="2.4"/>`; }
      case 'paralelas': return `<rect x="${e.x}" y="${e.y}" width="40" height="6" rx="3" fill="${COR.ferro}"/><rect x="${e.x + 30}" y="${e.y}" width="6" height="${136 - e.y}" fill="${COR.maquina}"/>`;
      case 'legpress': { const p = ponto(J, 'pN'); return L([58, 136], [210, 40], COR.maquina, 6) + `<g transform="translate(${f1(p[0] + 4)} ${f1(p[1])}) rotate(-32)"><rect x="-4" y="-26" width="10" height="44" rx="3" fill="${COR.ferro}"/></g>` + `<rect x="40" y="96" width="44" height="10" rx="5" fill="${COR.estofo}" transform="rotate(-8 62 101)"/><rect x="24" y="64" width="10" height="40" rx="5" fill="${COR.estofo}" transform="rotate(-38 29 84)"/>`; }
      case 'extensora': { const t = J.lN.t; return `<rect x="70" y="92" width="52" height="10" rx="5" fill="${COR.estofo}"/><rect x="62" y="48" width="10" height="50" rx="5" fill="${COR.estofo}"/><rect x="84" y="102" width="8" height="34" fill="${COR.maquina}"/>` + Ci([f1(t[0] + 2), f1(t[1] + 2)], 5.5, COR.ferro); }
      case 'flexora': { const t = J.lN.t; return `<rect x="34" y="96" width="120" height="10" rx="5" fill="${COR.estofo}"/><rect x="60" y="106" width="8" height="30" fill="${COR.maquina}"/><rect x="128" y="106" width="8" height="30" fill="${COR.maquina}"/>` + Ci([f1(t[0]), f1(t[1] - 3)], 5.5, COR.ferro); }
      case 'step': return `<rect x="${e.x}" y="${e.y}" width="${e.w}" height="${136 - e.y}" rx="4" fill="${COR.maquina}"/>`;
      default: return '';
    }
  }

  // ---------- poses ----------
  // A(x, y, dobra, pe): alvo fixo para mão/tornozelo · R(ref, dx, dy, dobra): alvo relativo (cab, ombro, hip)
  const A = (x, y, dobra, pe) => ({ to: [x, y], dobra, pe });
  const R = (de, dx, dy, dobra) => ({ to: { de, d: [dx, dy] }, dobra });
  const PD = (c, r, ang, pe) => ({ to: { c, r, a: ang }, pe });
  const CH = { t: 'chao' };
  const EM_PE = { lN: A(126, 130, 1), lF: A(114, 130, 1) };
  const BANCO = { t: 'banco', x: 30, y: 98, w: 92 };
  const deitado = { hip: [98, 93], t: -90, lN: A(140, 130, 1), lF: A(132, 130, 1) };      // de costas no banco, cabeça à esquerda
  const sentado = (x, y) => ({ hip: [x, y], t: -4, lN: A(x + 40, 130, 1), lF: A(x + 34, 130, 1) });
  const POSES = {
    generico: { a: { hip: [120, 67], t: 0, aN: [6, 4], aF: [-6, -4], ...EM_PE }, b: { hip: [120, 67], t: 0, aN: [16, 24], aF: [-16, -24], ...EM_PE }, eq: [CH] },
    // ---------------- Peito ----------------
    supino: { a: { ...deitado, aN: A(60, 46) }, b: { ...deitado, aN: A(64, 80, 1) }, eq: [CH, BANCO, { t: 'barra' }] },
    supinoInc: { a: { hip: [100, 96], t: -58, aN: A(74, 22), lN: A(144, 130, 1), lF: A(136, 130, 1) }, b: { hip: [100, 96], t: -58, aN: A(76, 56, 1), lN: A(144, 130, 1), lF: A(136, 130, 1) }, eq: [CH, { t: 'bancoInc', p1: [104, 104], p2: [58, 64], h: 32 }, { t: 'rect', x: 92, y: 100, w: 30, h: 8, c: COR.estofo }, { t: 'barra' }] },
    supinoDecl: { a: { hip: [96, 84], t: -112, aN: A(56, 40), lN: A(132, 96, 1, 150), lF: A(126, 96, 1, 150) }, b: { hip: [96, 84], t: -112, aN: A(62, 72, 1), lN: A(132, 96, 1, 150), lF: A(126, 96, 1, 150) }, eq: [CH, { t: 'linha', a: [40, 104], b: [110, 90], c: COR.estofo, w: 9 }, { t: 'rect', x: 60, y: 104, w: 6, h: 32 }, { t: 'rect', x: 104, y: 94, w: 6, h: 42 }, { t: 'barra' }] },
    supinoHalter: { a: { ...deitado, aN: A(60, 48), aF: A(60, 48) }, b: { ...deitado, aN: A(66, 84, 1), aF: A(66, 84, 1) }, eq: [CH, BANCO, { t: 'halter', r: 8 }] },
    crucifixo: { a: { ...deitado, aN: A(60, 48) }, b: { ...deitado, aN: A(70, 102, 1) }, eq: [CH, BANCO, { t: 'halter', r: 8 }] },
    crossover: { a: { hip: [118, 68], t: 14, aN: A(98, 24), lN: A(138, 130, 1), lF: A(104, 130, 1) }, b: { hip: [118, 68], t: 14, aN: A(156, 70, 1), lN: A(138, 130, 1), lF: A(104, 130, 1) }, eq: [CH, { t: 'rect', x: 40, y: 4, w: 10, h: 132 }, { t: 'polia', de: [50, 18] }] },
    flexao: { a: { hip: [104, 102], t: 69, aN: A(144, 134), lN: A(46, 124, -1, 20), lF: A(46, 124, -1, 20) }, b: { hip: [104, 114], t: 80, aN: A(144, 134, 1), lN: A(42, 124, -1, 20), lF: A(42, 124, -1, 20) }, eq: [CH] },
    mergulho: { a: { hip: [118, 72], t: 6, aN: A(126, 74), lN: [12, -30, 60], lF: [6, -40, 50] }, b: { hip: [114, 94], t: 18, aN: A(126, 74, 1), lN: [22, -20, 70], lF: [16, -30, 60] }, eq: [CH, { t: 'paralelas', x: 108, y: 76 }] },
    // ---------------- Costas ----------------
    puxada: { a: { ...sentado(110, 98), aN: A(128, 18) }, b: { ...sentado(110, 98), t: -10, aN: A(126, 52, -1) }, eq: [CH, { t: 'rect', x: 88, y: 100, w: 46, h: 9, c: COR.estofo }, { t: 'rect', x: 106, y: 109, w: 8, h: 27 }, { t: 'rect', x: 158, y: 4, w: 10, h: 132 }, { t: 'rect', x: 118, y: 2, w: 50, h: 6 }, { t: 'cabo', de: [128, 8], colX: 158 }] },
    barraFixa: { vb: '0 -4 240 148', a: { hip: [122, 106], t: 0, aN: A(128, 14), lN: [8, -30, 40], lF: [2, -40, 30] }, b: { hip: [122, 72], t: 4, aN: A(128, 14, -1), lN: [16, -20, 50], lF: [10, -30, 40] }, eq: [{ t: 'barraFixa', x: 128, y: 14 }] },
    remada: { a: { hip: [100, 72], t: 62, aN: A(142, 104), ...{ lN: A(116, 130, 1), lF: A(104, 130, 1) } }, b: { hip: [100, 72], t: 62, aN: A(124, 82, -1), lN: A(116, 130, 1), lF: A(104, 130, 1) }, eq: [CH, { t: 'barra', r: 14 }] },
    remadaHalter: { a: { hip: [82, 72], t: 76, aN: A(124, 116), aF: A(126, 96), lN: A(88, 130, 1), lF: [-20, 0, 90] }, b: { hip: [82, 72], t: 76, aN: A(100, 82, -1), aF: A(126, 96), lN: A(88, 130, 1), lF: [-20, 0, 90] }, eq: [CH, { t: 'banco', x: 104, y: 100, w: 70, h: 27 }, { t: 'halter', so: 'N', r: 8 }] },
    remadaSentada: { a: { hip: [84, 118], t: 22, aN: A(150, 98), lN: A(150, 118, 1, 160), lF: A(146, 118, 1, 160) }, b: { hip: [84, 118], t: -6, aN: A(104, 96, -1), lN: A(150, 118, 1, 160), lF: A(146, 118, 1, 160) }, eq: [CH, { t: 'rect', x: 64, y: 122, w: 54, h: 9, c: COR.estofo }, { t: 'rect', x: 156, y: 108, w: 8, h: 28 }, { t: 'rect', x: 200, y: 70, w: 10, h: 66 }, { t: 'cabo', de: [204, 96], colX: 200 }] },
    terra: { a: { hip: [98, 88], t: 56, aN: A(128, 118), lN: A(124, 130, 1), lF: A(116, 130, 1) }, b: { hip: [116, 67], t: 0, aN: A(122, 80), lN: A(122, 130, 1), lF: A(114, 130, 1) }, eq: [CH, { t: 'barra', at: 'hN', r: 15 }] },
    pulldownBraco: { a: { hip: [112, 70], t: 30, aN: A(158, 24), lN: A(130, 130, 1), lF: A(118, 130, 1) }, b: { hip: [112, 70], t: 30, aN: A(136, 92), lN: A(130, 130, 1), lF: A(118, 130, 1) }, eq: [CH, { t: 'rect', x: 176, y: 4, w: 10, h: 132 }, { t: 'cabo', de: [180, 16], colX: 176 }] },
    hiperextensao: { a: { hip: [118, 80], t: 136, aN: R('ombro', -6, -10, 1), lN: A(70, 122, -1, 20), lF: A(70, 122, -1, 20) }, b: { hip: [118, 80], t: 52, aN: R('ombro', 6, 10, 1), lN: A(70, 122, -1, 20), lF: A(70, 122, -1, 20) }, eq: [CH, { t: 'linha', a: [108, 98], b: [132, 80], c: COR.estofo, w: 10 }, { t: 'linha', a: [56, 136], b: [120, 92], c: COR.maquina, w: 6 }, { t: 'linha', a: [60, 128], b: [76, 116], c: COR.estofo, w: 8 }] },
    // ---------------- Ombros ----------------
    desenvolvimento: { a: { ...sentado(112, 98), aN: A(118, 8), aF: A(110, 8) }, b: { ...sentado(112, 98), aN: A(132, 50, 1), aF: A(98, 50, -1) }, eq: [CH, { t: 'banco', x: 84, y: 100, w: 50, h: 27 }, { t: 'rect', x: 82, y: 50, w: 9, h: 52, c: COR.estofo }, { t: 'halter', r: 8 }] },
    desenvolvimentoBarra: { vb: '0 -34 240 178', a: { hip: [120, 67], t: 0, aN: A(124, -22), ...EM_PE }, b: { hip: [120, 67], t: 0, aN: A(134, 28, 1), ...EM_PE }, eq: [CH, { t: 'barra', r: 14 }] },
    elevacao: { a: { hip: [120, 67], t: 2, aN: [10, 12], aF: [-10, -12], ...EM_PE }, b: { hip: [120, 67], t: 2, aN: [86, 92], aF: [-86, -92], ...EM_PE }, eq: [CH, { t: 'halter', r: 7 }] },
    elevacaoFrontal: { a: { hip: [120, 67], t: 0, aN: [8, 8], ...EM_PE }, b: { hip: [120, 67], t: 0, aN: [92, 94], ...EM_PE }, eq: [CH, { t: 'halter', r: 7 }] },
    crucifixoInv: { a: { hip: [100, 72], t: 70, aN: [8, 6], aF: [-6, -6], lN: A(114, 130, 1), lF: A(104, 130, 1) }, b: { hip: [100, 72], t: 70, aN: [-76, -70], aF: [84, 78], lN: A(114, 130, 1), lF: A(104, 130, 1) }, eq: [CH, { t: 'halter', r: 7 }] },
    remadaAlta: { a: { hip: [120, 67], t: 0, aN: A(128, 76), ...EM_PE }, b: { hip: [120, 67], t: 0, aN: A(134, 30, -1), ...EM_PE }, eq: [CH, { t: 'barra', r: 13 }] },
    encolhimento: { a: { hip: [120, 67], t: 0, aN: A(124, 78), ...EM_PE }, b: { hip: [120, 67], t: 0, aN: A(124, 72), ...EM_PE }, eq: [CH, { t: 'halter', r: 8 }] },
    // ---------------- Braços ----------------
    rosca: { a: { hip: [120, 67], t: 0, aN: [4, 4], ...EM_PE }, b: { hip: [120, 67], t: 0, aN: [6, 150], ...EM_PE }, eq: [CH, { t: 'halter', r: 7 }] },
    roscaBarra: { a: { hip: [120, 67], t: 0, aN: [6, 6], ...EM_PE }, b: { hip: [120, 67], t: 0, aN: [8, 150], ...EM_PE }, eq: [CH, { t: 'barra', r: 13 }] },
    roscaScott: { a: { ...sentado(96, 100), t: 8, aN: [60, 100] }, b: { ...sentado(96, 100), t: 8, aN: [60, 172] }, eq: [CH, { t: 'banco', x: 74, y: 102, w: 44, h: 25 }, { t: 'linha', a: [106, 74], b: [136, 94], c: COR.estofo, w: 9 }, { t: 'rect', x: 130, y: 94, w: 7, h: 42 }, { t: 'halter', so: 'N', r: 7 }] },
    triceps: { a: { hip: [118, 67], t: 8, aN: [8, 100], ...EM_PE }, b: { hip: [118, 67], t: 8, aN: [8, 8], ...EM_PE }, eq: [CH, { t: 'rect', x: 156, y: 4, w: 10, h: 132 }, { t: 'cabo', de: [156, 14], colX: 156 }] },
    tricepsTesta: { a: { ...deitado, aN: [174, 176] }, b: { ...deitado, aN: [170, 300] }, eq: [CH, BANCO, { t: 'barra', r: 11 }] },
    tricepsFrances: { a: { hip: [120, 67], t: 0, aN: [178, 300], ...EM_PE }, b: { hip: [120, 67], t: 0, aN: [178, 180], ...EM_PE }, eq: [CH, { t: 'halter', so: 'N', r: 8 }] },
    tricepsBanco: { a: { hip: [110, 98], t: 4, aN: A(104, 102, 1), lN: A(170, 130, 1, 90), lF: A(166, 130, 1, 90) }, b: { hip: [108, 118], t: 10, aN: A(104, 102, 1), lN: A(170, 130, 1, 90), lF: A(166, 130, 1, 90) }, eq: [CH, { t: 'banco', x: 60, y: 100, w: 52, h: 27 }] },
    roscaSentada: { a: { ...sentado(110, 100), t: 6, aN: [10, 30] }, b: { ...sentado(110, 100), t: 6, aN: [12, 150] }, eq: [CH, { t: 'banco', x: 84, y: 102, w: 50, h: 25 }, { t: 'barra', r: 12 }] },
    antebraco: { a: { ...sentado(110, 100), t: 10, aN: [40, 96] }, b: { ...sentado(110, 100), t: 10, aN: [40, 112] }, eq: [CH, { t: 'banco', x: 84, y: 102, w: 50, h: 25 }, { t: 'halter', so: 'N', r: 6 }] },
    // ---------------- Pernas e glúteos ----------------
    agachamento: { a: { hip: [116, 67], t: 6, aN: R('ombro', -10, 2, -1), lN: A(124, 130, 1), lF: A(116, 130, 1) }, b: { hip: [96, 102], t: 42, aN: R('ombro', -10, 2, -1), lN: A(124, 130, 1), lF: A(116, 130, 1) }, eq: [CH, { t: 'barra', at: 'ombro', r: 15, dx: -11, dy: 1 }] },
    frontal: { a: { hip: [116, 67], t: 2, aN: R('ombro', 14, 2, 1), lN: A(124, 130, 1), lF: A(116, 130, 1) }, b: { hip: [100, 102], t: 24, aN: R('ombro', 14, 2, 1), lN: A(126, 130, 1), lF: A(118, 130, 1) }, eq: [CH, { t: 'barra', at: 'hN', r: 14 }] },
    agachamentoGoblet: { a: { hip: [116, 67], t: 4, aN: R('ombro', 14, 14, 1), lN: A(124, 130, 1), lF: A(116, 130, 1) }, b: { hip: [100, 102], t: 26, aN: R('ombro', 14, 14, 1), lN: A(126, 130, 1), lF: A(118, 130, 1) }, eq: [CH, { t: 'halter', so: 'N', r: 9 }] },
    legpress: { a: { hip: [60, 98], t: -54, aN: [60, 40], lN: A(150, 66, 1, 130), lF: A(146, 62, 1, 130) }, b: { hip: [60, 98], t: -54, aN: [60, 40], lN: A(110, 74, 1, 130), lF: A(106, 70, 1, 130) }, eq: [CH, { t: 'legpress' }] },
    extensora: { a: { hip: [86, 92], t: -8, aN: [30, 60], lN: [90, 6, 90], lF: [88, 6, 90] }, b: { hip: [86, 92], t: -8, aN: [30, 60], lN: [90, 84, 170], lF: [88, 84, 170] }, eq: [CH, { t: 'extensora' }] },
    flexora: { a: { hip: [96, 90], t: 94, aN: A(154, 94), lN: [-94, -94, -20], lF: [-92, -92, -20] }, b: { hip: [96, 90], t: 94, aN: A(154, 94), lN: [-94, -180, -100], lF: [-92, -176, -100] }, eq: [CH, { t: 'flexora' }] },
    afundo: { a: { hip: [116, 67], t: 0, aN: [4, 4], lN: A(132, 130, 1), lF: A(100, 130, 1) }, b: { hip: [110, 94], t: 2, aN: [4, 4], lN: A(140, 130, 1), lF: A(70, 128, 1, 20) }, eq: [CH, { t: 'halter', r: 7 }] },
    bulgaro: { a: { hip: [116, 76], t: 4, aN: [4, 4], lN: A(136, 130, 1), lF: A(70, 92, 1, -40) }, b: { hip: [112, 96], t: 12, aN: [4, 4], lN: A(140, 130, 1), lF: A(70, 94, 1, -40) }, eq: [CH, { t: 'banco', x: 40, y: 98, w: 44, h: 29 }, { t: 'halter', r: 7 }] },
    stiff: { a: { hip: [114, 67], t: 0, aN: A(120, 82), lN: A(118, 130, 1), lF: A(110, 130, 1) }, b: { hip: [100, 68], t: 78, aN: A(140, 116), lN: A(118, 130, 1), lF: A(110, 130, 1) }, eq: [CH, { t: 'barra', at: 'hN', r: 14 }] },
    elevacaoPelvica: { a: { hip: [116, 116], t: -72, aN: A(116, 100), lN: A(152, 130, 1), lF: A(146, 130, 1) }, b: { hip: [120, 96], t: -92, aN: A(120, 82), lN: A(152, 130, 1), lF: A(146, 130, 1) }, eq: [CH, { t: 'banco', x: 36, y: 96, w: 48, h: 31 }, { t: 'barra', at: 'hip', r: 14, dy: -10 }] },
    pontePelvica: { a: { hip: [118, 126], t: -88, aN: A(112, 134), lN: A(152, 130, 1), lF: A(146, 130, 1) }, b: { hip: [120, 106], t: -114, aN: A(112, 134), lN: A(152, 130, 1), lF: A(146, 130, 1) }, eq: [CH, { t: 'tapete', x: 40, y: 134, w: 170 }] },
    abdutora: { a: { ...sentado(100, 94), t: -16, aN: [30, 70], lN: [88, 0, 90], lF: [86, 0, 90] }, b: { ...sentado(100, 94), t: -16, aN: [30, 70], lN: [102, 12, 100], lF: [72, -12, 80] }, eq: [CH, { t: 'rect', x: 76, y: 98, w: 46, h: 9, c: COR.estofo }, { t: 'rect', x: 72, y: 44, w: 9, h: 58, c: COR.estofo }, { t: 'rect', x: 94, y: 107, w: 8, h: 29 }] },
    coice: { a: { hip: [96, 96], t: 88, aN: A(140, 134), lN: [2, -90, -120], lF: [2, -90, -120] }, b: { hip: [96, 96], t: 88, aN: A(140, 134), lN: [-120, -160, -80], lF: [2, -90, -120] }, eq: [CH, { t: 'tapete', x: 50, y: 134, w: 150 }] },
    panturrilha: { a: { hip: [120, 66], t: 0, aN: [4, 4], lN: A(124, 126, 1, 110), lF: A(116, 126, 1, 110) }, b: { hip: [120, 58], t: 0, aN: [4, 4], lN: A(124, 118, 1, 150), lF: A(116, 118, 1, 150) }, eq: [CH, { t: 'step', x: 108, y: 128, w: 44 }, { t: 'halter', r: 7 }] },
    // ---------------- Core ----------------
    prancha: { a: { hip: [102, 116], t: 80, aN: [0, 90], lN: A(40, 126, -1, 10), lF: A(40, 126, -1, 10) }, b: { hip: [102, 113], t: 79, aN: [0, 90], lN: A(40, 126, -1, 10), lF: A(40, 126, -1, 10) }, eq: [CH, { t: 'tapete', x: 30, y: 134, w: 170 }] },
    pranchaLateral: { a: { hip: [110, 112], t: 72, aN: [0, 90], aF: [180, 180], lN: A(44, 128, -1, 90), lF: A(44, 124, -1, 90) }, b: { hip: [110, 104], t: 66, aN: [0, 90], aF: [180, 180], lN: A(44, 128, -1, 90), lF: A(44, 124, -1, 90) }, eq: [CH, { t: 'tapete', x: 30, y: 134, w: 170 }] },
    abdominal: { a: { hip: [120, 127], t: -88, aN: R('cab', -6, -4, 1), lN: A(152, 130, 1), lF: A(148, 130, 1) }, b: { hip: [120, 127], t: -52, aN: R('cab', -6, -4, 1), lN: A(152, 130, 1), lF: A(148, 130, 1) }, eq: [CH, { t: 'tapete', x: 50, y: 134, w: 160 }] },
    elevacaoPernas: { a: { hip: [116, 127], t: -90, aN: A(110, 134), lN: [88, 88, 178], lF: [86, 86, 176] }, b: { hip: [116, 127], t: -90, aN: A(110, 134), lN: [172, 172, 262], lF: [170, 170, 260] }, eq: [CH, { t: 'tapete', x: 30, y: 134, w: 180 }] },
    russo: { a: { hip: [118, 124], t: -44, aN: R('ombro', 30, 16, 1), lN: A(160, 110, 1, 110), lF: A(156, 110, 1, 110) }, b: { hip: [118, 124], t: -44, aN: R('ombro', 14, 30, 1), lN: A(160, 110, 1, 110), lF: A(156, 110, 1, 110) }, eq: [CH, { t: 'tapete', x: 50, y: 134, w: 160 }, { t: 'bola', r: 9 }] },
    bicicleta: { a: { hip: [116, 126], t: -66, aN: R('cab', -6, -2, 1), lN: A(140, 96, 1, 120), lF: A(178, 116, 1, 170) }, b: { hip: [116, 126], t: -66, aN: R('cab', -6, -2, 1), lN: A(178, 116, 1, 170), lF: A(140, 96, 1, 120) }, eq: [CH, { t: 'tapete', x: 40, y: 134, w: 170 }] },
    escalador: { a: { hip: [104, 102], t: 69, aN: A(144, 134), lN: A(46, 124, -1, 20), lF: A(46, 124, -1, 20) }, b: { hip: [106, 98], t: 66, aN: A(144, 134), lN: A(112, 122, 1, 40), lF: A(46, 124, -1, 20) }, eq: [CH] },
    pallof: { a: { hip: [120, 70], t: 0, aN: A(140, 46, -1), lN: A(132, 130, 1), lF: A(106, 130, 1) }, b: { hip: [120, 70], t: 0, aN: A(166, 46), lN: A(132, 130, 1), lF: A(106, 130, 1) }, eq: [CH, { t: 'rect', x: 200, y: 4, w: 10, h: 132 }, { t: 'cabo', de: [204, 46], colX: 200 }] },
    rodinha: { a: { hip: [86, 100], t: 38, aN: A(118, 128), lN: [0, -90, -90], lF: [0, -90, -90] }, b: { hip: [104, 116], t: 80, aN: A(172, 128), lN: [-34, -90, -90], lF: [-34, -90, -90] }, eq: [CH, { t: 'bola', at: 'hN', r: 8, c: '#334155' }] },
    superman: { a: { hip: [116, 126], t: 92, aN: [92, 92], lN: [-92, -92, -100], lF: [-92, -92, -100] }, b: { hip: [116, 126], t: 80, aN: [120, 118], lN: [-104, -104, -110], lF: [-104, -104, -110] }, eq: [CH, { t: 'tapete', x: 30, y: 134, w: 180 }] },
    // ---------------- Cardio ----------------
    corrida: { a: { hip: [118, 70], t: 10, aN: [40, 120], aF: [-40, 40], lN: A(140, 122, 1, 110), lF: A(84, 108, 1, 30) }, b: { hip: [118, 70], t: 10, aN: [-40, 40], aF: [40, 120], lN: A(84, 108, 1, 30), lF: A(140, 122, 1, 110) }, eq: [{ t: 'esteira' }] },
    caminhada: { a: { hip: [118, 66], t: 4, aN: [24, 50], aF: [-24, -10], lN: A(136, 122, 1), lF: A(100, 120, 1, 60) }, b: { hip: [118, 66], t: 4, aN: [-24, -10], aF: [24, 50], lN: A(100, 120, 1, 60), lF: A(136, 122, 1) }, eq: [{ t: 'esteira' }] },
    bike: { a: { hip: [108, 86], t: 40, aN: A(170, 60), lN: PD([132, 112], 14, 0, 100), lF: PD([132, 112], 14, 180, 80) }, b: { hip: [108, 86], t: 40, aN: A(170, 60), lN: PD([132, 112], 14, 360, 100), lF: PD([132, 112], 14, 540, 80) }, eq: [{ t: 'bike' }], loop: true },
    remo: { a: { hip: [98, 120], t: 30, aN: A(170, 104), lN: A(168, 116, 1, 160), lF: A(164, 116, 1, 160) }, b: { hip: [62, 120], t: -24, aN: A(104, 96, -1), lN: A(168, 116, 1, 160), lF: A(164, 116, 1, 160) }, eq: [{ t: 'remo' }] },
    pularCorda: { a: { hip: [120, 66], t: 0, aN: R('hip', 16, 2, -1), aF: R('hip', 16, 2, -1), lN: A(124, 128, 1, 120), lF: A(118, 128, 1, 120) }, b: { hip: [120, 60], t: 0, aN: R('hip', 16, 2, -1), aF: R('hip', 16, 2, -1), lN: A(124, 122, 1, 130), lF: A(118, 122, 1, 130) }, eq: [CH, { t: 'corda' }] },
    polichinelo: { vb: '0 -34 240 178', a: { hip: [120, 67], t: 0, aN: [10, 10], aF: [-10, -10], ...EM_PE }, b: { hip: [120, 64], t: 0, aN: [150, 170], aF: [-150, -170], lN: A(140, 130, 1), lF: A(100, 130, 1) }, eq: [CH] },
    burpee: { a: { hip: [100, 104], t: 50, aN: A(140, 134), lN: A(124, 130, 1), lF: A(118, 130, 1) }, b: { hip: [104, 102], t: 69, aN: A(144, 134), lN: A(46, 124, -1, 20), lF: A(46, 124, -1, 20) }, eq: [CH] },
    saltoCaixa: { vb: '0 -30 240 174', a: { hip: [84, 100], t: 36, aN: [-50, -30], lN: A(108, 130, 1), lF: A(100, 130, 1) }, b: { hip: [150, 60], t: 20, aN: [80, 100], lN: A(166, 86, 1), lF: A(158, 86, 1) }, eq: [CH, { t: 'caixa', x: 136, y: 92, w: 60 }] },
    eliptico: { a: { hip: [116, 62], t: 6, aN: A(160, 56), aF: A(150, 68), lN: A(140, 114, 1), lF: A(98, 120, 1) }, b: { hip: [116, 62], t: 6, aN: A(150, 68), aF: A(160, 56), lN: A(98, 120, 1), lF: A(140, 114, 1) }, eq: [{ t: 'rect', x: 50, y: 124, w: 150, h: 10, c: COR.ferro }, { t: 'linha', a: [180, 124], b: [166, 50], c: COR.maquina, w: 6 }] },
    escada: { vb: '0 -30 240 174', a: { hip: [112, 70], t: 12, aN: [30, 80], lN: A(140, 106, 1), lF: A(108, 130, 1) }, b: { hip: [134, 50], t: 8, aN: [30, 80], lN: A(140, 106, 1), lF: A(132, 108, 1) }, eq: [CH, { t: 'step', x: 120, y: 112, w: 64 }] },
    kettlebell: { a: { hip: [104, 80], t: 54, aN: A(110, 114), lN: A(124, 130, 1), lF: A(116, 130, 1) }, b: { hip: [116, 67], t: -4, aN: A(166, 40), lN: A(124, 130, 1), lF: A(116, 130, 1) }, eq: [CH, { t: 'kb' }] },
    // ---------------- Mobilidade ----------------
    mobilidade: { a: { hip: [96, 127], t: 20, aN: A(150, 118), lN: [90, 90, 180], lF: [88, 88, 178] }, b: { hip: [96, 127], t: 62, aN: A(166, 124), lN: [90, 90, 180], lF: [88, 88, 178] }, eq: [CH, { t: 'tapete', x: 40, y: 134, w: 170 }] },
    alongamentoQuad: { a: { hip: [120, 67], t: 0, aN: R('hip', -20, 4, 1), aF: [14, 14], lN: [-22, -164, -70], lF: A(118, 130, 1) }, b: { hip: [120, 67], t: 4, aN: R('hip', -22, -2, 1), aF: [24, 24], lN: [-30, -172, -80], lF: A(118, 130, 1) }, eq: [CH] },
    gatoCamelo: { a: { hip: [90, 96], t: 92, aN: A(132, 134), lN: [0, -90, -120], lF: [0, -90, -120] }, b: { hip: [90, 92], t: 82, aN: A(132, 134), lN: [0, -90, -120], lF: [0, -90, -120] }, eq: [CH, { t: 'tapete', x: 40, y: 134, w: 170 }] },
    quadril: { a: { hip: [110, 92], t: 0, aN: R('hip', 8, 4, 1), lN: A(146, 130, 1), lF: A(64, 128, 1, -10) }, b: { hip: [116, 100], t: -6, aN: R('hip', 8, 4, 1), lN: A(150, 130, 1), lF: A(64, 128, 1, -10) }, eq: [CH, { t: 'tapete', x: 40, y: 134, w: 170 }] }
  };

  function interp(x, y, k) {
    if (y === undefined) return x;
    if (typeof x === 'number') return mix(x, y, k);
    if (Array.isArray(x)) return x.map((v, i) => interp(v, y[i], k));
    if (x && typeof x === 'object') { const o = {}; Object.keys(x).forEach(c => { o[c] = interp(x[c], y[c], k); }); return o; }
    return x;
  }
  function quadro(pose, k) {
    const a = pose.a, b = pose.b || pose.a;
    const p = { hip: interp(a.hip, b.hip, k), t: interp(a.t, b.t, k) };
    ['aN', 'aF', 'lN', 'lF'].forEach(s => { const x = a[s] || a[s[0] + 'N'], y = b[s] || b[s[0] + 'N']; p[s] = interp(x, y, k); });
    return p;
  }
  const DE_MAO = ['barra', 'halter', 'kb', 'bola', 'corda', 'cabo', 'polia'];
  function desenhar(chave, k = 1) {
    const pose = POSES[chave] || POSES.generico; const J = juntas(quadro(pose, k));
    const eqs = pose.eq || [];
    const fundo = eqs.filter(e => !DE_MAO.includes(e.t)).map(e => eq(e, J, k)).join('');
    const atras = eqs.filter(e => DE_MAO.includes(e.t) && (e.atras || e.t === 'cabo' || e.t === 'polia')).map(e => eq(e, J, k)).join('');
    const frente = eqs.filter(e => DE_MAO.includes(e.t) && !(e.atras || e.t === 'cabo' || e.t === 'polia')).map(e => eq(e, J, k)).join('');
    return `<svg viewBox="${pose.vb || '0 -8 240 152'}" xmlns="http://www.w3.org/2000/svg" role="img">${fundo}${atras}`
      + membroBraco(J.ombro, J.aF, false) + membroPerna(J.hip, J.lF, false) + tronco(J) + membroPerna(J.hip, J.lN, true) + cabeca(J)
      + membroBraco(J.ombro, J.aN, true) + frente + '</svg>';
  }
  // Fotos 3D do Kango (assets/exercicios/<chave>-0.jpg e -1.jpg) têm prioridade sobre o desenho
  const IMAGENS = new Set([
    'tricepsBanco', 'roscaSentada', 'agachamento', 'elevacaoFrontal', 'agachamentoGoblet', 'legpress', 'extensora', 'flexora', 'afundo',
    'bulgaro', 'stiff', 'elevacaoPelvica', 'pontePelvica', 'abdutora', 'coice', 'supino', 'supinoHalter', 'supinoInc',
    'supinoDecl', 'crucifixo', 'crossover', 'flexao', 'mergulho', 'puxada', 'barraFixa', 'remada', 'remadaHalter',
    'remadaSentada', 'pulldownBraco', 'terra', 'hiperextensao', 'desenvolvimento', 'desenvolvimentoBarra', 'elevacao', 'crucifixoInv', 'remadaAlta',
    'encolhimento', 'roscaBarra', 'rosca', 'roscaScott', 'triceps', 'tricepsTesta', 'tricepsFrances', 'escada', 'corrida',
    'bike', 'eliptico', 'remo', 'pularCorda', 'polichinelo', 'burpee', 'kettlebell', 'mobilidade', 'quadril',
    'frontal', 'saltoCaixa', 'alongamentoQuad', 'panturrilha', 'prancha', 'pranchaLateral', 'escalador', 'abdominal', 'elevacaoPernas',
    'bicicleta', 'russo', 'gatoCamelo', 'pallof', 'rodinha', 'superman'
  ]);
  const FOTO_IGUAL = { caminhada: 'corrida' };   // usa a foto de outro movimento parecido
  const foto = k => (IMAGENS.has(k) ? k : FOTO_IGUAL[k]);
  const img = (chave, q) => `<img src="assets/exercicios/${foto(chave)}-${q}.jpg" alt="" loading="lazy" decoding="async">`;
  function html(chave) { return foto(chave) ? img(chave, 0) : desenhar(POSES[chave] ? chave : 'generico', 1); }
  // Animação (modal de execução): vai e volta entre as duas posições
  function animar(el, chave) {
    if (foto(chave)) {
      el.innerHTML = `<div class="fotos">${img(chave, 0)}${img(chave, 1)}</div>`;
      const f = el.querySelector('.fotos'); let q = 0;
      if (matchMedia('(prefers-reduced-motion: reduce)').matches) return () => {};
      const t = setInterval(() => { if (!el.isConnected) return clearInterval(t); q = 1 - q; f.classList.toggle('b', q === 1); }, 1300);
      return () => clearInterval(t);
    }
    chave = POSES[chave] ? chave : 'generico';
    let t0 = null, vivo = true;
    const passo = ts => {
      if (!vivo || !el.isConnected) return;
      if (t0 === null) t0 = ts; const c = ((ts - t0) / 2400) % 1; const k = (POSES[chave] || {}).loop ? c : (1 - Math.cos(c * 2 * Math.PI)) / 2;
      el.innerHTML = desenhar(chave, k); requestAnimationFrame(passo);
    };
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) { el.innerHTML = desenhar(chave, 1); return () => {}; }
    requestAnimationFrame(passo); return () => { vivo = false; };
  }
  window.FIGURAS = { desenhar, animar, html, poses: Object.keys(POSES), temFoto: k => !!foto(k) };
  // compatibilidade: EXERCISE_SVGS[chave] devolve a imagem estática
  window.EXERCISE_SVGS = new Proxy({}, { get: (_, k) => (typeof k === 'string' ? html(k) : undefined), has: (_, k) => k in POSES });
})();
