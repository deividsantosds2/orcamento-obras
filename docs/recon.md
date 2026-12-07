# Mapa de recon: Obra Certa: Orçamento de Obra (iOS)

Escopo: só a parte de **orçamento** (tipos de serviço, etapas, catálogo e
composições, preços de material e mão de obra, perda e BDI, clientes,
calculadoras, PDF e envio). Ficam fora: obra, cronograma, medição, diário,
cobrança e financeiro.
Para: uso interno de uma empreiteira de construção civil.
Data: 2026-12-06 (v3, com 16 prints do app)

> **Fontes.** Ficha pública da App Store e 16 prints feitos por você no app
> (versão 1.9.1). Telas vistas estão marcadas *(visto)*, o resto ainda é
> inferido. Os prints ficam em `replica/screens/` só como referência e nunca
> vão para o clone. Nomes de serviços, preços e coeficientes que aparecem
> nos prints são dados do Obra Certa: servem para entender a estrutura, não
> para copiar.

## Fontes

| # | fonte | URL | notas |
| --- | --- | --- | --- |
| 1 | ficha na App Store (BR) | https://apps.apple.com/br/app/obra-certa-or%C3%A7amento-de-obra/id6837553236 | descrição completa, compras no app, versão 1.9.1 |
| 2 | API pública de busca da Apple | https://itunes.apple.com/lookup?id=6837553236&country=br | metadados, notas da versão |
| 3 | prints do seu teste, lote 1 | `replica/screens/` | novo orçamento (2), detalhe vazio, detalhe com 1 serviço, aviso de PDF, PDF |
| 4 | prints do seu teste, lote 2 | `replica/screens/` | "Qual serviço?" (5), perda/margem/condições, catálogo de serviços, meus preços, calculadoras de obra, calculadora de material |

Fatos da ficha: Miber Sistemas Ltda, iOS 15+, só português, grátis com
Premium a R$ 15,90/mês ou R$ 129,90/ano, 0 avaliações, versão 1.9.1 de
29/11/2026. Sem login: os dados ficam no aparelho, então não há termos de
conta que impeçam o estudo.

## Ciclo principal

Escolher o tipo de serviço, preencher cliente e local, lançar os serviços
com a medida em cada etapa e mandar o PDF pro cliente pelo WhatsApp. Por
trás, cada serviço é uma **composição** (material + horas de mão de obra por
função, por unidade de medida) precificada com a tabela de preços da
empresa.

## O que os prints mostraram

**Lote 1**
- **13 tipos de serviço**: Pedreiro, Pintor, Eletricista, Encanador,
  Gesseiro, Piscina, Telhado e calhas, Fundação e área externa, Empreitada
  (só mão de obra), Demolição e remoção, Pisos e revestimentos,
  Impermeabilização, Isolamento termoacústico.
- **Orçamento dividido em etapas**, cada uma com serviços e subtotal;
  "Serviço avulso" faz um orçamento sem etapas.
- `Seu custo = Material + Mão de obra`; `Total = Seu custo + Margem`.
  Material pode ficar "por conta do cliente".
- Validade padrão de 15 dias, numeração `AAAA-NNNN`, equipe opcional para
  estimar o prazo em dias de 8 h.

**Lote 2**
- **Perda vale só para material** ("Perda de material: quebra e recorte").
  **A margem é o BDI** ("Margem (BDI): lucro + despesa"). Os dois são
  definidos por orçamento ("Vale só pra este orçamento"), com padrão de 10%
  e 0%.
- O mesmo painel tem **Condição de pagamento** (texto livre, ex.: "20%
  entrada e restante conforme evolução de etapas") e **Observações do
  orçamento**.
- **Composição de serviço** (visto na calculadora de material): cada serviço
  tem uma lista de insumos com quantidade por unidade de medida, mais as
  **horas de mão de obra por função** (ex.: pedreiro e servente). Tem também
  um **texto de premissas** (espessura da parede, junta, traço, o que não
  inclui).
- **Mão de obra é cobrada por hora e por função** (armador, azulejista,
  carpinteiro, etc.) e também há **diárias** (ajudante...).
- **Preço de referência x preço ajustado**: o app vem com preços de
  referência; cada linha mostra "referência — toque pra ajustar" até você
  mudar.
- **Catálogo editável**: tela própria com a contagem de itens de cada
  composição ("6 itens · por m²"), toque para abrir e botão "Novo serviço".
- **Unidades de medida**: m², m, m³, kg, un.
- **Calculadora de material** arredonda para a **unidade de compra** (1 m²
  de alvenaria → 1 saco de cimento de 50 kg, 14 blocos). As horas aparecem
  com uma casa (0,85 h aparece como "0,8 h", mas o valor em R$ usa 0,85).
- **"Não sei a medida — calcular"**: atalho da medida para as
  **calculadoras de obra** (Concreto, Parede, Piso, Tinta...), que calculam
  por medidas (comprimento × largura × espessura) ou por volume, com traço e
  perda próprios.
- **Preço na lista "Qual serviço?" é 8,33% maior** que o preço do mesmo
  serviço no "Catálogo de serviços", em todos os 6 serviços comparados
  (fator 1,0833). A causa não está clara: pode ser a perda de 10% aplicada só
  ao material, um ajuste do orçamento aberto ou outro fator. **Confirmar no
  app** (ver o fim do documento).

## Telas

| ID | tela | como se chega | propósito | componentes principais | estados |
| --- | --- | --- | --- | --- | --- |
| S01 | Início | abrir o app | resumo e atalhos | cards, abas | *(inf.)* |
| S02 | Orçamentos | aba | lista de orçamentos | busca, filtro por status, linha (cliente, valor, status, validade) | *(inf.)* |
| S03 | Detalhe do orçamento | "Lançar os serviços" em S04 / S02 | etapas, serviços e totais | título "Orçamento AAAA-NNNN", lápis, "…"; cards de etapa (nome, nº de serviços, subtotal, "…", "+ Adicionar serviço"); "+ Nova etapa"; totais (Material, Mão de obra, Seu custo, Margem %, TOTAL PRO CLIENTE); dica; barra fixa "PDF" + "Enviar pro cliente" | etapas vazias, com 1 serviço, material do cliente *(visto)* |
| S04 | Novo orçamento | S01/S02 | como começar e dados | "Partir de um modelo", "Serviço avulso", chips de tipo, equipe, cliente, título, local, "Válido até", painel S08, botão fixo "Lançar os serviços" | vazio de modelos, preenchido *(visto)* |
| S05 | Qual serviço? | "+ Adicionar serviço" | escolher o serviço | folha que sobe de baixo (com puxador), título, busca, chips de tipo com rolagem lateral, lista: nome, preço / unidade, botão "+" | lista por tipo *(visto)* |
| S06 | Medida do serviço | "+" em S05 / "…" de um item | quantidade | campo com unidade, "Não sei a medida — calcular" *(inf. pela S15)* | *(não visto)* |
| S07 | Meus preços | menu/ajustes | preço de material e de mão de obra | ícones no topo (filtro, reajuste, planilha), busca "material ou serviço", abas Material / Mão de obra, linha: nome, "referência — toque pra ajustar", R$ / h; botão "+" flutuante | aba Mão de obra *(visto)* |
| S08 | Perda, margem e condições | interruptor em S04 | parâmetros do orçamento | "Vale só pra este orçamento"; Perda de material %, Margem (BDI) % com textos de ajuda; Condição de pagamento; Observações | aberto, editando *(visto)* |
| S09 | Modelos | S04 | orçamentos reaproveitáveis | lista | vazio *(visto em S04)* |
| S10 | Clientes | aba / S04 | cadastro | lista, busca, folha modal, importar da agenda | *(inf.)* |
| S11 | Aparência do PDF | ajustes | logo, cor, estilo | prévia, estilos, cor, logo | *(inf.)* |
| S12 | PDF e envio | S03 | ver e mandar | PDF em tela cheia, compartilhar com texto pronto "Orçamento AAAA-NNNN —" | *(visto)* |
| S13 | Cotação de material | "…" de S03 | pedir preço a lojas | lista, lojas, WhatsApp | *(inf.)* |
| S14 | Aceite do cliente | "…" de S03 | assinatura na tela | campo de assinatura | *(inf.)* |
| S15 | Calculadora de material | menu | material e mão de obra de um serviço, sem orçamento | chips de tipo, seletor de serviço, Medida com unidade, "Não sei a medida — calcular", controle deslizante de perda, caixa de premissas, "VOCÊ VAI PRECISAR DE" (insumo, quantidade na unidade de compra, R$; funções em h, R$), quadro Material / Mão de obra | preenchido *(visto)* |
| S16 | Relatórios | menu | fechamento, serviços mais orçados | números | *(inf.)* |
| S17 | Ajustes | aba | empresa, backup, lembretes | formulário | *(inf.)* |
| S18 | Catálogo de serviços | menu | ver e editar composições | busca, chips de tipo, linha: nome, "N itens · por unidade", preço / unidade, seta; botão "+ Novo serviço" | Pedreiro *(visto)* |
| S19 | Calculadoras de obra | S15 "Não sei a medida" / menu | calcular quantidade por dimensões | chips (Concreto, Parede, Piso, Tinta...), traço (lista), "Pelas medidas" / "Volume em m³", Comprimento, Largura, Espessura com dica, Perda %, "Preencha as medidas pra ver o resultado." | vazio *(visto)* |
| S20 | Detalhe da composição | toque em S18 | editar insumos, horas e premissas | *(não visto)* | — |

Fora do escopo: aviso "assista a um anúncio" (visto), Premium, custos,
cronograma, lucro, obra, medição, diário e cobrança.

## Conteúdo do PDF (visto)

Faixa com empresa e telefone e o tipo do orçamento; título; quadro do
cliente (nome, local, Nº, emissão, validade); serviços agrupados por etapa
com subtotal (Serviço | Qtd | Un | Valor); Subtotal e Total; observação
automática se o material é do cliente; duas linhas de assinatura; rodapé
com paginação. Condição de pagamento e observações devem entrar no PDF
(*inferido* pela S08). O seu PDF terá layout e textos próprios.

## Fluxos

```
F01 Montar um orçamento e mandar no WhatsApp            (o ciclo principal)
    S01 -> S04 (tipo, cliente, local, validade, S08) -> "Lançar os serviços"
        -> S03 -> "+ Adicionar serviço" -> S05 (busca/chip, "+") -> S06 -> S03
        [repete] -> "Enviar pro cliente" -> S12 -> WhatsApp
    cliques no caminho feliz, 1 serviço: ~9 (estimado)
    borda: etapa vazia, medida decimal com vírgula, medida desconhecida
           (vai para S19), material do cliente x incluso, serviço sem preço
           ajustado (usa referência)

F02 Ajustar preços da empresa
    S07 -> aba Material ou Mão de obra -> tocar na linha -> novo preço
    efeito: deixa de ser "referência"; rascunhos reajustam, enviados não
    reajuste em lote pelo ícone de tendência (Premium no original)

F03 Criar ou editar um serviço próprio
    S18 -> "+ Novo serviço" | tocar num serviço -> S20 (insumos, horas por
    função, unidade, premissas)

F04 Calcular material sem orçamento
    S15 -> tipo -> serviço -> medida (ou S19) -> perda -> lista de compra

F05 Calcular uma medida
    S19 -> calculadora -> dimensões -> resultado -> volta para S06/S15 *(inf.)*

F06 Reaproveitar     S03 "…" -> duplicar | modelo ; S04 -> "Partir de um modelo"
F07 Cotar material   S03 "…" -> S13 -> lojas -> WhatsApp
F08 Cliente aprova   S03 "…" -> S14 -> assinatura -> "aprovado"
F09 Cadastrar cliente  S04 | S10 -> folha modal | importar da agenda
F10 Personalizar o PDF S11 -> logo, cor, estilo
```

## Componentes

| componente | variantes | estados | usado em |
| --- | --- | --- | --- |
| Cabeçalho | voltar, título grande, ações por ícone | título truncado | todas |
| Rótulo de seção | caixa alta pequena | — | S04, S15 |
| Busca | campo largo com lupa | vazia | S05, S07, S18 |
| Chips de tipo de serviço | com ícone, rolagem lateral | selecionado (cheio), normal | S04, S05, S15, S18, S19 |
| Abas sublinhadas | Material / Mão de obra | ativa | S07 |
| Controle segmentado | "Pelas medidas" / "Volume em m³" | ativo com check | S19 |
| Linha de catálogo | nome, subtítulo, preço / unidade, "+" ou seta | — | S05, S18, S07 |
| Linha de opção em cartão | ícone, título, subtítulo, seta ou interruptor | — | S04 |
| Interruptor | — | ligado (abre painel), desligado | S04, S08 |
| Campo com rótulo flutuante | texto, número com sufixo (%, m²), data, lista, área de texto | vazio, preenchido, foco (borda colorida) | S04, S08, S15, S19 |
| Texto de ajuda sob o campo | — | — | S08, S19 |
| Controle deslizante | perda % | — | S15 |
| Caixa de informação | ícone "i" + premissas | — | S15 |
| Linha de quantitativo | ícone (material ou pessoa), nome, quantidade, R$ | — | S15 |
| Cartão de etapa | nome, contagem, subtotal, "…", "+ Adicionar serviço" | vazia, com itens | S03 |
| Quadro de totais | linhas, separador, total grande | material do cliente | S03, S15 |
| Botão flutuante | "+ Novo serviço", "+" | — | S07, S18 |
| Folha que sobe de baixo | com puxador | — | S05, cadastros |
| Barra de ações fixa | secundário + primário | — | S03 |
| Modal centralizado | ícone, título, texto, ações | — | aviso de PDF |
| Estado vazio | texto de orientação | — | S04, S19 |

## Modelo de dados inferido

```
Empresa      nome, telefone, documento, logo, cor, estilo_pdf,
             perda_padrao_pct (10), bdi_padrao_pct (0), validade_padrao_dias (15),
             condicao_pagamento_padrao (inf.)
             confiança: alta para os padrões vistos

Cliente      id, nome, telefone, email, endereço           confiança: média

TipoServico  id, nome, ícone, ordem    (13 no original)    confiança: alta
EtapaPadrao  tipo_servico_id, nome, ordem                  confiança: média

Insumo       id, nome, unidade_uso (kg, m³, un...), unidade_compra (saco 50 kg),
             fator_compra, preco, preco_referencia, ajustado (bool)
             evidência: S15 (saco, un, m³), S07 ("referência — toque pra ajustar")
             confiança: alta

FuncaoMaoObra id, nome (pedreiro, servente, armador...), preco_hora,
             preco_referencia, ajustado (bool)
             evidência: S07, S15                            confiança: alta
Diaria       id, nome, preco_dia   (ou FuncaoMaoObra com unidade "dia")
             evidência: S07 "Diária de ajudante"           confiança: média

Servico      id, tipo_servico_id, nome, unidade (m², m, m³, kg, un),
             premissas (texto), proprio (bool)
             evidência: S05, S15, S18 ("+ Novo serviço")   confiança: alta

ComposicaoItem servico_id, (insumo_id | funcao_id), quantidade_por_unidade
             evidência: S15 (insumos + horas), S18 ("6 itens")   confiança: alta

Orcamento    id, numero (AAAA-NNNN), cliente_id, titulo, local_obra,
             tipo_servico_id, avulso, equipe (opcional), emissao, valido_ate,
             perda_pct, bdi_pct, material_por_conta (empresa | cliente),
             condicao_pagamento, observacoes, status, total, assinatura
             evidência: S04, S08, S03, PDF                 confiança: alta

Etapa        id, orcamento_id, nome, ordem                  confiança: alta
ItemOrcamento id, etapa_id, servico_id, quantidade, + snapshot dos itens da
             composição e preços usados                    confiança: alta
Modelo       id, nome, etapas e itens                      confiança: alta
```

Relações: TipoServico 1-n Servico; Servico 1-n ComposicaoItem; ComposicaoItem
n-1 Insumo ou FuncaoMaoObra; Cliente 1-n Orcamento; Orcamento 1-n Etapa;
Etapa 1-n ItemOrcamento.

Cálculo:
```
por unidade de serviço:
  material_un    = Σ qtd_insumo × preço_insumo
  mao_obra_un    = Σ horas_função × preço_hora_função
por item:
  material       = material_un × quantidade × (1 + perda)   (perda só no material: visto)
  mao_de_obra    = mao_obra_un × quantidade
orçamento:
  seu_custo      = Σ material (ou 0 se for do cliente) + Σ mão de obra   (visto)
  bdi            = seu_custo × bdi_pct                       (visto)
  total          = seu_custo + bdi                           (visto)
calculadora (S15): a quantidade de compra é arredondada para cima
  (saco, unidade) e o custo usa a quantidade arredondada     (visto)
prazo_dias = Σ horas / (8 × pessoas da equipe)               (inferido)
```
Exemplo conferido na S15, 1 m² de alvenaria com perda de 10%: 14 blocos
(≈12,5 × 1,1, arredondado para cima), material R$ 97,52 (soma das 5
linhas), mão de obra R$ 39,10 (0,85 h × R$ 28 + 0,85 h × R$ 18).

## Matriz de funcionalidades

Ver `features.csv`. No escopo: must 15, should 18, could 8. Skip 13 (10 fora do escopo escolhido, 2 de monetização, 1 dado próprio do app).

## Fora do escopo (não pode ou não deve ser clonado)

- **O conteúdo do catálogo do Obra Certa**: nomes e lista de serviços,
  coeficientes, premissas e preços de referência. É dado próprio do app,
  mesmo aparecendo nos seus prints. Monte a sua base com o SINAPI (público,
  da Caixa) e com os preços e a produtividade que a sua equipe pratica.
  Bases como a TCPO são licenciadas.
- Textos, ícones, nome, cores e layout do app e do PDF.
- Obra, cronograma, medição, diário, cobrança, Pix e financeiro.
- Premium, anúncios e vídeo para liberar o PDF.

## Tamanho

Telas 20 (13 vistas), fluxos 10, entidades 13.

Partes difíceis:
1. **A base de composições**: serviços por tipo, insumos e horas por função
   por unidade, premissas e preços. Trabalho de engenharia e de dados que
   define se o orçamento sai certo. Uma importação do SINAPI encurta muito.
2. **O motor de cálculo**: perda só no material, BDI sobre o custo, unidade
   de uso x unidade de compra, snapshot de preços no orçamento enviado.
3. **O PDF** com etapas, totais, condição de pagamento e assinaturas.

Decisão para o `/replica-architect`: só celular e offline, como o original,
ou na nuvem, para a equipe toda usar o mesmo catálogo e os mesmos preços.

Tamanho: **M** (algumas semanas) para must + should. A base de composições é
o que mais pode atrasar.

## Pendências (não bloqueiam o próximo passo)

1. **Fator de 8,33%** entre o preço da lista "Qual serviço?" e o do
   "Catálogo de serviços". Teste: abra um serviço no catálogo (S20) e veja
   quanto é material e quanto é mão de obra; ou mude a perda de um orçamento
   para 0% e veja se o preço da lista muda.
2. **A tela de medida** depois do "+" em "Qual serviço?" (S06).
3. **O detalhe de uma composição** (S20): como se editam insumos e horas.
