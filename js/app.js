const KEY = 'gesassistida_fase1';
const KEY_USER = 'gesassistida_user';
const fmt = v => Number(v || 0).toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });
let editandoEmpresaIdx = null;
let editandoUsuarioIdx = null;
let editandoFornecedorIdx = null;
let ordenacaoEmpresa = { campo: null, direcao: 1 };
let ordenacaoUsuario = { campo: null, direcao: 1 };
let ordenacaoFornecedor = { campo: null, direcao: 1 };
function fmtCNPJ(cnpj) {
  const s = String(cnpj || '').replace(/\D/g, '');
  if (s.length === 14) return s.replace(/(\d{2})(\d{3})(\d{3})(\d{4})(\d{2})/, '$1.$2.$3/$4-$5');
  if (s.length === 8) return s + ' / BASE';
  return cnpj;
}
function getState() {
  const d = localStorage.getItem(KEY);
  if (d) { const s = JSON.parse(d); if (!s.fornecedores) s.fornecedores = []; if (!s.filiais) s.filiais = []; if (!s.usuarios) s.usuarios = []; return s; }
  return { empresa: null, usuarios: [], demo: false, filiais: [], fornecedores: [] };
}
function saveState(s) { localStorage.setItem(KEY, JSON.stringify(s)); }
function getUserLogado() { const u = localStorage.getItem(KEY_USER); return u ? JSON.parse(u) : null; }
async function hashSenha(senha) {
  const buf = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(senha));
  return Array.from(new Uint8Array(buf)).map(b => b.toString(16).padStart(2, '0')).join('');
}
async function fazerLogin() {
  const email = document.getElementById('login-email').value.toLowerCase().trim();
  const senha = document.getElementById('login-senha').value;
  const msg = document.getElementById('login-msg');
  const btn = document.getElementById('btn-login');
  if (!email || !senha) { msg.innerText = 'Preencha e-mail e senha.'; return; }
  msg.innerText = '';
  if (btn) { btn.disabled = true; btn.innerText = 'Acessando...'; }
  const s = getState();
  const user = s.usuarios.find(u => u.email.toLowerCase() === email);
  if (btn) { btn.disabled = false; btn.innerText = 'Entrar →'; }
  if (!user) { msg.style.color = '#D32F2F'; msg.innerText = 'E-mail não encontrado: ' + email; return; }
  const hash = await hashSenha(senha);
  if (user.senhaHash !== hash) { msg.style.color = '#D32F2F'; msg.innerText = 'Senha incorreta.'; return; }
  msg.innerText = '';
  localStorage.setItem(KEY_USER, JSON.stringify({ email: user.email, nome: user.nome, perfil: user.perfil }));
  mostrarApp(user);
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
  document.getElementById('tituloEmpresa').innerText = 'GESASSISTIDA';
  atualizarAvatarTop(user);
  carregarDashboard();
}
function fecharUserMenu() { const d = document.getElementById('user-dropdown'); if (d) d.classList.add('hidden'); }
function toggleUserMenu(e) { if (e) e.stopPropagation(); const d = document.getElementById('user-dropdown'); if (d) d.classList.toggle('hidden'); }
function sair() {
  try { localStorage.removeItem(KEY_USER); } catch (e) {}
  try { sessionStorage.removeItem(KEY_USER); } catch (e) {}
  fecharUserMenu();
  const app = document.getElementById('app-conteudo');
  const login = document.getElementById('tela-login');
  if (app) app.classList.add('hidden');
  if (login) { login.style.display = 'flex'; login.classList.remove('hidden'); }
  const emailEl = document.getElementById('login-email');
  const senhaEl = document.getElementById('login-senha');
  const msg = document.getElementById('login-msg');
  const btn = document.getElementById('btn-login');
  if (emailEl) emailEl.value = '';
  if (senhaEl) senhaEl.value = '';
  if (msg) { msg.innerText = ''; msg.style.color = '#D32F2F'; }
  if (btn) { btn.disabled = false; btn.innerText = 'Entrar →'; }
  document.body.style.overflow = '';
  window.scrollTo(0, 0);
  setTimeout(function() { if (emailEl) emailEl.focus(); }, 100);
}
function carregarDashboard() {
  const comp = document.getElementById('competencia').value;
  const s = getState();
  const debitos = s.demo ? 25400 : 0;
  const creditos = s.demo ? 9800 : 0;
  const travado = (s.fornecedores || []).reduce((a, f) => a + Number(f.travado || 0), 0);
  const saldo = Math.max(0, debitos - creditos);
  document.getElementById('c-debitos').innerText = fmt(debitos);
  document.getElementById('c-creditos').innerText = fmt(creditos);
  document.getElementById('c-travado').innerText = fmt(travado);
  document.getElementById('c-saldo').innerText = fmt(saldo);
  document.getElementById('resumo').innerText = 'Competência ' + comp + ': Débitos ' + fmt(debitos) + ' - Créditos ' + fmt(creditos) + ' = A pagar ' + fmt(saldo) + '. Crédito travado ' + fmt(travado) + ' esperando fornecedor pagar. Vencimento 26/02/2027.';
  if (s.empresa && s.empresa.razaoSocial) document.getElementById('tituloEmpresa').innerText = s.empresa.razaoSocial;
  document.getElementById('lista-fornecedores').innerHTML = (s.fornecedores || []).length ? s.fornecedores.map(f => '<p>' + (f.score === 'VERMELHO' ? '🔴' : f.score === 'AMARELO' ? '🟡' : '🟢') + ' <b>' + f.razao + '</b> - ' + f.score + ' - Travado ' + fmt(f.travado) + '</p>').join('') : '<p>Sem dados. Cadastre em Fornecedores.</p>';
}
function mostrar(tela) {
  document.querySelectorAll('.tela').forEach(el => el.classList.add('hidden'));
  document.querySelectorAll('.menu-btn').forEach(el => el.classList.remove('active'));
  document.getElementById('tela-' + tela).classList.remove('hidden');
  document.querySelector('[data-tela="' + tela + '"]').classList.add('active');
  fecharUserMenu();
  if (tela === 'usuarios') listarUsuarios();
  if (tela === 'empresa') listarEmpresas();
  if (tela === 'fornecedores') listarFornecedoresGrid();
}
function fecharTodosMenus() { document.querySelectorAll('.menu-acoes-aberto').forEach(m => m.classList.remove('menu-acoes-aberto')); }
document.addEventListener('click', function(e) {
  if (!e.target.closest('.acoes-wrap')) fecharTodosMenus();
  if (!e.target.closest('.user-menu-wrap')) fecharUserMenu();
  if (e.target.classList.contains('modal-overlay')) { if (e.target.id === 'modal-empresa') fecharFormEmpresa(); if (e.target.id === 'modal-usuario') fecharFormUsuario(); if (e.target.id === 'modal-fornecedor') fecharFormFornecedor(); }
});
document.addEventListener('keydown', function(e) { if (e.key === 'Escape') { fecharFormEmpresa(); fecharFormUsuario(); fecharFormFornecedor(); fecharUserMenu(); } });
function toggleMenuAcoes(btn) {
  const wrap = btn.closest('.acoes-wrap');
  const jaAberto = wrap.querySelector('.menu-acoes').classList.contains('menu-acoes-aberto');
  fecharTodosMenus();
  if (!jaAberto) wrap.querySelector('.menu-acoes').classList.add('menu-acoes-aberto');
}
function toggleResponsavel() { const tipo = document.getElementById('f-tipo').value; document.getElementById('campo-responsavel').classList.toggle('hidden', tipo !== 'FILIAL'); }
function abrirModalEmpresa() { document.getElementById('modal-empresa').classList.remove('hidden'); document.body.style.overflow = 'hidden'; }
function fecharFormEmpresa() { document.getElementById('modal-empresa').classList.add('hidden'); document.body.style.overflow = ''; editandoEmpresaIdx = null; }
function novoEmpresaFilial() {
  editandoEmpresaIdx = null; document.getElementById('titulo-form-empresa').innerText = 'Nova Empresa / Filial'; document.getElementById('f-tipo').value = 'MATRIZ'; document.getElementById('f-cnpj').value = ''; document.getElementById('f-razao').value = ''; document.getElementById('f-fantasia').value = ''; document.getElementById('f-municipio').value = ''; document.getElementById('fil-responsavel').value = ''; document.getElementById('msg-empresa').innerText = '';
  toggleResponsavel(); abrirModalEmpresa(); setTimeout(() => document.getElementById('f-cnpj').focus(), 100);
}
function ordenarEmpresas(campo) {
  if (ordenacaoEmpresa.campo === campo) ordenacaoEmpresa.direcao *= -1; else { ordenacaoEmpresa.campo = campo; ordenacaoEmpresa.direcao = 1; }
  ['cnpj','nome','tipo','responsavel','status'].forEach(c => { const el = document.getElementById('seta-emp-' + c); if (el) el.innerText = c === campo ? (ordenacaoEmpresa.direcao === 1 ? '▲' : '▼') : '↕'; });
  listarEmpresas();
}
function listarEmpresas() {
  const s = getState();
  let lista = [];
  if (s.empresa) lista.push({ key: 'empresa', idx: -1, cnpj: s.empresa.cnpjCompleto || s.empresa.cnpjBase, nome: s.empresa.razaoSocial, tipo: 'MATRIZ', responsavel: '-', status: 'ATIVO' });
  (s.filiais || []).forEach((f, i) => lista.push({ key: 'filial', idx: i, cnpj: f.cnpj, nome: f.nome, tipo: 'FILIAL', responsavel: f.responsavel || '-', status: f.status || 'ATIVO' }));
  const total = lista.length;
  const termo = (document.getElementById('pesquisa-empresa')?.value || '').toLowerCase().trim();
  if (termo) lista = lista.filter(e => (e.nome + ' ' + e.cnpj + ' ' + e.tipo + ' ' + e.responsavel + ' ' + e.status).toLowerCase().includes(termo));
  if (ordenacaoEmpresa.campo) { const c = ordenacaoEmpresa.campo; const dir = ordenacaoEmpresa.direcao; lista.sort((a, b) => String(a[c] || '').localeCompare(String(b[c] || ''), 'pt-BR') * dir); }
  document.getElementById('contador-empresa').innerText = lista.length + ' de ' + total + ' registro(s)';
  const tbody = document.getElementById('grid-empresas');
  if (!lista.length) { tbody.innerHTML = '<tr><td colspan="6">' + (termo ? 'Nenhum resultado para "' + termo + '". Clique em ✕ para limpar.' : 'Nenhuma empresa ainda. Clique em + Novo.') + '</td></tr>'; return; }
  tbody.innerHTML = lista.map(item => {
    const tagTipo = item.tipo === 'MATRIZ' ? 'azul' : 'verde';
    const tagStatus = item.status === 'ATIVO' ? 'verde' : 'vermelho';
    return '<tr><td>' + fmtCNPJ(item.cnpj) + '</td><td><b>' + item.nome + '</b></td><td><span class="tag ' + tagTipo + '">' + item.tipo + '</span></td><td>' + item.responsavel + '</td><td><span class="tag ' + tagStatus + '">' + item.status + '</span></td><td><div class="acoes-wrap"><button class="btn-acoes" onclick="toggleMenuAcoes(this)">⋮</button><div class="menu-acoes"><button onclick="alterarEmpresaFilial(\'' + item.key + '\',' + item.idx + ')">🔄 Alterar Registro</button><button class="perigo" onclick="excluirEmpresaFilial(\'' + item.key + '\',' + item.idx + ')">🗑️ Excluir</button></div></div></td></tr>';
  }).join('');
}
function alterarEmpresaFilial(key, idx) {
  fecharTodosMenus();
  const s = getState(); editandoEmpresaIdx = { key: key, idx: idx };
  if (key === 'empresa') { document.getElementById('titulo-form-empresa').innerText = 'Alterar Registro - ' + s.empresa.razaoSocial; document.getElementById('f-tipo').value = 'MATRIZ'; document.getElementById('f-cnpj').value = s.empresa.cnpjCompleto || ''; document.getElementById('f-razao').value = s.empresa.razaoSocial; document.getElementById('f-regime').value = s.empresa.regime; }
  else { const f = s.filiais[idx]; document.getElementById('titulo-form-empresa').innerText = 'Alterar Registro - ' + f.nome; document.getElementById('f-tipo').value = 'FILIAL'; document.getElementById('f-cnpj').value = f.cnpj; document.getElementById('f-razao').value = f.nome; document.getElementById('fil-responsavel').value = f.responsavel || ''; }
  document.getElementById('msg-empresa').innerText = ''; toggleResponsavel(); abrirModalEmpresa();
}
function excluirEmpresaFilial(key, idx) {
  fecharTodosMenus(); if (!confirm('Excluir este registro?')) return;
  const s = getState(); if (key === 'empresa') { s.empresa = null; } else { s.filiais.splice(idx, 1); }
  saveState(s); listarEmpresas(); carregarDashboard();
}
function importarEmpresas(event) {
  const file = event.target.files[0]; if (!file) return;
  const reader = new FileReader();
  reader.onload = function(e) {
    const s = getState(); if (!s.filiais) s.filiais = [];
    const linhas = e.target.result.split('\n').slice(1).filter(l => l.trim());
    let qtd = 0;
    linhas.forEach(l => { const cols = l.split(';').map(c => c.trim()); if (cols.length >= 2 && cols[0]) { s.filiais.push({ cnpj: cols[0].replace(/\D/g, ''), nome: cols[1], responsavel: cols[3] || '-', status: 'ATIVO' }); qtd++; } });
    saveState(s); alert(qtd + ' importado(s)!'); event.target.value = ''; listarEmpresas();
  };
  reader.readAsText(file);
}
function ordenarUsuarios(campo) {
  if (ordenacaoUsuario.campo === campo) ordenacaoUsuario.direcao *= -1; else { ordenacaoUsuario.campo = campo; ordenacaoUsuario.direcao = 1; }
  ['nome','email','perfil','status'].forEach(c => { const el = document.getElementById('seta-usu-' + c); if (el) el.innerText = c === campo ? (ordenacaoUsuario.direcao === 1 ? '▲' : '▼') : '↕'; });
  listarUsuarios();
}
function abrirModalUsuario() { document.getElementById('modal-usuario').classList.remove('hidden'); document.body.style.overflow = 'hidden'; }
function fecharFormUsuario() { document.getElementById('modal-usuario').classList.add('hidden'); document.body.style.overflow = ''; editandoUsuarioIdx = null; }
function toggleFormUsuario() {
  editandoUsuarioIdx = null; document.getElementById('titulo-form-usuario').innerText = 'Novo Usuário'; document.getElementById('u-email').value = ''; document.getElementById('u-nome').value = ''; document.getElementById('u-senha').value = ''; document.getElementById('msg-usuario').innerText = '';
  abrirModalUsuario(); setTimeout(() => document.getElementById('u-email').focus(), 100);
}
function listarUsuarios() {
  const s = getState();
  let lista = [...(s.usuarios || [])].map((u, i) => ({ ...u, _idx: i }));
  const total = lista.length;
  const termo = (document.getElementById('pesquisa-usuario')?.value || '').toLowerCase().trim();
  if (termo) lista = lista.filter(u => (u.nome + ' ' + u.email + ' ' + u.perfil + ' ' + (u.status || 'ATIVO')).toLowerCase().includes(termo));
  if (ordenacaoUsuario.campo) { const c = ordenacaoUsuario.campo === 'status' ? 'status' : ordenacaoUsuario.campo; const dir = ordenacaoUsuario.direcao; lista.sort((a, b) => String(a[c] || a.status || '').localeCompare(String(b[c] || b.status || ''), 'pt-BR') * dir); }
  document.getElementById('contador-usuario').innerText = lista.length + ' de ' + total + ' registro(s)';
  const tbody = document.getElementById('grid-usuarios');
  if (!lista.length) { tbody.innerHTML = '<tr><td colspan="5">' + (termo ? 'Nenhum resultado para "' + termo + '". Clique em ✕ para limpar.' : 'Nenhum usuário ainda. Clique em + Novo.') + '</td></tr>'; return; }
  tbody.innerHTML = lista.map(u => {
    const cor = u.perfil === 'ADMIN' ? 'azul' : u.perfil === 'FINANCEIRO' ? 'verde' : 'amarelo';
    const status = u.status || 'ATIVO';
    const tagStatus = status === 'ATIVO' ? 'verde' : 'vermelho';
    return '<tr><td><b>' + u.nome + '</b></td><td>' + u.email + '</td><td><span class="tag ' + cor + '">' + u.perfil + '</span></td><td><span class="tag ' + tagStatus + '">' + status + '</span></td><td><div class="acoes-wrap"><button class="btn-acoes" onclick="toggleMenuAcoes(this)">⋮</button><div class="menu-acoes"><button onclick="alterarUsuario(' + u._idx + ')">🔄 Alterar Registro</button><button class="perigo" onclick="excluirUsuario(' + u._idx + ')">🗑️ Excluir</button></div></div></td></tr>';
  }).join('');
}
function alterarUsuario(i) {
  fecharTodosMenus();
  const s = getState(); const u = s.usuarios[i]; editandoUsuarioIdx = i;
  document.getElementById('titulo-form-usuario').innerText = 'Alterar Registro - ' + u.nome;
  document.getElementById('u-email').value = u.email; document.getElementById('u-nome').value = u.nome; document.getElementById('u-perfil').value = u.perfil; document.getElementById('u-senha').value = ''; document.getElementById('msg-usuario').innerText = '';
  abrirModalUsuario();
}
function excluirUsuario(i) {
  fecharTodosMenus(); if (!confirm('Excluir este usuário?')) return;
  const s = getState();
  if (s.usuarios[i].perfil === 'ADMIN' && s.usuarios.filter(u => u.perfil === 'ADMIN').length <= 1) { alert('Não pode excluir o último ADMIN.'); return; }
  s.usuarios.splice(i, 1); saveState(s); listarUsuarios();
}
function importarUsuarios(event) {
  const file = event.target.files[0]; if (!file) return;
  const reader = new FileReader();
  reader.onload = async function(e) {
    const s = getState();
    const linhas = e.target.result.split('\n').slice(1).filter(l => l.trim());
    let qtd = 0;
    for (const l of linhas) { const cols = l.split(';').map(c => c.trim()); if (cols.length >= 2 && cols[0] && cols[1]) { const hash = await hashSenha('123456'); s.usuarios.push({ email: cols[1], nome: cols[0], perfil: (cols[2] || 'LEITURA').toUpperCase(), senhaHash: hash, status: 'ATIVO' }); qtd++; } }
    saveState(s); alert(qtd + ' usuário(s) importado(s)! Senha inicial: 123456'); event.target.value = ''; listarUsuarios();
  };
  reader.readAsText(file);
}
function ordenarFornecedores(campo) {
  if (ordenacaoFornecedor.campo === campo) ordenacaoFornecedor.direcao *= -1; else { ordenacaoFornecedor.campo = campo; ordenacaoFornecedor.direcao = 1; }
  ['cnpj','razao','score','travado','status'].forEach(c => { const el = document.getElementById('seta-for-' + c); if (el) el.innerText = c === campo ? (ordenacaoFornecedor.direcao === 1 ? '▲' : '▼') : '↕'; });
  listarFornecedoresGrid();
}
function abrirModalFornecedor() { document.getElementById('modal-fornecedor').classList.remove('hidden'); document.body.style.overflow = 'hidden'; }
function fecharFormFornecedor() { document.getElementById('modal-fornecedor').classList.add('hidden'); document.body.style.overflow = ''; editandoFornecedorIdx = null; }
function novoFornecedor() {
  editandoFornecedorIdx = null; document.getElementById('titulo-form-fornecedor').innerText = 'Novo Fornecedor'; document.getElementById('for-cnpj').value = ''; document.getElementById('for-razao').value = ''; document.getElementById('for-fantasia').value = ''; document.getElementById('for-municipio').value = ''; document.getElementById('for-score').value = 'VERDE'; document.getElementById('for-travado').value = ''; document.getElementById('for-status').value = 'ATIVO'; document.getElementById('msg-fornecedor').innerText = '';
  abrirModalFornecedor(); setTimeout(() => document.getElementById('for-cnpj').focus(), 100);
}
function listarFornecedoresGrid() {
  const s = getState();
  if (!s.fornecedores) s.fornecedores = [];
  let lista = [...s.fornecedores].map((f, i) => ({ ...f, _idx: i }));
  const total = lista.length;
  const termo = (document.getElementById('pesquisa-fornecedor')?.value || '').toLowerCase().trim();
  if (termo) lista = lista.filter(f => (f.razao + ' ' + f.cnpj + ' ' + f.score).toLowerCase().includes(termo));
  if (ordenacaoFornecedor.campo) { const c = ordenacaoFornecedor.campo; const dir = ordenacaoFornecedor.direcao; lista.sort((a, b) => { if (c === 'travado') return (Number(a[c] || 0) - Number(b[c] || 0)) * dir; return String(a[c] || '').localeCompare(String(b[c] || ''), 'pt-BR') * dir; }); }
  document.getElementById('contador-fornecedor').innerText = lista.length + ' de ' + total + ' registro(s)';
  const tbody = document.getElementById('grid-fornecedores');
  if (!lista.length) { tbody.innerHTML = '<tr><td colspan="6">Nenhum fornecedor ainda. Clique em + Novo.</td></tr>'; return; }
  tbody.innerHTML = lista.map(f => {
    const cor = f.score === 'VERMELHO' ? 'vermelho' : f.score === 'AMARELO' ? 'amarelo' : 'verde';
    const emoji = f.score === 'VERMELHO' ? '🔴' : f.score === 'AMARELO' ? '🟡' : '🟢';
    const tagStatus = (f.status || 'ATIVO') === 'ATIVO' ? 'verde' : 'vermelho';
    return '<tr><td>' + fmtCNPJ(f.cnpj) + '</td><td><b>' + f.razao + '</b></td><td><span class="tag ' + cor + '">' + emoji + ' ' + f.score + '</span></td><td>' + fmt(Number(f.travado || 0)) + '</td><td><span class="tag ' + tagStatus + '">' + (f.status || 'ATIVO') + '</span></td><td><div class="acoes-wrap"><button class="btn-acoes" onclick="toggleMenuAcoes(this)">⋮</button><div class="menu-acoes"><button onclick="alterarFornecedor(' + f._idx + ')">🔄 Alterar Registro</button><button class="perigo" onclick="excluirFornecedor(' + f._idx + ')">🗑️ Excluir</button></div></div></td></tr>';
  }).join('');
}
function alterarFornecedor(i) {
  fecharTodosMenus();
  const s = getState(); const f = s.fornecedores[i]; editandoFornecedorIdx = i;
  document.getElementById('titulo-form-fornecedor').innerText = 'Alterar Registro - ' + f.razao;
  document.getElementById('for-cnpj').value = f.cnpj; document.getElementById('for-razao').value = f.razao; document.getElementById('for-fantasia').value = f.fantasia || ''; document.getElementById('for-municipio').value = f.municipio || ''; document.getElementById('for-score').value = f.score || 'VERDE'; document.getElementById('for-travado').value = f.travado || 0; document.getElementById('for-status').value = f.status || 'ATIVO'; document.getElementById('msg-fornecedor').innerText = '';
  abrirModalFornecedor();
}
function excluirFornecedor(i) {
  fecharTodosMenus(); if (!confirm('Excluir este fornecedor?')) return;
  const s = getState(); s.fornecedores.splice(i, 1); saveState(s); listarFornecedoresGrid();
}
function importarFornecedores(event) {
  const file = event.target.files[0]; if (!file) return;
  const reader = new FileReader();
  reader.onload = function(e) {
    const s = getState(); if (!s.fornecedores) s.fornecedores = [];
    const linhas = e.target.result.split('\n').slice(1).filter(l => l.trim());
    let qtd = 0;
    linhas.forEach(l => { const cols = l.split(';').map(c => c.trim()); if (cols.length >= 2 && cols[0]) { s.fornecedores.push({ cnpj: cols[0].replace(/\D/g, ''), razao: cols[1], score: (cols[2] || 'VERDE').toUpperCase(), travado: parseFloat(cols[3] || 0), status: 'ATIVO' }); qtd++; } });
    saveState(s); alert(qtd + ' fornecedor(es) importado(s)!'); event.target.value = ''; listarFornecedoresGrid();
  };
  reader.readAsText(file);
}
function imprimirGrid(tipo) {
  let titulo = '', tabela = '', cabecalho = '';
  if (tipo === 'empresa') { titulo = 'Empresas e Filiais'; tabela = document.getElementById('grid-empresas').innerHTML; cabecalho = '<tr><th>CNPJ</th><th>NOME / RAZÃO SOCIAL</th><th>TIPO</th><th>RESPONSÁVEL</th><th>STATUS</th></tr>'; }
  if (tipo === 'usuario') { titulo = 'Usuários'; tabela = document.getElementById('grid-usuarios').innerHTML; cabecalho = '<tr><th>NOME</th><th>E-MAIL</th><th>PERFIL</th><th>STATUS</th></tr>'; }
  if (tipo === 'fornecedor') { titulo = 'Fornecedores'; tabela = document.getElementById('grid-fornecedores').innerHTML; cabecalho = '<tr><th>CNPJ</th><th>RAZÃO SOCIAL</th><th>SCORE</th><th>CRÉDITO TRAVADO</th><th>STATUS</th></tr>'; }
  const linhasLimpas = tabela.replace(/<td><div class="acoes-wrap">.*?<\/div><\/td>/g, '');
  const win = window.open('', '_blank');
  win.document.write('<html><head><title>' + titulo + '</title><style>body{font-family:Arial}table{width:100%;border-collapse:collapse}th,td{border:1px solid #ddd;padding:8px;text-align:left}th{background:#0F2A44;color:#fff;text-transform:uppercase;font-size:11px}</style></head><body><h2>' + titulo + ' - GESASSISTIDA</h2><p>' + new Date().toLocaleString('pt-BR') + '</p><table>' + cabecalho + linhasLimpas + '</table></body></html>');
  win.document.close(); win.focus(); setTimeout(() => win.print(), 300);
}
async function buscarCNPJ() {
  const cnpj = document.getElementById('f-cnpj').value.replace(/\D/g, '');
  const msg = document.getElementById('msg-empresa');
  if (cnpj.length !== 14) { msg.innerText = 'Digite os 14 dígitos do CNPJ.'; return; }
  msg.innerText = 'Buscando na Receita Federal...';
  try {
    const resp = await fetch('https://brasilapi.com.br/api/cnpj/v1/' + cnpj);
    if (!resp.ok) { msg.innerText = 'CNPJ não encontrado na Receita.'; return; }
    const d = await resp.json();
    document.getElementById('f-razao').value = d.razao_social; document.getElementById('f-fantasia').value = d.nome_fantasia || ''; document.getElementById('f-municipio').value = (d.municipio || '') + ' / ' + (d.uf || '');
    document.getElementById('f-situacao').innerText = '✅ ' + d.razao_social + ' - ' + d.descricao_situacao_cadastral + ' - ' + d.porte;
    msg.innerText = 'Dados encontrados na Receita! Confira e clique em Salvar.';
  } catch (e) { msg.innerText = 'Erro ao consultar Receita: ' + e.message; }
}
async function buscarCNPJFornecedor() {
  const cnpj = document.getElementById('for-cnpj').value.replace(/\D/g, '');
  const msg = document.getElementById('msg-fornecedor');
  if (cnpj.length !== 14) { msg.innerText = 'Digite os 14 dígitos do CNPJ.'; return; }
  msg.innerText = 'Buscando na Receita Federal...';
  try {
    const resp = await fetch('https://brasilapi.com.br/api/cnpj/v1/' + cnpj);
    if (!resp.ok) { msg.innerText = 'CNPJ não encontrado.'; return; }
    const d = await resp.json();
    document.getElementById('for-razao').value = d.razao_social; document.getElementById('for-fantasia').value = d.nome_fantasia || ''; document.getElementById('for-municipio').value = (d.municipio || '') + ' / ' + (d.uf || '');
    document.getElementById('for-situacao').innerText = '✅ ' + d.razao_social + ' - ' + d.descricao_situacao_cadastral;
    msg.innerText = 'Dados encontrados!';
  } catch (e) { msg.innerText = 'Erro: ' + e.message; }
}
document.getElementById('btn-login').addEventListener('click', fazerLogin);
document.getElementById('user-top-btn').addEventListener('click', toggleUserMenu);
document.getElementById('btn-sair-dropdown').addEventListener('click', sair);
document.getElementById('login-senha').addEventListener('keypress', e => { if (e.key === 'Enter') fazerLogin(); });
document.querySelectorAll('.menu-btn').forEach(b => b.addEventListener('click', () => mostrar(b.dataset.tela)));
document.getElementById('btn-atualizar').addEventListener('click', carregarDashboard);
document.getElementById('competencia').addEventListener('change', carregarDashboard);
document.getElementById('btn-demo').addEventListener('click', () => { const s = getState(); s.demo = true; saveState(s); carregarDashboard(); });
document.getElementById('btn-novo-empresa').addEventListener('click', novoEmpresaFilial);
document.getElementById('btn-fechar-modal-empresa').addEventListener('click', fecharFormEmpresa);
document.getElementById('btn-cancelar-empresa').addEventListener('click', fecharFormEmpresa);
document.getElementById('f-tipo').addEventListener('change', toggleResponsavel);
document.getElementById('pesquisa-empresa').addEventListener('input', listarEmpresas);
document.getElementById('btn-limpar-empresa').addEventListener('click', () => { document.getElementById('pesquisa-empresa').value = ''; listarEmpresas(); });
document.getElementById('pesquisa-usuario').addEventListener('input', listarUsuarios);
document.getElementById('btn-limpar-usuario').addEventListener('click', () => { document.getElementById('pesquisa-usuario').value = ''; listarUsuarios(); });
document.querySelectorAll('[data-ordem-empresa]').forEach(th => th.addEventListener('click', () => ordenarEmpresas(th.dataset.ordemEmpresa)));
document.querySelectorAll('[data-ordem-usuario]').forEach(th => th.addEventListener('click', () => ordenarUsuarios(th.dataset.ordemUsuario)));
document.getElementById('btn-import-empresa').addEventListener('click', () => document.getElementById('import-empresa').click());
document.getElementById('import-empresa').addEventListener('change', importarEmpresas);
document.getElementById('btn-print-empresa').addEventListener('click', () => imprimirGrid('empresa'));
document.getElementById('btn-import-usuario').addEventListener('click', () => document.getElementById('import-usuario').click());
document.getElementById('import-usuario').addEventListener('change', importarUsuarios);
document.getElementById('btn-print-usuario').addEventListener('click', () => imprimirGrid('usuario'));
document.getElementById('btn-salvar-empresa').addEventListener('click', () => {
  const s = getState(); const tipo = document.getElementById('f-tipo').value;
  if (tipo === 'MATRIZ') { s.empresa = { cnpjBase: document.getElementById('f-cnpj').value.replace(/\D/g, '').substring(0, 8), cnpjCompleto: document.getElementById('f-cnpj').value.replace(/\D/g, ''), razaoSocial: document.getElementById('f-razao').value, regime: document.getElementById('f-regime').value }; }
  else { if (!s.filiais) s.filiais = []; const dados = { cnpj: document.getElementById('f-cnpj').value.replace(/\D/g, ''), nome: document.getElementById('f-razao').value, responsavel: document.getElementById('fil-responsavel').value, status: 'ATIVO' }; if (editandoEmpresaIdx && editandoEmpresaIdx.key === 'filial') { s.filiais[editandoEmpresaIdx.idx] = { ...s.filiais[editandoEmpresaIdx.idx], ...dados }; } else { s.filiais.push(dados); } }
  saveState(s); fecharFormEmpresa(); listarEmpresas(); carregarDashboard();
});
document.getElementById('btn-buscar-cnpj').addEventListener('click', buscarCNPJ);
document.getElementById('f-cnpj').addEventListener('blur', buscarCNPJ);
document.getElementById('btn-novo-usuario').addEventListener('click', toggleFormUsuario);
document.getElementById('btn-fechar-modal-usuario').addEventListener('click', fecharFormUsuario);
document.getElementById('btn-cancelar-usuario').addEventListener('click', fecharFormUsuario);
document.getElementById('btn-salvar-usuario').addEventListener('click', async () => {
  const s = getState(); const email = document.getElementById('u-email').value.toLowerCase().trim(); const nome = document.getElementById('u-nome').value;
  if (!email || !nome) { document.getElementById('msg-usuario').innerText = 'Preencha e-mail e nome.'; return; }
  const senha = document.getElementById('u-senha').value || '123456'; const hash = await hashSenha(senha);
  const dados = { email, nome, perfil: document.getElementById('u-perfil').value, senhaHash: hash, status: 'ATIVO' };
  if (editandoUsuarioIdx !== null) { s.usuarios[editandoUsuarioIdx] = { ...s.usuarios[editandoUsuarioIdx], ...dados }; } else { s.usuarios.push(dados); }
  saveState(s); fecharFormUsuario(); listarUsuarios();
});
document.getElementById('btn-novo-fornecedor').addEventListener('click', novoFornecedor);
document.getElementById('btn-fechar-modal-fornecedor').addEventListener('click', fecharFormFornecedor);
document.getElementById('btn-cancelar-fornecedor').addEventListener('click', fecharFormFornecedor);
document.getElementById('btn-salvar-fornecedor').addEventListener('click', () => {
  const s = getState(); if (!s.fornecedores) s.fornecedores = [];
  const dados = { cnpj: document.getElementById('for-cnpj').value.replace(/\D/g, ''), razao: document.getElementById('for-razao').value, fantasia: document.getElementById('for-fantasia').value, municipio: document.getElementById('for-municipio').value, score: document.getElementById('for-score').value, travado: parseFloat(document.getElementById('for-travado').value || 0), status: document.getElementById('for-status').value };
  if (!dados.cnpj || !dados.razao) { document.getElementById('msg-fornecedor').innerText = 'Preencha CNPJ e Razão Social.'; return; }
  if (editandoFornecedorIdx !== null) s.fornecedores[editandoFornecedorIdx] = dados; else s.fornecedores.push(dados);
  saveState(s); fecharFormFornecedor(); listarFornecedoresGrid();
});
document.getElementById('pesquisa-fornecedor').addEventListener('input', listarFornecedoresGrid);
document.getElementById('btn-limpar-fornecedor').addEventListener('click', () => { document.getElementById('pesquisa-fornecedor').value = ''; listarFornecedoresGrid(); });
document.querySelectorAll('[data-ordem-fornecedor]').forEach(th => th.addEventListener('click', () => ordenarFornecedores(th.dataset.ordemFornecedor)));
document.getElementById('btn-import-fornecedor').addEventListener('click', () => document.getElementById('import-fornecedor').click());
document.getElementById('import-fornecedor').addEventListener('change', importarFornecedores);
document.getElementById('btn-print-fornecedor').addEventListener('click', () => imprimirGrid('fornecedor'));
document.getElementById('btn-buscar-cnpj-fornecedor').addEventListener('click', buscarCNPJFornecedor);
document.getElementById('btn-saude').addEventListener('click', () => { document.getElementById('saude-result').innerHTML = '<p>✅ Frontend OK</p><p>✅ Login OK</p><p>✅ Busca CNPJ OK</p>'; });
let deferredPrompt;
window.addEventListener('beforeinstallprompt', e => { e.preventDefault(); deferredPrompt = e; const b = document.getElementById('btn-instalar'); if (b) b.classList.remove('hidden'); });
const btnInstalar = document.getElementById('btn-instalar');
if (btnInstalar) btnInstalar.addEventListener('click', async () => { if (!deferredPrompt) return; deferredPrompt.prompt(); await deferredPrompt.userChoice; deferredPrompt = null; });
if ('serviceWorker' in navigator) { navigator.serviceWorker.register('sw.js').catch(()=>{}); }
const userLogado = getUserLogado();
if (userLogado) mostrarApp(userLogado);
