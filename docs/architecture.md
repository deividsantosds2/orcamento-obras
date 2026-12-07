# Arquitetura: app de orçamento da empreiteira (recriação das funções de orçamento do Obra Certa)

Decisão: **igual ao original**. App de celular, funciona sem internet, os
dados ficam no aparelho, sem login e sem servidor. Uso interno da
empreiteira.

## Stack

| camada | escolha | por quê |
| --- | --- | --- |
| app | **Expo (React Native) + TypeScript** | um código para iPhone e Android; build na nuvem (EAS), sem precisar de Mac |
| navegação | Expo Router | telas por arquivo, folhas modais nativas (a "Qual serviço?" e os cadastros) |
| banco | **SQLite no aparelho** (`expo-sqlite`) | offline por natureza, um arquivo, sem servidor |
| acesso ao banco | Drizzle ORM (driver expo-sqlite) + migrações | tipos do TypeScript a partir do `schema.sql`; migrações versionadas |
| estado da tela | TanStack Query sobre as funções do banco | recarrega a tela certa quando um dado muda |
| cálculo | módulo puro `calculo.ts`, sem dependências | o coração do app, testado à parte com Jest |
| PDF | `expo-print` (HTML → PDF) | layout em HTML/CSS, fácil de ter logo, cor e várias páginas |
| enviar | `expo-sharing` (folha de compartilhar do sistema) | WhatsApp, e-mail, Drive, o que o celular tiver |
| WhatsApp direto | link `https://wa.me/<número>?text=` via `Linking` | cotação para lojas e mensagem pronta com o cliente |
| clientes da agenda | `expo-contacts` | importar nome e telefone |
| assinatura | `react-native-signature-canvas` | aceite do cliente na tela, salvo como PNG |
| lembretes | `expo-notifications` (notificações locais) | aviso de orçamento vencendo, sem servidor |
| arquivos | `expo-file-system` + `expo-document-picker` | logo, assinatura, backup, planilha de material (CSV) |
| backup | arquivo `.json` exportado pela folha de compartilhar (o usuário escolhe Drive, WhatsApp, e-mail) | sem conta nossa; restaura em outro celular |
| testes | Jest (cálculo e banco) + Maestro (fluxos na tela) | o Maestro roda os fluxos F01–F05 no simulador |
| distribuição | **EAS Build + TestFlight** (iPhone) e APK interno (Android) | uso interno, sem publicar na loja |
| pagamentos, e-mail, jobs, hospedagem | **nenhum** | uso interno e offline: não há o que cobrar nem servidor para hospedar |

Custos: conta Apple Developer (US$ 99/ano) é necessária para instalar via
TestFlight nos iPhones da equipe. Android não precisa de conta para APK
interno. EAS tem plano gratuito suficiente para poucos builds por mês.

## Schema

Arquivo: `replica/schema.sql` (testado em SQLite: as regras barram dado
inválido e as exclusões em cascata funcionam).

Tabelas: **16**. Controle de acesso: **não há usuários**. Quem tem o celular
desbloqueado tem os dados, como no original. Proteções: o bloqueio do
próprio aparelho e, opcionalmente, uma trava com Face ID ao abrir o app
(`expo-local-authentication`).

| tabela | o que guarda |
| --- | --- |
| `empresa` | linha única: nome, logo, cor, padrões (perda 10%, BDI 0%, validade 15 dias, condição de pagamento), numeração |
| `cliente` | clientes |
| `tipo_servico`, `etapa_padrao` | os tipos (Pedreiro...) e as etapas que um orçamento novo já traz |
| `insumo` | materiais: unidade de uso (kg) e de compra (saco de 50 kg), preço, preço de referência, "ajustado" |
| `funcao_mao_obra` | funções com preço por hora ou por diária |
| `servico`, `composicao_item` | catálogo: serviço por unidade de medida, com insumos e horas por função |
| `orcamento`, `etapa`, `item_orcamento` | o orçamento, as etapas e os serviços lançados |
| `item_insumo` | cópia dos coeficientes e preços usados em cada item (snapshot) |
| `modelo` | orçamentos salvos para reaproveitar |
| `loja` | lojas para cotação pelo WhatsApp |
| `lembrete` | notificações locais agendadas |
| `migracao` | versão do banco |

Regras importantes já no banco:
- Dinheiro em **centavos inteiros**; percentuais em centésimos de ponto
  (10% = 1000). Nada de número com vírgula flutuante para dinheiro.
- Item de composição é **material ou mão de obra, nunca os dois**, e não se
  repete no mesmo serviço.
- Não dá para apagar um material ou uma função usados num serviço (só
  arquivar).
- Validade não pode ser antes da emissão; status só entre
  `rascunho | enviado | aprovado | recusado`. **"Vencido" não é guardado**: é
  enviado com validade passada, calculado na hora.
- O item guarda o nome e a unidade do serviço e a cópia dos preços: mudar o
  catálogo **não altera** orçamento enviado.

## Cálculo (módulo `calculo.ts`)

```
por item, para cada linha da composição:
  material:  qtd_uso   = coef × quantidade × (1 + perda)
             custo     = qtd_uso / fator_compra × preço_compra          (sem arredondar)
  mão de obra: horas   = coef × quantidade
             custo     = horas × preço_hora
orçamento:
  material   = Σ custo material        (0 e "por conta do cliente" se material_por_conta = 'cliente')
  mao_obra   = Σ custo mão de obra
  seu_custo  = material + mao_obra
  bdi        = seu_custo × bdi_pct
  total      = seu_custo + bdi
  prazo_dias = ⌈ Σ horas / (horas_por_dia × equipe) ⌉   (se equipe informada)
arredondamento: centavos, meio para cima, **só no total de cada item**; os
  totais do orçamento somam os itens já arredondados (assim o PDF fecha)
lista de compra (calculadora e planilha): quantidade de compra =
  ⌈ Σ qtd_uso do mesmo insumo em todos os itens / fator_compra ⌉
  (soma antes de arredondar: 3 serviços com meio saco viram 2 sacos, não 3)
```

Decisão nossa, diferente do que se viu no original: o **preço do orçamento
não arredonda para saco inteiro**. Só a **lista de compra** arredonda. Assim
47 m² não custam "um saco a mais" em cada item. O preço mostrado na lista de
serviços será **o mesmo** no catálogo e no orçamento, com a perda do
orçamento aberto e a indicação "com perda de 10%". Isso elimina a diferença
de 8,33% que confundiu no original.

Casos de teste obrigatórios do `calculo.ts`: o exemplo da S15 (1 m², perda
10% → 13,75 blocos de uso, 14 na compra), material por conta do cliente,
BDI 0% e 30%, quantidade decimal (12,35 m²), item sem composição de
material, soma de insumo repetido entre itens.

## Funções do app (no lugar de uma API)

Sem servidor: cada fluxo chama funções do banco local. Todas rodam no
aparelho. "Quem": o usuário do celular.

| função | faz | entrada | saída | fluxo |
| --- | --- | --- | --- | --- |
| `orcamento.criar` | cria com número `AAAA-NNNN`, padrões da empresa e etapas do tipo (ou de um modelo) | tipo, cliente, título, local, validade, perda, BDI, condição, obs., avulso, equipe, modelo? | orçamento | F01, F06 |
| `orcamento.listar` | lista com status (inclui "vencido" calculado), busca e filtro | status?, texto? | lista | S02 |
| `orcamento.obter` | orçamento com etapas, itens e totais | id | orçamento completo | S03 |
| `orcamento.atualizar` | muda dados e parâmetros; recalcula se rascunho | id, campos | orçamento | S03, S08 |
| `etapa.criar / renomear / mover / apagar` | etapas | orçamento, nome, ordem | etapa | F01 |
| `item.adicionar` | lança serviço com medida, grava snapshot e recalcula | etapa, serviço, quantidade | item | F01 |
| `item.alterar / mover / apagar` | idem | item, quantidade, etapa | item | F01 |
| `orcamento.enviar` | congela totais e snapshot, status "enviado", agenda lembrete, gera PDF e abre compartilhar | id, tipo de PDF | arquivo PDF | F01 |
| `orcamento.aprovar` | grava assinatura e status "aprovado" | id, PNG | orçamento | F08 |
| `orcamento.recusar` | status "recusado" | id | orçamento | — |
| `orcamento.duplicar` | cópia como rascunho, com preços atuais | id | orçamento | F06 |
| `orcamento.salvarModelo` | etapas e itens viram modelo | id, nome | modelo | F06 |
| `orcamento.apagar` | apaga com confirmação | id | — | S02 |
| `pdf.gerar` | PDF do orçamento ou do quantitativo | id, tipo | arquivo | F01 |
| `material.listaCompra` | soma insumos de todos os itens e arredonda para compra | orçamento | linhas | F07 |
| `material.planilha` | lista de compra em CSV | orçamento | arquivo | F07 |
| `material.cotar` | mensagem para cada loja escolhida via `wa.me` | orçamento, lojas | links | F07 |
| `resumo.imagem` | resumo em PNG | orçamento | arquivo | F01 |
| `catalogo.listarServicos` | por tipo e busca, com preço por unidade calculado | tipo?, texto?, perda? | lista | S05, S18 |
| `catalogo.salvarServico` | cria/edita serviço e composição | serviço, itens | serviço | F03 |
| `catalogo.arquivarServico` | tira do catálogo sem quebrar orçamentos | id | — | F03 |
| `precos.listar` | materiais ou mão de obra, com "referência" ou "ajustado" | aba, texto? | lista | S07 |
| `precos.ajustar` | muda um preço e recalcula os rascunhos que o usam | id, preço | contagem de rascunhos atualizados | F02 |
| `precos.reajustarLote` | aplica % a uma seleção | ids, % | contagem | F02 |
| `precos.voltarReferencia` | desfaz o ajuste | id | — | F02 |
| `calculadora.material` | composição × medida com perda, lista de compra | serviço, medida, perda | linhas, totais | F04 |
| `calculadora.medida` | concreto, parede, piso, tinta por dimensões | tipo, dimensões, traço, perda | quantidade | F05 |
| `cliente.salvar / listar / arquivar` | clientes | dados | cliente | F09 |
| `cliente.importarAgenda` | lê contatos escolhidos | — | clientes | F09 |
| `empresa.salvar` | dados, logo, cor, padrões | dados | empresa | F10 |
| `backup.exportar` | JSON com tudo + logo e assinaturas em base64 | — | arquivo | S17 |
| `backup.restaurar` | valida versão e substitui os dados (com confirmação) | arquivo | resumo | S17 |
| `relatorio.resumo` | taxa de fechamento, serviços mais orçados | período | números | S16 |

**33 funções.** Entradas e saídas de rede: **nenhuma**. O app não faz
chamadas pela internet; nada do Obra Certa é usado.

Tarefas agendadas: só **notificações locais**, agendadas quando um
orçamento é enviado (1 dia antes de vencer) e canceladas se ele for aprovado,
recusado ou apagado.

### A base de serviços (dados, não código)

O catálogo inicial vem de um **script de importação** que roda no seu
computador, não no app: lê as planilhas públicas do **SINAPI** (Caixa) da sua
UF (composições analíticas, preços de insumos e de mão de obra) e gera um
`seed.json` com os tipos, serviços, composições e preços de referência. O app
carrega esse arquivo na primeira abertura. Depois a empreiteira ajusta os
preços e cria os serviços dela.

Escolher **quais** composições entram (umas 100–200 das milhares do SINAPI)
e agrupar por tipo é trabalho do engenheiro da empresa: separei como um
marco próprio.

## O que pode dar problema

- **Fuso e datas:** emissão e validade são datas de calendário (sem fuso);
  momentos (`enviado_em`) em UTC e mostrados no fuso do celular. "Hoje" é a
  data local, nunca `toISOString()`.
- **Números em português:** a medida é digitada com vírgula ("12,35"). O
  campo tem que aceitar vírgula e ponto e nunca ler "1.250" como 1,25.
- **Arredondamento:** regras acima, num único lugar (`calculo.ts`), com
  testes. Se o PDF não fecha a soma, o cliente desconfia.
- **Snapshot:** reajuste de preço recalcula **só rascunhos**. Enviado e
  aprovado nunca mudam. Duplicar usa os preços de hoje.
- **Numeração:** gerada dentro de uma transação, reinicia em janeiro
  (2027-0001). Restaurar um backup não pode duplicar números.
- **Perda de dados:** é o maior risco de um app sem servidor. Celular
  perdido = dados perdidos. Mitigação: lembrete semanal de backup,
  exportação de um toque e restauração testada (inclusive de versão antiga
  do banco).
- **Vários celulares na empresa:** cada aparelho tem o seu catálogo e os
  seus orçamentos, e **nada sincroniza**. Para a equipe usar os mesmos
  preços: exportar só "catálogo e preços" num celular e importar nos outros
  (marco 3). Numeração pode repetir entre aparelhos: o prefixo do número
  pode levar as iniciais de quem orçou (opção nos ajustes).
- **Tamanho do PDF:** logo e fotos reduzidas antes de entrar no PDF;
  orçamentos longos quebram página por etapa sem cortar a tabela.
- **Migrações:** toda mudança no banco é uma migração numerada, testada
  sobre um banco da versão anterior, porque não há servidor para consertar
  dados depois.
- **Permissões:** contatos e notificações pedidos só na hora do uso, com o
  app funcionando se o usuário negar.

## Ordem de construção

1. **Fatia vertical (1ª semana):** um tipo (Pedreiro), 5 serviços de
   exemplo, preços digitados à mão, orçamento com 1 etapa, lançar serviço com
   medida, totais, PDF simples e compartilhar no WhatsApp.
   Telas S03, S04 (simplificada), S05, S06, S12. Tabelas: empresa,
   tipo_servico, insumo, funcao_mao_obra, servico, composicao_item,
   orcamento, etapa, item_orcamento, item_insumo. Funções:
   orcamento.criar/obter, item.adicionar, pdf.gerar, orcamento.enviar.
   Testes do `calculo.ts` prontos aqui.
2. **Base de serviços (em paralelo, com o engenheiro):** script SINAPI →
   `seed.json`, escolha das composições, etapas padrão por tipo.
3. **Must-haves:** S02 lista com status; S03 completo (etapas, mover,
   apagar); S04 completo; S08 perda, BDI, condição, observações; material
   por conta do cliente; S07 meus preços (material e mão de obra); S10
   clientes; S18/S20 catálogo com "novo serviço"; PDF com etapas, totais,
   condição e assinaturas.
4. **Should-haves:** duplicar e modelos (S09); PDF do quantitativo e
   planilha de material; logo e cor no PDF (S11); aceite com assinatura
   (S14); reajuste que atualiza rascunhos; validade, numeração e lembrete;
   backup e restauração; referência x ajustado; unidade de compra; premissas;
   diárias; "Não sei a medida"; calculadora de material (S15); exportar e
   importar catálogo entre celulares.
5. **Could-haves:** importar da agenda; cotação com lojas (S13); resumo em
   imagem; estilos de PDF; calculadoras de obra (S19); relatórios (S16);
   contrato; prazo pela equipe.
6. **Melhorias do `/replica-entrepreneur`:** depois que ele rodar. O app
   original ainda não tem avaliações, então a pesquisa vai olhar os
   concorrentes e o que empreiteiros reclamam de apps de orçamento.
