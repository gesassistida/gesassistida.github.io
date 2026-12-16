// js/app.js - GESASSISTIDA - COMPLETO - COM MENU + RENDER
window.GES_PWS = window.GES_PWS || {};
window.GES_PWS.APPS_SCRIPT_URL = window.GES_PWS.APPS_SCRIPT_URL || window.APPS_SCRIPT_URL || 'https://script.google.com/macros/s/SEU_ID/exec';
function chamarBackend(funcao, params){
  if(window.google && google.script && google.script.run){
    return new Promise(function(resolve, reject){
      var run = google.script.run.withSuccessHandler(function(r){ resolve(r); }).withFailureHandler(function(e){ reject(e); });
      run[funcao](params);
    });
  }
  var url = window.GES_PWS.APPS_SCRIPT_URL; var acao = funcao;
  if(funcao === 'fazerLogin') acao = 'validarLogin';
  if(funcao === 'carregarDashboard') acao = 'getDashboard';
  if(funcao === 'carregarApuracao') acao = 'getApuracao';
  if(funcao === 'listarCompetencias') acao = 'listarApuracoes';
  var p = params;
  if(typeof params === 'string'){
    if(funcao === 'buscarCNPJReceita') p = { cnpj: params };
    else if(funcao === 'buscarCEP') p = { cep: params };
    else p = { valor: params };
  }
  var body = Object.assign({}, p || {}, { acao: acao, dados: p || {} });
  if(acao === 'validarLogin'){ body.email = p.email; body.senha = p.senha || ''; body.senhaHash = p.senhaHash || ''; }
  if(acao === 'buscarCNPJReceita') body.cnpj = p.cnpj;
  if(acao === 'buscarCEP') body.cep = p.cep;
  if(acao === 'getApuracao' || acao === 'getDashboard'){ body.competencia = p.competencia; body.empresaId = p.empresaId || 'TODAS'; }
  if(acao === 'importarNotasXml'){ body.notas = p.notas; body.usuarioLogado = p.usuarioLogado; body.empresaId = p.empresaId; }
  return fetch(url, { method: 'POST', body: JSON.stringify(body) }).then(function(r){ return r.json(); });
}
function getVal(id){ var el = document.getElementById(id); return el ? el.value : ''; }
function setVal(id, v){ var el = document.getElementById(id); if(el) el.value = v || ''; }
function setText(id, v){ var el = document.getElementById(id); if(el) el.textContent = v; }
function num(v){ var n = Number(String(v || '').replace(',', '.')); return isNaN(n) ? 0 : n; }
function fmtBRL(v){ return 'R$ ' + Number(v||0).toLocaleString('pt-BR',{minimumFractionDigits:2, maximumFractionDigits:2}); }
// ===== MENU - CORRIGIDO =====
function mostrarTela(nome){
  var telas = document.querySelectorAll('.tela');
  for(var i=0;i<telas.length;i++){ telas[i].classList.add('hidden'); }
  var alvo = document.getElementById('tela-' + nome);
  if(alvo) alvo.classList.remove('hidden');
  var btns = document.querySelectorAll('.menu-btn');
  for(var j=0;j<btns.length;j++){
    if(btns[j].getAttribute('data-tela') === nome) btns[j].classList.add('active');
    else btns[j].classList.remove('active');
  }
  if(nome === 'dashboard' && window.carregarDashboard) window.carregarDashboard();
  if(nome === 'apuracao' && window.carregarApuracao) window.carregarApuracao();
  if(nome === 'notas-entrada' && window.listarNotasEntrada) window.listarNotasEntrada();
  if(nome === 'notas-saida' && window.listarNotasSaida) window.listarNotasSaida();
  if(nome === 'empresa' && window.listarEmpresas) window.listarEmpresas();
  if(nome === 'usuarios' && window.listarUsuarios) window.listarUsuarios();
  if(nome === 'fornecedores' && window.listarFornecedoresGrid) window.listarFornecedoresGrid();
  if(nome === 'saude' && window.verificarSaude) window.verificarSaude();
}
function toggleGrupoMenu(grupo, btn){
  var el = document.getElementById('submenu-' + grupo);
  if(!el) return;
  var estavaAberto = el.classList.contains('aberto');
  var todos = document.querySelectorAll('.submenu-novo');
  for(var i=0;i<todos.length;i++){ todos[i].classList.remove('aberto'); }
  var setas = document.querySelectorAll('.grupo-seta');
  for(var j=0;j<setas.length;j++){ setas[j].textContent = '▸'; }
  if(!estavaAberto){
    el.classList.add('aberto');
    if(btn){ var seta = btn.querySelector('.grupo-seta'); if(seta) seta.textContent = '▾'; }
  }
}
function initMenu(){
  var btns = document.querySelectorAll('.menu-btn');
  for(var i=0;i<btns.length;i++){
    (function(b){
      b.addEventListener('click', function(){
        var tela = b.getAttribute('data-tela');
        if(tela) mostrarTela(tela);
      });
    })(btns[i]);
  }
  var userBtn = document.getElementById('user-top-btn');
  var drop = document.getElementById('user-dropdown');
  if(userBtn && drop){
    userBtn.addEventListener('click', function(){ drop.classList.toggle('hidden'); });
  }
  document.addEventListener('click', function(e){
    if(drop && !drop.classList.contains('hidden')){
      var wrap = document.querySelector('.user-menu-wrap');
      if(wrap && !wrap.contains(e.target)) drop.classList.add('hidden');
    }
  });
}
document.addEventListener('DOMContentLoaded', initMenu);
function buscarCNPJ(){
  var cnpj = getVal('f-cnpj'); if(!cnpj){ alert('Informe o CNPJ'); return; }
  chamarBackend('buscarCNPJReceita', cnpj).then(function(res){
    if(!res || !res.ok){ alert(res && res.msg ? res.msg : 'CNPJ não encontrado'); return; }
    setVal('f-razao', res.razao); setVal('f-fantasia', res.fantasia); setVal('f-cep', res.cep);
    setVal('f-endereco', res.endereco); setVal('f-numero', res.numero);
    setVal('f-municipio', res.municipio); setVal('f-uf', res.uf);
  }).catch(function(e){ alert('Erro ao buscar CNPJ: ' + e.message); });
}
function buscarCEP(){
  var cep = getVal('f-cep'); if(!cep) return;
  chamarBackend('buscarCEP', cep).then(function(res){
    if(!res || !res.ok) return;
    setVal('f-endereco', res.endereco); setVal('f-municipio', res.municipio); setVal('f-uf', res.uf);
  });
}
function getTexto(parent, tag){ if(!parent) return ''; var els = parent.getElementsByTagName(tag); if(!els || els.length === 0) return ''; return (els[0].textContent || '').trim(); }
function getTextoEmBloco(bloco, tag){ if(!bloco) return ''; var els = bloco.getElementsByTagName(tag); if(!els || els.length === 0) return ''; return (els[0].textContent || '').trim(); }
function extrairCBS(detNode){
  var imposto = detNode.getElementsByTagName('imposto')[0] || detNode;
  var cbsNode = null; var list = imposto.getElementsByTagName('CBS');
  if(list && list.length > 0) cbsNode = list[0];
  var vCBS = '', vBC = '', pCBS = '';
  if(cbsNode){ vCBS = getTextoEmBloco(cbsNode, 'vCBS'); vBC = getTextoEmBloco(cbsNode, 'vBC'); pCBS = getTextoEmBloco(cbsNode, 'pCBS'); }
  else { vCBS = getTexto(imposto, 'vCBS'); vBC = getTexto(imposto, 'vBC'); pCBS = getTexto(imposto, 'pCBS'); }
  var valorCbs = vCBS ? num(vCBS) : 0; var baseCbs = vBC ? num(vBC) : 0; var aliquota = pCBS ? num(pCBS) : 0;
  if(valorCbs > 0 && aliquota === 0 && baseCbs > 0) aliquota = (valorCbs / baseCbs) * 100;
  var semCBS = (valorCbs === 0);
  return { valorCbs: Math.round(valorCbs * 100) / 100, baseCbs: Math.round(baseCbs * 100) / 100, aliquota: Math.round(aliquota * 10000) / 10000, semCBS: semCBS, flagRad: semCBS ? 'SEM_CBS' : '', statusConciliacao: semCBS ? 'PENDENTE_CBS' : 'PENDENTE' };
}
function extrairEmitente(infNFe){
  var emit = infNFe.getElementsByTagName('emit')[0]; if(!emit) return {};
  var ender = emit.getElementsByTagName('enderEmit')[0];
  return { cnpj: getTexto(emit, 'CNPJ'), razao: getTexto(emit, 'xNome'), fantasia: getTexto(emit, 'xFant'), cep: ender ? getTexto(ender, 'CEP') : '', endereco: ender ? getTexto(ender, 'xLgr') : '', numero: ender ? getTexto(ender, 'nro') : '', municipio: ender ? getTexto(ender, 'xMun') : '', uf: ender ? getTexto(ender, 'UF') : '' };
}
function extrairDestinatario(infNFe){
  var dest = infNFe.getElementsByTagName('dest')[0]; if(!dest) return {};
  var ender = dest.getElementsByTagName('enderDest')[0];
  return { cnpj: getTexto(dest, 'CNPJ') || getTexto(dest, 'CPF'), razao: getTexto(dest, 'xNome'), cep: ender ? getTexto(ender, 'CEP') : '', endereco: ender ? getTexto(ender, 'xLgr') : '', numero: ender ? getTexto(ender, 'nro') : '', municipio: ender ? getTexto(ender, 'xMun') : '', uf: ender ? getTexto(ender, 'UF') : '' };
}
function parseNFeXML(textoXML){
  var parser = new DOMParser(); var doc = parser.parseFromString(textoXML, 'text/xml');
  if(doc.getElementsByTagName('parsererror').length > 0) throw new Error('XML inválido');
  var infNFe = doc.getElementsByTagName('infNFe')[0]; if(!infNFe) throw new Error('Não é NFe');
  var ide = infNFe.getElementsByTagName('ide')[0]; var total = infNFe.getElementsByTagName('total')[0];
  var icmsTot = total ? total.getElementsByTagName('ICMSTot')[0] : null;
  var chave = ''; var prot = doc.getElementsByTagName('chNFe')[0];
  if(prot) chave = prot.textContent.trim();
  if(!chave && infNFe.getAttribute('Id')) chave = infNFe.getAttribute('Id').replace('NFe', '');
  var emit = extrairEmitente(infNFe); var dest = extrairDestinatario(infNFe);
  var dataEmissao = getTexto(ide, 'dhEmi') || getTexto(ide, 'dEmi'); var dataFmt = '';
  if(dataEmissao){
    if(dataEmissao.indexOf('T') !== -1){ var d = new Date(dataEmissao); dataFmt = String(d.getDate()).padStart(2,'0') + '/' + String(d.getMonth()+1).padStart(2,'0') + '/' + d.getFullYear(); }
    else if(/^\d{4}-\d{2}-\d{2}$/.test(dataEmissao)){ var p = dataEmissao.split('-'); dataFmt = p[2] + '/' + p[1] + '/' + p[0]; }
    else dataFmt = dataEmissao;
  }
  var competencia = ''; if(dataFmt && dataFmt.indexOf('/') !== -1){ var pp = dataFmt.split('/'); competencia = pp[1] + '/' + pp[2]; }
  var numeroNf = getTexto(ide, 'nNF'); var valorTotal = icmsTot ? num(getTexto(icmsTot, 'vNF')) : 0;
  var dets = infNFe.getElementsByTagName('det'); var somaCBS = 0, somaBase = 0, qtdSem = 0;
  for(var i=0;i<dets.length;i++){ var c = extrairCBS(dets[i]); somaCBS += c.valorCbs; somaBase += c.baseCbs; if(c.semCBS) qtdSem++; }
  somaCBS = Math.round(somaCBS*100)/100; somaBase = Math.round(somaBase*100)/100;
  var aliquotaMedia = 0; if(somaBase > 0 && somaCBS > 0) aliquotaMedia = (somaCBS / somaBase) * 100;
  aliquotaMedia = Math.round(aliquotaMedia*10000)/10000;
  var semCBSGeral = (somaCBS === 0); var flagRad = '';
  if(semCBSGeral) flagRad = 'SEM_CBS'; else if(qtdSem > 0) flagRad = 'CBS_PARCIAL';
  return { chave: chave, numeroNf: numeroNf, data: dataFmt, competencia: competencia, valorTotal: valorTotal, baseCbs: somaBase, aliquota: aliquotaMedia, valorCbs: somaCBS, travado: 0, flagRad: flagRad, statusConciliacao: semCBSGeral ? 'PENDENTE_CBS' : 'PENDENTE', semCBS: semCBSGeral, qtdItens: dets.length, qtdItensSemCBS: qtdSem, cnpjEmitente: emit.cnpj, cnpjDestinatario: dest.cnpj, emitente: emit, destinatario: dest, empresa: emit, fornecedor: emit, fornecedorCnpj: emit.cnpj, fornecedorNome: emit.razao, cliente: dest.razao, xmlDriveId: '' };
}
function notasDeXMLs(textos, empresaIdLogada, empresasCadastradas){
  var notas = [], fornecedores = [], empresasNovas = [], erros = [];
  for(var i=0;i<textos.length;i++){
    try{
      var n = parseNFeXML(textos[i]); var cnpjDest = String(n.cnpjDestinatario || '').replace(/\D/g,''); var ehSaida = false;
      if(empresasCadastradas){ for(var e=0;e<empresasCadastradas.length;e++){ var cEmp = String(empresasCadastradas[e].cnpj || '').replace(/\D/g,''); if(cEmp && cEmp === cnpjDest) { ehSaida = true; break; } if(cEmp && cnpjDest && cEmp.substring(0,8) === cnpjDest.substring(0,8)) { ehSaida = true; break; } } }
      n.tipo = ehSaida ? 'SAIDA' : 'ENTRADA'; n.empresaId = empresaIdLogada || 'TODAS'; notas.push(n);
      if(n.tipo === 'ENTRADA' && n.fornecedor && n.fornecedor.cnpj) fornecedores.push(n.fornecedor);
      if(n.tipo === 'SAIDA' && n.empresa && n.empresa.cnpj) empresasNovas.push(n.empresa);
    }catch(err){ erros.push({ indice: i, erro: err.message }); }
  }
  return { notas: notas, fornecedores: fornecedores, empresas: empresasNovas, erros: erros };
}
async function importarXMLs(files){
  var empresaId = window.empresaSelecionada || 'TODAS'; var empresas = window.empresasCache || [];
  var usuario = (window.usuarioLogado && window.usuarioLogado.email) || ''; var textos = [];
  for(var i=0;i<files.length;i++){ textos.push(await files[i].text()); }
  var parsed = notasDeXMLs(textos, empresaId, empresas);
  if(parsed.erros.length) alert('Erros em ' + parsed.erros.length + ' XML(s): ' + parsed.erros.map(function(e){ return e.erro; }).join(' | '));
  if(!parsed.notas.length){ alert('Nenhuma nota válida'); return; }
  var res = await chamarBackend('importarNotasXml', { notas: parsed.notas, usuarioLogado: usuario, empresaId: empresaId });
  alert('Importadas: ' + (res.importadas || 0) + ' | Duplicadas: ' + (res.duplicadas || 0) + ' | Erros: ' + (res.erros || 0));
  if(window.carregarDashboard) window.carregarDashboard(); return res;
}
function salvarEmpresa(){
  var dados = { id: getVal('f-id'), cnpj: getVal('f-cnpj'), nome: getVal('f-razao'), fantasia: getVal('f-fantasia'), tipo: getVal('f-tipo'), responsavel: getVal('f-responsavel'), cep: getVal('f-cep'), endereco: getVal('f-endereco'), numero: getVal('f-numero'), municipio: getVal('f-municipio'), uf: getVal('f-uf'), regime: getVal('f-regime'), status: getVal('f-status'), logo: getVal('f-logo') };
  return chamarBackend('salvarEmpresa', dados).then(function(r){ alert(r.msg || 'Salvo'); return r; });
}
function salvarFornecedor(){
  var dados = { id: getVal('f-id'), cnpj: getVal('f-cnpj'), razao: getVal('f-razao'), fantasia: getVal('f-fantasia'), cep: getVal('f-cep'), endereco: getVal('f-endereco'), numero: getVal('f-numero'), municipio: getVal('f-municipio'), uf: getVal('f-uf'), score: getVal('f-score'), travado: getVal('f-travado'), status: getVal('f-status') };
  return chamarBackend('salvarFornecedor', dados).then(function(r){ alert(r.msg || 'Salvo'); return r; });
}
async function carregarDashboard(){
  var comp = getVal('competencia') || getVal('f-competencia') || '12/2026';
  var emp = window.empresaSelecionada || getVal('filtro-empresa') || 'TODAS';
  try{
    var res = await chamarBackend('getDashboard', { competencia: comp, empresaId: emp });
    window.dashboardCache = res;
    setText('c-debitos', fmtBRL(res.debitos)); setText('c-creditos', fmtBRL(res.creditos));
    setText('c-travado', fmtBRL(res.travado)); setText('c-saldo', fmtBRL(res.saldo));
    setText('resumo-comp', comp); setText('resumo-empresa', emp === 'TODAS' ? 'Todas as Empresas' : emp);
    setText('resumo', 'Débitos ' + fmtBRL(res.debitos) + ' | Créditos ' + fmtBRL(res.creditos) + ' | Saldo ' + fmtBRL(res.saldo));
    if(res.fornecedores){
      window.fornecedoresCache = res.fornecedores;
      setText('total-dashboard-fornecedores', res.fornecedores.length + ' de ' + res.fornecedores.length + ' registro(s)');
      var el = document.getElementById('lista-fornecedores');
      if(el) el.innerHTML = res.fornecedores.map(function(f){ return '<div>' + (f.razao||f.nome||f.cnpj) + ' - ' + (f.score||'') + '</div>'; }).join('');
    }
    return res;
  }catch(e){ setText('resumo', 'Erro ao carregar: ' + e.message); return {ok:false}; }
}
async function carregarApuracao(){
  var comp = getVal('competencia') || getVal('f-competencia') || '12/2026';
  var emp = window.empresaSelecionada || getVal('filtro-empresa') || 'TODAS';
  var res = await chamarBackend('getApuracao', { competencia: comp, empresaId: emp });
  setText('apuracao-comp', comp); setText('apuracao-empresa', emp);
  setText('ap-debitos', fmtBRL(res.debitos)); setText('ap-creditos', fmtBRL(res.creditos));
  setText('ap-travado', fmtBRL(res.travado)); setText('ap-saldo', fmtBRL(res.saldo));
  setText('ap-vencimento', res.vencimento || '-'); setText('ap-qtd-e', res.qtdEntradas || res.qtdE || 0); setText('ap-qtd-s', res.qtdSaidas || res.qtdS || 0);
  return res;
}
async function listarEmpresas(){
  var res = await chamarBackend('listarEmpresas', {});
  var lista = Array.isArray(res) ? res : (res.empresas || []);
  window.empresasCache = lista;
  var sel = document.getElementById('filtro-empresa');
  if(sel){ var atual = sel.value || 'TODAS'; sel.innerHTML = '<option value="TODAS">Todas as Empresas</option>' + lista.map(function(e){ return '<option value="'+e.id+'">'+(e.nome||e.razao||e.cnpj)+'</option>'; }).join(''); sel.value = atual; }
  var grid = document.getElementById('grid-empresas');
  if(grid) grid.innerHTML = lista.length ? lista.map(function(e){ return '<tr><td>'+e.cnpj+'</td><td>'+(e.nome||'')+'</td><td>'+(e.tipo||'')+'</td><td>'+(e.responsavel||'')+'</td><td>'+(e.status||'')+'</td><td>-</td></tr>'; }).join('') : '<tr><td colspan="6">Nenhuma empresa</td></tr>';
  setText('total-empresas', lista.length + ' de ' + lista.length + ' registro(s)');
  return lista;
}
async function listarNotasEntrada(){
  var emp = window.empresaSelecionada || getVal('filtro-empresa') || 'TODAS';
  var res = await chamarBackend('listarNotasEntrada', { empresaId: emp });
  var lista = Array.isArray(res) ? res : [];
  var grid = document.getElementById('grid-notas-entrada');
  if(grid) grid.innerHTML = lista.length ? lista.map(function(n){ return '<tr><td>'+(n.data||'')+'</td><td>'+(n.competencia||'')+'</td><td>'+(n.fornecedorNome||'')+'</td><td>'+(n.numeroNf||'')+'</td><td>'+fmtBRL(n.valorTotal)+'</td><td>'+fmtBRL(n.valorCbs)+'</td><td>-</td></tr>'; }).join('') : '<tr><td colspan="8">Nenhuma nota</td></tr>';
  setText('total-notas-entrada', lista.length + ' de ' + lista.length + ' registro(s)');
  return lista;
}
async function listarNotasSaida(){
  var emp = window.empresaSelecionada || getVal('filtro-empresa') || 'TODAS';
  var res = await chamarBackend('listarNotasSaida', { empresaId: emp });
  var lista = Array.isArray(res) ? res : [];
  var grid = document.getElementById('grid-notas-saida');
  if(grid) grid.innerHTML = lista.length ? lista.map(function(n){ return '<tr><td>'+(n.data||'')+'</td><td>'+(n.competencia||'')+'</td><td>'+(n.cliente||'')+'</td><td>'+(n.numeroNf||'')+'</td><td>'+fmtBRL(n.valorTotal)+'</td><td>'+fmtBRL(n.valorCbs)+'</td><td>-</td></tr>'; }).join('') : '<tr><td colspan="8">Nenhuma nota</td></tr>';
  setText('total-notas-saida', lista.length + ' de ' + lista.length + ' registro(s)');
  return lista;
}
async function listarUsuarios(){
  var res = await chamarBackend('listarUsuarios', {});
  var lista = Array.isArray(res) ? res : [];
  var grid = document.getElementById('grid-usuarios');
  if(grid) grid.innerHTML = lista.length ? lista.map(function(u){ return '<tr><td>-</td><td>'+(u.nome||'')+'</td><td>'+(u.email||'')+'</td><td>'+(u.perfil||'')+'</td><td>'+(u.ativo||'')+'</td><td>-</td></tr>'; }).join('') : '<tr><td colspan="6">Nenhum usuário</td></tr>';
  setText('total-usuarios', lista.length + ' de ' + lista.length + ' registro(s)');
  return lista;
}
async function listarFornecedoresGrid(){
  var res = await chamarBackend('listarFornecedores', {});
  var lista = Array.isArray(res) ? res : [];
  var grid = document.getElementById('grid-fornecedores');
  if(grid) grid.innerHTML = lista.length ? lista.map(function(f){ return '<tr><td>'+(f.cnpj||'')+'</td><td>'+(f.razao||'')+'</td><td>'+(f.score||'')+'</td><td>'+fmtBRL(f.travado)+'</td><td>'+(f.status||'')+'</td><td>-</td></tr>'; }).join('') : '<tr><td colspan="6">Nenhum fornecedor</td></tr>';
  setText('total-fornecedores', lista.length + ' de ' + lista.length + ' registro(s)');
  return lista;
}
async function fazerLogin(){
  var email = getVal('login-email') || getVal('f-email');
  var senha = getVal('login-senha') || getVal('f-senha');
  var msgEl = document.getElementById('login-msg');
  if(msgEl) msgEl.textContent = 'Entrando...';
  if(!email || !senha){ if(msgEl) msgEl.textContent = 'Informe e-mail e senha.'; return {ok:false}; }
  try{
    var res = await chamarBackend('fazerLogin', { email: email, senha: senha });
    if(res && res.ok){
      window.usuarioLogado = res.usuario;
      try{ localStorage.setItem('ges_usuario', JSON.stringify(res.usuario)); }catch(e){}
      var telaLogin = document.getElementById('tela-login');
      var app = document.getElementById('app-conteudo');
      if(telaLogin) telaLogin.classList.add('hidden');
      if(app) app.classList.remove('hidden');
      if(msgEl) msgEl.textContent = '';
      var nomeTop = document.getElementById('nome-top'); if(nomeTop) nomeTop.textContent = res.usuario.nome || res.usuario.email;
      var perfilTop = document.getElementById('perfil-top'); if(perfilTop) perfilTop.textContent = res.usuario.perfil || '';
      mostrarTela('dashboard');
      await carregarDashboard(); await carregarApuracao(); await listarEmpresas(); await listarNotasEntrada(); await listarNotasSaida(); await listarUsuarios(); await listarFornecedoresGrid();
      return res;
    } else { if(msgEl) msgEl.textContent = (res && res.msg) ? res.msg : 'Login falhou.'; return res; }
  }catch(e){ if(msgEl) msgEl.textContent = 'Falha na conexão: ' + e.message; return {ok:false}; }
}
function sair(){
  window.usuarioLogado = null;
  try{ localStorage.removeItem('ges_usuario'); }catch(e){}
  var telaLogin = document.getElementById('tela-login'); var app = document.getElementById('app-conteudo');
  if(telaLogin) telaLogin.classList.remove('hidden'); if(app) app.classList.add('hidden');
}
function onTrocarEmpresaGlobal(){ window.empresaSelecionada = getVal('filtro-empresa') || 'TODAS'; carregarDashboard(); carregarApuracao(); listarNotasEntrada(); listarNotasSaida(); }
function abrirMeuPerfil(){ alert('Perfil em breve'); }
function verificarSaude(){ return chamarBackend('verificarSaude', {}).then(function(r){ var el=document.getElementById('saude-result'); if(el) el.innerHTML='<pre>'+JSON.stringify(r,null,2)+'</pre>'; return r; }); }
function onBusca(){} function limparBusca(){} function ordenarPor(){}
function novoNotaEntrada(){ alert('Em breve'); } function novoNotaSaida(){ alert('Em breve'); }
function novoEmpresaFilial(){ alert('Em breve'); } function novoUsuario(){ alert('Em breve'); } function novoFornecedor(){ alert('Em breve'); }
function imprimirTela(){ window.print(); } function exportarCsv(){ alert('Em breve'); } function imprimirApuracao(){ window.print(); }
function importarXmls(){ alert('Em breve'); } function importarFornecedoresXml(){ alert('Em breve'); }
function fecharModalImportacao(){ var el=document.getElementById('modal-importacao'); if(el) el.classList.add('hidden'); }
function fecharNotaEntrada(){ var el=document.getElementById('modal-nota-entrada'); if(el) el.classList.add('hidden'); }
function fecharNotaSaida(){ var el=document.getElementById('modal-nota-saida'); if(el) el.classList.add('hidden'); }
function fecharFormEmpresa(){ var el=document.getElementById('modal-empresa'); if(el) el.classList.add('hidden'); }
function fecharFormUsuario(){ var el=document.getElementById('modal-usuario'); if(el) el.classList.add('hidden'); }
function fecharFormFornecedor(){ var el=document.getElementById('modal-fornecedor'); if(el) el.classList.add('hidden'); }
function salvarEmpresaFront(){ return salvarEmpresa(); } function salvarFornecedorFront(){ return salvarFornecedor(); }
function salvarUsuario(){ alert('Em breve'); } function salvarNotaEntradaFront(){ alert('Em breve'); } function salvarNotaSaidaFront(){ alert('Em breve'); }
function buscarCEPEmpesa(){ buscarCEP(); } function buscarCEPUsuario(){ buscarCEP(); } function buscarCEPFornecedor(){ buscarCEP(); }
function buscarCNPJFornecedor(){ buscarCNPJ(); }
function aoEscolherLogoEmpresa(){ } function removerLogoEmpresa(){ } function aoEscolherFoto(){ } function removerFoto(){ }
function toggleResponsavel(){ } function calcularCbsEntrada(){ } function calcularCbsSaida(){ }
window.buscarCNPJ = buscarCNPJ; window.buscarCEP = buscarCEP; window.parseNFeXML = parseNFeXML;
window.importarXMLs = importarXMLs; window.salvarEmpresa = salvarEmpresa; window.salvarFornecedor = salvarFornecedor;
window.carregarDashboard = carregarDashboard; window.carregarApuracao = carregarApuracao;
window.fazerLogin = fazerLogin; window.chamarBackend = chamarBackend;
window.sair = sair; window.toggleGrupoMenu = toggleGrupoMenu; window.mostrarTela = mostrarTela; window.onTrocarEmpresaGlobal = onTrocarEmpresaGlobal; window.abrirMeuPerfil = abrirMeuPerfil;
window.listarEmpresas = listarEmpresas; window.listarNotasEntrada = listarNotasEntrada; window.listarNotasSaida = listarNotasSaida;
window.listarUsuarios = listarUsuarios; window.listarFornecedoresGrid = listarFornecedoresGrid; window.verificarSaude = verificarSaude;
