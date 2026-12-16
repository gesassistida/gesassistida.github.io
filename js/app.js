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
  const email = document.getElementById('loginEmail').value;
  const senha = document.getElementById('loginSenha').value;
  const res = await api('validarLogin', {email: email, senha: senha});
  if(!res.ok && !res.usuario){ alert(res.msg||'Login falhou'); return; }
  salvarLogin(res.usuario||{email:email});
  document.getElementById('telaLogin').style.display='none';
  document.getElementById('telaApp').style.display='block';
  await carregarEmpresas();
  await carregarApuracao();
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
