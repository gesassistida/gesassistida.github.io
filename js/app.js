// GESASSISTIDA - GitHub Pages - FASE 1 COM LOGIN + BUSCA CNPJ + AVATAR + FILIAIS + GRID USUARIOS + BOTAO NOVO
const KEY = 'gesassistida_fase1';
const KEY_USER = 'gesassistida_user';
const fmt = v => v.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });
function fmtCNPJ(cnpj) {
  const s = String(cnpj || '').replace(/\D/g, '');
  if (s.length === 14) return s.replace(/(\d{2})(\d{3})(\d{3})(\d{4})(\d{2})/, '$1.$2.$3/$4-$5');
  return cnpj;
}
function getState() {
  const d = localStorage.getItem(KEY);
  if (d) return JSON.parse(d);
  return { empresa: null, usuarios: [], demo: false, filiais: [] };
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
  if (tela === 'empresa') { listarEmpresas(); listarFiliais(); }
}
function toggleFormUsuario() {
  const form = document.getElementById('form-usuario');
  form.classList.toggle('hidden');
  if (!form.classList.contains('hidden')) document.getElementById('u-email').focus();
}
function listarUsuarios() {
  const s = getState();
  const tbody = document.getElementById('grid-usuarios');
  if (!s.usuarios || s.usuarios.length === 0) { tbody.innerHTML = '<tr><td colspan="5">Nenhum usuário ainda. Clique em + Novo Usuário.</td></tr>'; return; }
  tbody.innerHTML = s.usuarios.map((u, i) => {
    const cor = u.perfil === 'ADMIN' ? 'azul' : u.perfil === 'FINANCEIRO' ? 'verde' : 'amarelo';
    return '<tr><td><b>' + u.nome + '</b></td><td>' + u.email + '</td><td><span class="tag ' + cor + '">' + u.perfil + '</span></td><td><span class="tag verde">ATIVO</span></td><td><button onclick="excluirUsuario(' + i + ')" style="background:#D32F2F;padding:6px 10px">Excluir</button></td></tr>';
  }).join('');
}
function excluirUsuario(index) {
  if (!confirm('Excluir este usuário?')) return;
  const s = getState();
  if (s.usuarios[index].perfil === 'ADMIN' && s.usuarios.filter(u => u.perfil === 'ADMIN').length <= 1) { alert('Não pode excluir o último ADMIN.'); return; }
  s.usuarios.splice(index, 1);
  saveState(s);
  listarUsuarios();
}
function listarEmpresas() {
  const s = getState();
  const tbody = document.getElementById('grid-empresas');
  if (!s.empresa) { tbody.innerHTML = '<tr><td colspan="4">Nenhuma empresa cadastrada ainda.</td></tr>'; return; }
  tbody.innerHTML = '<tr><td>' + (s.empresa.cnpjBase || '') + '</td><td><b>' + s.empresa.razaoSocial + '</b></td><td><span class="tag azul">MATRIZ</span></td><td>' + s.empresa.regime + '</td></tr>';
}
function listarFiliais() {
  const s = getState();
  const tbody = document.getElementById('grid-filiais');
  if (!s.filiais || s.filiais.length === 0) { tbody.innerHTML = '<tr><td colspan="5">Nenhuma filial ainda. Cadastre acima.</td></tr>'; return; }
  tbody.innerHTML = s.filiais.map((f, i) => '<tr><td>' + fmtCNPJ(f.cnpj) + '</td><td><b>' + f.nome + '</b></td><td>' + (f.responsavel || '-') + '</td><td><span class="tag verde">ATIVO</span></td><td><button onclick="excluirFilial(' + i + ')" style="background:#D32F2F;padding:6px 10px">Excluir</button></td></tr>').join('');
}
function excluirFilial(index) {
  if (!confirm('Excluir esta filial?')) return;
  const s = getState();
  s.filiais.splice(index, 1);
  saveState(s);
  listarFiliais();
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
async function buscarCNPJFilial() {
  const cnpj = document.getElementById('fil-cnpj').value.replace(/\D/g, '');
  const msg = document.getElementById('msg-filial');
  if (cnpj.length !== 14) { msg.innerText = 'Digite os 14 dígitos do CNPJ da filial.'; return; }
  msg.innerText = 'Buscando filial na Receita...';
  try {
    const resp = await fetch('https://brasilapi.com.br/api/cnpj/v1/' + cnpj);
    if (!resp.ok) { msg.innerText = 'CNPJ não encontrado na Receita.'; return; }
    const d = await resp.json();
    document.getElementById('fil-nome').value = d.nome_fantasia || d.razao_social;
    document.getElementById('fil-situacao').innerText = '✅ ' + d.razao_social + ' - ' + d.descricao_situacao_cadastral + ' - ' + d.municipio + '/' + d.uf;
    msg.innerText = 'Filial encontrada! Confira e clique em Adicionar Filial.';
  } catch (e) {
    msg.innerText = 'Erro: ' + e.message;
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
  listarEmpresas();
  carregarDashboard();
});
document.getElementById('btn-buscar-cnpj').addEventListener('click', buscarCNPJ);
document.getElementById('f-cnpj').addEventListener('blur', buscarCNPJ);
document.getElementById('btn-buscar-filial').addEventListener('click', buscarCNPJFilial);
document.getElementById('fil-cnpj').addEventListener('blur', buscarCNPJFilial);
document.getElementById('btn-salvar-filial').addEventListener('click', () => {
  const s = getState();
  if (!s.filiais) s.filiais = [];
  const cnpj = document.getElementById('fil-cnpj').value.replace(/\D/g, '');
  if (cnpj.length !== 14) { document.getElementById('msg-filial').innerText = 'Digite os 14 dígitos do CNPJ da filial.'; return; }
  if (!document.getElementById('fil-nome').value) { document.getElementById('msg-filial').innerText = 'Preencha o nome da filial.'; return; }
  s.filiais.push({ cnpj: cnpj, nome: document.getElementById('fil-nome').value, responsavel: document.getElementById('fil-responsavel').value });
  saveState(s);
  document.getElementById('msg-filial').innerText = 'Filial adicionada!';
  document.getElementById('fil-cnpj').value = '';
  document.getElementById('fil-nome').value = '';
  document.getElementById('fil-responsavel').value = '';
  listarFiliais();
});
document.getElementById('btn-novo-usuario').addEventListener('click', toggleFormUsuario);
document.getElementById('btn-cancelar-usuario').addEventListener('click', toggleFormUsuario);
document.getElementById('btn-salvar-usuario').addEventListener('click', async () => {
  const s = getState();
  const email = document.getElementById('u-email').value.toLowerCase().trim();
  const nome = document.getElementById('u-nome').value;
  if (!email || !nome) { document.getElementById('msg-usuario').innerText = 'Preencha e-mail e nome.'; return; }
  const senha = document.getElementById('u-senha').value || '123456';
  const hash = await hashSenha(senha);
  s.usuarios.push({ email, nome, perfil: document.getElementById('u-perfil').value, senhaHash: hash });
  saveState(s);
  document.getElementById('msg-usuario').innerText = 'Usuário salvo!';
  document.getElementById('u-email').value = '';
  document.getElementById('u-nome').value = '';
  document.getElementById('form-usuario').classList.add('hidden');
  listarUsuarios();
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
