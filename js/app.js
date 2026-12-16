// app.js - USA a URL que já está no pws.js, não cria outra
// No pws.js já tem: const API_URL = 'https://script.google.com/macros/s/.../exec'
// Aqui a gente só usa ela.

async function api(acao, extra){
  const URL = window.API_URL || window.APP_API_URL;
  const body = Object.assign({acao: acao, token: localStorage.getItem('token')||''}, extra||{});
  const r = await fetch(URL, {method:'POST', headers:{'Content-Type':'text/plain'}, body: JSON.stringify(body)});
  return await r.json();
}
function salvarLogin(usuario){
  localStorage.setItem('token','logado');
  localStorage.setItem('usuario', JSON.stringify(usuario||{}));
}
function sair(){
  localStorage.removeItem('token');
  localStorage.removeItem('usuario');
  document.getElementById('telaLogin').style.display='block';
  document.getElementById('telaApp').style.display='none';
}
async function fazerLogin(){
  // Acha os campos do jeito que já estão no seu Index.html
  var emailEl = document.querySelector('input[type="email"]') || document.querySelector('input[placeholder*="mail" i]') || document.getElementById('loginEmail') || document.getElementById('email');
  var senhaEl = document.querySelector('input[type="password"]') || document.getElementById('loginSenha') || document.getElementById('senha');
  var email = emailEl ? emailEl.value.trim() : '';
  var senha = senhaEl ? senhaEl.value : '';
  if(!email || !senha){ alert('Preencha e-mail e senha'); return; }
  var URL = window.API_URL || window.APP_API_URL || window.URL_API;
  if(!URL){ alert('API_URL não encontrada no pws.js'); return; }
  try{
    var r = await fetch(URL, {method:'POST', headers:{'Content-Type':'text/plain'}, body: JSON.stringify({acao:'validarLogin', email: email, senha: senha})});
    var res = await r.json();
    if(!res.ok && !res.usuario){ alert(res.msg||'Login falhou'); return; }
    localStorage.setItem('token','logado');
    localStorage.setItem('usuario', JSON.stringify(res.usuario||{email:email}));
    var tLogin = document.getElementById('telaLogin') || document.querySelector('.tela-login');
    var tApp = document.getElementById('telaApp') || document.querySelector('.tela-app');
    if(tLogin) tLogin.style.display='none';
    if(tApp) tApp.style.display='block';
    if(typeof carregarEmpresas==='function') await carregarEmpresas();
    if(typeof carregarApuracao==='function') await carregarApuracao();
  }catch(e){ alert('Erro ao conectar: '+e.message); }
}
async function carregarEmpresas(){
  const empresas = await api('listarEmpresas', {});
  const sel = document.getElementById('selectEmpresa');
  if(!sel) return;
  sel.innerHTML = '<option value="TODAS">Todas as empresas</option>';
  (empresas||[]).forEach(function(e){
    const opt = document.createElement('option');
    opt.value = e.cnpj;
    opt.textContent = (e.nome||e.razao||e.fantasia) + ' - ' + e.cnpj;
    sel.appendChild(opt);
  });
  sel.value = localStorage.getItem('empresaSelecionada')||'TODAS';
}
async function carregarApuracao(){
  const empresaId = document.getElementById('selectEmpresa') ? document.getElementById('selectEmpresa').value : 'TODAS';
  const mes = document.getElementById('selectMes') ? document.getElementById('selectMes').value : '12/2026';
  localStorage.setItem('empresaSelecionada', empresaId);
  localStorage.setItem('mesSelecionado', mes);
  const res = await api('getApuracao', {competencia: mes, empresaId: empresaId});
  const elDeb = document.getElementById('valorDebitos');
  const elCre = document.getElementById('valorCreditos');
  const elSaldo = document.getElementById('valorSaldo');
  if(elDeb) elDeb.textContent = 'R$ ' + Number(res.debitos||0).toLocaleString('pt-BR',{minimumFractionDigits:2});
  if(elCre) elCre.textContent = 'R$ ' + Number(res.creditos||0).toLocaleString('pt-BR',{minimumFractionDigits:2});
  if(elSaldo) elSaldo.textContent = 'R$ ' + Number(res.saldo||0).toLocaleString('pt-BR',{minimumFractionDigits:2});
  const elResumo = document.getElementById('resumoMes');
  if(elResumo){
    const nome = empresaId==='TODAS' ? 'Todas as empresas' : empresaId;
    elResumo.textContent = mes + ' - ' + nome + ' | Débitos ' + Number(res.debitos||0).toLocaleString('pt-BR',{minimumFractionDigits:2}) + ' | Créditos ' + Number(res.creditos||0).toLocaleString('pt-BR',{minimumFractionDigits:2});
  }
}
document.addEventListener('DOMContentLoaded', function(){
  const btnLogin = document.getElementById('btnEntrar');
  if(btnLogin) btnLogin.addEventListener('click', fazerLogin);
  const btnAtualizar = document.getElementById('btnAtualizarApuracao');
  if(btnAtualizar) btnAtualizar.addEventListener('click', carregarApuracao);
  const selEmp = document.getElementById('selectEmpresa');
  if(selEmp) selEmp.addEventListener('change', carregarApuracao);
  if(localStorage.getItem('token')){
    const tLogin = document.getElementById('telaLogin');
    const tApp = document.getElementById('telaApp');
    if(tLogin) tLogin.style.display='none';
    if(tApp) tApp.style.display='block';
    carregarEmpresas().then(carregarApuracao);
  }
});
