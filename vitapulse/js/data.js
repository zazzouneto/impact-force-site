// VitaPulse - Estado Padrão, Ilustrações de Exercícios e Persistência Segura

// As ilustrações dos exercícios estão em js/figuras.js (EXERCISE_SVGS).

// ---------------------------------------------------------------------------
// Estado do app neste aparelho.
//   mode: null (ainda não escolheu) | 'trainer' (Personal) | 'student' (Aluno)
//   demo: true quando está a ver os dados de demonstração (nunca vão para a nuvem)
//   trainer: perfil do Personal · students: alunos que este aparelho vê
//   me: id do aluno deste aparelho (modo Aluno) · cloud: ligação à nuvem (js/cloud.js)
// ---------------------------------------------------------------------------
const STORAGE_KEY = 'vitapulse_state_v4';
const DIAS_SEMANA = ['Dom', 'Seg', 'Ter', 'Qua', 'Qui', 'Sex', 'Sáb'];

function isoDia(d) {
  const x = new Date(d); x.setMinutes(x.getMinutes() - x.getTimezoneOffset());
  return x.toISOString().slice(0, 10);
}
function addDias(iso, n) { const d = new Date(iso + 'T12:00:00'); d.setDate(d.getDate() + n); return isoDia(d); }

function rng(seed) { let s = seed >>> 0; return () => ((s = (s * 1664525 + 1013904223) >>> 0) / 4294967296); }

function novoAluno(id, nome, objetivo, extra) {
  return Object.assign({
    id, name: nome, goal: objetivo, heightCm: 175, goalWeight: 75, linked: false, since: isoDia(new Date()),
    smartwatch: { device: 'Registro manual', steps: 0, restingHr: 0, sleepHours: 0, hrv: 0, lastSync: 'nunca' },
    workouts: [], nutrition: [], measurements: [], log: {}, watch: {}
  }, extra || {});
}

function semearHistorico(al, base, seed) {
  const r = rng(seed); const hoje = isoDia(new Date());
  for (let i = 180; i >= 1; i--) {
    const dia = addDias(hoje, -i); const dow = new Date(dia + 'T12:00:00').getDay();
    const w = al.workouts.filter(x => x.days.includes(dow) && r() < base).map(x => x.id);
    const n = al.nutrition.filter(() => r() < base + 0.05).map(x => x.id);
    al.log[dia] = { w, n };
    al.watch[dia] = { steps: Math.round(6000 + r() * 5500), sleep: Math.round((6 + r() * 2.2) * 10) / 10 };
  }
  al.log[hoje] = al.log[hoje] || { w: [], n: [] };
}

function estadoDemo(mode) {
  const lucas = novoAluno('stu1', 'Lucas Ferreira', 'Hipertrofia', {
    heightCm: 178, goalWeight: 76, linked: true, since: '2026-09-01',
    smartwatch: { device: 'Apple Watch Series 9', steps: 8420, restingHr: 58, sleepHours: 7.4, hrv: 64, lastSync: 'Hoje, 08:15' },
    workouts: [
      { id: 'w1', name: 'Supino Reto com Barra', muscle: 'Peitoral', sets: 4, reps: '8-10', weight: 60, prevWeight: 56, svg: 'supino', time: '18:00', days: [1, 4], tips: 'Mantenha as escápulas retraídas no banco, pés firmes no chão e controle a descida em 2 segundos.' },
      { id: 'w2', name: 'Agachamento Livre', muscle: 'Pernas', sets: 4, reps: '10', weight: 80, prevWeight: 75, svg: 'agachamento', time: '18:20', days: [1, 3, 5], tips: 'Coluna neutra, joelhos acompanhando a linha dos pés e abdômen contraído durante todo o movimento.' },
      { id: 'w3', name: 'Remada Curvada', muscle: 'Costas', sets: 3, reps: '12', weight: 50, prevWeight: 48, svg: 'remada', time: '18:40', days: [2, 4], tips: 'Incline o tronco a cerca de 45 graus e puxe a barra em direção ao umbigo sem balançar a lombar.' },
      { id: 'w4', name: 'Prancha Abdominal', muscle: 'Core', sets: 3, reps: '45s', weight: 0, prevWeight: 0, svg: 'generico', time: '19:00', days: [1, 2, 3, 4, 5], tips: 'Cotovelos sob os ombros, quadril alinhado e respiração contínua.' }
    ],
    nutrition: [
      { id: 'n1', type: 'Refeição', time: '07:30', title: 'Café da manhã proteico', details: '3 ovos mexidos, 2 fatias de pão integral e café sem açúcar' },
      { id: 'n2', type: 'Suplemento', time: '12:00', title: 'Creatina', details: '5 g com água após o almoço' },
      { id: 'n3', type: 'Refeição', time: '12:30', title: 'Almoço equilibrado', details: '150 g frango grelhado, 120 g arroz, feijão e salada' },
      { id: 'n4', type: 'Refeição', time: '16:00', title: 'Lanche da tarde', details: 'Iogurte natural, aveia e banana' },
      { id: 'n5', type: 'Suplemento', time: '19:30', title: 'Whey protein', details: '30 g pós-treino com 250 ml de água' },
      { id: 'n6', type: 'Refeição', time: '21:00', title: 'Jantar leve', details: 'Peixe grelhado, legumes e batata-doce' }
    ],
    measurements: [
      { date: '2026-09-01', weight: 81.4, waist: 88.0, chest: 99.0, hip: 101.0, arm: 35.5, thigh: 58.0 },
      { date: '2026-10-01', weight: 79.8, waist: 86.2, chest: 99.5, hip: 100.0, arm: 36.0, thigh: 58.5 },
      { date: '2026-11-01', weight: 78.5, waist: 84.5, chest: 100.2, hip: 99.2, arm: 36.6, thigh: 59.0 },
      { date: '2026-11-29', weight: 77.6, waist: 83.4, chest: 100.8, hip: 98.5, arm: 37.0, thigh: 59.4 }
    ]
  });
  const ana = novoAluno('stu2', 'Ana Ribeiro', 'Emagrecimento', {
    heightCm: 165, goalWeight: 62, since: '2026-08-15', linked: true,
    smartwatch: { device: 'Garmin Venu 3', steps: 10230, restingHr: 62, sleepHours: 6.8, hrv: 52, lastSync: 'Hoje, 07:40' },
    workouts: [
      { id: 'a1', name: 'Agachamento Goblet', muscle: 'Pernas', sets: 3, reps: '12', weight: 16, prevWeight: 14, svg: 'agachamento', time: '07:00', days: [1, 3, 5], tips: 'Halter junto ao peito, desça até a coxa ficar paralela ao chão.' },
      { id: 'a2', name: 'Remada Unilateral', muscle: 'Costas', sets: 3, reps: '12', weight: 12, prevWeight: 12, svg: 'remada', time: '07:20', days: [1, 3, 5], tips: 'Apoie joelho e mão no banco, puxe o halter até a cintura.' }
    ],
    nutrition: [
      { id: 'b1', type: 'Refeição', time: '08:00', title: 'Café da manhã', details: 'Panqueca de aveia com fruta' },
      { id: 'b2', type: 'Refeição', time: '13:00', title: 'Almoço', details: 'Salada, quinoa e frango' },
      { id: 'b3', type: 'Refeição', time: '20:00', title: 'Jantar', details: 'Omelete de legumes' }
    ],
    measurements: [
      { date: '2026-08-15', weight: 71.2, waist: 82.0, chest: 92.0, hip: 104.0, arm: 29.5, thigh: 60.0 },
      { date: '2026-09-15', weight: 69.6, waist: 80.1, chest: 91.4, hip: 102.3, arm: 29.2, thigh: 59.1 },
      { date: '2026-10-15', weight: 68.0, waist: 78.4, chest: 91.0, hip: 100.9, arm: 29.0, thigh: 58.2 },
      { date: '2026-11-15', weight: 67.1, waist: 77.0, chest: 90.6, hip: 99.8, arm: 28.9, thigh: 57.6 }
    ]
  });
  const joao = novoAluno('stu3', 'João Martins', 'Condicionamento', {
    heightCm: 182, goalWeight: 85, since: '2026-10-05', linked: true,
    smartwatch: { device: 'Samsung Galaxy Watch 6', steps: 5120, restingHr: 66, sleepHours: 5.9, hrv: 41, lastSync: 'Ontem, 22:10' },
    workouts: [
      { id: 'j1', name: 'Supino Inclinado', muscle: 'Peitoral', sets: 4, reps: '10', weight: 50, prevWeight: 50, svg: 'supino', time: '19:00', days: [2, 4], tips: 'Banco a 30°, desça a barra até a parte alta do peito.' },
      { id: 'j2', name: 'Agachamento Livre', muscle: 'Pernas', sets: 4, reps: '8', weight: 90, prevWeight: 90, svg: 'agachamento', time: '19:25', days: [2, 4, 6], tips: 'Desça controlando e suba explosivo, sem tirar os calcanhares do chão.' }
    ],
    nutrition: [
      { id: 'c1', type: 'Refeição', time: '07:00', title: 'Café da manhã', details: 'Pão, ovos e fruta' },
      { id: 'c2', type: 'Suplemento', time: '18:30', title: 'Pré-treino', details: 'Cafeína 200 mg' }
    ],
    measurements: [
      { date: '2026-10-05', weight: 88.9, waist: 95.0, chest: 106.0, hip: 103.0, arm: 37.5, thigh: 62.0 },
      { date: '2026-11-05', weight: 88.1, waist: 94.2, chest: 106.4, hip: 102.6, arm: 37.6, thigh: 62.1 }
    ]
  });
  semearHistorico(lucas, 0.86, 11); semearHistorico(ana, 0.92, 22); semearHistorico(joao, 0.52, 33);
  for (const al of [lucas, ana, joao]) {
    al.watch[HOJE_ISO()] = { steps: al.smartwatch.steps, sleep: al.smartwatch.sleepHours, hr: al.smartwatch.restingHr, hrv: al.smartwatch.hrv };
  }
  return {
    v: 4, theme: 'light', mode: mode || 'student', demo: true, me: 'stu1', cloud: null,
    trainer: { id: 'demo', name: 'Rafael Costa', cref: 'CREF 014892-G/SP' },
    students: { stu1: lucas, stu2: ana, stu3: joao }
  };
}
const HOJE_ISO = () => isoDia(new Date());
function estadoVazio(theme) {
  return { v: 4, theme: theme || 'light', mode: null, demo: false, me: null, cloud: null, trainer: null, students: {} };
}

function loadState() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) { const s = JSON.parse(raw); if (s && s.v === 4 && s.students) return s; }
  } catch (e) { /* estado corrompido: recomeça */ }
  return estadoVazio();
}
function saveState(s) { try { localStorage.setItem(STORAGE_KEY, JSON.stringify(s)); } catch (e) { /* modo privado */ } }
function resetState(destino) {
  let theme = 'light'; try { theme = JSON.parse(localStorage.getItem(STORAGE_KEY)).theme || theme; } catch (e) {}
  try { localStorage.removeItem(STORAGE_KEY); localStorage.removeItem('vitapulse_cloud_last'); } catch (e) {}
  saveState(estadoVazio(theme)); location.href = destino || 'index.html';
}
