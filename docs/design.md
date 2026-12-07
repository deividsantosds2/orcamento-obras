# Design: app de orçamento da empreiteira

Decisão do dono: sem preocupação com fontes e cores. O app deve ser **claro,
objetivo, funcional e profissional**. Nada de identidade elaborada.

## Regras
- **Fonte do sistema** (San Francisco no iPhone, Roboto no Android). Sem fonte própria.
- **Cores:** fundo branco, texto quase preto (#111827), cinza para texto de apoio (#4B5563),
  linhas #E5E7EB, **uma cor de ação: azul #1D4ED8** (botões, links, item selecionado).
  Vermelho #B91C1C só para apagar e erro; verde #15803D só para "aprovado".
  Modo escuro segue o celular, com as mesmas funções de cor.
  Contraste mínimo 4,5:1 em todo texto (WCAG AA).
- **Tamanhos:** título da tela 22, texto 16, apoio 14, nunca menor que 13.
  Valores em R$ alinhados à direita, com números de largura fixa (tabular).
- **Toque:** alvo mínimo de 44 × 44 pt. Uma ação principal por tela, num botão
  fixo no rodapé.
- **Espaçamento:** múltiplos de 8 (8, 16, 24). Margem lateral 16.
- **Componentes:** os nativos do sistema sempre que existirem (lista, folha que
  sobe de baixo, seletor de data, compartilhar, alerta de confirmação). Sem
  ilustrações, sem sombras pesadas, cantos 8.
- **Ícones:** um conjunto aberto (Ionicons, já incluso no Expo), linha simples.
- **Textos:** frases curtas, verbo no início ("Adicionar serviço", "Enviar
  orçamento"). Números no formato brasileiro (1.234,56; 12,35 m²).
- **PDF:** preto e cinza com o nome e a logo da empresa no topo. Tabela por
  etapa, total em destaque, condição de pagamento, observações e duas
  assinaturas. Sem marca d'água.
