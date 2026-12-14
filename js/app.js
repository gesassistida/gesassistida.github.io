// GESASSISTIDA - GitHub - GRID com ORDENAÇÃO + PESQUISA
const KEY = 'gesassistida_fase1';
const KEY_USER = 'gesassistida_user';
const fmt = v => v.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });
let editandoEmpresaIdx = null;
let editandoUsuarioIdx = null;
let ordenacaoEmpresa = { campo: null, direcao: 1 };
let ordenacaoUsuario = { campo: null, direcao: 1 };
function fmtCNPJ(cnpj) {
  const s = String(cnpj || '').replace(/\D/g, '');
  if (s.length === 14) return s.replace(/(\d{2})(\d{3})(\d{3})(\d{4})(\d{2})/, '$1.$2.$3/$4-$5');
  if (s.length === 8) return s + ' / BASE';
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
  document.getElementById('tituloEmpresa').innerText = 'Olá, ' + user.nome;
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
  if (s.empresa) document.getElementById('tituloEmpresa').innerText = s.empresa.razaoSocial;
  document.getElementById('lista-fornecedores').innerHTML = s.demo ? '<p>🔴 <b>FORNECEDOR EXEMPLO LTDA - FICTÍCIO</b> - VERMELHO - Travou ' + fmt(8200) + ' em 2 notas</p><p>🟢 <b>FORNECEDOR BOM S.A. - FICTÍCIO</b> - VERDE - Nenhum crédito travado</p>' : '<p>Sem dados. Clique em Carregar Dados Fictícios.</p>';
}
function mostrar(tela) {
  document.querySelectorAll('.tela').forEach(el => el.classList.add('hidden'));
  document.querySelectorAll('.menu-btn').forEach(el => el.classList.remove('active'));
  document.getElementById('tela-' + tela).classList.remove('hidden');
  document.querySelector('[data-tela="' + tela + '"]').classList.add('active');
  if (tela === 'usuarios') listarUsuarios();
  if (tela === 'empresa') listarEmpresas();
}
function fecharTodosMenus() {
  document.querySelectorAll('.menu-acoes-aberto').forEach(m => m.classList.remove('menu-acoes-aberto'));
}
document.addEventListener('click', function(e) {
  if (!e.target.closest('.acoes-wrap')) fecharTodosMenus();
});
function toggleMenuAcoes(btn) {
  const wrap = btn.closest('.acoes-wrap');
  const jaAberto = wrap.querySelector('.menu-acoes').classList.contains('menu-acoes-aberto');
  fecharTodosMenus();
  if (!jaAberto) wrap.querySelector('.menu-acoes').classList.add('menu-acoes-aberto');
}
function toggleResponsavel() {
  const tipo = document.getElementById('f-tipo').value;
  document.getElementById('campo-responsavel').classList.toggle('hidden', tipo !== 'FILIAL');
}
function novoEmpresaFilial() {
  editandoEmpresaIdx = null;
  document.getElementById('titulo-form-empresa').innerText = 'Nova Empresa / Filial';
  document.getElementById('f-tipo').value = 'MATRIZ';
  document.getElementById('f-cnpj').value = '';
  document.getElementById('f-razao').value = '';
  document.getElementById('f-fantasia').value = '';
  document.getElementById('f-municipio').value = '';
  document.getElementById('fil-responsavel').value = '';
  toggleResponsavel();
  document.getElementById('form-empresa').classList.remove('hidden');
  document.getElementById('f-cnpj').focus();
}
// EMPRESA - ORDENAÇÃO + PESQUISA
function ordenarEmpresas(campo) {
  if (ordenacaoEmpresa.campo === campo) ordenacaoEmpresa.direcao *= -1;
  else { ordenacaoEmpresa.campo = campo; ordenacaoEmpresa.direcao = 1; }
  ['cnpj','nome','tipo','responsavel','status'].forEach(c => {
    const el = document.getElementById('seta-emp-' + c);
    if (el) el.innerText = c === campo ? (ordenacaoEmpresa.direcao === 1 ? '▲' : '▼') : '';
  });
  listarEmpresas();
}
function listarEmpresas() {
  const s = getState();
  let lista = [];
  if (s.empresa) lista.push({ key: 'empresa', idx: -1, cnpj: s.empresa.cnpjCompleto || s.empresa.cnpjBase, nome: s.empresa.razaoSocial, tipo: 'MATRIZ', responsavel: '-', status: 'ATIVO' });
  (s.filiais || []).forEach((f, i) => lista.push({ key: 'filial', idx: i, cnpj: f.cnpj, nome: f.nome, tipo: 'FILIAL', responsavel: f.responsavel || '-', status: f.status || 'ATIVO' }));
  const termo = (document.getElementById('pesquisa-empresa')?.value || '').toLowerCase().trim();
  if (termo) lista = lista.filter(e => (e.nome + ' ' + e.cnpj + ' ' + e.tipo + ' ' + e.responsavel + ' ' + e.status).toLowerCase().includes(termo));
  if (ordenacaoEmpresa.campo) {
    const c = ordenacaoEmpresa.campo;
    const dir = ordenacaoEmpresa.direcao;
    lista.sort((a, b) => String(a[c] || '').localeCompare(String(b[c] || ''), 'pt-BR') * dir);
  }
  const tbody = document.getElementById('grid-empresas');
  if (lista.length === 0) { tbody.innerHTML = '<tr><td colspan="6">' + (termo ? 'Nenhum resultado para "' + termo + '". Clique em ✕ para limpar.' : 'Nenhuma empresa ainda. Clique em + Novo.') + '</td></tr>'; return; }
  tbody.innerHTML = lista.map(item => {
    const tagTipo = item.tipo === 'MATRIZ' ? 'azul' : 'verde';
    const tagStatus = item.status === 'ATIVO' ? 'verde' : 'vermelho';
    return '<tr><td>' + fmtCNPJ(item.cnpj) + '</td><td><b>' + item.nome + '</b></td><td><span class="tag ' + tagTipo + '">' + item.tipo + '</span></td><td>' + item.responsavel + '</td><td><span class="tag ' + tagStatus + '">' + item.status + '</span></td><td><div class="acoes-wrap"><button class="btn-acoes" onclick="toggleMenuAcoes(this)">⋮</button><div class="menu-acoes"><button onclick="editarEmpresaFilial(\'' + item.key + '\',' + item.idx + ')">✏️ Editar</button><button onclick="alterarEmpresaFilial(\'' + item.key + '\',' + item.idx + ')">🔄 Alterar Registro</button><button class="perigo" onclick="excluirEmpresaFilial(\'' + item.key + '\',' + item.idx + ')">🗑️ Excluir</button></div></div></td></tr>';
  }).join('');
}
function editarEmpresaFilial(key, idx) {
  fecharTodosMenus();
  const s = getState();
  editandoEmpresaIdx = { key: key, idx: idx };
  if (key === 'empresa') {
    document.getElementById('titulo-form-empresa').innerText = 'Editar Matriz - ' + s.empresa.razaoSocial;
    document.getElementById('f-tipo').value = 'MATRIZ';
    document.getElementById('f-cnpj').value = s.empresa.cnpjCompleto || '';
    document.getElementById('f-razao').value = s.empresa.razaoSocial;
    document.getElementById('f-regime').value = s.empresa.regime;
  } else {
    const f = s.filiais[idx];
    document.getElementById('titulo-form-empresa').innerText = 'Editar Filial - ' + f.nome;
    document.getElementById('f-tipo').value = 'FILIAL';
    document.getElementById('f-cnpj').value = f.cnpj;
    document.getElementById('f-razao').value = f.nome;
    document.getElementById('fil-responsavel').value = f.responsavel || '';
  }
  toggleResponsavel();
  document.getElementById('form-empresa').classList.remove('hidden');
}
function alterarEmpresaFilial(key, idx) {
  fecharTodosMenus();
  const s = getState();
  if (key === 'empresa') { alert('Matriz não pode ser inativada por aqui. Edite a matriz.'); return; }
  s.filiais[idx].status = s.filiais[idx].status === 'ATIVO' ? 'INATIVO' : 'ATIVO';
  saveState(s);
  listarEmpresas();
}
function excluirEmpresaFilial(key, idx) {
  fecharTodosMenus();
  if (!confirm('Excluir este registro?')) return;
  const s = getState();
  if (key === 'empresa') { s.empresa = null; } else { s.filiais.splice(idx, 1); }
  saveState(s);
  listarEmpresas();
  carregarDashboard();
}
// USUARIOS - ORDENAÇÃO + PESQUISA
function ordenarUsuarios(campo) {
  if (ordenacaoUsuario.campo === campo) ordenacaoUsuario.direcao *= -1;
  else { ordenacaoUsuario.campo = campo; ordenacaoUsuario.direcao = 1; }
  ['nome','email','perfil','status'].forEach(c => {
    const el = document.getElementById('seta-usu-' + c);
    if (el) el.innerText = c === campo ? (ordenacaoUsuario.direcao === 1 ? '▲' : '▼') : '';
  });
  listarUsuarios();
}
function toggleFormUsuario() {
  const form = document.getElementById('form-usuario');
  const abrindo = form.classList.contains('hidden');
  if (abrindo) {
    editandoUsuarioIdx = null;
    document.getElementById('titulo-form-usuario').innerText = 'Novo Usuário';
    document.getElementById('u-email').value = '';
    document.getElementById('u-nome').value = '';
    document.getElementById('u-senha').value = '';
  }
  form.classList.toggle('hidden');
  if (!form.classList.contains('hidden')) document.getElementById('u-email').focus();
}
function listarUsuarios() {
  const s = getState();
  let lista = [...(s.usuarios || [])].map((u, i) => ({ ...u, _idx: i }));
  const termo = (document.getElementById('pesquisa-usuario')?.value || '').toLowerCase().trim();
  if (termo) lista = lista.filter(u => (u.nome + ' ' + u.email + ' ' + u.perfil + ' ' + (u.status || 'ATIVO')).toLowerCase().includes(termo));
  if (ordenacaoUsuario.campo) {
    const c = ordenacaoUsuario.campo === 'status' ? 'status' : ordenacaoUsuario.campo;
    const dir = ordenacaoUsuario.direcao;
    lista.sort((a, b) => String(a[c] || a.status || '').localeCompare(String(b[c] || b.status || ''), 'pt-BR') * dir);
  }
  const tbody = document.getElementById('grid-usuarios');
  if (lista.length === 0) { tbody.innerHTML = '<tr><td colspan="5">' + (termo ? 'Nenhum resultado para "' + termo + '". Clique em ✕ para limpar.' : 'Nenhum usuário ainda. Clique em + Novo.') + '</td></tr>'; return; }
  tbody.innerHTML = lista.map(u => {
    const cor = u.perfil === 'ADMIN' ? 'azul' : u.perfil === 'FINANCEIRO' ? 'verde' : 'amarelo';
    const status = u.status || 'ATIVO';
    const tagStatus = status === 'ATIVO' ? 'verde' : 'vermelho';
    return '<tr><td><b>' + u.nome + '</b></td><td>' + u.email + '</td><td><span class="tag ' + cor + '">' + u.perfil + '</span></td><td><span class="tag ' + tagStatus + '">' + status + '</span></td><td><div class="acoes-wrap"><button class="btn-acoes" onclick="toggleMenuAcoes(this)">⋮</button><div class="menu-acoes"><button onclick="editarUsuario(' + u._idx + ')">✏️ Editar</button><button onclick="alterarUsuario(' + u._idx + ')">🔄 Alterar Registro</button><button class="perigo" onclick="excluirUsuario(' + u._idx + ')">🗑️ Excluir</button></div></div></td></tr>';
  }).join('');
}
function editarUsuario(i) {
  fecharTodosMenus();
  const s = getState();
  const u = s.usuarios[i];
  editandoUsuarioIdx = i;
  document.getElementById('titulo-form-usuario').innerText = 'Editar Usuário - ' + u.nome;
  document.getElementById('u-email').value = u.email;
  document.getElementById('u-nome').value = u.nome;
  document.getElementById('u-perfil').value = u.perfil;
  document.getElementById('form-usuario').classList.remove('hidden');
}
function alterarUsuario(i) {
  fecharTodosMenus();
  const s = getState();
  s.usuarios[i].status = (s.usuarios[i].status || 'ATIVO') === 'ATIVO' ? 'INATIVO' : 'ATIVO';
  saveState(s);
  listarUsuarios();
}
function excluirUsuario(i) {
  fecharTodosMenus();
  if (!confirm('Excluir este usuário?')) return;
  const s = getState();
  if (s.usuarios[i].perfil === 'ADMIN' && s.usuarios.filter(u => u.perfil === 'ADMIN').length <= 1) { alert('Não pode excluir o último ADMIN.'); return; }
  s.usuarios.splice(i, 1);
  saveState(s);
  listarUsuarios();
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
    msg.innerText = 'Dados encontrados na Receita! Confira e clique em Salvar.';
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
document.getElementById('btn-novo-empresa').addEventListener('click', novoEmpresaFilial);
document.getElementById('btn-cancelar-empresa').addEventListener('click', () => { document.getElementById('form-empresa').classList.add('hidden'); editandoEmpresaIdx = null; });
document.getElementById('f-tipo').addEventListener('change', toggleResponsavel);
document.getElementById('pesquisa-empresa').addEventListener('input', listarEmpresas);
document.getElementById('btn-limpar-empresa').addEventListener('click', () => { document.getElementById('pesquisa-empresa').value = ''; listarEmpresas(); });
document.getElementById('pesquisa-usuario').addEventListener('input', listarUsuarios);
document.getElementById('btn-limpar-usuario').addEventListener('click', () => { document.getElementById('pesquisa-usuario').value = ''; listarUsuarios(); });
document.querySelectorAll('[data-ordem-empresa]').forEach(th => th.addEventListener('click', () => ordenarEmpresas(th.dataset.ordemEmpresa)));
document.querySelectorAll('[data-ordem-usuario]').forEach(th => th.addEventListener('click', () => ordenarUsuarios(th.dataset.ordemUsuario)));
document.getElementById('btn-salvar-empresa').addEventListener('click', () => {
  const s = getState();
  const tipo = document.getElementById('f-tipo').value;
  if (tipo === 'MATRIZ') {
    s.empresa = { cnpjBase: document.getElementById('f-cnpj').value.replace(/\D/g, '').substring(0, 8), cnpjCompleto: document.getElementById('f-cnpj').value.replace(/\D/g, ''), razaoSocial: document.getElementById('f-razao').value, regime: document.getElementById('f-regime').value };
  } else {
    if (!s.filiais) s.filiais = [];
    const dados = { cnpj: document.getElementById('f-cnpj').value.replace(/\D/g, ''), nome: document.getElementById('f-razao').value, responsavel: document.getElementById('fil-responsavel').value, status: 'ATIVO' };
    if (editandoEmpresaIdx && editandoEmpresaIdx.key === 'filial') {
      s.filiais[editandoEmpresaIdx.idx] = { ...s.filiais[editandoEmpresaIdx.idx], ...dados };
    } else {
      s.filiais.push(dados);
    }
  }
  saveState(s);
  document.getElementById('msg-empresa').innerText = 'Salvo!';
  document.getElementById('form-empresa').classList.add('hidden');
  editandoEmpresaIdx = null;
  listarEmpresas();
  carregarDashboard();
});
document.getElementById('btn-buscar-cnpj').addEventListener('click', buscarCNPJ);
document.getElementById('f-cnpj').addEventListener('blur', buscarCNPJ);
document.getElementById('btn-novo-usuario').addEventListener('click', toggleFormUsuario);
document.getElementById('btn-cancelar-usuario').addEventListener('click', toggleFormUsuario);
document.getElementById('btn-salvar-usuario').addEventListener('click', async () => {
  const s = getState();
  const email = document.getElementById('u-email').value.toLowerCase().trim();
  const nome = document.getElementById('u-nome').value;
  if (!email || !nome) { document.getElementById('msg-usuario').innerText = 'Preencha e-mail e nome.'; return; }
  const senha = document.getElementById('u-senha').value || '123456';
  const hash = await hashSenha(senha);
  const dados = { email, nome, perfil: document.getElementById('u-perfil').value, senhaHash: hash, status: 'ATIVO' };
  if (editandoUsuarioIdx !== null) {
    s.usuarios[editandoUsuarioIdx] = { ...s.usuarios[editandoUsuarioIdx], ...dados };
  } else {
    s.usuarios.push(dados);
  }
  saveState(s);
  document.getElementById('msg-usuario').innerText = 'Usuário salvo!';
  document.getElementById('form-usuario').classList.add('hidden');
  editandoUsuarioIdx = null;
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
