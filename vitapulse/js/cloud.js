/* VitaPulse — sincronização na nuvem (Firebase), no mesmo modelo do Habitu.

   Firestore (projeto do VitaPulse):
     trainers/{tid}                  owner (uid), name, cref
     trainers/{tid}/members/{uid}    aparelhos ligados: role 'trainer' | 'student', sid, code
     trainers/{tid}/students/{sid}   f.<campo> = JSON (treinos, dieta, medidas, registos do dia…)
     links/{código}                  códigos de acesso (QR), válidos 7 dias: tid, sid, exp
   Cada aparelho entra de forma anónima. O que muda localmente é comparado com a última versão
   sincronizada (impressões digitais em vitapulse_cloud_last) e só sobe o campo que mudou.

   Para ligar a nuvem, preencha FB_CONFIG com a configuração do projeto Firebase
   (Consola do Firebase → Definições do projeto → As suas apps → Web). Sem configuração,
   o app funciona só neste aparelho. */
const FB_CONFIG = {
  apiKey: 'AIzaSyB-ddJubeCNr04J4NlzUemg8LobbzyJcYM',
  authDomain: 'vitapulse-8a7f0.firebaseapp.com',
  projectId: 'vitapulse-8a7f0',
  storageBucket: 'vitapulse-8a7f0.firebasestorage.app',
  messagingSenderId: '802856519247',
  appId: '1:802856519247:web:fd6b5df35c24beffca4c3a'
};
const FB_V = '11.0.2';
const LAST_KEY = 'vitapulse_cloud_last';
const LINK_DIAS = 7;
const TRAINER_SID = '__trainer__';
const CAMPOS_ALUNO = ['name', 'goal', 'heightCm', 'goalWeight', 'since', 'workouts', 'nutrition', 'measurements', 'log', 'watch', 'smartwatch', 'programa', 'dieta', 'sexo', 'idade'];
const CODE_ABC = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789';

const cloudConfigurada = () => !!window.__VP_FB || !!(FB_CONFIG.apiKey && FB_CONFIG.projectId && FB_CONFIG.appId);
const APP_URL = (() => { const u = new URL('.', location.href); return /^https?:$/.test(u.protocol) ? u.href : 'https://impactforce.pt/vitapulse/'; })();
const nuvem = { F: null, db: null, auth: null, uid: null, ready: false, unsub: [], timer: null, last: null, estado: 'off' };

function fp(s) {
  let h1 = 0xdeadbeef, h2 = 0x41c6ce57;
  for (let i = 0, ch; i < s.length; i++) { ch = s.charCodeAt(i); h1 = Math.imul(h1 ^ ch, 2654435761); h2 = Math.imul(h2 ^ ch, 1597334677); }
  h1 = Math.imul(h1 ^ (h1 >>> 16), 2246822507) ^ Math.imul(h2 ^ (h2 >>> 13), 3266489909);
  h2 = Math.imul(h2 ^ (h2 >>> 16), 2246822507) ^ Math.imul(h1 ^ (h1 >>> 13), 3266489909);
  return (h2 >>> 0).toString(36) + (h1 >>> 0).toString(36) + ':' + s.length;
}
const J = v => JSON.stringify(v === undefined ? null : v);
function rcode(n) { const a = new Uint32Array(n); crypto.getRandomValues(a); let s = ''; for (let i = 0; i < n; i++) s += CODE_ABC[a[i] % CODE_ABC.length]; return s; }
const normCode = c => String(c || '').toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 8);
const fmtCode = c => c.slice(0, 4) + '-' + c.slice(4);
const aparelho = () => { const u = navigator.userAgent || ''; return /iPhone/.test(u) ? 'iPhone' : /iPad/.test(u) ? 'iPad' : /Android/.test(u) ? 'Android' : 'Computador'; };

function lerLast() { try { const l = JSON.parse(localStorage.getItem(LAST_KEY) || 'null'); if (l && l.students) return l; } catch (e) {} return { trainer: {}, students: {} }; }
function gravarLast() { try { localStorage.setItem(LAST_KEY, JSON.stringify(nuvem.last)); } catch (e) {} }

function mudarEstado(s) {
  nuvem.estado = s;
  document.querySelectorAll('.sync-slot').forEach(el => { el.innerHTML = chipNuvem(true); });
}
function chipNuvem(soInterior) {
  if (!soInterior) return `<span class="sync-slot">${chipNuvem(true)}</span>`;
  if (!state.cloud) return '';
  const m = { ok: ['ok', '✓ Sincronizado'], sync: ['', '↻ Sincronizando…'], offline: ['alerta', '☁️ Sem internet: envia depois'], err: ['mal', '⚠️ Erro de ligação'], off: ['', '☁️ Nuvem'] }[nuvem.estado] || ['', '…'];
  return `<span class="pill ${m[0]}">${m[1]}</span>`;
}
function falhaNuvem(e) {
  const code = (e && e.code) || '';
  mudarEstado(navigator.onLine === false || code === 'unavailable' ? 'offline' : 'err');
  if (window.console) console.warn('[VitaPulse nuvem]', code, e && e.message);
  if (code === 'permission-denied' && state.cloud && state.cloud.role === 'student') toast('Este aparelho já não tem acesso. Peça um novo código ao seu Personal.');
}

async function nuvemLib() {
  if (nuvem.F) return nuvem.F;
  if (window.__VP_FB) { nuvem.F = window.__VP_FB; return nuvem.F; } // testes
  const b = 'https://www.gstatic.com/firebasejs/' + FB_V + '/';
  const m = await Promise.all([import(b + 'firebase-app.js'), import(b + 'firebase-auth.js'), import(b + 'firebase-firestore.js')]);
  nuvem.F = Object.assign({}, m[0], m[1], m[2]); return nuvem.F;
}
async function nuvemInit() {
  if (!cloudConfigurada()) throw Object.assign(new Error('Nuvem não configurada'), { code: 'not-configured' });
  const F = await nuvemLib();
  if (!nuvem.db) {
    const app = F.initializeApp(FB_CONFIG);
    try { nuvem.db = F.initializeFirestore(app, { localCache: F.persistentLocalCache({ tabManager: F.persistentMultipleTabManager() }) }); } catch (e) { nuvem.db = F.getFirestore(app); }
    nuvem.auth = F.getAuth(app);
  }
  if (!nuvem.uid) {
    const u = nuvem.auth.currentUser || await new Promise(res => { const off = F.onAuthStateChanged(nuvem.auth, x => { off(); res(x); }); });
    nuvem.uid = u ? u.uid : (await F.signInAnonymously(nuvem.auth)).user.uid;
  }
  return F;
}
const R = {
  trainer: tid => nuvem.F.doc(nuvem.db, 'trainers', tid),
  member: (tid, uid) => nuvem.F.doc(nuvem.db, 'trainers', tid, 'members', uid),
  aluno: (tid, sid) => nuvem.F.doc(nuvem.db, 'trainers', tid, 'students', sid),
  alunos: tid => nuvem.F.collection(nuvem.db, 'trainers', tid, 'students'),
  link: code => nuvem.F.doc(nuvem.db, 'links', code)
};
function camposDe(al) { const f = {}; CAMPOS_ALUNO.forEach(k => { f[k] = J(al[k]); }); return f; }
function alunoDeRemoto(sid, f, base) {
  const al = base || novoAluno(sid, '', '');
  CAMPOS_ALUNO.forEach(k => { if (f && k in f) { try { al[k] = JSON.parse(f[k]); } catch (e) {} } });
  al.id = sid; al.linked = true; al.log = al.log || {}; al.watch = al.watch || {};
  return al;
}

// ---------- enviar o que mudou neste aparelho ----------
function nuvemAgendar() {
  if (!state.cloud || state.demo || !nuvem.ready) return;
  clearTimeout(nuvem.timer); mudarEstado('sync');
  nuvem.timer = setTimeout(() => { nuvemEnviar().catch(falhaNuvem); }, 400);
}
async function nuvemEnviar() {
  if (!state.cloud || state.demo || !nuvem.ready) return;
  const F = nuvem.F, c = state.cloud, L = nuvem.last, ops = [];
  if (c.role === 'trainer' && state.trainer) {
    const u = {};
    ['name', 'cref'].forEach(k => { const h = fp(J(state.trainer[k])); if (h !== L.trainer[k]) { u[k] = state.trainer[k] || ''; L.trainer[k] = h; } });
    if (Object.keys(u).length) ops.push(['update', R.trainer(c.tid), Object.assign(u, { at: Date.now() })]);
  }
  const meus = c.role === 'trainer' ? Object.values(state.students) : [state.students[c.sid]].filter(Boolean);
  meus.forEach(al => {
    const f = camposDe(al), l = L.students[al.id];
    if (!l) {
      if (c.role !== 'trainer') return;
      const fh = {}; Object.keys(f).forEach(k => { fh[k] = fp(f[k]); }); L.students[al.id] = fh;
      ops.push(['set', R.aluno(c.tid, al.id), { f, at: Date.now() }]); return;
    }
    const u = {};
    Object.keys(f).forEach(k => { const h = fp(f[k]); if (h !== l[k]) { u['f.' + k] = f[k]; l[k] = h; } });
    if (Object.keys(u).length) { u.at = Date.now(); ops.push(['update', R.aluno(c.tid, al.id), u]); }
  });
  if (c.role === 'trainer') Object.keys(L.students).forEach(sid => { if (!state.students[sid]) { delete L.students[sid]; ops.push(['delete', R.aluno(c.tid, sid)]); } });
  if (!ops.length) { mudarEstado('ok'); return; }
  gravarLast();
  const b = F.writeBatch(nuvem.db);
  ops.forEach(o => o[0] === 'set' ? b.set(o[1], o[2]) : o[0] === 'update' ? b.update(o[1], o[2]) : b.delete(o[1]));
  await b.commit();
  mudarEstado('ok');
}

// ---------- receber o que mudou noutros aparelhos ----------
function aplicarAluno(sid, f) {
  const L = nuvem.last; const l = L.students[sid] = L.students[sid] || {};
  const al = state.students[sid] || alunoDeRemoto(sid, {});
  let mudou = !state.students[sid];
  CAMPOS_ALUNO.forEach(k => {
    if (!f || !(k in f)) return; const h = fp(f[k]);
    if (h !== l[k]) { try { al[k] = JSON.parse(f[k]); } catch (e) {} l[k] = h; mudou = true; }
  });
  al.linked = true; state.students[sid] = al;
  return mudou;
}
function nuvemOuvir() {
  const F = nuvem.F, c = state.cloud; nuvemParar();
  const depois = mudou => { if (mudou) { saveState(state); gravarLast(); if (window.aoMudarNuvem) window.aoMudarNuvem(); } mudarEstado('ok'); };
  nuvem.unsub.push(F.onSnapshot(R.trainer(c.tid), snap => {
    if (!snap.exists()) return; const d = snap.data(); const L = nuvem.last; let m = false;
    state.trainer = state.trainer || { id: c.tid };
    ['name', 'cref'].forEach(k => { const h = fp(J(d[k])); if (h !== L.trainer[k]) { state.trainer[k] = d[k] || ''; L.trainer[k] = h; m = true; } });
    depois(m);
  }, falhaNuvem));
  if (c.role === 'trainer') {
    nuvem.unsub.push(F.onSnapshot(R.alunos(c.tid), qs => {
      let m = false;
      qs.docChanges().forEach(ch => {
        const sid = ch.doc.id;
        if (ch.type === 'removed') { if (state.students[sid]) { delete state.students[sid]; delete nuvem.last.students[sid]; m = true; } return; }
        if (!ch.doc.metadata.hasPendingWrites) m = aplicarAluno(sid, ch.doc.data().f) || m;
      });
      depois(m);
    }, falhaNuvem));
  } else {
    nuvem.unsub.push(F.onSnapshot(R.aluno(c.tid, c.sid), snap => {
      if (!snap.exists()) { toast('O seu Personal removeu este perfil.'); return; }
      if (snap.metadata.hasPendingWrites) return;
      depois(aplicarAluno(c.sid, snap.data().f));
    }, falhaNuvem));
  }
}
function nuvemParar() { nuvem.unsub.forEach(u => { try { u(); } catch (e) {} }); nuvem.unsub = []; }

async function nuvemArrancar() {
  if (!state.cloud || state.demo || !cloudConfigurada()) return;
  try {
    await nuvemInit(); nuvem.last = lerLast(); nuvem.ready = true; mudarEstado('sync');
    nuvemOuvir(); nuvemAgendar();
    window.addEventListener('online', nuvemAgendar);
  } catch (e) { falhaNuvem(e); }
}

// ---------- criar conta de Personal ----------
async function nuvemCriarPersonal() {
  const F = await nuvemInit();
  const tid = state.trainer.id;
  await F.setDoc(R.trainer(tid), { owner: nuvem.uid, name: state.trainer.name, cref: state.trainer.cref || '', at: Date.now() });
  await F.setDoc(R.member(tid, nuvem.uid), { role: 'trainer', device: aparelho(), at: Date.now() });
  state.cloud = { tid, role: 'trainer' };
  try { localStorage.removeItem(LAST_KEY); } catch (e) {}
  saveState(state);
}

// ---------- códigos de acesso ----------
async function nuvemGerarCodigo(sid) {
  const F = await nuvemInit(); const c = state.cloud;
  const code = rcode(8), exp = Date.now() + LINK_DIAS * 864e5;
  await F.setDoc(R.link(code), { tid: c.tid, sid, exp, by: nuvem.uid, at: Date.now() });
  return { code, exp };
}
async function nuvemEntrarComCodigo(codigo) {
  const code = normCode(codigo); if (code.length !== 8) throw Object.assign(new Error('Código incompleto'), { code: 'bad-code' });
  const F = await nuvemInit();
  const ls = await F.getDoc(R.link(code));
  if (!ls.exists()) throw Object.assign(new Error('Código não encontrado'), { code: 'not-found' });
  const l = ls.data(); if (l.exp < Date.now()) throw Object.assign(new Error('Código expirado'), { code: 'expired' });
  const personal = l.sid === TRAINER_SID;
  await F.setDoc(R.member(l.tid, nuvem.uid), personal ? { role: 'trainer', code, device: aparelho(), at: Date.now() } : { role: 'student', sid: l.sid, code, device: aparelho(), at: Date.now() });
  const t = await F.getDoc(R.trainer(l.tid)); const td = t.exists() ? t.data() : {};
  try { localStorage.removeItem(LAST_KEY); } catch (e) {}
  if (personal) {
    state.mode = 'trainer'; state.trainer = { id: l.tid, name: td.name || '', cref: td.cref || '' }; state.students = {}; state.me = null;
    state.cloud = { tid: l.tid, role: 'trainer' };
  } else {
    const s = await F.getDoc(R.aluno(l.tid, l.sid));
    const local = state.mode === 'student' && !state.cloud && state.students[state.me];
    const al = alunoDeRemoto(l.sid, s.exists() ? s.data().f : {});
    if (local) { // aluno que já usava o app sozinho: leva os registos para o perfil do Personal
      al.log = Object.assign({}, local.log, al.log); al.watch = Object.assign({}, local.watch, al.watch);
      const datas = new Set(al.measurements.map(m => m.date));
      al.measurements = al.measurements.concat(local.measurements.filter(m => !datas.has(m.date))).sort((a, b) => a.date.localeCompare(b.date));
      if (!al.workouts.length) al.workouts = local.workouts;
      if (!al.nutrition.length) al.nutrition = local.nutrition;
      if (local.smartwatch && local.smartwatch.lastSync !== 'nunca') al.smartwatch = local.smartwatch;
    }
    state.mode = 'student'; state.me = l.sid; state.students = { [l.sid]: al };
    state.trainer = { id: l.tid, name: td.name || '', cref: td.cref || '' };
    state.cloud = { tid: l.tid, sid: l.sid, role: 'student' };
    // marca os campos atuais como "já vistos" para só subir o que o aluno trouxe de novo
    nuvem.last = { trainer: {}, students: { [l.sid]: {} } };
    const f = s.exists() ? s.data().f || {} : {}; CAMPOS_ALUNO.forEach(k => { if (k in f) nuvem.last.students[l.sid][k] = fp(f[k]); });
    gravarLast();
  }
  state.demo = false; saveState(state);
  return state.mode;
}
async function nuvemSair() {
  try { if (nuvem.ready && state.cloud) await nuvem.F.deleteDoc(R.member(state.cloud.tid, nuvem.uid)); } catch (e) {}
  nuvemParar();
}

// QR (mesma biblioteca do Habitu)
let qrPromessa = null;
function carregarQR() {
  if (window.qrcode) return Promise.resolve();
  return qrPromessa = qrPromessa || new Promise((res, rej) => { const s = document.createElement('script'); s.src = 'https://cdn.jsdelivr.net/npm/qrcode-generator@1.4.4/qrcode.js'; s.onload = res; s.onerror = rej; document.head.appendChild(s); });
}
function desenharQR(el, texto) {
  carregarQR().then(() => { const q = window.qrcode(0, 'M'); q.addData(texto); q.make(); el.innerHTML = q.createSvgTag({ cellSize: 6, margin: 2, scalable: true }); }).catch(() => { el.remove(); });
}
function mensagemErroNuvem(e) {
  return ({ 'not-configured': 'A nuvem ainda não está ligada neste app.', 'bad-code': 'O código tem 8 letras/números (ex.: ABCD-2345).', 'not-found': 'Código não encontrado. Confirme com o seu Personal.', expired: 'Este código expirou. Peça um novo ao seu Personal.', 'permission-denied': 'Este código já não é válido. Peça um novo ao seu Personal.', unavailable: 'Sem conexão com a internet. Tente de novo.' })[e && e.code] || 'Não consegui falar com a nuvem. Tente de novo.';
}
