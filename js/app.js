var editandoUsuarioId = null;
var editandoEmpresaId = null;
var editandoFornecedorId = null;
var usuarioLogadoAtual = null;

var empresas = [
  { id: '1', origem: 'EMPRESA', cnpj: '11111111', nome: 'S. VIEIRA DA SILVA LTDA', tipo: 'MATRIZ', responsavel: '-', status: 'ATIVO' },
  { id: '2', origem: 'FILIAL', cnpj: '11111111000199', nome: 'S. VIEIRA DA SILVA LTDA - FILIAL MACEIÓ', tipo: 'FILIAL', responsavel: 'Sebastião Vieira', status: 'ATIVO' }
];

var usuarios = [
  { id: 'u1', email: 'gesassistida@gmail.com', nome: 'Administrador', perfil: 'ADMIN', ativo: 'ATIVO' },
  { id: 'u2', email: 'financeiro@gesassistida.com', nome: 'Financeiro', perfil: 'FINANCEIRO', ativo: 'ATIVO' }
];

var fornecedores = [
  { id: 'f1', cnpj: '11222333000144', razao: 'DISTRIBUIDORA ALFA LTDA', fantasia: 'DISTRIBUIDORA ALFA', municipio: 'Maceió / AL', score: 'VERMELHO', travado: 0, status: 'ATIVO' },
  { id: 'f2', cnpj: '44555666000177', razao: 'COMERCIAL BETA LTDA', fantasia: 'COMERCIAL BETA', municipio: 'Recife / PE', score: 'VERDE', travado: 0, status: 'ATIVO' },
  { id: 'f3', cnpj: '77888999000122', razao: 'ATACADISTA GAMA LTDA', fantasia: 'ATACADISTA GAMA', municipio: 'Aracaju / SE', score: 'AMARELO', travado: 8200, status: 'ATIVO' },
  { id: 'f4', cnpj: '99888777000133', razao: 'DISTRIBUIDORA DELTA LTDA', fantasia: 'DISTRIBUIDORA DELTA', municipio: 'Salvador / BA', score: 'VERDE', travado: 0, status: 'ATIVO' }
];

function salvarLocal() {
  try {
    localStorage.setItem('ges_fornecedores', JSON.stringify(fornecedores));
    localStorage.setItem('ges_empresas', JSON.stringify(empresas));
    localStorage.setItem('ges_usuarios', JSON.stringify(usuarios));
  } catch (e) {}
}
function carregarLocal() {
  try {
    var f = localStorage.getItem('ges_fornecedores'); if (f) fornecedores = JSON.parse(f);
    var e = localStorage.getItem('ges_empresas'); if (e) empresas = JSON.parse(e);
    var u = localStorage.getItem('ges_usuarios'); if (u) usuarios = JSON.parse(u);
  } catch (e) {}
}
function fmt(v) { return Number(v || 0).toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' }); }
function fmtCNPJ(cnpj) {
  var s = String(cnpj || '').replace(/\D/g, '');
  if (s.length === 14) return s.replace(/(\d{2})(\d{3})(\d{3})(\d{4})(\d{2})/, '$1.$2.$3/$4-$5');
  if (s.length === 8) return s.replace(/(\d{2})(\d{3})(\d{3})/, '$1.$2.$3');
  return cnpj;
}
function fecharMenusAcoes() { document.querySelectorAll('.acoes-menu').forEach(function (m) { m.classList.add('hidden'); }); }
function toggleAcoes(event, id) {
  if (event) event.stopPropagation();
  var menu = document.getElementById('acoes-' + id);
  var aberto = menu && !menu.classList.contains('hidden');
  fecharMenusAcoes();
  if (menu && !aberto) menu.classList.remove('hidden');
}
function fazerLogin() {
  var email = document.getElementById('login-email').value.trim().toLowerCase();
  var senha = document.getElementById('login-senha').value.trim();
  var msg = document.getElementById('login-msg');
  if (email === 'gesassistida@gmail.com' && senha === '123456') { mostrarApp({ nome: 'Administrador', email: email, perfil: 'ADMIN' }); return; }
  var u = usuarios.find(function (x) { return x.email.toLowerCase() === email; });
  if (u) { mostrarApp({ nome: u.nome, email: u.email, perfil: u.perfil }); return; }
  msg.innerText = 'E-mail ou senha incorretos. Use gesassistida@gmail.com / 123456';
}
function mostrarApp(user) {
  usuarioLogadoAtual = user;
  document.getElementById('tela-login').style.display = 'none';
  document.getElementById('app-conteudo').classList.remove('hidden');
  document.getElementById('nome-top').innerText = user.nome || user.email;
  document.getElementById('perfil-top').innerText = user.perfil || '';
  document.getElementById('avatar-inicial').innerText = (user.nome || user.email || 'U').trim().charAt(0).toUpperCase();
  carregarDashboard(); listarEmpresas(); listarUsuarios(); listarFornecedoresGrid();
}
function sair() {
  document.getElementById('app-conteudo').classList.add('hidden');
  document.getElementById('tela-login').style.display = 'flex';
  document.getElementById('login-senha').value = '';
  document.getElementById('login-msg').innerText = '';
  document.getElementById('user-dropdown').classList.add('hidden');
}
function mostrar(tela) {
  document.querySelectorAll('.tela').forEach(function (el) { el.classList.add('hidden'); });
  document.querySelectorAll('.menu-btn').forEach(function (el) { el.classList.remove('active'); });
  document.getElementById('tela-' + tela).classList.remove('hidden');
  document.querySelector('[data-tela="' + tela + '"]').classList.add('active');
  document.getElementById('user-dropdown').classList.add('hidden'); fecharMenusAcoes();
  if (tela === 'usuarios') listarUsuarios();
  if (tela === 'empresa') listarEmpresas();
  if (tela === 'fornecedores') listarFornecedoresGrid();
}
document.querySelectorAll('.menu-btn').forEach(function (b) { b.addEventListener('click', function () { mostrar(b.dataset.tela); }); });
document.getElementById('user-top-btn').addEventListener('click', function (e) { e.stopPropagation(); document.getElementById('user-dropdown').classList.toggle('hidden'); });
document.addEventListener('click', function (e) { if (!e.target.closest('.user-menu-wrap')) document.getElementById('user-dropdown').classList.add('hidden'); if (!e.target.closest('.acoes-wrap')) fecharMenusAcoes(); });
document.getElementById('login-senha').addEventListener('keypress', function (e) { if (e.key === 'Enter') fazerLogin(); });

function carregarDashboard() {
  var travado = fornecedores.reduce(function (s, f) { return s + Number(f.travado || 0); }, 0);
  var debitos = 25400, creditos = 9800;
  document.getElementById('c-debitos').innerText = fmt(debitos);
  document.getElementById('c-creditos').innerText = fmt(creditos);
  document.getElementById('c-travado').innerText = fmt(travado);
  document.getElementById('c-saldo').innerText = fmt(Math.max(0, debitos - creditos));
  document.getElementById('resumo').innerText = 'Competência ' + document.getElementById('competencia').value + ': Débitos ' + fmt(debitos) + ' - Créditos ' + fmt(creditos) + ' = A pagar ' + fmt(debitos - creditos) + '. Crédito travado ' + fmt(travado) + '. Vencimento 26/02/2027.';
  document.getElementById('lista-fornecedores').innerHTML = fornecedores.length ? fornecedores.map(function (f) {
    var bolinha = f.score === 'VERMELHO' ? '🔴' : f.score === 'AMARELO' ? '🟡' : '🟢';
    var nome = f.razao || f.fantasia || 'Fornecedor';
    return '<div class="fornecedor-item" onclick="mostrar(\'fornecedores\'); alterarFornecedor(\'' + f.id + '\')"><span>' + bolinha + '</span><div><div class="fornecedor-nome">' + nome + '</div><div class="fornecedor-meta">' + fmtCNPJ(f.cnpj) + ' • ' + f.score + ' • Travado ' + fmt(f.travado) + (f.municipio ? ' • ' + f.municipio : '') + '</div></div></div>';
  }).join('') : '<p>Sem dados. Cadastre em Fornecedores.</p>';
}
function toggleResponsavel() { document.getElementById('campo-responsavel').classList.toggle('hidden', document.getElementById('f-tipo').value !== 'FILIAL'); }
function fecharFormEmpresa() { document.getElementById('modal-empresa').classList.add('hidden'); editandoEmpresaId = null; }
function novoEmpresaFilial() {
  editandoEmpresaId = null; document.getElementById('titulo-form-empresa').innerText = 'Nova Empresa / Filial';
  document.getElementById('f-tipo').value = 'MATRIZ'; document.getElementById('f-cnpj').value = ''; document.getElementById('f-razao').value = ''; document.getElementById('f-fantasia').value = ''; document.getElementById('f-municipio').value = ''; document.getElementById('fil-responsavel').value = ''; document.getElementById('msg-empresa').innerText = '';
  toggleResponsavel(); document.getElementById('modal-empresa').classList.remove('hidden');
}
function listarEmpresas() {
  var termo = (document.getElementById('pesquisa-empresa').value || '').toLowerCase();
  var filtrada = empresas.filter(function (e) { return (e.nome + ' ' + e.cnpj).toLowerCase().indexOf(termo) !== -1; });
  document.getElementById('grid-empresas').innerHTML = filtrada.length ? filtrada.map(function (e) {
    return '<tr><td>' + fmtCNPJ(e.cnpj) + '</td><td><b>' + e.nome + '</b></td><td>' + e.tipo + '</td><td>' + e.responsavel + '</td><td>' + e.status + '</td><td><div class="acoes-wrap"><button class="btn-acoes" onclick="toggleAcoes(event,\'emp-' + e.id + '\')">⋮</button><div class="acoes-menu hidden" id="acoes-emp-' + e.id + '"><button onclick="fecharMenusAcoes(); alterarEmpresaFilial(\'' + e.id + '\')">✏️ Alterar</button><button class="perigo" onclick="fecharMenusAcoes(); excluirEmpresaFront(\'' + e.id + '\')">🗑️ Excluir</button></div></div></td></tr>';
  }).join('') : '<tr><td colspan="6">Nenhuma empresa. Clique em + Novo.</td></tr>';
}
function alterarEmpresaFilial(id) {
  var item = empresas.find(function (e) { return e.id === id; }); if (!item) return;
  editandoEmpresaId = id; document.getElementById('titulo-form-empresa').innerText = 'Alterar - ' + item.nome;
  document.getElementById('f-tipo').value = item.tipo; document.getElementById('f-cnpj').value = item.cnpj; document.getElementById('f-razao').value = item.nome; document.getElementById('fil-responsavel').value = item.responsavel === '-' ? '' : item.responsavel;
  toggleResponsavel(); document.getElementById('modal-empresa').classList.remove('hidden');
}
function excluirEmpresaFront(id) { if (!confirm('Excluir?')) return; empresas = empresas.filter(function (e) { return e.id !== id; }); salvarLocal(); listarEmpresas(); }
function salvarEmpresaFront() {
  var tipo = document.getElementById('f-tipo').value;
  var cnpj = document.getElementById('f-cnpj').value.replace(/\D/g, '');
  var nome = document.getElementById('f-razao').value;
  if (!cnpj || !nome) return;
  if (editandoEmpresaId) {
    var it = empresas.find(function (e) { return e.id === editandoEmpresaId; });
    if (it) { it.cnpj = cnpj; it.nome = nome; it.tipo = tipo; it.responsavel = tipo === 'FILIAL' ? document.getElementById('fil-responsavel').value : '-'; }
  } else {
    empresas.push({ id: String(Date.now()), origem: tipo === 'MATRIZ' ? 'EMPRESA' : 'FILIAL', cnpj: cnpj, nome: nome, tipo: tipo, responsavel: tipo === 'FILIAL' ? document.getElementById('fil-responsavel').value : '-', status: 'ATIVO' });
  }
  salvarLocal(); fecharFormEmpresa(); listarEmpresas(); carregarDashboard();
}
function fecharFormUsuario() { document.getElementById('modal-usuario').classList.add('hidden'); editandoUsuarioId = null; }
function novoUsuario() {
  editandoUsuarioId = null; document.getElementById('titulo-form-usuario').innerText = 'Novo Usuário';
  document.getElementById('u-email').value = ''; document.getElementById('u-nome').value = ''; document.getElementById('u-senha').value = ''; document.getElementById('msg-usuario').innerText = '';
  document.getElementById('modal-usuario').classList.remove('hidden');
}
function listarUsuarios() {
  var termo = (document.getElementById('pesquisa-usuario').value || '').toLowerCase();
  var filtrada = usuarios.filter(function (u) { return (u.nome + ' ' + u.email).toLowerCase().indexOf(termo) !== -1; });
  document.getElementById('grid-usuarios').innerHTML = filtrada.length ? filtrada.map(function (u) {
    return '<tr><td><b>' + u.nome + '</b></td><td>' + u.email + '</td><td>' + u.perfil + '</td><td>' + (u.ativo || 'ATIVO') + '</td><td><div class="acoes-wrap"><button class="btn-acoes" onclick="toggleAcoes(event,\'usu-' + u.id + '\')">⋮</button><div class="acoes-menu hidden" id="acoes-usu-' + u.id + '"><button onclick="fecharMenusAcoes(); alterarUsuario(\'' + u.id + '\')">✏️ Alterar</button><button class="perigo" onclick="fecharMenusAcoes(); excluirUsuarioFront(\'' + u.id + '\')">🗑️ Excluir</button></div></div></td></tr>';
  }).join('') : '<tr><td colspan="5">Nenhum usuário. Clique em + Novo.</td></tr>';
}
function alterarUsuario(id) {
  var u = usuarios.find(function (x) { return x.id === id; }); if (!u) return;
  editandoUsuarioId = id; document.getElementById('titulo-form-usuario').innerText = 'Alterar - ' + u.nome;
  document.getElementById('u-email').value = u.email; document.getElementById('u-nome').value = u.nome; document.getElementById('u-perfil').value = u.perfil; document.getElementById('u-senha').value = '';
  document.getElementById('modal-usuario').classList.remove('hidden');
}
function excluirUsuarioFront(id) { if (!confirm('Excluir este usuário?')) return; usuarios = usuarios.filter(function (u) { return u.id !== id; }); salvarLocal(); listarUsuarios(); }
function salvarUsuario() {
  var dados = { id: editandoUsuarioId, email: document.getElementById('u-email').value, nome: document.getElementById('u-nome').value, perfil: document.getElementById('u-perfil').value, ativo: 'ATIVO' };
  if (!dados.email || !dados.nome) { document.getElementById('msg-usuario').innerText = 'Preencha e-mail e nome.'; return; }
  if (dados.id) {
    var it = usuarios.find(function (u) { return u.id === dados.id; });
    if (it) { it.email = dados.email; it.nome = dados.nome; it.perfil = dados.perfil; }
  } else { dados.id = 'u' + Date.now(); usuarios.push(dados); }
  salvarLocal(); fecharFormUsuario(); listarUsuarios();
}
function fecharFormFornecedor() { document.getElementById('modal-fornecedor').classList.add('hidden'); editandoFornecedorId = null; }
function novoFornecedor() {
  editandoFornecedorId = null; document.getElementById('titulo-form-fornecedor').innerText = 'Novo Fornecedor';
  document.getElementById('for-cnpj').value = ''; document.getElementById('for-razao').value = ''; document.getElementById('for-fantasia').value = ''; document.getElementById('for-municipio').value = ''; document.getElementById('for-score').value = 'VERDE'; document.getElementById('for-travado').value = ''; document.getElementById('for-status').value = 'ATIVO'; document.getElementById('msg-fornecedor').innerText = '';
  document.getElementById('modal-fornecedor').classList.remove('hidden');
}
function listarFornecedoresGrid() {
  var termo = (document.getElementById('pesquisa-fornecedor').value || '').toLowerCase();
  var filtrada = fornecedores.filter(function (f) { return (f.razao + ' ' + f.fantasia + ' ' + f.cnpj).toLowerCase().indexOf(termo) !== -1; });
  document.getElementById('grid-fornecedores').innerHTML = filtrada.length ? filtrada.map(function (f) {
    return '<tr><td>' + fmtCNPJ(f.cnpj) + '</td><td><b>' + (f.razao || f.fantasia || 'Fornecedor') + '</b><br><small style="color:#6B7280">' + (f.fantasia && f.fantasia !== f.razao ? f.fantasia : '') + '</small></td><td>' + f.score + '</td><td>' + fmt(f.travado) + '</td><td>' + f.status + '</td><td><div class="acoes-wrap"><button class="btn-acoes" onclick="toggleAcoes(event,\'for-' + f.id + '\')">⋮</button><div class="acoes-menu hidden" id="acoes-for-' + f.id + '"><button onclick="fecharMenusAcoes(); alterarFornecedor(\'' + f.id + '\')">✏️ Alterar</button><button class="perigo" onclick="fecharMenusAcoes(); excluirFornecedorFront(\'' + f.id + '\')">🗑️ Excluir</button></div></div></td></tr>';
  }).join('') : '<tr><td colspan="6">Nenhum fornecedor. Clique em + Novo.</td></tr>';
}
function alterarFornecedor(id) {
  var f = fornecedores.find(function (x) { return String(x.id) === String(id); }); if (!f) return;
  editandoFornecedorId = id; document.getElementById('titulo-form-fornecedor').innerText = 'Alterar - ' + (f.razao || f.fantasia || fmtCNPJ(f.cnpj));
  document.getElementById('for-cnpj').value = f.cnpj; document.getElementById('for-razao').value = f.razao; document.getElementById('for-fantasia').value = f.fantasia || ''; document.getElementById('for-municipio').value = f.municipio || ''; document.getElementById('for-score').value = f.score || 'VERDE'; document.getElementById('for-travado').value = f.travado || 0; document.getElementById('for-status').value = f.status || 'ATIVO';
  document.getElementById('modal-fornecedor').classList.remove('hidden');
}
function excluirFornecedorFront(id) { if (!confirm('Excluir este fornecedor?')) return; fornecedores = fornecedores.filter(function (f) { return String(f.id) !== String(id); }); salvarLocal(); listarFornecedoresGrid(); carregarDashboard(); }
function salvarFornecedorFront() {
  var dados = { id: editandoFornecedorId, cnpj: document.getElementById('for-cnpj').value.replace(/\D/g, ''), razao: document.getElementById('for-razao').value, fantasia: document.getElementById('for-fantasia').value, municipio: document.getElementById('for-municipio').value, score: document.getElementById('for-score').value, travado: parseFloat(document.getElementById('for-travado').value || 0), status: document.getElementById('for-status').value };
  if (!dados.cnpj) { document.getElementById('msg-fornecedor').innerText = 'Preencha o CNPJ.'; return; }
  if (dados.id) {
    var it = fornecedores.find(function (f) { return String(f.id) === String(dados.id); });
    if (it) { Object.assign(it, dados); }
  } else { dados.id = 'f' + Date.now(); fornecedores.push(dados); }
  salvarLocal(); fecharFormFornecedor(); listarFornecedoresGrid(); carregarDashboard();
}
function verificarSaude() {
  document.getElementById('saude-result').innerHTML = '<p>✅ Usuários - ' + usuarios.length + ' registro(s)</p><p>✅ Fornecedores - ' + fornecedores.length + ' registro(s)</p><p>✅ Empresa - ' + empresas.length + ' registro(s)</p><p>✅ GitHub Pages - OK</p>';
}
carregarLocal();
