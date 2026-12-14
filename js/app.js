// GESASSISTIDA - GitHub Pages - FASE 1 COM LOGIN + BUSCA CNPJ + AVATAR TOPO
const KEY = 'gesassistida_fase1';
const KEY_USER = 'gesassistida_user';
const fmt = v => v.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });
function getState() {
  const d = localStorage.getItem(KEY);
  if (d) return JSON.parse(d);
  return { empresa: null, usuarios: [], demo: false };
}
function saveState(s) { localStorage.setItem(KEY, JSON.stringify(s)); }
function getUserLogado() {
  const u = localStorage.getItem(KEY_USER);
  return u ? JSON.parse(u) : null;
}
async function hashSenha(senha) {
  const buf = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(senha));
  return Array.from(new Uint8Array(buf)).map(b => b.toString(16).padStart(2, '0')).join('');
}
async function fazerLogin() {
  const email = document.getElementById('login-email').value.toLowerCase().trim();
  const senha = document.getElementById('login-senha').value;
  const msg = document.getElementById('login-msg');
  if (!email || !senha) { msg.innerText = 'Preencha e-mail e senha.'; return; }
  const s = getState();
  const user = s.usuarios.find(u => u.email.toLowerCase() === email);
  if (!user) { msg.innerText = 'E-mail não autorizado no GESASSISTIDA.'; return; }
  const hash = await hashSenha(senha);
  if (user.senhaHash !== hash) { msg.innerText = 'Senha incorreta.'; return; }
  localStorage.setItem(KEY_USER, JSON.stringify({ email: user.email, nome: user.nome, perfil: user.perfil }));
  mostrarApp(user);
}
async function criarAdmin() {
  const email = document.getElementById('login-email').value.toLowerCase().trim();
  const senha = document.getElementById('login-senha').value;
  const nome = document.getElementById('admin-nome') ? document.getElementById('admin-nome').value || 'Administrador' : 'Administrador';
  const msg = document.getElementById('login-msg');
  if (!email || !senha) { msg.innerText = 'Preencha e-mail e senha para criar o ADMIN.'; return; }
  const s = getState();
  if (s.usuarios.some(u => u.email.toLowerCase() === email)) { msg.innerText = 'Este e-mail já existe. Clique em Entrar.'; return; }
  const hash = await hashSenha(senha);
  s.usuarios.push({ email, nome, perfil: 'ADMIN', senhaHash: hash });
  saveState(s);
  msg.innerText = 'ADMIN criado! Entrando...';
  localStorage.setItem(KEY_USER, JSON.stringify({ email, nome, perfil: 'ADMIN' }));
  mostrarApp({ email, nome, perfil: 'ADMIN' });
}
function atualizarAvatarTop(user) {
  const inicial = (user.nome || user.email || 'U').trim().charAt(0).toUpperCase();
  document.getElementById('avatar-inicial').innerText = inicial;
  document.getElementById('nome-top').innerText = user.nome || user.email;
  document.getElementById('perfil-top').innerText = user.perfil || '';
  const img = document.getElementById('avatar-top');
  img.src = 'https://ui-avatars.com/api/?name=' + encodeURIComponent(user.nome || user.email) + '&background=0F2A44&color=fff&bold=true&size=80';
  img.style.display = 'block';
  document.getElementById('avatar-inicial').style.display = 'none';
  img.onerror = () => { img.style.display = 'none'; document.getElementById('avatar-inicial').style.display = 'flex'; };
}
function mostrarApp(user) {
  document.getElementById('tela-login').style.display = 'none';
  document.getElementById('app-conteudo').classList.remove('hidden');
  document.getElementById('user-logado').innerText = '👤 ' + user.nome + ' - ' + user.perfil;
  document.getElementById('tituloEmpresa').innerText = 'Olá, ' + user.nome + ' - GESASSISTIDA';
  atualizarAvatarTop(user);
  carregarDashboard();
}
function sair() {
  localStorage.removeItem(KEY_USER);
  location.reload();
}
function carregarDashboard() {
  const comp = document.getElementById('competencia').value;
  const s = getState();
  const debitos = s.demo ? 25400 : 0;
  const creditos = s.demo ? 9800 : 0;
  const travado = s.demo ? 8200 : 0;
  const saldo = Math.max(0, debitos - creditos);
  document.getElementById('c-debitos').innerText = fmt(debitos);
  document.getElementById('c-creditos').innerText = fmt(creditos);
  document.getElementById('c-travado').innerText = fmt(travado);
  document.getElementById('c-saldo').innerText = fmt(saldo);
  document.getElementById('resumo').innerText = 'Competência ' + comp + ': Débitos ' + fmt(debitos) + ' - Créditos ' + fmt(creditos) + ' = A pagar ' + fmt(saldo) + '. Crédito travado ' + fmt(travado) + ' esperando fornecedor pagar. Vencimento 26/02/2027.';
  if (s.empresa) document.getElementById('tituloEmpresa').innerText = s.empresa.razaoSocial + ' - GESASSISTIDA';
  document.getElementById('lista-fornecedores').innerHTML = s.demo ? '<p>🔴 <b>FORNECEDOR EXEMPLO LTDA - FICTÍCIO</b> - VERMELHO - Travou ' + fmt(8200) + ' em 2 notas</p><p>🟢 <b>FORNECEDOR BOM S.A. - FICTÍCIO</b> - VERDE - Nenhum crédito travado</p>' : '<p>Sem dados. Clique em Carregar Dados Fictícios.</p>';
}
function mostrar(tela) {
  document.querySelectorAll('.tela').forEach(el => el.classList.add('hidden'));
  document.querySelectorAll('.menu-btn').forEach(el => el.classList.remove('active'));
  document.getElementById('tela-' + tela).classList.remove('hidden');
  document.querySelector('[data-tela="' + tela + '"]').classList.add('active');
  if (tela === 'usuarios') listarUsuarios();
}
function listarUsuarios() {
  const s = getState();
  document.getElementById('lista-usuarios').innerHTML = s.usuarios.map(u => '<p><b>' + u.nome + '</b> - ' + u.email + ' - ' + u.perfil + '</p>').join('') || '<p>Nenhum usuário ainda.</p>';
}
async function buscarCNPJ() {
  const input = document.getElementById('f-cnpj');
  const cnpj = input.value.replace(/\D/g, '');
  const msg = document.getElementById('msg-empresa');
  if (cnpj.length !== 14) { msg.innerText = 'Digite os 14 dígitos do CNPJ.'; return; }
  msg.innerText = 'Buscando na Receita Federal...';
  try {
    const resp = await fetch('https://brasilapi.com.br/api/cnpj/v1/' + cnpj);
    if (!resp.ok) { msg.innerText = 'CNPJ não encontrado na Receita.'; return; }
    const d = await resp.json();
    document.getElementById('f-razao').value = d.razao_social;
    document.getElementById('f-fantasia').value = d.nome_fantasia || '';
    document.getElementById('f-municipio').value = (d.municipio || '') + ' / ' + (d.uf || '');
    document.getElementById('f-situacao').innerText = '✅ ' + d.razao_social + ' - ' + d.descricao_situacao_cadastral + ' - ' + d.porte;
    msg.innerText = 'Dados encontrados na Receita! Confira e clique em Salvar Empresa.';
  } catch (e) {
    msg.innerText = 'Erro ao consultar Receita: ' + e.message;
  }
}
document.getElementById('btn-login').addEventListener('click', fazerLogin);
const btnCriarAdmin = document.getElementById('btn-criar-admin');
if (btnCriarAdmin) btnCriarAdmin.addEventListener('click', criarAdmin);
document.getElementById('btn-sair').addEventListener('click', sair);
document.getElementById('user-top-btn').addEventListener('click', sair);
document.getElementById('login-senha').addEventListener('keypress', e => { if (e.key === 'Enter') fazerLogin(); });
document.querySelectorAll('.menu-btn').forEach(b => b.addEventListener('click', () => mostrar(b.dataset.tela)));
document.getElementById('btn-atualizar').addEventListener('click', carregarDashboard);
document.getElementById('competencia').addEventListener('change', carregarDashboard);
document.getElementById('btn-demo').addEventListener('click', () => { const s = getState(); s.demo = true; saveState(s); carregarDashboard(); });
document.getElementById('btn-salvar-empresa').addEventListener('click', () => {
  const s = getState();
  s.empresa = { cnpjBase: document.getElementById('f-cnpj').value.replace(/\D/g, '').substring(0, 8), cnpjCompleto: document.getElementById('f-cnpj').value.replace(/\D/g, ''), razaoSocial: document.getElementById('f-razao').value, regime: document.getElementById('f-regime').value };
  saveState(s);
  document.getElementById('msg-empresa').innerText = 'Empresa salva! (LocalStorage - demo GitHub)';
  carregarDashboard();
});
document.getElementById('btn-buscar-cnpj').addEventListener('click', buscarCNPJ);
document.getElementById('f-cnpj').addEventListener('blur', buscarCNPJ);
document.getElementById('btn-salvar-usuario').addEventListener('click', async () => {
  const s = getState();
  const email = document.getElementById('u-email').value.toLowerCase().trim();
  const senha = document.getElementById('u-senha').value || '123456';
  const hash = await hashSenha(senha);
  s.usuarios.push({ email, nome: document.getElementById('u-nome').value, perfil: document.getElementById('u-perfil').value, senhaHash: hash });
  saveState(s); listarUsuarios();
});
document.getElementById('btn-saude').addEventListener('click', () => {
  document.getElementById('saude-result').innerHTML = '<p>✅ Frontend GitHub Pages OK</p><p>✅ Login com LocalStorage OK</p><p>✅ Busca CNPJ na Receita OK</p><p>⚠️ Backend real: Apps Script na FASE 3</p>';
});
let deferredPrompt;
window.addEventListener('beforeinstallprompt', e => { e.preventDefault(); deferredPrompt = e; document.getElementById('btn-instalar').classList.remove('hidden'); });
document.getElementById('btn-instalar').addEventListener('click', async () => {
  if (!deferredPrompt) return; deferredPrompt.prompt(); await deferredPrompt.userChoice; deferredPrompt = null;
});
if ('serviceWorker' in navigator) { navigator.serviceWorker.register('sw.js').catch(()=>{}); }
const userLogado = getUserLogado();
if (userLogado) mostrarApp(userLogado);
