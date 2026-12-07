# Orçamento de Obras

App de celular para a empreiteira montar orçamentos de obra: escolhe o tipo
de serviço, lança os serviços com a medida em cada etapa, o app calcula
material (com perda) e mão de obra pelos seus preços, soma o BDI e gera o PDF
para mandar no WhatsApp.

Funciona **sem internet**. Os dados ficam **só no celular**, sem login.

## O que já faz (versão 0.1)
- Orçamentos com número automático (2026-0001), cliente, local, validade, status
  (rascunho, enviado, aprovado, recusado, vencido).
- Etapas: as do tipo de serviço já vêm prontas; criar, renomear, mover, apagar.
  Ou "serviço avulso", sem etapas.
- Lançar serviço com a medida e ver na hora o material, a mão de obra e o total.
- Perda de material e BDI por orçamento; material por conta do cliente.
- Condição de pagamento e observações.
- PDF com etapas, total, condições e as duas assinaturas; enviar por WhatsApp,
  e-mail etc.
- Meus preços (material e mão de obra): ao mudar um preço, os rascunhos são
  recalculados; os enviados não mudam.
- Lista de material para compra, somada e arredondada para a embalagem.
- Catálogo de serviços com a composição de cada um.
- Duplicar orçamento.

**Atenção:** a base de serviços que vem no app é **de exemplo** (coeficientes
aproximados e preços fictícios), só para testar. A base definitiva deve sair do
SINAPI e da produtividade da equipe.

## Ainda não faz (próximas versões)
Criar e editar serviços e composições, logo no PDF, backup, assinatura do
cliente na tela, modelos, importar clientes da agenda, cotação com lojas.

## Para quem vai mexer no código
```bash
npm install --legacy-peer-deps
npm test             # cálculo e banco (Node 22+)
npm run typecheck
npx expo start       # abrir no simulador ou num build de desenvolvimento
```
- Telas: `src/app` (Expo Router). Regras e banco: `src/lib`
  (`calculo.ts` é o motor de cálculo; `repo.ts` o acesso ao SQLite).
- Planejamento: `docs/` (mapa do app original, funcionalidades, arquitetura,
  banco e visual).
- Instalar nos iPhones da equipe: `npx eas-cli build --platform ios --profile production`
  e depois `npx eas-cli submit --platform ios` (TestFlight). Precisa de conta
  Apple Developer e conta Expo.
