window.GES_PWS = {
  APPS_SCRIPT_URL: 'https://script.google.com/macros/s/AKfycbwzwFyXpOQ-cXwwPysKrpcFO0GhLmspoOIlZpx3PGhHvocWbW8akde0YUOvrFtZ8Az3bw/exec',
  PLANILHA_ID: '1JRvhHSw95_UbuvEgLmn5qjTkNvkqsioqk3YfN-nebww',
  NOME_LICENCIADO_PADRAO: 'Cícero Torquato',
  VERSAO: '1.0.0 - FASE 2'
};
window.APPS_SCRIPT_URL = window.GES_PWS.APPS_SCRIPT_URL;

// Hash SHA-256 no navegador - garante que a função existe antes do app.js
async function hashSenhaCliente(senha){
  var buf = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(String(senha)));
  return Array.from(new Uint8Array(buf)).map(function(b){ return b.toString(16).padStart(2,'0'); }).join('');
}
window.hashSenhaCliente = hashSenhaCliente;

