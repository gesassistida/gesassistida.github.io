// GESASSISTIDA - app.js completo
const API_URL = 'https://script.google.com/macros/s/AKfycbyQJGH5kD0Lq6e3X2yY3Z4a5b6c7d8e9f0g1h2i3j4k5l6m7n8o9p0q/exec';
let usuarioLogado = null;
let licInfo = null;
let empSel = 'TODAS';
let compSel = '12/2026';
let dadosCache = { empresas: [], fornecedores: [], notasEntrada: [], notasSaida: [], apuracao: [], dashboard: null, usuarios: [] };
let telaAtual = 'dashboard';

function fmtMoeda(v){ return Number(v||0).toLocaleString('pt-BR',{style:'currency',currency:'BRL'}); }
function fmtNum(v){ return Number(v||0).toLocaleString('pt-BR',{minimumFractionDigits:2,maximumFractionDigits:2}); }
function fmtCnpj(v){ v=String(v||'').replace(/\D/g,''); if(v.length===14) return v.replace(/(\d{2})(\d{3})(\d{3})(\d{4})(\d{2})/,'$1.$2.$3/$4-$5'); return v; }

async function chamarBackend(acao, dados){
  dados = dados || {};
  dados.acao = acao;
  if(acao!=='validarLogin' && usuarioLogado && usuarioLogado.email) dados.usuarioLogado = usuarioLogado.email;
  if(['listarEmpresas','listarFornecedores','listarNotasEntrada','listarNotasSaida','getApuracao','listarApuracoes','getDashboard'].indexOf(acao)!==-1){
    if(!dados.empresaId) dados.empresaId = empSel || 'TODAS';
    if((acao==='getApuracao'||acao==='getDashboard') && !dados.competencia) dados.competencia = compSel;
  }
  try{
    const resp = await fetch(API_URL, { method:'POST', body: JSON.stringify(dados) });
    const txt = await resp.text();
    try{ return JSON.parse(txt); }catch(e){ return {ok:false, msg:'Resposta inválida do servidor'}; }
  }catch(e){ return {ok:false, msg:'Erro de conexão: '+e.message}; }
}

function showScreen(nome){
  telaAtual = nome;
  document.querySelectorAll('.screen').forEach(function(el){ el.classList.remove('active'); });
  var el = document.getElementById('screen-'+nome);
  if(el) el.classList.add('active');
  document.querySelectorAll('.nav-item').forEach(function(n){ n.classList.toggle('active', n.dataset.screen===nome); });
  if(nome==='dashboard') carregarDashboard();
  if(nome==='apuracao') carregarApuracao();
  if(nome==='fornecedores') listarFornecedoresGrid();
  if(nome==='notasEntrada') listarNotasEntradaGrid();
  if(nome==='notasSaida') listarNotasSaidaGrid();
  if(nome==='empresas') listarEmpresasGrid();
  if(nome==='usuarios') listarUsuariosGrid();
}

async function fazerLogin(){
  var email = document.getElementById('loginEmail').value.trim();
  var senha = document.getElementById('loginSenha').value;
  if(!email || !senha){ alert('Informe e-mail e senha'); return; }
  var r = await chamarBackend('validarLogin', {email:email, senha:senha});
  if(!r || !r.ok){ alert(r && r.msg ? r.msg : 'Login falhou'); return; }
  usuarioLogado = r.usuario;
  licInfo = r.lic;
  document.getElementById('loginScreen').style.display='none';
  document.getElementById('appScreen').style.display='block';
  var nomeEl = document.getElementById('usuarioNome');
  if(nomeEl) nomeEl.textContent = usuarioLogado.nome || usuarioLogado.email;
  await carregarEmpresasSelect();
  await carregarDashboard();
}

function sair(){
  usuarioLogado = null;
  document.getElementById('appScreen').style.display='none';
  document.getElementById('loginScreen').style.display='block';
}

async function carregarEmpresasSelect(){
  var r = await chamarBackend('listarEmpresas', {});
  var lista = Array.isArray(r) ? r : (r.empresas || []);
  dadosCache.empresas = lista;
  var sel = document.getElementById('empresaSelect');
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
  var comp = document.getElementById('competenciaSelect');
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

// ============ DASHBOARD - CORRIGIDO: FORNECEDORES FILTRADOS PELA EMPRESA ============
async function carregarDashboard(){
  var r = await chamarBackend('getDashboard', {competencia:compSel, empresaId:empSel});
  if(!r || r.ok===false){ return; }
  dadosCache.dashboard = r;
  // Usa só os fornecedores que já vieram filtrados do backend pela empresa selecionada
  // Antes o front ignorava esse campo e buscava todos de novo sem filtro
  var fornFiltrados = Array.isArray(r.fornecedores) ? r.fornecedores : [];
  dadosCache.fornecedores = fornFiltrados;

  var elDeb = document.getElementById('dashDebitos');
  if(elDeb) elDeb.textContent = fmtNum(r.debitos);
  var elCre = document.getElementById('dashCreditos');
  if(elCre) elCre.textContent = fmtNum(r.creditos);
  var elTrav = document.getElementById('dashTravado');
  if(elTrav) elTrav.textContent = fmtNum(r.travado);
  var elSaldo = document.getElementById('dashSaldo');
  if(elSaldo) elSaldo.textContent = fmtNum(r.saldo);
  var elResumo = document.getElementById('dashResumo');
  if(elResumo) elResumo.textContent = 'Débitos '+fmtNum(r.debitos)+' | Créditos '+fmtNum(r.creditos)+' | Saldo '+fmtNum(r.saldo);
  var elTitulo = document.getElementById('dashResumoTitulo');
  if(elTitulo) elTitulo.textContent = 'Resumo do mês - '+compSel+' - '+empresaAtualNome();
  renderFornecedoresDashboard(fornFiltrados);
}

function renderFornecedoresDashboard(lista){
  var cont = document.getElementById('listaFornecedoresDash');
  var cont2 = document.getElementById('listaFornecedores');
  var alvo = cont || cont2;
  if(!alvo) return;
  var contagem = document.getElementById('fornecedoresCount');
  if(contagem) contagem.textContent = lista.length + ' de ' + lista.length + ' registro(s)';
  if(!lista.length){
    alvo.innerHTML = '<div style="padding:12px;color:#666;">Nenhum fornecedor para esta empresa nesta competência.</div>';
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
  var setTxt = function(id, v){ var el=document.getElementById(id); if(el) el.textContent=v; };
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
  var tbody = document.getElementById('historicoApuracao');
  if(!tbody) return;
  if(!hist || !hist.length){ tbody.innerHTML = '<tr><td colspan="6" style="text-align:center;">Nenhum registro.</td></tr>'; return; }
  tbody.innerHTML = hist.map(function(h){
    return '<tr><td>'+(h.competencia||'')+'</td><td>'+fmtNum(h.debitos)+'</td><td>'+fmtNum(h.creditos)+'</td><td>'+fmtNum(h.travado)+'</td><td>'+fmtNum(h.saldo)+'</td><td>'+(h.status||'ABERTO')+'</td></tr>';
  }).join('');
}

// ============ FORNECEDORES ============
async function listarFornecedoresGrid(){
  // CORRIGIDO: passa a empresa selecionada, antes chamava sem filtro e trazia todos
  var r = await chamarBackend('listarFornecedores', {empresaId:empSel});
  var lista = Array.isArray(r) ? r : (r.fornecedores || []);
  // Se veio do Dashboard, mantém o cache filtrado; senão atualiza com a lista filtrada
  if(telaAtual==='fornecedores') dadosCache.fornecedores = lista;
  var tbody = document.getElementById('tabelaFornecedores');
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
  var tbody = document.getElementById('tabelaEmpresas');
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
  var tbody = document.getElementById('tabelaUsuarios');
  if(!tbody) return;
  tbody.innerHTML = lista.map(function(u){
    return '<tr><td>'+(u.nome||'')+'</td><td>'+(u.email||'')+'</td><td>'+(u.perfil||'')+'</td><td>'+(u.ativo||'')+'</td></tr>';
  }).join('');
}

// ============ NOTAS ENTRADA / SAÍDA ============
async function listarNotasEntradaGrid(){
  var r = await chamarBackend('listarNotasEntrada', {empresaId:empSel});
  var lista = Array.isArray(r) ? r : [];
  dadosCache.notasEntrada = lista;
  var tbody = document.getElementById('tabelaNotasEntrada');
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
  var tbody = document.getElementById('tabelaNotasSaida');
  if(!tbody) return;
  if(!lista.length){ tbody.innerHTML = '<tr><td colspan="6" style="text-align:center;">Nenhum registro.</td></tr>'; return; }
  tbody.innerHTML = lista.map(function(n){
    return '<tr><td>'+(n.data||'')+'</td><td>'+(n.competencia||'')+'</td><td>'+(n.cliente||n.cnpjDestinatario||'')+'</td><td>'+(n.numeroNf||'')+'</td><td>'+fmtNum(n.valorTotal)+'</td><td>'+fmtNum(n.valorCbs)+'</td></tr>';
  }).join('');
}

// ============ SALVAR / EXCLUIR ============
async function salvarEmpresaForm(){
  var dados = {
    id: document.getElementById('empId') ? document.getElementById('empId').value : '',
    cnpj: document.getElementById('empCnpj') ? document.getElementById('empCnpj').value : '',
    nome: document.getElementById('empNome') ? document.getElementById('empNome').value : '',
    fantasia: document.getElementById('empFantasia') ? document.getElementById('empFantasia').value : '',
    cep: document.getElementById('empCep') ? document.getElementById('empCep').value : '',
    endereco: document.getElementById('empEndereco') ? document.getElementById('empEndereco').value : '',
    numero: document.getElementById('empNumero') ? document.getElementById('empNumero').value : '',
    municipio: document.getElementById('empMunicipio') ? document.getElementById('empMunicipio').value : '',
    uf: document.getElementById('empUf') ? document.getElementById('empUf').value : '',
    regime: document.getElementById('empRegime') ? document.getElementById('empRegime').value : 'Lucro Real',
    status: 'ATIVO'
  };
  var r = await chamarBackend('salvarEmpresa', {dados:dados});
  alert(r.msg||'Salvo');
  if(r.ok){ listarEmpresasGrid(); carregarEmpresasSelect(); }
}
async function salvarFornecedorForm(){
  var dados = {
    id: document.getElementById('fornId') ? document.getElementById('fornId').value : '',
    cnpj: document.getElementById('fornCnpj') ? document.getElementById('fornCnpj').value : '',
    razao: document.getElementById('fornRazao') ? document.getElementById('fornRazao').value : '',
    fantasia: document.getElementById('fornFantasia') ? document.getElementById('fornFantasia').value : '',
    cep: document.getElementById('fornCep') ? document.getElementById('fornCep').value : '',
    endereco: document.getElementById('fornEndereco') ? document.getElementById('fornEndereco').value : '',
    numero: document.getElementById('fornNumero') ? document.getElementById('fornNumero').value : '',
    municipio: document.getElementById('fornMunicipio') ? document.getElementById('fornMunicipio').value : '',
    uf: document.getElementById('fornUf') ? document.getElementById('fornUf').value : '',
    score: document.getElementById('fornScore') ? document.getElementById('fornScore').value : 'VERDE',
    travado: 0, status:'ATIVO'
  };
  var r = await chamarBackend('salvarFornecedor', {dados:dados});
  alert(r.msg||'Salvo');
  if(r.ok) listarFornecedoresGrid();
}

// ============ IMPORTAÇÃO XML ============
function parseXmlNota(xmlText){
  var parser = new DOMParser();
  var doc = parser.parseFromString(xmlText, 'text/xml');
  function txt(tag){
    var el = doc.getElementsByTagName(tag)[0];
    return el ? el.textContent.trim() : '';
  }
  function txtAll(tag){
    var els = doc.getElementsByTagName(tag);
    var out=[];
    for(var i=0;i<els.length;i++) out.push(els[i].textContent.trim());
    return out;
  }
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
  // Regra CBS: se não tem CBS no XML, alíquota fica 0, não volta para 1%
  if(!cbsEls.length){ vCBS = 0; aliquota = 0; baseCbs = vNF; }
  var chNFe = txt('chNFe') || '';
  var nNF = txt('nNF') || '';
  var xNomeEmit = txt('xNome') || '';
  var tipo = 'ENTRADA';
  return {
    tipo: tipo, data: dhEmi, competencia: competencia,
    fornecedorCnpj: cnpjEmit, fornecedorNome: xNomeEmit,
    cnpjEmitente: cnpjEmit, cnpjDestinatario: cnpjDest,
    chave: chNFe, numeroNf: nNF, valorTotal: vNF,
    baseCbs: baseCbs, aliquota: aliquota, valorCbs: vCBS,
    travado: 0, statusConciliacao:'PENDENTE', flagRad:'', decisaoRad:'', xmlDriveId:'', status:'ATIVO'
  };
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

// ============ BUSCA CNPJ / CEP ============
async function buscarCNPJReceita(cnpj){
  var r = await chamarBackend('buscarCNPJReceita', {cnpj:cnpj});
  return r;
}
async function buscarCEP(cep){
  var r = await chamarBackend('buscarCEP', {cep:cep});
  return r;
}

// ============ INIT ============
document.addEventListener('DOMContentLoaded', function(){
  var btnLogin = document.getElementById('btnLogin');
  if(btnLogin) btnLogin.addEventListener('click', fazerLogin);
  var btnSair = document.getElementById('btnSair');
  if(btnSair) btnSair.addEventListener('click', sair);
  document.querySelectorAll('.nav-item').forEach(function(n){
    n.addEventListener('click', function(){ showScreen(n.dataset.screen); });
  });
  var fileInput = document.getElementById('xmlInput');
  if(fileInput) fileInput.addEventListener('change', function(e){ importarXmlFiles(e.target.files); });
});
