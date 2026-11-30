# Dashboard Aulão de Coleta (Dez/26)

Espelho no Vercel do dashboard de captação e vendas. A página (`public/index.html`) chama `api/data.js`, que lê a aba **Lista completa de cadastros** da planilha, calcula só contagens (nunca expõe e-mail nem telefone) e junta com as vendas da Jedu (`lib/jedu.json`). Recarrega a cada 5 minutos; a função guarda cache de 5 minutos.

## Como a planilha é lida

- **Modo público** (padrão): a planilha precisa estar como "qualquer pessoa com o link pode ver". Sem variáveis.
- **Conta de serviço** (planilha privada): defina `GOOGLE_SERVICE_ACCOUNT_JSON` com o JSON da conta e compartilhe a planilha com o e-mail dela como leitor.
- Opcionais: `SHEET_ID` e `SHEET_TAB` (padrões: a planilha eve-atcp-26 T.A.T e a aba "Lista completa de cadastros").

Colunas esperadas na aba: A data de cadastro, B nome, C email, D telefone, E utm_source, F utm_campaign. Enquanto A, E e F estiverem vazias, a seção de captação por dia, canais e campanhas mostra um aviso.

## Números da Jedu

São uma leitura manual. Ao reler a Jedu (só status Pago conta), edite `lib/jedu.json` (incluindo `lido_em`), faça commit e push: o Vercel publica sozinho.

## Publicar

1. Importe este repositório no Vercel (framework: Other). Não precisa de build.
2. Se a planilha for privada, adicione `GOOGLE_SERVICE_ACCOUNT_JSON` em Settings > Environment Variables.
