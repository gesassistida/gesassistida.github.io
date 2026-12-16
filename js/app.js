// js/app.js - GESASSISTIDA - COMPLETO
// GitHub: POST para o doPost do Code.gs (o 302 do Apps Script preserva o corpo via user_content_key)
// Apps Script: google.script.run

// ===== CONFIG - PADRÃO ORIGINAL =====
window.GES_PWS = window.GES_PWS || {};
window.GES_PWS.APPS_SCRIPT_URL = window.GES_PWS.APPS_SCRIPT_URL || window.APPS_SCRIPT_URL || 'https://script.google.com/macros/s/SEU_ID/exec';

// ===== ESTADO =====
let usuarioLogado = null;
let licInfo = null;
let empSel = 'TODAS';
let compSel = '12/2026';
let dadosCache = { empresas: [], fornecedores: [], notasEntrada: [], notasSaida: [], apuracao: [], dashboard: null, usuarios: [] };
let telaAtual = 'dashboard';

// ===== HELPERS =====
function fmtMoeda(v){ return Number(v||0).toLocaleString('pt-BR',{style:'currency',currency:'BRL'}); }
function fmtNum(v){ return Number(v||0).toLocaleString('pt-BR',{minimumFractionDigits:2,maximumFractionDigits:2}); }
function fmtCnpj(v){ v=String(v||'').replace(/\D/g,''); if(v.length===14) return v.replace(/(\d{2})(\d{3})(\d{3})(\d{4})(\d{2})/,'$1.$2.$3/$4-$5'); return v; }
function el(id){ return document.getElementById(id); }
function loginScreenEl(){ return el('tela-login') || el('loginScreen') || el('login') || el('telaLogin'); }
function appScreenEl(){ return el('app-conteudo') || el('appScreen') || el('app') || el('appConteudo'); }
function getAppsScriptUrl(){ return (window.GES_PWS && window.GES_PWS.APPS_SCRIPT_URL) || window.APPS_SCRIPT_URL || ''; }
function estaNoAppsScript(){
  try{
    var h = window.location.hostname || '';
    if(h.indexOf('script.google')!==-1) return true;
    if(h.indexOf('googleusercontent')!==-1) return true;
  }catch(e){}
  return false;
}
async function sha256Hex(str){
  try{
    var buf = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(str));
    var arr = Array.from(new Uint8Array(buf));
    return arr.map(function(b){ return b.toString(16).padStart(2,'0'); }).join('');
  }catch(e){ return ''; }
}

// ===== BACKEND UNIVERSAL - CORRIGIDO: POST PARA TUDO NO GITHUB =====
function chamarBackend(funcao, params){
  params = params || {};
  if(usuarioLogado && usuarioLogado.email) params.usuarioLogado = usuarioLogado.email;
  if(['listarEmpresas','listarFornecedores','listarNotasEntrada','listarNotasSaida','getApuracao','listarApuracoes','getDashboard'].indexOf(funcao)!==-1){
    if(!params.empresaId) params.empresaId = empSel || 'TODAS';
    if((funcao==='getApuracao'||funcao==='getDashboard') && !params.competencia) params.competencia = compSel;
  }
  if(estaNoAppsScript() && window.google && google.script && google.script.run){
    return new Promise(function(resolve, reject){
      try{
        google.script.run.withSuccessHandler(function(r){ resolve(r); }).withFailureHandler(function(e){ reject(e); })[funcao](params);
      }catch(e){ reject(e); }
    });
  }
  var url = getAppsScriptUrl();
  var payload = Object.assign({}, params, {acao: funcao});
  // POST para o doPost. O fetch segue o 302 para o echo e devolve o JSON.
  return fetch(url, { method:'POST', headers:{'Content-Type':'text/plain;charset=utf-8'}, body: JSON.stringify(payload), redirect:'follow' })
    .then(function(resp){ return resp.text(); })
    .then(function(txt){
      try{ return JSON.parse(txt); }
      catch(e){
        // Se veio HTML em vez de JSON, é porque o doPost não entendeu - devolve erro legível
        if(txt && txt.indexOf('<html')!==-1) return {ok:false, msg:'Servidor devolveu HTML em vez de JSON. Confira o Deploy do Apps Script.'};
        return {ok:false, msg:'Resposta inválida do servidor'};
      }
    });
}

function showScreen(nome){
  telaAtual = nome;
  document.querySelectorAll('.screen').forEach(function(e){ e.classList.remove('active'); });
  var s = el('screen-'+nome);
  if(s) s.classList.add('active');
  document.querySelectorAll('.nav-item').forEach(function(n){ n.classList.toggle('active', n.dataset.screen===nome); });
  if(nome==='dashboard') carregarDashboard();
  if(nome==='apuracao') carregarApuracao();
  if(nome==='fornecedores') listarFornecedoresGrid();
  if(nome==='notasEntrada') listarNotasEntradaGrid();
  if(nome==='notasSaida') listarNotasSaidaGrid();
  if(nome==='empresas') listarEmpresasGrid();
  if(nome==='usuarios') listarUsuariosGrid();
}

function getLoginFields(){
  var tela = loginScreenEl();
  var emailEl = el('loginEmail') || el('email') || (tela ? tela.querySelector('input[type="email"]') : null) || document.querySelector('input[type="email"]');
  var senhaEl = el('loginSenha') || el('senha') || el('password') || (tela ? tela.querySelector('input[type="password"]') : null) || document.querySelector('input[type="password"]');
  var btn = el('btnLogin') || el('btn-entrar') || el('btnEntrar') || (tela ? tela.querySelector('button') : null) || document.querySelector('#tela-login button');
  return {emailEl:emailEl, senhaEl:senhaEl, btn:btn};
}

async function fazerLogin(){
  var f = getLoginFields();
  var email = f.emailEl ? f.emailEl.value.trim() : '';
  var senha = f.senhaEl ? f.senhaEl.value : '';
  if(!email || !senha){ alert('Informe e-mail e senha'); return; }
  var btn = f.btn;
  var txtAntigo = btn ? btn.textContent : '';
  if(btn){ btn.disabled = true; btn.textContent = 'Entrando...'; }
  try{
    var senhaHash = await sha256Hex(senha);
    var r = await chamarBackend('validarLogin', {email:email, senha:senha, senhaHash:senhaHash});
    if(!r || !r.ok){ alert((r && r.msg) ? r.msg : 'Login falhou'); return; }
    usuarioLogado = r.usuario || {email:email, nome:email};
    licInfo = r.lic;
    var ls = loginScreenEl();
    var ap = appScreenEl();
    if(ls){ ls.classList.add('hidden'); ls.style.display='none'; }
    if(ap){ ap.classList.remove('hidden'); ap.style.display='block'; }
    var nomeEl = el('usuarioNome');
    if(nomeEl) nomeEl.textContent = usuarioLogado.nome || usuarioLogado.email;
    await carregarEmpresasSelect();
    await carregarDashboard();
  }catch(e){
    alert('Erro de conexão: '+(e && e.message ? e.message : e));
  }finally{
    if(btn){ btn.disabled = false; btn.textContent = txtAntigo || 'Entrar'; }
  }
}
window.fazerLogin = fazerLogin;
window.login = fazerLogin;
window.chamarBackend = chamarBackend;

function sair(){
  usuarioLogado = null;
  var ls = loginScreenEl();
  var ap = appScreenEl();
  if(ap){ ap.classList.add('hidden'); ap.style.display='none'; }
  if(ls){ ls.classList.remove('hidden'); ls.style.display='block'; }
}
window.sair = sair;
window.logout = sair;

async function carregarEmpresasSelect(){
  var r = await chamarBackend('listarEmpresas', {});
  var lista = Array.isArray(r) ? r : (r.empresas || []);
  dadosCache.empresas = lista;
  var sel = el('empresaSelect');
  if(!sel) return;
  sel.innerHTML = '<option value="TODAS">Todas as Empresas</option>';
  lista.forEach(function(e){
    var opt = document.createElement('option');
    opt.value = e.id;
    opt.textContent = (e.nome || e.razao || '') + ' - ' + fmtCnpj(e.cnpj);
    sel.appendChild(opt);
  });
  sel.value = empSel;
  sel.onchange = function(){
    empSel = sel.value;
    if(telaAtual==='dashboard') carregarDashboard();
    if(telaAtual==='apuracao') carregarApuracao();
    if(telaAtual==='fornecedores') listarFornecedoresGrid();
    if(telaAtual==='notasEntrada') listarNotasEntradaGrid();
    if(telaAtual==='notasSaida') listarNotasSaidaGrid();
  };
  var comp = el('competenciaSelect');
  if(comp){
    comp.onchange = function(){
      compSel = comp.value;
      if(telaAtual==='dashboard') carregarDashboard();
      if(telaAtual==='apuracao') carregarApuracao();
    };
  }
}

function empresaAtualNome(){
  if(empSel==='TODAS') return 'Todas as Empresas';
  var e = dadosCache.empresas.find(function(x){ return String(x.id)===String(empSel); });
  return e ? ((e.nome||e.razao||'') + ' - ' + fmtCnpj(e.cnpj)) : '';
}

// ============ DASHBOARD - FORNECEDORES FILTRADOS PELA EMPRESA ============
async function carregarDashboard(){
  var r = await chamarBackend('getDashboard', {competencia:compSel, empresaId:empSel});
  if(!r || r.ok===false) return;
  dadosCache.dashboard = r;
  var fornFiltrados = Array.isArray(r.fornecedores) ? r.fornecedores : [];
  dadosCache.fornecedores = fornFiltrados;
  var setTxt = function(id, v){ var e=el(id); if(e) e.textContent=v; };
  setTxt('dashDebitos', fmtNum(r.debitos));
  setTxt('dashCreditos', fmtNum(r.creditos));
  setTxt('dashTravado', fmtNum(r.travado));
  setTxt('dashSaldo', fmtNum(r.saldo));
  setTxt('dashResumo', 'Débitos '+fmtNum(r.debitos)+' | Créditos '+fmtNum(r.creditos)+' | Saldo '+fmtNum(r.saldo));
  setTxt('dashResumoTitulo', 'Resumo do mês - '+compSel+' - '+empresaAtualNome());
  renderFornecedoresDashboard(fornFiltrados);
}

function renderFornecedoresDashboard(lista){
  var alvo = el('listaFornecedoresDash') || el('listaFornecedores');
  if(!alvo) return;
  var contagem = el('fornecedoresCount');
  if(contagem) contagem.textContent = lista.length + ' de ' + lista.length + ' registro(s)';
  if(!lista.length){
    alvo.innerHTML = '<div style="padding:12px;color:#666;">Nenhum fornecedor para esta empresa.</div>';
    return;
  }
  alvo.innerHTML = lista.map(function(f){
    var score = String(f.score||'VERDE').toUpperCase();
    var cor = score==='VERDE' ? '#22c55e' : (score==='AMARELO' ? '#eab308' : '#ef4444');
    return '<div style="display:flex;align-items:center;gap:8px;padding:6px 0;"><span style="width:10px;height:10px;border-radius:50%;background:'+cor+';display:inline-block;"></span><span>'+(f.razao||f.fantasia||'')+' - '+fmtCnpj(f.cnpj)+'</span></div>';
  }).join('');
}

// ============ APURAÇÃO ============
async function carregarApuracao(){
  var r = await chamarBackend('getApuracao', {competencia:compSel, empresaId:empSel});
  if(!r || r.ok===false) return;
  dadosCache.apuracao = r.historico || [];
  var setTxt = function(id, v){ var e=el(id); if(e) e.textContent=v; };
  setTxt('apDebitos', fmtNum(r.debitos));
  setTxt('apCreditos', fmtNum(r.creditos));
  setTxt('apTravado', fmtNum(r.travado));
  setTxt('apSaldo', fmtNum(r.saldo));
  setTxt('apVencimento', r.vencimento||'');
  setTxt('apQtdE', r.qtdEntradas!=null?r.qtdEntradas:(r.qtdE||0));
  setTxt('apQtdS', r.qtdSaidas!=null?r.qtdSaidas:(r.qtdS||0));
  setTxt('apResumo', 'Débitos '+fmtNum(r.debitos)+' | Créditos '+fmtNum(r.creditos)+' | Saldo '+fmtNum(r.saldo));
  renderHistoricoApuracao(dadosCache.apuracao);
}
function renderHistoricoApuracao(hist){
  var tbody = el('historicoApuracao');
  if(!tbody) return;
  if(!hist || !hist.length){ tbody.innerHTML = '<tr><td colspan="6" style="text-align:center;">Nenhum registro.</td></tr>'; return; }
  tbody.innerHTML = hist.map(function(h){
    return '<tr><td>'+(h.competencia||'')+'</td><td>'+fmtNum(h.debitos)+'</td><td>'+fmtNum(h.creditos)+'</td><td>'+fmtNum(h.travado)+'</td><td>'+fmtNum(h.saldo)+'</td><td>'+(h.status||'ABERTO')+'</td></tr>';
  }).join('');
}

// ============ FORNECEDORES ============
async function listarFornecedoresGrid(){
  var r = await chamarBackend('listarFornecedores', {empresaId:empSel});
  var lista = Array.isArray(r) ? r : (r.fornecedores || []);
  if(telaAtual==='fornecedores') dadosCache.fornecedores = lista;
  var tbody = el('tabelaFornecedores');
  if(!tbody) return;
  if(!lista.length){ tbody.innerHTML = '<tr><td colspan="5" style="text-align:center;">Nenhum fornecedor para esta empresa.</td></tr>'; return; }
  tbody.innerHTML = lista.map(function(f){
    return '<tr><td>'+(f.razao||'')+'</td><td>'+fmtCnpj(f.cnpj)+'</td><td>'+(f.municipio||'')+'/'+(f.uf||'')+'</td><td>'+(f.score||'VERDE')+'</td><td>'+fmtNum(f.travado)+'</td></tr>';
  }).join('');
}

// ============ EMPRESAS ============
async function listarEmpresasGrid(){
  var r = await chamarBackend('listarEmpresas', {});
  var lista = Array.isArray(r) ? r : (r.empresas || []);
  dadosCache.empresas = lista;
  var tbody = el('tabelaEmpresas');
  if(!tbody) return;
  tbody.innerHTML = lista.map(function(e){
    return '<tr><td>'+(e.nome||e.razao||'')+'</td><td>'+fmtCnpj(e.cnpj)+'</td><td>'+(e.municipio||'')+'/'+(e.uf||'')+'</td><td>'+(e.regime||'')+'</td><td>'+(e.status||'')+'</td></tr>';
  }).join('');
}

// ============ USUÁRIOS ============
async function listarUsuariosGrid(){
  var r = await chamarBackend('listarUsuarios', {});
  var lista = Array.isArray(r) ? r : (r.usuarios || []);
  dadosCache.usuarios = lista;
  var tbody = el('tabelaUsuarios');
  if(!tbody) return;
  tbody.innerHTML = lista.map(function(u){
    return '<tr><td>'+(u.nome||'')+'</td><td>'+(u.email||'')+'</td><td>'+(u.perfil||'')+'</td><td>'+(u.ativo||'')+'</td></tr>';
  }).join('');
}

// ============ NOTAS ============
async function listarNotasEntradaGrid(){
  var r = await chamarBackend('listarNotasEntrada', {empresaId:empSel});
  var lista = Array.isArray(r) ? r : [];
  dadosCache.notasEntrada = lista;
  var tbody = el('tabelaNotasEntrada');
  if(!tbody) return;
  if(!lista.length){ tbody.innerHTML = '<tr><td colspan="6" style="text-align:center;">Nenhum registro.</td></tr>'; return; }
  tbody.innerHTML = lista.map(function(n){
    return '<tr><td>'+(n.data||'')+'</td><td>'+(n.competencia||'')+'</td><td>'+(n.fornecedorNome||n.fornecedorCnpj||'')+'</td><td>'+(n.numeroNf||'')+'</td><td>'+fmtNum(n.valorTotal)+'</td><td>'+fmtNum(n.valorCbs)+'</td></tr>';
  }).join('');
}
async function listarNotasSaidaGrid(){
  var r = await chamarBackend('listarNotasSaida', {empresaId:empSel});
  var lista = Array.isArray(r) ? r : [];
  dadosCache.notasSaida = lista;
  var tbody = el('tabelaNotasSaida');
  if(!tbody) return;
  if(!lista.length){ tbody.innerHTML = '<tr><td colspan="6" style="text-align:center;">Nenhum registro.</td></tr>'; return; }
  tbody.innerHTML = lista.map(function(n){
    return '<tr><td>'+(n.data||'')+'</td><td>'+(n.competencia||'')+'</td><td>'+(n.cliente||n.cnpjDestinatario||'')+'</td><td>'+(n.numeroNf||'')+'</td><td>'+fmtNum(n.valorTotal)+'</td><td>'+fmtNum(n.valorCbs)+'</td></tr>';
  }).join('');
}

// ============ SALVAR ============
async function salvarEmpresaForm(){
  var dados = {
    id: el('empId') ? el('empId').value : '',
    cnpj: el('empCnpj') ? el('empCnpj').value : '',
    nome: el('empNome') ? el('empNome').value : '',
    fantasia: el('empFantasia') ? el('empFantasia').value : '',
    cep: el('empCep') ? el('empCep').value : '',
    endereco: el('empEndereco') ? el('empEndereco').value : '',
    numero: el('empNumero') ? el('empNumero').value : '',
    municipio: el('empMunicipio') ? el('empMunicipio').value : '',
    uf: el('empUf') ? el('empUf').value : '',
    regime: el('empRegime') ? el('empRegime').value : 'Lucro Real',
    status: 'ATIVO'
  };
  var r = await chamarBackend('salvarEmpresa', {dados:dados});
  alert(r.msg||'Salvo');
  if(r.ok){ listarEmpresasGrid(); carregarEmpresasSelect(); }
}
async function salvarFornecedorForm(){
  var dados = {
    id: el('fornId') ? el('fornId').value : '',
    cnpj: el('fornCnpj') ? el('fornCnpj').value : '',
    razao: el('fornRazao') ? el('fornRazao').value : '',
    fantasia: el('fornFantasia') ? el('fornFantasia').value : '',
    cep: el('fornCep') ? el('fornCep').value : '',
    endereco: el('fornEndereco') ? el('fornEndereco').value : '',
    numero: el('fornNumero') ? el('fornNumero').value : '',
    municipio: el('fornMunicipio') ? el('fornMunicipio').value : '',
    uf: el('fornUf') ? el('fornUf').value : '',
    score: el('fornScore') ? el('fornScore').value : 'VERDE',
    travado: 0, status:'ATIVO'
  };
  var r = await chamarBackend('salvarFornecedor', {dados:dados});
  alert(r.msg||'Salvo');
  if(r.ok) listarFornecedoresGrid();
}

// ============ XML - CBS REAL ============
function parseXmlNota(xmlText){
  var parser = new DOMParser();
  var doc = parser.parseFromString(xmlText, 'text/xml');
  function txt(tag){ var e = doc.getElementsByTagName(tag)[0]; return e ? e.textContent.trim() : ''; }
  function txtAll(tag){ var els = doc.getElementsByTagName(tag); var out=[]; for(var i=0;i<els.length;i++) out.push(els[i].textContent.trim()); return out; }
  var cnpjEmit = txt('CNPJ') || '';
  var cnpjs = txtAll('CNPJ');
  var cnpjDest = cnpjs.length>1 ? cnpjs[1] : '';
  var dhEmi = txt('dhEmi') || txt('dEmi') || '';
  var competencia = '';
  if(dhEmi.length>=7) competencia = dhEmi.substring(5,7)+'/'+dhEmi.substring(0,4);
  var vNF = parseFloat(txt('vNF')||'0')||0;
  var vCBS = 0, baseCbs = vNF, aliquota = 0;
  var cbsEls = doc.getElementsByTagName('CBS');
  if(cbsEls.length){
    var v = cbsEls[0].getElementsByTagName('vCBS')[0];
    if(v) vCBS = parseFloat(v.textContent)||0;
    var b = cbsEls[0].getElementsByTagName('vBC')[0];
    if(b) baseCbs = parseFloat(b.textContent)||vNF;
    var a = cbsEls[0].getElementsByTagName('pCBS')[0];
    if(a) aliquota = parseFloat(a.textContent)||0;
  }
  if(!cbsEls.length){ vCBS = 0; aliquota = 0; baseCbs = vNF; }
  return { tipo:'ENTRADA', data:dhEmi, competencia:competencia, fornecedorCnpj:cnpjEmit, fornecedorNome:txt('xNome'), cnpjEmitente:cnpjEmit, cnpjDestinatario:cnpjDest, chave:txt('chNFe'), numeroNf:txt('nNF'), valorTotal:vNF, baseCbs:baseCbs, aliquota:aliquota, valorCbs:vCBS, travado:0, statusConciliacao:'PENDENTE', flagRad:'', decisaoRad:'', xmlDriveId:'', status:'ATIVO' };
}
async function importarXmlFiles(files){
  var notas = [];
  for(var i=0;i<files.length;i++){
    var text = await files[i].text();
    try{ notas.push(parseXmlNota(text)); }catch(e){}
  }
  if(!notas.length){ alert('Nenhuma nota válida'); return; }
  var r = await chamarBackend('importarNotasXml', {notas:notas, empresaId:empSel});
  alert('Importadas: '+(r.importadas||0)+' | Duplicadas: '+(r.duplicadas||0)+' | Erros: '+(r.erros||0));
  if(telaAtual==='dashboard') carregarDashboard();
  if(telaAtual==='apuracao') carregarApuracao();
  if(telaAtual==='notasEntrada') listarNotasEntradaGrid();
  if(telaAtual==='notasSaida') listarNotasSaidaGrid();
}
async function buscarCNPJReceita(cnpj){ return await chamarBackend('buscarCNPJReceita', {cnpj:cnpj}); }
async function buscarCEP(cep){ return await chamarBackend('buscarCEP', {cep:cep}); }

document.addEventListener('DOMContentLoaded', function(){
  var f = getLoginFields();
  if(f.btn) f.btn.addEventListener('click', fazerLogin);
  var btnSair = el('btnSair');
  if(btnSair) btnSair.addEventListener('click', sair);
  document.querySelectorAll('.nav-item').forEach(function(n){
    n.addEventListener('click', function(){ showScreen(n.dataset.screen); });
  });
  var fileInput = el('xmlInput');
  if(fileInput) fileInput.addEventListener('change', function(e){ importarXmlFiles(e.target.files); });
  if(f.senhaEl) f.senhaEl.addEventListener('keydown', function(e){ if(e.key==='Enter') fazerLogin(); });
});
