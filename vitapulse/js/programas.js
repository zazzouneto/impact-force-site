// VitaPulse — programas prontos do Kango para quem treina sozinho.
// Cada sessão tem os dias da semana (1 = Seg … 6 = Sáb, 0 = Dom) e os exercícios da biblioteca:
// 'Nome' usa séries/repetições da biblioteca; ['Nome', séries, 'repetições'] ajusta para o programa.
const PROGRAMAS = [
  // ---------------- Hipertrofia ----------------
  {
    id: 'h-corpo3', objetivo: 'Hipertrofia', nome: 'Corpo inteiro 3x', nivel: 'Iniciante', minutos: 50,
    desc: 'Todos os grandes músculos em cada treino, alternando A e B. A melhor forma de começar a ganhar massa.',
    sessoes: [
      { nome: 'Treino A', dias: [1, 5], ex: [['Agachamento goblet', 3, '10-12'], ['Supino reto com halteres', 3, '10'], ['Puxada frontal aberta', 3, '10-12'], ['Desenvolvimento com halteres sentado', 3, '10'], ['Stiff com halteres', 3, '10-12'], ['Prancha frontal', 3, '30-45 s']] },
      { nome: 'Treino B', dias: [3], ex: [['Leg press 45°', 3, '12'], ['Remada sentada com triângulo', 3, '10-12'], ['Supino inclinado com halteres', 3, '10'], ['Elevação pélvica com barra (hip thrust)', 3, '10'], ['Elevação lateral com halteres', 3, '12-15'], ['Abdominal crunch', 3, '15']] }
    ]
  },
  {
    id: 'h-supinf4', objetivo: 'Hipertrofia', nome: 'Superior / Inferior 4x', nivel: 'Intermediário', minutos: 60,
    desc: 'Dois dias de tronco e braços, dois de pernas. Mais volume por músculo para quem já treina há alguns meses.',
    sessoes: [
      { nome: 'Superior', dias: [1, 4], ex: [['Supino reto com barra', 4, '8-10'], ['Remada curvada com barra', 4, '8-10'], ['Desenvolvimento com halteres sentado', 3, '10'], ['Puxada frontal aberta', 3, '10'], ['Rosca direta com barra', 3, '10-12'], ['Tríceps na polia (barra reta)', 3, '10-12']] },
      { nome: 'Inferior', dias: [2, 5], ex: [['Agachamento livre com barra', 4, '8-10'], ['Levantamento terra romeno', 3, '8-10'], ['Leg press 45°', 3, '12'], ['Mesa flexora', 3, '12'], ['Panturrilha em pé na máquina', 4, '12-15'], ['Abdominal infra (elevação de pernas)', 3, '12-15']] }
    ]
  },
  {
    id: 'h-abc', objetivo: 'Hipertrofia', nome: 'ABC: Empurrar, Puxar, Pernas', nivel: 'Intermediário', minutos: 60,
    desc: 'Cada dia com um grupo de movimentos. Pode fazer 3x por semana ou repetir o ciclo para 6x.',
    sessoes: [
      { nome: 'A · Empurrar', dias: [1], ex: [['Supino reto com barra', 4, '8'], ['Supino inclinado com halteres', 3, '10'], ['Desenvolvimento militar com barra', 3, '8'], ['Elevação lateral com halteres', 3, '12-15'], ['Tríceps corda', 3, '12'], ['Tríceps testa com barra W', 3, '10']] },
      { nome: 'B · Puxar', dias: [3], ex: [['Barra fixa assistida', 3, '8-10'], ['Remada curvada com barra', 4, '8-10'], ['Remada unilateral com halter (serrote)', 3, '10'], ['Face pull', 3, '15'], ['Rosca direta com barra', 3, '10'], ['Rosca martelo', 3, '12']] },
      { nome: 'C · Pernas', dias: [5], ex: [['Agachamento livre com barra', 4, '8'], ['Leg press 45°', 3, '12'], ['Stiff com barra', 3, '10'], ['Cadeira extensora', 3, '12-15'], ['Mesa flexora', 3, '12'], ['Panturrilha em pé na máquina', 4, '15']] }
    ]
  },
  // ---------------- Emagrecimento ----------------
  {
    id: 'e-circuito', objetivo: 'Emagrecimento', nome: 'Circuito + caminhada', nivel: 'Iniciante', minutos: 40,
    desc: 'Três circuitos de corpo inteiro com pouco descanso e caminhadas nos outros dias. Gasta energia sem exigir muito das articulações.',
    sessoes: [
      { nome: 'Circuito', dias: [1, 3, 5], ex: [['Agachamento com peso corporal', 3, '15'], ['Flexão inclinada (mãos no banco)', 3, '12'], ['Remada sentada com triângulo', 3, '12-15'], ['Afundo reverso', 3, '10 cada perna'], ['Ponte de glúteos', 3, '15'], ['Prancha frontal', 3, '30 s'], ['Polichinelo', 3, '45 s']], descanso: 30 },
      { nome: 'Caminhada', dias: [2, 4], ex: [['Caminhada inclinada', 1, '30 min']] },
      { nome: 'Caminhada longa', dias: [6], ex: [['Caminhada ao ar livre', 1, '45 min']] }
    ]
  },
  {
    id: 'e-hiit', objetivo: 'Emagrecimento', nome: 'Força + HIIT 4x', nivel: 'Intermediário', minutos: 45,
    desc: 'Musculação para manter a massa magra e tiros intervalados no fim para acelerar o gasto calórico.',
    sessoes: [
      { nome: 'Força A + esteira', dias: [1, 4], ex: [['Agachamento goblet', 4, '12'], ['Supino reto com halteres', 3, '12'], ['Remada unilateral com halter (serrote)', 3, '12'], ['Stiff com halteres', 3, '12'], ['Kettlebell swing', 3, '15'], ['Esteira intervalada (HIIT)', 8, '1 min forte + 1 min leve']], descanso: 45 },
      { nome: 'Força B + bike', dias: [2, 5], ex: [['Leg press 45°', 3, '15'], ['Puxada frontal aberta', 3, '12'], ['Desenvolvimento com halteres sentado', 3, '12'], ['Passada (afundo caminhando)', 3, '12 cada perna'], ['Escalador (mountain climber)', 3, '40 s'], ['Bicicleta intervalada', 8, '30 s forte + 90 s leve']], descanso: 45 }
    ]
  },
  {
    id: 'e-baixo', objetivo: 'Emagrecimento', nome: 'Baixo impacto 4x', nivel: 'Iniciante', minutos: 45,
    desc: 'Cardio em máquinas que poupam joelhos e coluna, com força leve. Bom para quem está a voltar a treinar ou tem mais peso a perder.',
    sessoes: [
      { nome: 'Elíptico + máquinas', dias: [1, 4], ex: [['Elíptico (transport)', 1, '25 min'], ['Leg press horizontal', 3, '15'], ['Remada na máquina', 3, '15'], ['Supino reto na máquina', 3, '12'], ['Inseto morto (dead bug)', 3, '10 cada lado']] },
      { nome: 'Bike + core', dias: [2, 6], ex: [['Bicicleta ergométrica', 1, '35 min'], ['Ponte de glúteos', 3, '15'], ['Prancha frontal', 3, '30 s']] }
    ]
  },
  // ---------------- Condicionamento ----------------
  {
    id: 'c-inicio', objetivo: 'Condicionamento', nome: 'Fôlego e força 3x', nivel: 'Iniciante', minutos: 40,
    desc: 'Aquecimento na bike e um treino de corpo inteiro com peso corporal e máquinas. Melhora o fôlego sem exagerar.',
    sessoes: [
      { nome: 'Treino', dias: [1, 3, 5], ex: [['Bicicleta ergométrica', 1, '10 min'], ['Agachamento com peso corporal', 3, '15'], ['Flexão inclinada (mãos no banco)', 3, '10'], ['Remada sentada com triângulo', 3, '12'], ['Subida no banco (step-up)', 3, '10 cada perna'], ['Polichinelo', 3, '45 s'], ['Prancha frontal', 3, '30 s']], descanso: 45 }
    ]
  },
  {
    id: 'c-funcional', objetivo: 'Condicionamento', nome: 'Funcional 3x', nivel: 'Intermediário', minutos: 45,
    desc: 'Movimentos explosivos e de corpo inteiro: kettlebell, burpee, caixa e remo. Treino intenso e dinâmico.',
    sessoes: [
      { nome: 'Funcional', dias: [1, 3, 5], ex: [['Remo ergômetro', 1, '8 min'], ['Kettlebell swing', 4, '15'], ['Thruster com halteres', 3, '10'], ['Salto na caixa (box jump)', 4, '8'], ['Burpee', 4, '10'], ['Renegade row', 3, '8 cada lado'], ['Escalador (mountain climber)', 3, '40 s'], ['Prancha frontal', 3, '45 s']], descanso: 45 }
    ]
  },
  {
    id: 'c-corrida', objetivo: 'Condicionamento', nome: 'Corrida + força 4x', nivel: 'Intermediário', minutos: 50,
    desc: 'Dois treinos de corrida e dois de força unilateral e core, para correr mais rápido e com menos lesões.',
    sessoes: [
      { nome: 'Força para corredores', dias: [1, 4], ex: [['Agachamento búlgaro', 3, '10 cada perna'], ['Stiff unilateral', 3, '10 cada perna'], ['Subida no banco (step-up)', 3, '10 cada perna'], ['Panturrilha unilateral no degrau', 3, '12 cada perna'], ['Prancha lateral', 3, '30 s cada lado'], ['Pallof press', 3, '12 cada lado']] },
      { nome: 'Intervalado', dias: [2], ex: [['Esteira intervalada (HIIT)', 8, '1 min forte + 1 min leve']] },
      { nome: 'Corrida longa', dias: [6], ex: [['Corrida ao ar livre', 1, '5 km']] }
    ]
  },
  // ---------------- Saúde e bem-estar ----------------
  {
    id: 's-ativo', objetivo: 'Saúde e bem-estar', nome: 'Vida ativa 3x', nivel: 'Iniciante', minutos: 45,
    desc: 'Caminhada, força básica e alongamento. Para ter mais energia, dormir melhor e cuidar da saúde.',
    sessoes: [
      { nome: 'Treino', dias: [1, 3, 5], ex: [['Caminhada ao ar livre', 1, '25 min'], ['Agachamento com peso corporal', 2, '12'], ['Flexão inclinada (mãos no banco)', 2, '10'], ['Remada sentada com triângulo', 2, '12'], ['Ponte de glúteos', 2, '12'], ['Perdigueiro (bird dog)', 2, '10 cada lado'], ['Alongamento de posteriores sentado', 2, '30 s']] }
    ]
  },
  {
    id: 's-forca2', objetivo: 'Saúde e bem-estar', nome: 'Força essencial 2x', nivel: 'Iniciante', minutos: 40,
    desc: 'O mínimo eficaz: dois treinos em máquinas, seguros e fáceis de aprender, mais uma caminhada curta.',
    sessoes: [
      { nome: 'Treino', dias: [2, 5], ex: [['Caminhada inclinada', 1, '10 min'], ['Leg press 45°', 2, '12'], ['Supino reto na máquina', 2, '12'], ['Puxada com triângulo', 2, '12'], ['Elevação pélvica na máquina', 2, '12'], ['Desenvolvimento na máquina', 2, '12'], ['Prancha frontal', 2, '30 s']] }
    ]
  },
  {
    id: 's-mobilidade', objetivo: 'Saúde e bem-estar', nome: 'Mobilidade e postura 3x', nivel: 'Todos', minutos: 30,
    desc: 'Alongamentos, mobilidade de quadril e coluna e fortalecimento do core. Ideal para quem passa o dia sentado.',
    sessoes: [
      { nome: 'Mobilidade', dias: [2, 4, 6], ex: ['Gato-camelo', 'Rotação torácica em quatro apoios', 'Alongamento de flexores do quadril', 'Abertura de quadril 90/90', ['Face pull', 3, '15'], ['Prancha frontal', 3, '30 s'], ['Super-homem (superman)', 3, '12'], 'Postura da criança'] }
    ]
  }
];
const OBJETIVOS_PROG = ['Hipertrofia', 'Emagrecimento', 'Condicionamento', 'Saúde e bem-estar'];
const ICONE_OBJ = { 'Hipertrofia': '💪', 'Emagrecimento': '🔥', 'Condicionamento': '🫀', 'Saúde e bem-estar': '🌿' };
// Equipamentos em que faz sentido registar carga
const SEM_CARGA = ['Peso corporal', 'Colchonete', 'Esteira', 'Bicicleta', 'Elíptico', 'Remo', 'Escada', 'Corda', 'Caixa', 'Roda', 'Trenó', 'Elástico'];

function diasPrograma(p) { return [...new Set(p.sessoes.flatMap(s => s.dias))]; }
// Converte um programa em exercícios do plano do aluno
function treinosDoPrograma(p, horaInicio) {
  const [h, m] = (horaInicio || '18:00').split(':').map(Number);
  const porNome = {}; const lista = [];
  p.sessoes.forEach(s => {
    s.ex.forEach((item, i) => {
      const [nome, series, reps] = Array.isArray(item) ? item : [item];
      const b = BIBLIOTECA.find(e => e.n === nome);
      if (!b) { console.warn('[VitaPulse] exercício não encontrado na biblioteca:', nome); return; }
      if (porNome[nome]) { porNome[nome].days = [...new Set(porNome[nome].days.concat(s.dias))]; return; }
      const min = h * 60 + m + i * 8; const hora = `${String(Math.floor(min / 60) % 24).padStart(2, '0')}:${String(min % 60).padStart(2, '0')}`;
      const w = { id: 'w' + Date.now().toString(36) + lista.length, name: b.n, muscle: b.g, svg: b.pose, sets: series || b.s, reps: reps || b.r, rest: s.descanso ?? b.rest, tips: b.dica,
        weight: 0, prevWeight: 0, carga: !SEM_CARGA.includes(b.eq), time: hora, days: s.dias.slice(), sessao: s.nome };
      porNome[nome] = w; lista.push(w);
    });
  });
  return lista;
}
