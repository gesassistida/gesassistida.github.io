# GESASSISTIDA

Gestão de Apuração Assistida - CBS / Reforma Tributária

Sistema para controle de Notas de Entrada / Saída, Apuração de CBS, Fornecedores com Score e controle por Matriz e Filiais.

## Funcionalidades

- Dashboard com Débitos, Créditos, Crédito Travado e Saldo a Pagar
- Apuração CBS por competência
- Notas de Entrada e Saída com importação por XML
- Fornecedores com Score VERDE / AMARELO / VERMELHO
- Empresas e Filiais com filtro global no topo
- Usuários com perfil e foto
- Licenciamento por planilha externa
- Impressão e Exportação CSV

## Estrutura

- `Code.gs` - Backend (Google Apps Script + Google Sheets)
- `Index.html` - Estrutura da tela
- `Styles.html` - CSS
- `Scripts.html` - Frontend / JavaScript
- `appsscript.json` - Configuração do Apps Script

## Como usar no Apps Script

1. Crie um projeto em https://script.google.com
2. Crie os arquivos `Code.gs`, `Index.html`, `Styles.html`, `Scripts.html`
3. Cole o conteúdo de cada arquivo
4. Cole o `appsscript.json`
5. Implantar > Nova implantação > Aplicativo da Web
6. Execute como: Você / Quem tem acesso: Qualquer pessoa

## Filtro Global Matriz / Filial

No topo, abaixo do título `Gestão de Apuração Assistida`, selecione:

- `Todas as Empresas` - visão consolidada Matriz + Filiais
- `Matriz` - só a Matriz
- `Filial` - só aquela Filial

O filtro vale para Dashboard, Apuração e Notas ao mesmo tempo.

## Licenciado

Licenciado para: Cícero Torquato
Versão: v1.0 - Fase 2
