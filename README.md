# GESASSISTIDA - Fase 1

Sistema de gestão assistida - Reforma Tributária CBS.

## Fase 1 - Concluída e validada no Apps Script

- Login sem "Licenciado para" no login
- Menu: Dashboard, Empresa, Usuários, Fornecedores, Saúde (sem menu Licenciamento)
- Dashboard, Empresa/Filial, Usuários com foto, Fornecedores com Score e busca na Receita
- Rodapé: 🛡️ Licenciado para: Cícero Torquato

## Licenciamento

**Não fica em aba da planilha da base. Fica em planilha externa no Google Drive.**

- Arquivo no Drive: `LICENCIAMENTO_GESASSISTIDA`
- Estrutura:
    - A = NOME_LICENCIADO
    - B = PLANILHA_ID_LICENCA
    - C = ATIVO
    - D = VALIDADE

Exemplo:
| NOME_LICENCIADO | PLANILHA_ID_LICENCA | ATIVO | VALIDADE |
|---|---|---|---|
| Cicero Torquato | 1JRvhHSw95_UbuvEgLmn5qjTkNvkqsioqk3YfN-nebww | SIM | 31/12/2027 |

Regras:
- `ATIVO` aceita: `SIM / NÃO` e `ATIVO / INATIVO` (com ou sem acento)
- Em branco = `ATIVO`
- `NÃO` ou `INATIVO` = bloqueia na hora, mesmo com VALIDADE no futuro
- `VALIDADE` vencida = bloqueia
- Se não existir a planilha externa = considera `Cícero Torquato`

## Arquivos

- `index.html` - Tela principal
- `styles.css` - Estilos
- `app.js` - Lógica + config espelho do licenciamento
- `manifest.json` - PWA

## Como publicar

1. Criar repositório `gesassistida.github.io`
2. Enviar esses arquivos na raiz
3. Ativar GitHub Pages: Settings > Pages > Branch main
4. Acessar: https://gesassistida.github.io

## Login de teste

- E-mail: gesassistida@gmail.com
- Senha: 123456

## Validação oficial

A validação oficial do licenciamento é feita no Apps Script, lendo a planilha externa `LICENCIAMENTO_GESASSISTIDA` pelo nome no Drive. O `app.js` é espelho para o GitHub Pages.
