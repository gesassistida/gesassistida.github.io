// js/app.js - GESASSISTIDA - COMPLETO E CORRIGIDO
// A URL DO APPS SCRIPT FICA SÓ NO js/pws.js - ESTE ARQUIVO NÃO DEFINE URL
// Roda no GitHub (fetch) e no Apps Script (google.script.run)
// Fase 2: CBS REAL - se não achar <vCBS>, valorCbs=0, aliquota=0, flag SEM_CBS. NUNCA chuta 1%.

window.GES_PWS = window.GES_PWS || {};

// ===== UTILS =====
function getVal(id){ var el = document.getElementById(id); return el ? el.value : ''; }
function getValMulti(ids){
  for(var i=0;i<ids.length;i++){ var v = getVal(ids[i]); if(v) return v; }
  return '';
}
function setVal(id, v){ var el = document.getElementById(id); if(el) el.value = v || ''; }
function setValMulti(ids, v){
  for(var i=0;i<ids.length;i++){ var el = document.getElementById(ids[i]); if(el){ el.value = v || ''; return; } }
}
function num(v){ var n = Number(String(v || '').replace(',', '.')); return isNaN(n) ? 0 : n; }
function getUrlBackend(){
  var url = (window.GES_PWS && window.GES_PWS.APPS_SCRIPT_URL) || window.APPS_SCRIPT_URL || '';
  return url;
}

// ===== BACKEND UNIVERSAL - GitHub + Apps Script =====
function chamarBackend(funcao, params){
  // Dentro do Apps Script
  if(window.google && google.script && google.script.run){
    return new Promise(function(resolve, reject){
      var run = google.script.run.withSuccessHandler(function(r){ resolve(r); }).withFailureHandler(function(e){ reject(e); });
      // Code.gs espera 1 parametro
      run[funcao](params);
    });
  }
  // No GitHub - URL vem do js/pws.js
  var url = getUrlBackend();
  if(!url){
    alert('URL do Apps Script não encontrada no js/pws.js. Confere se o pws.js está carregado antes do app.js no index.html');
    return Promise.reject(new Error('Sem URL no pws.js'));
  }
  var acao = funcao;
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
  p = p || {};
  var body = Object.assign({}, p, { acao: acao, dados: p });
  if(acao === 'validarLogin'){ body.email = p.email; body.senha = p.senha; body.senhaHash = p.senhaHash || p.senha; }
  if(acao === 'buscarCNPJReceita') body.cnpj = p.cnpj;
  if(acao === 'buscarCEP') body.cep = p.cep;
  if(acao === 'getApuracao' || acao === 'getDashboard'){ body.competencia = p.competencia; body.empresaId = p.empresaId || 'TODAS'; }
  if(acao === 'listarNotasEntrada' || acao === 'listarNotasSaida'){ body.empresaId = p.empresaId || 'TODAS'; }
  if(acao === 'importarNotasXml'){ body.notas = p.notas; body.usuarioLogado = p.usuarioLogado; body.empresaId = p.empresaId; }
  if(acao === 'salvarEmpresa' || acao === 'salvarFornecedor' || acao === 'salvarUsuario' || acao === 'salvarNotaEntrada' || acao === 'salvarNotaSaida'){ body.dados = p; }

  return fetch(url, { method: 'POST', body: JSON.stringify(body) }).then(function(r){ return r.json(); });
}

// ===== LOGIN - CORRIGIDO =====
function fazerLogin(emailParam, senhaParam){
  var email = emailParam || getValMulti(['login-email','f-email','email','input-email','usuario','user']);
  var senha = senhaParam || getValMulti(['login-senha','f-senha','senha','input-senha','password','pass']);
  if(!email || !senha){ alert('Informe e-mail e senha'); return Promise.resolve({ ok:false, msg:'Informe e-mail e senha' }); }
  return chamarBackend('fazerLogin', { email: email, senha: senha }).then(function(res){
    if(res && res.ok){
      window.usuarioLogado = res.usuario;
      window.lic = res.lic;
      // Salva sessão se existir função no index.html
      try{ if(window.salvarSessao) window.salvarSessao(res.usuario); }catch(e){}
      try{ localStorage.setItem('ges_usuario', JSON.stringify(res.usuario)); }catch(e){}
      return res;
    }
    alert(res && res.msg ? res.msg : 'Login falhou');
    return res;
  }).catch(function(e){
    alert('Erro ao conectar: ' + e.message + ' - confere a URL no js/pws.js e se fez Nova implantação no Apps Script');
    throw e;
  });
}

// ===== CNPJ / CEP =====
function buscarCNPJ(){
  var cnpj = getValMulti(['f-cnpj','cnpj','input-cnpj']);
  if(!cnpj){ alert('Informe o CNPJ'); return; }
  return chamarBackend('buscarCNPJReceita', cnpj).then(function(res){
    if(!res || !res.ok){ alert(res && res.msg ? res.msg : 'CNPJ não encontrado'); return res; }
    setValMulti(['f-razao','razao'], res.razao);
    setValMulti(['f-fantasia','fantasia'], res.fantasia);
    setValMulti(['f-cep','cep'], res.cep);
    setValMulti(['f-endereco','endereco'], res.endereco);
    setValMulti(['f-numero','numero'], res.numero);
    setValMulti(['f-municipio','municipio'], res.municipio);
    setValMulti(['f-uf','uf'], res.uf);
    return res;
  }).catch(function(e){ alert('Erro ao buscar CNPJ: ' + e.message); });
}
function buscarCNPJReceita(cnpj){ return buscarCNPJ(cnpj); }

function buscarCEP(){
  var cep = getValMulti(['f-cep','cep','input-cep']);
  if(!cep) return Promise.resolve(null);
  return chamarBackend('buscarCEP', cep).then(function(res){
    if(!res || !res.ok) return res;
    setValMulti(['f-endereco','endereco'], res.endereco);
    setValMulti(['f-municipio','municipio'], res.municipio);
    setValMulti(['f-uf','uf'], res.uf);
    return res;
  });
}

// ===== XML - CBS REAL, SEM CHUTE DE 1% =====
function getTexto(parent, tag){
  if(!parent) return '';
  var els = parent.getElementsByTagName(tag);
  if(!els || els.length === 0) return '';
  return (els[0].textContent || '').trim();
}
function getTextoEmBloco(bloco, tag){
  if(!bloco) return '';
  var els = bloco.getElementsByTagName(tag);
  if(!els || els.length === 0) return '';
  return (els[0].textContent || '').trim();
}
function extrairCBS(detNode){
  var imposto = detNode.getElementsByTagName('imposto')[0] || detNode;
  var cbsNode = null;
  var list = imposto.getElementsByTagName('CBS');
  if(list && list.length > 0) cbsNode = list[0];
  var vCBS = '', vBC = '', pCBS = '';
  if(cbsNode){
    vCBS = getTextoEmBloco(cbsNode, 'vCBS');
    vBC = getTextoEmBloco(cbsNode, 'vBC');
    pCBS = getTextoEmBloco(cbsNode, 'pCBS');
  } else {
    vCBS = getTexto(imposto, 'vCBS');
    vBC = getTexto(imposto, 'vBC');
    pCBS = getTexto(imposto, 'pCBS');
  }
  var valorCbs = vCBS ? num(vCBS) : 0;
  var baseCbs = vBC ? num(vBC) : 0;
  var aliquota = pCBS ? num(pCBS) : 0;
  if(valorCbs > 0 && aliquota === 0 && baseCbs > 0) aliquota = (valorCbs / baseCbs) * 100;
  var semCBS = (valorCbs === 0);
  return {
    valorCbs: Math.round(valorCbs * 100) / 100,
    baseCbs: Math.round(baseCbs * 100) / 100,
    aliquota: Math.round(aliquota * 10000) / 10000,
    semCBS: semCBS,
    flagRad: semCBS ? 'SEM_CBS' : '',
    statusConciliacao: semCBS ? 'PENDENTE_CBS' : 'PENDENTE'
  };
}
function extrairEmitente(infNFe){
  var emit = infNFe.getElementsByTagName('emit')[0];
  if(!emit) return {};
  var ender = emit.getElementsByTagName('enderEmit')[0];
  return { cnpj: getTexto(emit, 'CNPJ'), razao: getTexto(emit, 'xNome'), fantasia: getTexto(emit, 'xFant'), cep: ender ? getTexto(ender, 'CEP') : '', endereco: ender ? getTexto(ender, 'xLgr') : '', numero: ender ? getTexto(ender, 'nro') : '', municipio: ender ? getTexto(ender, 'xMun') : '', uf: ender ? getTexto(ender, 'UF') : '' };
}
function extrairDestinatario(infNFe){
  var dest = infNFe.getElementsByTagName('dest')[0];
  if(!dest) return {};
  var ender = dest.getElementsByTagName('enderDest')[0];
  return { cnpj: getTexto(dest, 'CNPJ') || getTexto(dest, 'CPF'), razao: getTexto(dest, 'xNome'), cep: ender ? getTexto(ender, 'CEP') : '', endereco: ender ? getTexto(ender, 'xLgr') : '', numero: ender ? getTexto(ender, 'nro') : '', municipio: ender ? getTexto(ender, 'xMun') : '', uf: ender ? getTexto(ender, 'UF') : '' };
}
function parseNFeXML(textoXML){
  var parser = new DOMParser();
  var doc = parser.parseFromString(textoXML, 'text/xml');
  if(doc.getElementsByTagName('parsererror').length > 0) throw new Error('XML inválido');
  var infNFe = doc.getElementsByTagName('infNFe')[0];
  if(!infNFe) throw new Error('Não é NFe');
  var ide = infNFe.getElementsByTagName('ide')[0];
  var total = infNFe.getElementsByTagName('total')[0];
  var icmsTot = total ? total.getElementsByTagName('ICMSTot')[0] : null;
  var chave = '';
  var prot = doc.getElementsByTagName('chNFe')[0];
  if(prot) chave = prot.textContent.trim();
  if(!chave && infNFe.getAttribute('Id')) chave = infNFe.getAttribute('Id').replace('NFe', '');
  var emit = extrairEmitente(infNFe);
  var dest = extrairDestinatario(infNFe);
  var dataEmissao = getTexto(ide, 'dhEmi') || getTexto(ide, 'dEmi');
  var dataFmt = '';
  if(dataEmissao){
    if(dataEmissao.indexOf('T') !== -1){ var d = new Date(dataEmissao); dataFmt = String(d.getDate()).padStart(2,'0') + '/' + String(d.getMonth()+1).padStart(2,'0') + '/' + d.getFullYear(); }
    else if(/^\d{4}-\d{2}-\d{2}$/.test(dataEmissao)){ var p = dataEmissao.split('-'); dataFmt = p[2] + '/' + p[1] + '/' + p[0]; }
    else dataFmt = dataEmissao;
  }
  var competencia = '';
  if(dataFmt && dataFmt.indexOf('/') !== -1){ var pp = dataFmt.split('/'); competencia = pp[1] + '/' + pp[2]; }
  var numeroNf = getTexto(ide, 'nNF');
  var valorTotal = icmsTot ? num(getTexto(icmsTot, 'vNF')) : 0;
  var dets = infNFe.getElementsByTagName('det');
  var somaCBS = 0, somaBase = 0, qtdSem = 0;
  for(var i=0;i<dets.length;i++){ var c = extrairCBS(dets[i]); somaCBS += c.valorCbs; somaBase += c.baseCbs; if(c.semCBS) qtdSem++; }
  somaCBS = Math.round(somaCBS*100)/100; somaBase = Math.round(somaBase*100)/100;
  var aliquotaMedia = 0;
  if(somaBase > 0 && somaCBS > 0) aliquotaMedia = (somaCBS / somaBase) * 100;
  aliquotaMedia = Math.round(aliquotaMedia*10000)/10000;
  var semCBSGeral = (somaCBS === 0);
  var flagRad = '';
  if(semCBSGeral) flagRad = 'SEM_CBS'; else if(qtdSem > 0) flagRad = 'CBS_PARCIAL';
  return {
    chave: chave, numeroNf: numeroNf, data: dataFmt, competencia: competencia,
    valorTotal: valorTotal, baseCbs: somaBase, aliquota: aliquotaMedia, valorCbs: somaCBS,
    travado: 0, flagRad: flagRad, statusConciliacao: semCBSGeral ? 'PENDENTE_CBS' : 'PENDENTE',
    semCBS: semCBSGeral, qtdItens: dets.length, qtdItensSemCBS: qtdSem,
    cnpjEmitente: emit.cnpj, cnpjDestinatario: dest.cnpj,
    emitente: emit, destinatario: dest, empresa: emit, fornecedor: emit,
    fornecedorCnpj: emit.cnpj, fornecedorNome: emit.razao, cliente: dest.razao, xmlDriveId: ''
  };
}
function parseXML(textoXML){ return parseNFeXML(textoXML); }

function notasDeXMLs(textos, empresaIdLogada, empresasCadastradas){
  var notas = [], fornecedores = [], empresasNovas = [], erros = [];
  for(var i=0;i<textos.length;i++){
    try{
      var n = parseNFeXML(textos[i]);
      var cnpjDest = String(n.cnpjDestinatario || '').replace(/\D/g,'');
      var ehSaida = false;
      if(empresasCadastradas){
        for(var e=0;e<empresasCadastradas.length;e++){
          var cEmp = String(empresasCadastradas[e].cnpj || '').replace(/\D/g,'');
          if(cEmp && cEmp === cnpjDest) { ehSaida = true; break; }
          if(cEmp && cnpjDest && cEmp.substring(0,8) === cnpjDest.substring(0,8)) { ehSaida = true; break; }
        }
      }
      n.tipo = ehSaida ? 'SAIDA' : 'ENTRADA';
      n.empresaId = empresaIdLogada || 'TODAS';
      notas.push(n);
      if(n.tipo === 'ENTRADA' && n.fornecedor && n.fornecedor.cnpj) fornecedores.push(n.fornecedor);
      if(n.tipo === 'SAIDA' && n.empresa && n.empresa.cnpj) empresasNovas.push(n.empresa);
    }catch(err){ erros.push({ indice: i, erro: err.message }); }
  }
  return { notas: notas, fornecedores: fornecedores, empresas: empresasNovas, erros: erros };
}
async function importarXMLs(files){
  var empresaId = window.empresaSelecionada || 'TODAS';
  var empresas = window.empresasCache || [];
  var usuario = (window.usuarioLogado && window.usuarioLogado.email) || '';
  try{ var u = JSON.parse(localStorage.getItem('ges_usuario') || '{}'); if(u.email) usuario = u.email; }catch(e){}
  var textos = [];
  for(var i=0;i<files.length;i++){ textos.push(await files[i].text()); }
  var parsed = notasDeXMLs(textos, empresaId, empresas);
  if(parsed.erros.length) alert('Erros em ' + parsed.erros.length + ' XML(s): ' + parsed.erros.map(function(e){ return e.erro; }).join(' | '));
  if(!parsed.notas.length){ alert('Nenhuma nota válida'); return; }
  var res = await chamarBackend('importarNotasXml', { notas: parsed.notas, usuarioLogado: usuario, empresaId: empresaId });
  alert('Importadas: ' + (res.importadas || 0) + ' | Duplicadas: ' + (res.duplicadas || 0) + ' | Erros: ' + (res.erros || 0));
  if(window.carregarDashboard) window.carregarDashboard();
  return res;
}
function importarXML(files){ return importarXMLs(files); }

// ===== EMPRESAS / FORNECEDORES =====
function salvarEmpresa(){
  var dados = {
    id: getValMulti(['f-id','id']), cnpj: getValMulti(['f-cnpj','cnpj']), nome: getValMulti(['f-razao','razao','f-nome','nome']), fantasia: getValMulti(['f-fantasia','fantasia']),
    tipo: getValMulti(['f-tipo','tipo']), responsavel: getValMulti(['f-responsavel','responsavel']), cep: getValMulti(['f-cep','cep']),
    endereco: getValMulti(['f-endereco','endereco']), numero: getValMulti(['f-numero','numero']), municipio: getValMulti(['f-municipio','municipio']),
    uf: getValMulti(['f-uf','uf']), regime: getValMulti(['f-regime','regime']), status: getValMulti(['f-status','status']), logo: getValMulti(['f-logo','logo'])
  };
  return chamarBackend('salvarEmpresa', dados).then(function(r){ alert(r.msg || 'Salvo'); return r; });
}
function salvarFornecedor(){
  var dados = {
    id: getValMulti(['f-id','id']), cnpj: getValMulti(['f-cnpj','cnpj']), razao: getValMulti(['f-razao','razao','f-nome','nome']), fantasia: getValMulti(['f-fantasia','fantasia']),
    cep: getValMulti(['f-cep','cep']), endereco: getValMulti(['f-endereco','endereco']), numero: getValMulti(['f-numero','numero']),
    municipio: getValMulti(['f-municipio','municipio']), uf: getValMulti(['f-uf','uf']), score: getValMulti(['f-score','score']), travado: getValMulti(['f-travado','travado']), status: getValMulti(['f-status','status'])
  };
  return chamarBackend('salvarFornecedor', dados).then(function(r){ alert(r.msg || 'Salvo'); return r; });
}
function listarEmpresas(){ return chamarBackend('listarEmpresas', {}); }
function listarFornecedores(){ return chamarBackend('listarFornecedores', {}); }
function listarUsuarios(){ return chamarBackend('listarUsuarios', {}); }
function listarNotasEntrada(empresaId){ return chamarBackend('listarNotasEntrada', { empresaId: empresaId || window.empresaSelecionada || 'TODAS' }); }
function listarNotasSaida(empresaId){ return chamarBackend('listarNotasSaida', { empresaId: empresaId || window.empresaSelecionada || 'TODAS' }); }
function carregarDashboard(){
  var comp = getValMulti(['f-competencia','competencia']) || '12/2026';
  var emp = window.empresaSelecionada || 'TODAS';
  return chamarBackend('getDashboard', { competencia: comp, empresaId: emp }).then(function(res){ window.dashboardCache = res; return res; });
}
function carregarApuracao(){
  var comp = getValMulti(['f-competencia','competencia']) || '12/2026';
  var emp = window.empresaSelecionada || 'TODAS';
  return chamarBackend('getApuracao', { competencia: comp, empresaId: emp });
}

// Expõe para o index.html - mantém nomes antigos e novos
window.chamarBackend = chamarBackend;
window.fazerLogin = fazerLogin;
window.buscarCNPJ = buscarCNPJ;
window.buscarCNPJReceita = buscarCNPJReceita;
window.buscarCEP = buscarCEP;
window.parseNFeXML = parseNFeXML;
window.parseXML = parseXML;
window.importarXMLs = importarXMLs;
window.importarXML = importarXML;
window.salvarEmpresa = salvarEmpresa;
window.salvarFornecedor = salvarFornecedor;
window.listarEmpresas = listarEmpresas;
window.listarFornecedores = listarFornecedores;
window.listarUsuarios = listarUsuarios;
window.listarNotasEntrada = listarNotasEntrada;
window.listarNotasSaida = listarNotasSaida;
window.carregarDashboard = carregarDashboard;
window.carregarApuracao = carregarApuracao;
window.getUrlBackend = getUrlBackend;
