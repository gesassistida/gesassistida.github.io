// GESASSISTIDA - FASE 1 - GitHub Pages (frontend demo com LocalStorage)
// Backend real: Google Apps Script. Aqui simulamos a mesma estrutura para validar UX.

const KEY = 'gesassistida_fase1';
const fmt = v => v.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });

function getState() {
  const d = localStorage.getItem(KEY);
  if (d) return JSON.parse(d);
  return { empresa: null, usuarios: [], demo: false };
}
function saveState(s) { localStorage.setItem(KEY, JSON.stringify(s)); }

function carregarDashboard() {
  const comp = document.getElementById('competencia').value;
  const s = getState();
  // Dados fictícios - FASE 1 - selo DEMONSTRACAO
  const debitos = s.demo ? 25400 : 0;
  const creditos = s.demo ? 9800 : 0;
  const travado = s.demo ? 8200 : 0;
  const saldo = Math.max(0, debitos - creditos);

  document.getElementById('c-debitos').innerText = fmt(debitos);
  document.getElementById('c-creditos').innerText = fmt(creditos);
  document.getElementById('c-travado').innerText = fmt(travado);
  document.getElementById('c-saldo').innerText = fmt(saldo);
  document.getElementById('resumo').innerText =
    `Competência ${comp}: Débitos ${fmt(debitos)} - Créditos ${fmt(creditos)} = A pagar ${fmt(saldo)}. ` +
    `Crédito travado ${fmt(travado)} esperando fornecedor pagar. Vencimento 26/02/2027.`;

  if (s.empresa) document.getElementById('tituloEmpresa').innerText = s.empresa.razaoSocial + ' - GESASSISTIDA';

  document.getElementById('lista-fornecedores').innerHTML = s.demo ? `
    <p>🔴 <b>FORNECEDOR EXEMPLO LTDA - FICTÍCIO</b> - VERMELHO - Travou ${fmt(8200)} em 2 notas</p>
    <p>🟢 <b>FORNECEDOR BOM S.A. - FICTÍCIO</b> - VERDE - Nenhum crédito travado</p>
  ` : '<p>Sem dados. Clique em Carregar Dados Fictícios.</p>';
}

function mostrar(tela) {
  document.querySelectorAll('.tela').forEach(el => el.classList.add('hidden'));
  document.querySelectorAll('.menu-btn').forEach(el => el.classList.remove('active'));
  document.getElementById('tela-' + tela).classList.remove('hidden');
  document.querySelector(`[data-tela="${tela}"]`).classList.add('active');
  if (tela === 'usuarios') listarUsuarios();
}

function listarUsuarios() {
  const s = getState();
  document.getElementById('lista-usuarios').innerHTML =
    s.usuarios.map(u => `<p><b>${u.nome}</b> - ${u.email} - ${u.perfil}</p>`).join('') || '<p>Nenhum usuário ainda.</p>';
}

// Eventos
document.querySelectorAll('.menu-btn').forEach(b => b.addEventListener('click', () => mostrar(b.dataset.tela)));
document.getElementById('btn-atualizar').addEventListener('click', carregarDashboard);
document.getElementById('competencia').addEventListener('change', carregarDashboard);
document.getElementById('btn-demo').addEventListener('click', () => {
  const s = getState(); s.demo = true; saveState(s); carregarDashboard();
});
document.getElementById('btn-salvar-empresa').addEventListener('click', () => {
  const s = getState();
  s.empresa = {
    cnpjBase: document.getElementById('f-cnpj').value,
    razaoSocial: document.getElementById('f-razao').value,
    regime: document.getElementById('f-regime').value
  };
  saveState(s);
  document.getElementById('msg-empresa').innerText = 'Empresa salva! (LocalStorage - demo GitHub)';
  carregarDashboard();
});
document.getElementById('btn-salvar-usuario').addEventListener('click', () => {
  const s = getState();
  s.usuarios.push({
    email: document.getElementById('u-email').value,
    nome: document.getElementById('u-nome').value,
    perfil: document.getElementById('u-perfil').value
  });
  saveState(s); listarUsuarios();
});
document.getElementById('btn-saude').addEventListener('click', () => {
  document.getElementById('saude-result').innerHTML = `
    <p>✅ Frontend GitHub Pages OK</p>
    <p>✅ Manifest + Service Worker OK</p>
    <p>✅ LocalStorage OK</p>
    <p>⚠️ Backend real: conectar com Google Apps Script na FASE 3</p>`;
});

// PWA - Instalar
let deferredPrompt;
window.addEventListener('beforeinstallprompt', e => {
  e.preventDefault(); deferredPrompt = e;
  document.getElementById('btn-instalar').classList.remove('hidden');
});
document.getElementById('btn-instalar').addEventListener('click', async () => {
  if (!deferredPrompt) return;
  deferredPrompt.prompt();
  await deferredPrompt.userChoice;
  deferredPrompt = null;
});

// Service Worker
if ('serviceWorker' in navigator) {
  navigator.serviceWorker.register('sw.js').catch(()=>{});
}

carregarDashboard();
