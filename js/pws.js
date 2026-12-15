// GESASSISTIDA - PWS - CONFIG DO APPS SCRIPT
// ÚNICO LUGAR ONDE FICA A URL DO APPS SCRIPT NO GITHUB.
// O index.html NÃO tem a URL. Ele só carrega este arquivo.
// Para trocar de implantação, troque só aqui e faça Commit.

window.GES_PWS = {
  // Cole aqui a URL do seu Deploy do Apps Script (Implantar > Nova implantação > App da Web)
  // Exemplo: 'https://script.google.com/macros/s/AKfycbxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxx/exec'
  APPS_SCRIPT_URL: 'https://script.google.com/macros/s/AKfycbzjxV-yii5voXpR2duR1dfGVFmKQ-cDsGCsEHYdLhEbMRFNiQ71QjyZlBdxdQYsVfiRNw/exec',

  // ID da planilha base - igual ao PLANILHA_ID do Code.gs
  PLANILHA_ID: '1JRvhHSw95_UbuvEgLmn5qjTkNvkqsioqk3YfN-nebww',

  // Nome padrão se não existir planilha externa LICENCIAMENTO_GESASSISTIDA
  NOME_LICENCIADO_PADRAO: 'Cícero Torquato',

  // Versão
  VERSAO: 'v1.0 - Fase 1'
};

// Atalho para o app.js usar
window.APPS_SCRIPT_URL = window.GES_PWS.APPS_SCRIPT_URL;
