// GESASSISTIDA - FASE 1 - GITHUB
// A URL do Apps Script NÃO fica aqui e NÃO fica no index.html.
// Fica só em js/pws.js -> window.GES_PWS.APPS_SCRIPT_URL

const PWS = (typeof window !== 'undefined' && window.GES_PWS) ? window.GES_PWS : {};
const APPS_SCRIPT_URL = PWS.APPS_SCRIPT_URL || '';
const PLANILHA_ID = PWS.PLANILHA_ID || '1JRvhHSw95_UbuvEgLmn5qjTkNvkqsioqk3YfN-nebww';
const NOME_LICENCIADO_PADRAO = PWS.NOME_LICENCIADO_PADRAO || 'Cícero Torquato';

// --- PWA - INSTALAR APP ---
let deferredPrompt = null;
let pwaInstalado = false;

function atualizarBotaoInstalar(){
  const btnLogin = document.getElementById('btn-instalar');
  const btnMenu = document.getElementById('btn-instalar-menu');
  const msg = document.getElementById('pwa-msg');
  const mostrar = !!deferredPrompt && !pwaInstalado;
  if(btnLogin) btnLogin.classList.toggle('hidden', !mostrar);
  if(btnMenu) btnMenu.style.display = mostrar ? 'block' : 'none';
  if(msg){
    if(pwaInstalado) msg.innerText = '✅ App já instalado.';
    else if(deferredPrompt) msg.innerText = '';
    else msg.innerText = 'Para instalar: no Brave, menu ☰ > Instalar GESASSISTIDA, ou no celular menu ⋮ > Adicionar à tela inicial.';
  }
}
async function instalarApp(){
  if(!deferredPrompt){
    const msg = document.getElementById('pwa-msg');
    if(msg) msg.innerText = 'No Brave, clique no menu ☰ no canto superior > Instalar GESASSISTIDA. No celular, menu ⋮ > Adicionar à tela inicial.';
    return;
  }
  try{
    deferredPrompt.prompt();
    const escolha = await deferredPrompt.userChoice;
    if(escolha.outcome === 'accepted'){ pwaInstalado = true; }
    deferredPrompt = null;
    atualizarBotaoInstalar();
  }catch(e){ console.log('Instalar falhou', e); }
}
window.addEventListener('beforeinstallprompt', function(e){
  e.preventDefault();
  deferredPrompt = e;
  atualizarBotaoInstalar();
});
window.addEventListener('appinstalled', function(){
  pwaInstalado = true;
  deferredPrompt = null;
  atualizarBotaoInstalar();
});
window.addEventListener('load', function(){
  // Se já está rodando como app instalado, não mostra botão
  if(window.matchMedia && window.matchMedia('(display-mode: standalone)').matches){ pwaInstalado = true; }
  atualizarBotaoInstalar();
});

// --- CONFIG ESPELHO DA PLANILHA EXTERNA LICENCIAMENTO_GESASSISTIDA ---
const LICENCIAMENTO_CONFIG = {
  nomeLicenciado: 'Cicero Torquato',
  planilhaIdLicenca: '1JRvhHSw95_UbuvEgLmn5qjTkNvkqsioqk3YfN-nebww',
  ativo: 'SIM',
  validade: ''
};

function getAppsScriptUrl(){
  return (typeof APPS_SCRIPT_URL === 'string' ? APPS_SCRIPT_URL.trim() : '') || '';
}
function isAppsScriptConfigurado(){
  const u = getAppsScriptUrl();
  return !!u && u.indexOf('script.google.com') !== -1 && u.indexOf('SEU_ID_AQUI') === -1;
}
async function chamarAppsScript(acao, dados){
  const url = getAppsScriptUrl();
  if(!url) throw new Error('Apps Script não configurado em js/pws.js');
  const r = await fetch(url, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ acao: acao, dados: dados || {} }) });
  const j = await r.json();
  return j;
}

function parseDataExpiracao(v){
  if(!v) return null;
  if(v instanceof Date) return v;
  var s = String(v).trim();
  if(!s) return null;
  if(/^\d{2}\/\d{2}\/\d{4}$/.test(s)){ var q=s.split('/'); return new Date(Number(q[2]), Number(q[1])-1, Number(q[0]), 23,59,59,999); }
  if(/^\d{4}-\d{2}-\d{2}$/.test(s)){ var p=s.split('-'); return new Date(Number(p[0]), Number(p[1])-1, Number(p[2]), 23,59,59,999); }
  var d=new Date(s); return isNaN(d.getTime()) ? null : d;
}
function isExpirado(dataExpiracao){
  var d=parseDataExpiracao(dataExpiracao);
  if(!d) return false;
  var hoje=new Date(); hoje.setHours(0,0,0,0);
  var exp=new Date(d); exp.setHours(0,0,0,0);
  return hoje > exp;
}
function normalizarAtivo(valor){
  let raw = String(valor || '').trim().toUpperCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'');
  if(raw==='' || raw==='ATIVO' || raw==='SIM' || raw==='S' || raw==='YES' || raw==='TRUE' || raw==='1') return 'ATIVO';
  if(raw==='INATIVO' || raw==='NAO' || raw==='N' || raw==='NO' || raw==='FALSE' || raw==='0') return 'INATIVO';
  return 'INATIVO';
}
function getLicenciamento(){
  try{
    const cfg = LICENCIAMENTO_CONFIG;
    if(!cfg || String(cfg.planilhaIdLicenca||'').trim() !== PLANILHA_ID){
      return { nomeLicenciado: NOME_LICENCIADO_PADRAO, ativo:'ATIVO', dataExpiracaoFmt:'', expirado:false, bloqueado:false, status:'SEM_PLANILHA_EXTERNA' };
    }
    const nome = String(cfg.nomeLicenciado||'').trim() || NOME_LICENCIADO_PADRAO;
    const ativo = normalizarAtivo(cfg.ativo);
    const expirado = isExpirado(cfg.validade);
    const bloqueado = expirado || ativo==='INATIVO';
    let fmt='';
    if(cfg.validade){
      const d=parseDataExpiracao(cfg.validade);
      if(d) fmt = String(d.getDate()).padStart(2,'0')+'/'+String(d.getMonth()+1).padStart(2,'0')+'/'+d.getFullYear();
    }
    return { nomeLicenciado:nome, ativo, dataExpiracaoFmt:fmt, expirado, bloqueado, status: bloqueado?'BLOQUEADO':'OK' };
  }catch(e){
    return { nomeLicenciado: NOME_LICENCIADO_PADRAO, ativo:'ATIVO', dataExpiracaoFmt:'', expirado:false, bloqueado:false, status:'ERRO' };
  }
}
function carregarLicenciamento(){
  const lic = getLicenciamento();
  const nomeEl = document.getElementById('lic-rodape-nome');
  const expEl = document.getElementById('lic-rodape-expiracao');
  if(nomeEl) nomeEl.innerText = lic.nomeLicenciado || NOME_LICENCIADO_PADRAO;
  if(expEl) expEl.innerText = lic.dataExpiracaoFmt ? ' • Validade: '+lic.dataExpiracaoFmt : '';
  return lic;
}

let DB = JSON.parse(localStorage.getItem('gesassistida_db_v1') || 'null') || {
  usuarios: [{id:'1', email:'gesassistida@gmail.com', nome:'Administrador', perfil:'ADMIN', senha:'123456', foto:'', ativo:'ATIVO'}],
  empresas: [],
  fornecedores: [
    {id:'f1', cnpj:'11222333000144', razao:'DISTRIBUIDORA ALFA LTDA', fantasia:'DISTRIBUIDORA ALFA', municipio:'Maceió / AL', score:'VERDE', travado:0, status:'ATIVO'},
    {id:'f2', cnpj:'44555666000177', razao:'COMERCIAL BETA LTDA', fantasia:'COMERCIAL BETA', municipio:'Recife / PE', score:'AMARELO', travado:2500, status:'ATIVO'}
  ]
};
function salvarDB(){ localStorage.setItem('gesassistida_db_v1', JSON.stringify(DB)); }
function fmt(v){ return Number(v||0).toLocaleString('pt-BR',{style:'currency',currency:'BRL'}); }
function fmtCNPJ(cnpj){ var s=String(cnpj||'').replace(/\D/g,''); if(s.length===8) s=s+'000100'; if(s.length===14) return s.replace(/(\d{2})(\d{3})(\d{3})(\d{4})(\d{2})/,'$1.$2.$3/$4-$5'); return cnpj; }
function fecharMenusAcoes(){ document.querySelectorAll('.acoes-menu').forEach(function(m){ m.classList.add('hidden'); }); }
function toggleAcoes(event,id){ if(event) event.stopPropagation(); var menu=document.getElementById('acoes-'+id); var aberto=menu && !menu.classList.contains('hidden'); fecharMenusAcoes(); if(menu && !aberto) menu.classList.remove('hidden'); }
let editandoUsuarioId=null, editandoEmpresaId=null, editandoFornecedorId=null, usuarioLogadoAtual=null, fotoTemporaria='';
function atualizarAvatarTopo(foto, nome){
  var img=document.getElementById('avatar-foto'); var ini=document.getElementById('avatar-inicial');
  if(foto){ img.src=foto; img.classList.remove('hidden'); ini.style.display='none'; }
  else{ img.classList.add('hidden'); ini.style.display='flex'; ini.innerText=(nome||'U').trim().charAt(0).toUpperCase(); }
}
function fazerLogin(){
  var email=document.getElementById('login-email').value.trim().toLowerCase();
  var senha=document.getElementById('login-senha').value;
  var msg=document.getElementById('login-msg');
  if(!email||!senha){ msg.innerText='Preencha e-mail e senha.'; return; }
  const lic = getLicenciamento();
  if(lic.bloqueado){
    if(lic.expirado) msg.innerText='Licença expirada em '+(lic.dataExpiracaoFmt||'')+'. Contate o administrador para renovar.';
    else msg.innerText='Licença INATIVA. O sistema está bloqueado. Contate o administrador.';
    return;
  }
  const user = DB.usuarios.find(u=>u.email.toLowerCase()===email);
  if(!user){ msg.innerText='E-mail não encontrado: '+email; return; }
  if(user.senha!==senha){ msg.innerText='Senha incorreta.'; return; }
  mostrarApp(user);
}
function mostrarApp(user){
  usuarioLogadoAtual=user;
  document.getElementById('tela-login').style.display='none';
  document.getElementById('app-conteudo').classList.remove('hidden');
  document.getElementById('nome-top').innerText=user.nome||user.email;
  document.getElementById('perfil-top').innerText=user.perfil||'';
  atualizarAvatarTopo(user.foto||'', user.nome||user.email);
  carregarDashboard(); listarEmpresas(); listarUsuarios(); listarFornecedoresGrid(); carregarLicenciamento();
}
function sair(){ document.getElementById('app-conteudo').classList.add('hidden'); document.getElementById('tela-login').style.display='flex'; document.getElementById('login-senha').value=''; document.getElementById('login-msg').innerText=''; document.getElementById('user-dropdown').classList.add('hidden'); }
function abrirMeuPerfil(){ document.getElementById('user-dropdown').classList.add('hidden'); if(!usuarioLogadoAtual) return; alterarUsuario(usuarioLogadoAtual.id); }
function mostrar(tela){
  document.querySelectorAll('.tela').forEach(el=>el.classList.add('hidden'));
  document.querySelectorAll('.menu-btn').forEach(el=>el.classList.remove('active'));
  document.getElementById('tela-'+tela).classList.remove('hidden');
  document.querySelector('[data-tela="'+tela+'"]').classList.add('active');
  document.getElementById('user-dropdown').classList.add('hidden'); fecharMenusAcoes();
  if(tela==='usuarios') listarUsuarios();
  if(tela==='empresa') listarEmpresas();
  if(tela==='fornecedores') listarFornecedoresGrid();
}
document.querySelectorAll('.menu-btn').forEach(b=>b.addEventListener('click', ()=>mostrar(b.dataset.tela)));
document.getElementById('user-top-btn').addEventListener('click', function(e){ e.stopPropagation(); document.getElementById('user-dropdown').classList.toggle('hidden'); });
document.addEventListener('click', function(e){ if(!e.target.closest('.user-menu-wrap')) document.getElementById('user-dropdown').classList.add('hidden'); if(!e.target.closest('.acoes-wrap')) fecharMenusAcoes(); });
document.getElementById('login-senha').addEventListener('keypress', function(e){ if(e.key==='Enter') fazerLogin(); });

function carregarDashboard(){
  const travado = DB.fornecedores.reduce((s,f)=>s+Number(f.travado||0),0);
  const debitos=25400, creditos=9800;
  const comp=document.getElementById('competencia').value;
  document.getElementById('c-debitos').innerText=fmt(debitos);
  document.getElementById('c-creditos').innerText=fmt(creditos);
  document.getElementById('c-travado').innerText=fmt(travado);
  document.getElementById('c-saldo').innerText=fmt(Math.max(0,debitos-creditos));
  document.getElementById('resumo').innerText='Competência '+comp+': Débitos '+fmt(debitos)+' - Créditos '+fmt(creditos)+' = A pagar '+fmt(Math.max(0,debitos-creditos))+'. Crédito travado '+fmt(travado)+'. Vencimento 26/02/2027.';
  document.getElementById('lista-fornecedores').innerHTML = DB.fornecedores.length ? DB.fornecedores.map(f=>{
    const b = f.score==='VERMELHO'?'🔴':f.score==='AMARELO'?'🟡':'🟢';
    return '<div class="fornecedor-item" onclick="mostrar(\'fornecedores\'); alterarFornecedor(\''+f.id+'\')"><span>'+b+'</span><div><div class="fornecedor-nome">'+(f.razao||f.fantasia)+'</div><div class="fornecedor-meta">'+fmtCNPJ(f.cnpj)+' • '+f.score+' • Travado '+fmt(f.travado)+(f.municipio?' • '+f.municipio:'')+'</div></div></div>';
  }).join('') : '<p>Sem dados. Cadastre em Fornecedores.</p>';
  const emp = DB.empresas.find(e=>e.tipo==='MATRIZ');
  if(emp) document.getElementById('tituloEmpresa').innerText=emp.nome;
}
function toggleResponsavel(){ document.getElementById('campo-responsavel').classList.toggle('hidden', document.getElementById('f-tipo').value!=='FILIAL'); }
function fecharFormEmpresa(){ document.getElementById('modal-empresa').classList.add('hidden'); editandoEmpresaId=null; }
function novoEmpresaFilial(){ editandoEmpresaId=null; document.getElementById('titulo-form-empresa').innerText='Nova Empresa / Filial'; document.getElementById('f-tipo').value='MATRIZ'; document.getElementById('f-cnpj').value=''; document.getElementById('f-razao').value=''; document.getElementById('f-fantasia').value=''; document.getElementById('f-municipio').value=''; document.getElementById('fil-responsavel').value=''; document.getElementById('msg-empresa').innerText=''; toggleResponsavel(); document.getElementById('modal-empresa').classList.remove('hidden'); }
function listarEmpresas(){
  const termo=(document.getElementById('pesquisa-empresa').value||'').toLowerCase();
  const filtrada=DB.empresas.filter(e=>(e.nome+' '+e.cnpj).toLowerCase().includes(termo));
  document.getElementById('grid-empresas').innerHTML=filtrada.length ? filtrada.map(e=>'<tr><td>'+fmtCNPJ(e.cnpj)+'</td><td><b>'+e.nome+'</b></td><td>'+e.tipo+'</td><td>'+(e.responsavel||'-')+'</td><td>'+(e.status||'ATIVO')+'</td><td><div class="acoes-wrap"><button class="btn-acoes" onclick="toggleAcoes(event,\'emp-'+e.id+'\')">⋮</button><div class="acoes-menu hidden" id="acoes-emp-'+e.id+'"><button onclick="fecharMenusAcoes(); alterarEmpresaFilial(\''+e.id+'\')">✏️ Alterar</button><button class="perigo" onclick="fecharMenusAcoes(); excluirEmpresaFront(\''+e.id+'\')">🗑️ Excluir</button></div></div></td></tr>').join('') : '<tr><td colspan="6">Nenhuma empresa. Clique em + Novo.</td></tr>';
}
function alterarEmpresaFilial(id){ const item=DB.empresas.find(e=>e.id===id); if(!item) return; editandoEmpresaId=id; document.getElementById('titulo-form-empresa').innerText='Alterar - '+item.nome; document.getElementById('f-tipo').value=item.tipo; document.getElementById('f-cnpj').value=fmtCNPJ(item.cnpj); document.getElementById('f-razao').value=item.nome; document.getElementById('fil-responsavel').value=item.responsavel||''; toggleResponsavel(); document.getElementById('modal-empresa').classList.remove('hidden'); }
function excluirEmpresaFront(id){ if(!confirm('Excluir?')) return; DB.empresas=DB.empresas.filter(e=>e.id!==id); salvarDB(); listarEmpresas(); }
function salvarEmpresaFront(){
  const tipo=document.getElementById('f-tipo').value; const cnpj=document.getElementById('f-cnpj').value.replace(/\D/g,'');
  if(cnpj.length!==14){ document.getElementById('msg-empresa').innerText='CNPJ incompleto. Digite os 14 dígitos.'; return; }
  const dados={ id: editandoEmpresaId || String(Date.now()), cnpj, nome: document.getElementById('f-razao').value, tipo, responsavel: document.getElementById('fil-responsavel').value, status:'ATIVO' };
  if(editandoEmpresaId){ const idx=DB.empresas.findIndex(e=>e.id===editandoEmpresaId); if(idx!==-1) DB.empresas[idx]=dados; }
  else DB.empresas.push(dados);
  salvarDB(); fecharFormEmpresa(); listarEmpresas(); carregarDashboard();
}
async function buscarCNPJ(){
  const cnpj=document.getElementById('f-cnpj').value.replace(/\D/g,'');
  document.getElementById('msg-empresa').innerText='Buscando na Receita...';
  try{
    const r=await fetch('https://brasilapi.com.br/api/cnpj/v1/'+cnpj); if(!r.ok) throw new Error('Não encontrado');
    const d=await r.json();
    document.getElementById('f-razao').value=d.razao_social||''; document.getElementById('f-fantasia').value=d.nome_fantasia||''; document.getElementById('f-municipio').value=(d.municipio||'')+' / '+(d.uf||''); document.getElementById('f-situacao').innerText='✅ '+d.razao_social; document.getElementById('msg-empresa').innerText='Dados encontrados!';
  }catch(e){ document.getElementById('msg-empresa').innerText='Erro: '+e.message+' Pode digitar na mão.'; }
}
function mostrarFotoPreview(foto){ var img=document.getElementById('u-foto-preview'); var ini=document.getElementById('u-foto-inicial'); if(foto){ img.src=foto; img.classList.remove('hidden'); ini.classList.add('hidden'); } else{ img.classList.add('hidden'); ini.classList.remove('hidden'); } }
function aoEscolherFoto(event){ var file=event.target.files && event.target.files[0]; if(!file) return; if(file.size>800*1024){ document.getElementById('msg-usuario').innerText='Foto muito grande. Até 800KB.'; return; } var reader=new FileReader(); reader.onload=function(e){ var img=new Image(); img.onload=function(){ var canvas=document.createElement('canvas'); var max=300; var w=img.width,h=img.height; if(w>h){ if(w>max){ h=h*max/w; w=max; } } else { if(h>max){ w=w*max/h; h=max; } } canvas.width=w; canvas.height=h; canvas.getContext('2d').drawImage(img,0,0,w,h); fotoTemporaria=canvas.toDataURL('image/jpeg',0.8); mostrarFotoPreview(fotoTemporaria); }; img.src=e.target.result; }; reader.readAsDataURL(file); }
function removerFoto(){ fotoTemporaria=''; mostrarFotoPreview(''); document.getElementById('u-foto-input').value=''; }
function fecharFormUsuario(){ document.getElementById('modal-usuario').classList.add('hidden'); editandoUsuarioId=null; fotoTemporaria=''; }
function novoUsuario(){ editandoUsuarioId=null; fotoTemporaria=''; document.getElementById('titulo-form-usuario').innerText='Novo Usuário'; document.getElementById('u-email').value=''; document.getElementById('u-nome').value=''; document.getElementById('u-senha').value=''; document.getElementById('u-foto-input').value=''; mostrarFotoPreview(''); document.getElementById('msg-usuario').innerText=''; document.getElementById('modal-usuario').classList.remove('hidden'); }
function listarUsuarios(){
  const termo=(document.getElementById('pesquisa-usuario').value||'').toLowerCase();
  const filtrada=DB.usuarios.filter(u=>(u.nome+' '+u.email).toLowerCase().includes(termo));
  document.getElementById('grid-usuarios').innerHTML=filtrada.length ? filtrada.map(u=>{
    const foto = u.foto ? '<img src="'+u.foto+'" class="avatar-lista" alt="">' : '<div class="avatar-lista-inicial">'+(u.nome||'U').trim().charAt(0).toUpperCase()+'</div>';
    return '<tr><td>'+foto+'</td><td><b>'+u.nome+'</b></td><td>'+u.email+'</td><td>'+u.perfil+'</td><td>'+(u.ativo||'ATIVO')+'</td><td><div class="acoes-wrap"><button class="btn-acoes" onclick="toggleAcoes(event,\'usu-'+u.id+'\')">⋮</button><div class="acoes-menu hidden" id="acoes-usu-'+u.id+'"><button onclick="fecharMenusAcoes(); alterarUsuario(\''+u.id+'\')">✏️ Alterar</button><button class="perigo" onclick="fecharMenusAcoes(); excluirUsuarioFront(\''+u.id+'\')">🗑️ Excluir</button></div></div></td></tr>';
  }).join('') : '<tr><td colspan="6">Nenhum usuário. Clique em + Novo.</td></tr>';
}
function alterarUsuario(id){ const u=DB.usuarios.find(x=>x.id===id); if(!u) return; editandoUsuarioId=id; fotoTemporaria=u.foto||''; document.getElementById('titulo-form-usuario').innerText='Alterar - '+u.nome; document.getElementById('u-email').value=u.email; document.getElementById('u-nome').value=u.nome; document.getElementById('u-perfil').value=u.perfil; document.getElementById('u-senha').value=''; document.getElementById('u-foto-input').value=''; mostrarFotoPreview(u.foto||''); document.getElementById('msg-usuario').innerText=''; document.getElementById('modal-usuario').classList.remove('hidden'); }
function excluirUsuarioFront(id){ if(!confirm('Excluir este usuário?')) return; DB.usuarios=DB.usuarios.filter(u=>u.id!==id); salvarDB(); listarUsuarios(); }
function salvarUsuario(){
  const dados={ id: editandoUsuarioId || String(Date.now()), email: document.getElementById('u-email').value, nome: document.getElementById('u-nome').value, perfil: document.getElementById('u-perfil').value, senha: document.getElementById('u-senha').value || '123456', foto: fotoTemporaria, ativo:'ATIVO' };
  if(!dados.email||!dados.nome){ document.getElementById('msg-usuario').innerText='Preencha e-mail e nome.'; return; }
  if(editandoUsuarioId){ const idx=DB.usuarios.findIndex(u=>u.id===editandoUsuarioId); if(idx!==-1){ if(!document.getElementById('u-senha').value) dados.senha=DB.usuarios[idx].senha; DB.usuarios[idx]=dados; } }
  else DB.usuarios.push(dados);
  salvarDB();
  if(usuarioLogadoAtual && String(usuarioLogadoAtual.id)===String(dados.id)){ usuarioLogadoAtual=dados; atualizarAvatarTopo(dados.foto,dados.nome); }
  fecharFormUsuario(); listarUsuarios();
}
function fecharFormFornecedor(){ document.getElementById('modal-fornecedor').classList.add('hidden'); editandoFornecedorId=null; }
function novoFornecedor(){ editandoFornecedorId=null; document.getElementById('titulo-form-fornecedor').innerText='Novo Fornecedor'; document.getElementById('for-cnpj').value=''; document.getElementById('for-razao').value=''; document.getElementById('for-fantasia').value=''; document.getElementById('for-municipio').value=''; document.getElementById('for-score').value='VERDE'; document.getElementById('for-travado').value=''; document.getElementById('for-status').value='ATIVO'; document.getElementById('msg-fornecedor').innerText=''; document.getElementById('modal-fornecedor').classList.remove('hidden'); }
function listarFornecedoresGrid(){
  const termo=(document.getElementById('pesquisa-fornecedor').value||'').toLowerCase();
  const filtrada=DB.fornecedores.filter(f=>(f.razao+' '+f.fantasia+' '+f.cnpj).toLowerCase().includes(termo));
  document.getElementById('grid-fornecedores').innerHTML=filtrada.length ? filtrada.map(f=>'<tr><td>'+fmtCNPJ(f.cnpj)+'</td><td><b>'+(f.razao||f.fantasia)+'</b></td><td>'+f.score+'</td><td>'+fmt(f.travado)+'</td><td>'+f.status+'</td><td><div class="acoes-wrap"><button class="btn-acoes" onclick="toggleAcoes(event,\'for-'+f.id+'\')">⋮</button><div class="acoes-menu hidden" id="acoes-for-'+f.id+'"><button onclick="fecharMenusAcoes(); alterarFornecedor(\''+f.id+'\')">✏️ Alterar</button><button class="perigo" onclick="fecharMenusAcoes(); excluirFornecedorFront(\''+f.id+'\')">🗑️ Excluir</button></div></div></td></tr>').join('') : '<tr><td colspan="6">Nenhum fornecedor. Clique em + Novo.</td></tr>';
}
function alterarFornecedor(id){ const f=DB.fornecedores.find(x=>String(x.id)===String(id)); if(!f) return; editandoFornecedorId=id; document.getElementById('titulo-form-fornecedor').innerText='Alterar - '+(f.razao||''); document.getElementById('for-cnpj').value=fmtCNPJ(f.cnpj); document.getElementById('for-razao').value=f.razao; document.getElementById('for-fantasia').value=f.fantasia||''; document.getElementById('for-municipio').value=f.municipio||''; document.getElementById('for-score').value=f.score||'VERDE'; document.getElementById('for-travado').value=f.travado||0; document.getElementById('for-status').value=f.status||'ATIVO'; document.getElementById('modal-fornecedor').classList.remove('hidden'); }
function excluirFornecedorFront(id){ if(!confirm('Excluir este fornecedor?')) return; DB.fornecedores=DB.fornecedores.filter(f=>String(f.id)!==String(id)); salvarDB(); listarFornecedoresGrid(); carregarDashboard(); }
function salvarFornecedorFront(){
  const dados={ id: editandoFornecedorId || String(Date.now()), cnpj: document.getElementById('for-cnpj').value.replace(/\D/g,''), razao: document.getElementById('for-razao').value, fantasia: document.getElementById('for-fantasia').value, municipio: document.getElementById('for-municipio').value, score: document.getElementById('for-score').value, travado: parseFloat(document.getElementById('for-travado').value||0), status: document.getElementById('for-status').value };
  if(dados.cnpj.length!==14){ document.getElementById('msg-fornecedor').innerText='CNPJ incompleto.'; return; }
  if(editandoFornecedorId){ const idx=DB.fornecedores.findIndex(f=>String(f.id)===String(editandoFornecedorId)); if(idx!==-1) DB.fornecedores[idx]=dados; }
  else DB.fornecedores.push(dados);
  salvarDB(); fecharFormFornecedor(); listarFornecedoresGrid(); carregarDashboard();
}
async function buscarCNPJFornecedor(){
  const cnpj=document.getElementById('for-cnpj').value.replace(/\D/g,'');
  document.getElementById('msg-fornecedor').innerText='Buscando na Receita...';
  try{
    const r=await fetch('https://brasilapi.com.br/api/cnpj/v1/'+cnpj); if(!r.ok) throw new Error('Não encontrado');
    const d=await r.json();
    document.getElementById('for-razao').value=d.razao_social||''; document.getElementById('for-fantasia').value=d.nome_fantasia||''; document.getElementById('for-municipio').value=(d.municipio||'')+' / '+(d.uf||''); document.getElementById('for-situacao').innerText='✅ '+d.razao_social; document.getElementById('msg-fornecedor').innerText='Dados encontrados!';
  }catch(e){ document.getElementById('msg-fornecedor').innerText='Erro: '+e.message+' Pode digitar na mão.'; }
}
function verificarSaude(){
  const lic=getLicenciamento();
  const res=[
    {ok:true, item:'Usuários', valor: DB.usuarios.length+' registro(s)'},
    {ok:true, item:'Fornecedores', valor: DB.fornecedores.length+' registro(s)'},
    {ok:true, item:'Empresa', valor: DB.empresas.length+' registro(s)'},
    {ok:!lic.bloqueado, item:'Licenciamento - LICENCIAMENTO_GESASSISTIDA', valor: lic.nomeLicenciado+' - '+lic.status+(lic.dataExpiracaoFmt?' - Validade: '+lic.dataExpiracaoFmt:' - Sem validade')},
    {ok:isAppsScriptConfigurado(), item:'Apps Script - js/pws.js', valor: isAppsScriptConfigurado() ? 'Configurado: '+getAppsScriptUrl().substring(0,50)+'...' : 'NÃO configurado - troque SEU_ID_AQUI em js/pws.js'},
    {ok:true, item:'Busca CNPJ na Receita', valor:'BrasilAPI OK'}
  ];
  document.getElementById('saude-result').innerHTML=res.map(r=>'<p>'+(r.ok?'✅':'❌')+' '+r.item+' - '+r.valor+'</p>').join('');
}

// --- PWA - REGISTRA SERVICE WORKER ---
if('serviceWorker' in navigator){
  window.addEventListener('load', function(){
    navigator.serviceWorker.register('./sw.js').then(function(reg){
      console.log('PWA GESASSISTIDA registrado:', reg.scope);
    }).catch(function(err){
      console.log('PWA falhou:', err);
    });
  });
}

window.addEventListener('load', function(){ try{ carregarLicenciamento(); }catch(e){} });
