-- Banco local do app (SQLite via expo-sqlite). Um aparelho = uma empresa.
-- Convenções:
--   id         TEXT uuid gerado no app (expo-crypto randomUUID)
--   *_em       TEXT ISO 8601 em UTC ('2026-12-06T17:22:49Z')
--   datas      TEXT 'AAAA-MM-DD' (validade, emissão: datas de calendário, sem fuso)
--   dinheiro   INTEGER em centavos (moeda sempre BRL, sem coluna de moeda)
--   percentual INTEGER em centésimos de ponto (10% = 1000, 8,5% = 850)
--   quantidade REAL (coeficientes e medidas; arredondamento só na exibição e na compra)
PRAGMA foreign_keys = ON;

CREATE TABLE empresa (
  id                     TEXT PRIMARY KEY CHECK (id = 'empresa'),   -- linha única
  nome                   TEXT NOT NULL DEFAULT '',
  documento              TEXT,                                      -- CNPJ ou CPF
  telefone               TEXT,
  email                  TEXT,
  endereco               TEXT,
  logo_arquivo           TEXT,                                      -- caminho no aparelho
  cor_pdf                TEXT NOT NULL DEFAULT '#1F4E79',
  estilo_pdf             TEXT NOT NULL DEFAULT 'padrao',
  perda_padrao_pct       INTEGER NOT NULL DEFAULT 1000 CHECK (perda_padrao_pct BETWEEN 0 AND 10000),
  bdi_padrao_pct         INTEGER NOT NULL DEFAULT 0    CHECK (bdi_padrao_pct BETWEEN 0 AND 20000),
  validade_padrao_dias   INTEGER NOT NULL DEFAULT 15   CHECK (validade_padrao_dias > 0),
  condicao_pagamento_padrao TEXT,
  observacoes_padrao     TEXT,
  horas_por_dia          REAL NOT NULL DEFAULT 8 CHECK (horas_por_dia > 0),
  uf_referencia          TEXT,                                      -- UF da base SINAPI usada
  proximo_numero         INTEGER NOT NULL DEFAULT 1,                -- sequência do ano corrente
  ano_numeracao          INTEGER NOT NULL DEFAULT 2026,
  criado_em              TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%SZ','now')),
  atualizado_em          TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%SZ','now'))
);

CREATE TABLE cliente (
  id            TEXT PRIMARY KEY,
  nome          TEXT NOT NULL CHECK (length(trim(nome)) > 0),
  telefone      TEXT,
  email         TEXT,
  documento     TEXT,
  endereco      TEXT,
  observacoes   TEXT,
  arquivado     INTEGER NOT NULL DEFAULT 0 CHECK (arquivado IN (0,1)),
  criado_em     TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%SZ','now')),
  atualizado_em TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%SZ','now'))
);
CREATE INDEX cliente_nome ON cliente (nome COLLATE NOCASE);

-- Tipos de serviço (Pedreiro, Pintor...) e as etapas que um orçamento novo já traz.
CREATE TABLE tipo_servico (
  id        TEXT PRIMARY KEY,
  nome      TEXT NOT NULL UNIQUE,
  icone     TEXT NOT NULL,
  ordem     INTEGER NOT NULL DEFAULT 0,
  so_mao_de_obra INTEGER NOT NULL DEFAULT 0 CHECK (so_mao_de_obra IN (0,1)),  -- "Empreitada"
  ativo     INTEGER NOT NULL DEFAULT 1 CHECK (ativo IN (0,1))
);

CREATE TABLE etapa_padrao (
  id               TEXT PRIMARY KEY,
  tipo_servico_id  TEXT NOT NULL REFERENCES tipo_servico(id) ON DELETE CASCADE,
  nome             TEXT NOT NULL,
  ordem            INTEGER NOT NULL DEFAULT 0
);
CREATE INDEX etapa_padrao_tipo ON etapa_padrao (tipo_servico_id, ordem);

-- Materiais. Uso = unidade da composição (kg); compra = unidade da loja (saco de 50 kg).
CREATE TABLE insumo (
  id                   TEXT PRIMARY KEY,
  nome                 TEXT NOT NULL,
  unidade_uso          TEXT NOT NULL,                 -- kg, m³, un, L, m...
  unidade_compra       TEXT NOT NULL,                 -- sc, un, m³, lata...
  fator_compra         REAL NOT NULL DEFAULT 1 CHECK (fator_compra > 0),  -- 50 = 1 sc tem 50 kg
  preco_compra_cent    INTEGER NOT NULL DEFAULT 0 CHECK (preco_compra_cent >= 0), -- preço da unidade de compra
  preco_referencia_cent INTEGER,                      -- da base de referência (SINAPI); NULL se criado pela empresa
  ajustado             INTEGER NOT NULL DEFAULT 0 CHECK (ajustado IN (0,1)),
  fonte                TEXT NOT NULL DEFAULT 'empresa' CHECK (fonte IN ('sinapi','empresa')),
  codigo_fonte         TEXT,                          -- código SINAPI, se houver
  arquivado            INTEGER NOT NULL DEFAULT 0 CHECK (arquivado IN (0,1)),
  criado_em            TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%SZ','now')),
  atualizado_em        TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%SZ','now'))
);
CREATE INDEX insumo_nome ON insumo (nome COLLATE NOCASE);

-- Mão de obra por função: preço por hora ou por diária.
CREATE TABLE funcao_mao_obra (
  id                    TEXT PRIMARY KEY,
  nome                  TEXT NOT NULL,
  unidade               TEXT NOT NULL DEFAULT 'h' CHECK (unidade IN ('h','dia')),
  preco_cent            INTEGER NOT NULL DEFAULT 0 CHECK (preco_cent >= 0),
  preco_referencia_cent INTEGER,
  ajustado              INTEGER NOT NULL DEFAULT 0 CHECK (ajustado IN (0,1)),
  fonte                 TEXT NOT NULL DEFAULT 'empresa' CHECK (fonte IN ('sinapi','empresa')),
  codigo_fonte          TEXT,
  arquivado             INTEGER NOT NULL DEFAULT 0 CHECK (arquivado IN (0,1)),
  criado_em             TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%SZ','now')),
  atualizado_em         TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%SZ','now'))
);
CREATE INDEX funcao_nome ON funcao_mao_obra (nome COLLATE NOCASE);

-- Serviço do catálogo e a sua composição por unidade de medida.
CREATE TABLE servico (
  id               TEXT PRIMARY KEY,
  tipo_servico_id  TEXT NOT NULL REFERENCES tipo_servico(id) ON DELETE RESTRICT,
  nome             TEXT NOT NULL,
  unidade          TEXT NOT NULL CHECK (unidade IN ('m²','m','m³','kg','un','vb')),
  premissas        TEXT,
  fonte            TEXT NOT NULL DEFAULT 'empresa' CHECK (fonte IN ('sinapi','empresa')),
  codigo_fonte     TEXT,
  arquivado        INTEGER NOT NULL DEFAULT 0 CHECK (arquivado IN (0,1)),
  criado_em        TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%SZ','now')),
  atualizado_em    TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%SZ','now'))
);
CREATE INDEX servico_tipo ON servico (tipo_servico_id, nome COLLATE NOCASE);

CREATE TABLE composicao_item (
  id                 TEXT PRIMARY KEY,
  servico_id         TEXT NOT NULL REFERENCES servico(id) ON DELETE CASCADE,
  insumo_id          TEXT REFERENCES insumo(id) ON DELETE RESTRICT,
  funcao_id          TEXT REFERENCES funcao_mao_obra(id) ON DELETE RESTRICT,
  quantidade_por_un  REAL NOT NULL CHECK (quantidade_por_un > 0), -- em unidade_uso do insumo, ou h/dia da função
  ordem              INTEGER NOT NULL DEFAULT 0,
  CHECK ((insumo_id IS NULL) <> (funcao_id IS NULL))             -- exatamente um dos dois
);
CREATE INDEX composicao_servico ON composicao_item (servico_id, ordem);
CREATE INDEX composicao_insumo ON composicao_item (insumo_id);
CREATE INDEX composicao_funcao ON composicao_item (funcao_id);
CREATE UNIQUE INDEX composicao_sem_repetir ON composicao_item (servico_id, coalesce(insumo_id, funcao_id));

CREATE TABLE orcamento (
  id                  TEXT PRIMARY KEY,
  numero              TEXT NOT NULL UNIQUE,              -- 'AAAA-NNNN'
  cliente_id          TEXT REFERENCES cliente(id) ON DELETE RESTRICT,
  tipo_servico_id     TEXT REFERENCES tipo_servico(id) ON DELETE SET NULL,
  titulo              TEXT,
  local_obra          TEXT,
  avulso              INTEGER NOT NULL DEFAULT 0 CHECK (avulso IN (0,1)),
  equipe_pessoas      INTEGER CHECK (equipe_pessoas IS NULL OR equipe_pessoas > 0),
  emissao             TEXT NOT NULL,                     -- 'AAAA-MM-DD'
  valido_ate          TEXT NOT NULL,
  perda_pct           INTEGER NOT NULL CHECK (perda_pct BETWEEN 0 AND 10000),
  bdi_pct             INTEGER NOT NULL CHECK (bdi_pct BETWEEN 0 AND 20000),
  material_por_conta  TEXT NOT NULL DEFAULT 'empresa' CHECK (material_por_conta IN ('empresa','cliente')),
  condicao_pagamento  TEXT,
  observacoes         TEXT,
  status              TEXT NOT NULL DEFAULT 'rascunho'
                      CHECK (status IN ('rascunho','enviado','aprovado','recusado')),
  -- totais congelados ao enviar; em rascunho são recalculados a cada mudança
  material_cent       INTEGER NOT NULL DEFAULT 0,
  mao_obra_cent       INTEGER NOT NULL DEFAULT 0,
  bdi_cent            INTEGER NOT NULL DEFAULT 0,
  total_cent          INTEGER NOT NULL DEFAULT 0,
  horas_totais        REAL NOT NULL DEFAULT 0,
  enviado_em          TEXT,
  aprovado_em         TEXT,
  assinatura_arquivo  TEXT,
  criado_em           TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%SZ','now')),
  atualizado_em       TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%SZ','now')),
  CHECK (valido_ate >= emissao),
  CHECK (status <> 'aprovado' OR aprovado_em IS NOT NULL)
);
-- "vencido" não é guardado: é status 'enviado' com valido_ate < hoje.
CREATE INDEX orcamento_lista   ON orcamento (status, criado_em DESC);
CREATE INDEX orcamento_cliente ON orcamento (cliente_id);
CREATE INDEX orcamento_validade ON orcamento (valido_ate) WHERE status = 'enviado';

CREATE TABLE etapa (
  id            TEXT PRIMARY KEY,
  orcamento_id  TEXT NOT NULL REFERENCES orcamento(id) ON DELETE CASCADE,
  nome          TEXT NOT NULL,
  ordem         INTEGER NOT NULL DEFAULT 0
);
CREATE INDEX etapa_orcamento ON etapa (orcamento_id, ordem);

-- Item lançado. Guarda o nome e a unidade do serviço no momento do lançamento,
-- para o orçamento não mudar se o catálogo mudar.
CREATE TABLE item_orcamento (
  id             TEXT PRIMARY KEY,
  etapa_id       TEXT NOT NULL REFERENCES etapa(id) ON DELETE CASCADE,
  servico_id     TEXT REFERENCES servico(id) ON DELETE SET NULL,
  nome           TEXT NOT NULL,
  unidade        TEXT NOT NULL,
  quantidade     REAL NOT NULL CHECK (quantidade > 0),
  premissas      TEXT,
  ordem          INTEGER NOT NULL DEFAULT 0,
  material_cent  INTEGER NOT NULL DEFAULT 0,   -- já com perda
  mao_obra_cent  INTEGER NOT NULL DEFAULT 0,
  horas          REAL NOT NULL DEFAULT 0
);
CREATE INDEX item_etapa ON item_orcamento (etapa_id, ordem);
CREATE INDEX item_servico ON item_orcamento (servico_id);

-- Cópia da composição e dos preços usados no item (o "snapshot").
-- Rascunho: refeito quando um preço muda. Enviado/aprovado: nunca muda.
CREATE TABLE item_insumo (
  id                 TEXT PRIMARY KEY,
  item_id            TEXT NOT NULL REFERENCES item_orcamento(id) ON DELETE CASCADE,
  tipo               TEXT NOT NULL CHECK (tipo IN ('material','mao_de_obra')),
  insumo_id          TEXT REFERENCES insumo(id) ON DELETE SET NULL,
  funcao_id          TEXT REFERENCES funcao_mao_obra(id) ON DELETE SET NULL,
  nome               TEXT NOT NULL,
  unidade            TEXT NOT NULL,
  quantidade_por_un  REAL NOT NULL,
  fator_compra       REAL NOT NULL DEFAULT 1,
  unidade_compra     TEXT,
  preco_cent         INTEGER NOT NULL           -- por unidade de compra (material) ou por h/dia
);
CREATE INDEX item_insumo_item ON item_insumo (item_id);

CREATE TABLE modelo (
  id              TEXT PRIMARY KEY,
  nome            TEXT NOT NULL,
  tipo_servico_id TEXT REFERENCES tipo_servico(id) ON DELETE SET NULL,
  avulso          INTEGER NOT NULL DEFAULT 0 CHECK (avulso IN (0,1)),
  conteudo        TEXT NOT NULL,                -- JSON: [{etapa, itens:[{servico_id, quantidade}]}]
  criado_em       TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%SZ','now')),
  atualizado_em   TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%SZ','now'))
);

CREATE TABLE loja (
  id         TEXT PRIMARY KEY,
  nome       TEXT NOT NULL,
  whatsapp   TEXT NOT NULL,
  criado_em  TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%SZ','now'))
);

CREATE TABLE lembrete (
  id              TEXT PRIMARY KEY,
  orcamento_id    TEXT NOT NULL REFERENCES orcamento(id) ON DELETE CASCADE,
  tipo            TEXT NOT NULL CHECK (tipo IN ('vencendo')),
  dispara_em      TEXT NOT NULL,
  notificacao_id  TEXT,                         -- id da notificação local agendada
  UNIQUE (orcamento_id, tipo)
);

CREATE TABLE migracao (versao INTEGER PRIMARY KEY, aplicada_em TEXT NOT NULL);
INSERT INTO migracao VALUES (1, strftime('%Y-%m-%dT%H:%M:%SZ','now'));
INSERT INTO empresa (id) VALUES ('empresa');
