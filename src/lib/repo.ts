// Acesso ao banco local. Recebe qualquer banco com a interface abaixo
// (expo-sqlite no app; node:sqlite nos testes).
import { SCHEMA_V1 } from './schema';
import * as seed from './seed';
import { calcularItem, totalizar, listaDeCompra, precoVendaItem, type LinhaComposicao, type Totais } from './calculo';
import { agoraUTC, hojeISO, somarDias } from './formato';

type Param = string | number | null;
export interface Db {
  execAsync(sql: string): Promise<void>;
  runAsync(sql: string, params: Param[]): Promise<unknown>;
  getAllAsync<T>(sql: string, params: Param[]): Promise<T[]>;
  getFirstAsync<T>(sql: string, params: Param[]): Promise<T | null>;
  withTransactionAsync(fn: () => Promise<void>): Promise<void>;
}

let gerarId: () => string = () => {
  throw new Error('gerador de id não configurado');
};
export function configurarIds(fn: () => string) {
  gerarId = fn;
}

// ---------- migração e base inicial ----------

export async function migrar(db: Db, agora = new Date()) {
  await db.execAsync('PRAGMA foreign_keys = ON;');
  const tem = await db.getFirstAsync<{ n: number }>("SELECT count(*) AS n FROM sqlite_master WHERE type='table' AND name='migracao'", []);
  if (!tem || tem.n === 0) {
    await db.withTransactionAsync(async () => {
      await db.execAsync(SCHEMA_V1);
      await db.runAsync('INSERT INTO migracao (versao, aplicada_em) VALUES (1, ?)', [agoraUTC()]);
      await db.runAsync("INSERT INTO empresa (id, ano_numeracao) VALUES ('empresa', ?)", [agora.getFullYear()]);
      await semear(db);
    });
  }
  const v = await db.getFirstAsync<{ v: number }>('SELECT max(versao) AS v FROM migracao', []);
  for (const m of MIGRACOES) {
    if ((v?.v ?? 1) >= m.versao) continue;
    await db.withTransactionAsync(async () => {
      await db.execAsync(m.sql);
      await db.runAsync('INSERT INTO migracao (versao, aplicada_em) VALUES (?, ?)', [m.versao, agoraUTC()]);
    });
  }
}

/** Mudanças no banco depois da versão 1. Nunca editar uma que já foi publicada: só acrescentar. */
const MIGRACOES = [
  { versao: 2, sql: 'CREATE TABLE IF NOT EXISTS config (chave TEXT PRIMARY KEY, valor TEXT);' },
];

export async function lerConfig(db: Db, chave: string): Promise<string | null> {
  return (await db.getFirstAsync<{ valor: string }>('SELECT valor FROM config WHERE chave=?', [chave]))?.valor ?? null;
}
export async function gravarConfig(db: Db, chave: string, valor: string) {
  await db.runAsync('INSERT INTO config (chave, valor) VALUES (?, ?) ON CONFLICT(chave) DO UPDATE SET valor=excluded.valor', [chave, valor]);
}

// ---------- backup ----------

/** Ordem em que as tabelas são gravadas na restauração (pais antes dos filhos). */
const TABELAS = ['empresa', 'cliente', 'tipo_servico', 'etapa_padrao', 'insumo', 'funcao_mao_obra', 'servico', 'composicao_item',
  'orcamento', 'etapa', 'item_orcamento', 'item_insumo', 'modelo', 'loja', 'lembrete', 'config'] as const;
const VERSAO_BACKUP = 1;

export type Backup = { app: 'orcamento-obras'; formato: number; banco: number; criado_em: string; tabelas: Record<string, Record<string, unknown>[]> };

export async function exportarDados(db: Db): Promise<Backup> {
  const tabelas: Backup['tabelas'] = {};
  for (const t of TABELAS) tabelas[t] = await db.getAllAsync<Record<string, unknown>>(`SELECT * FROM ${t}`, []);
  const v = await db.getFirstAsync<{ v: number }>('SELECT max(versao) AS v FROM migracao', []);
  return { app: 'orcamento-obras', formato: VERSAO_BACKUP, banco: v?.v ?? 1, criado_em: agoraUTC(), tabelas };
}

export function resumoBackup(b: Backup) {
  return { orcamentos: b.tabelas.orcamento?.length ?? 0, clientes: b.tabelas.cliente?.length ?? 0, criado_em: b.criado_em };
}

export function lerBackup(texto: string): Backup {
  let b: Backup;
  try { b = JSON.parse(texto); } catch { throw new Error('Arquivo inválido: não é um backup deste app.'); }
  if (!b || b.app !== 'orcamento-obras' || typeof b.tabelas !== 'object') throw new Error('Arquivo inválido: não é um backup deste app.');
  if (b.formato > VERSAO_BACKUP) throw new Error('Este backup é de uma versão mais nova do app. Atualize o app e tente de novo.');
  if (!Array.isArray(b.tabelas.empresa) || b.tabelas.empresa.length !== 1) throw new Error('Backup incompleto: faltam os dados da empresa.');
  return b;
}

/** Apaga tudo e grava o conteúdo do backup. Em caso de erro, nada muda. */
export async function restaurarDados(db: Db, b: Backup) {
  await db.withTransactionAsync(async () => {
    for (const t of [...TABELAS].reverse()) await db.runAsync(`DELETE FROM ${t}`, []);
    for (const t of TABELAS) {
      const linhas = b.tabelas[t] ?? [];
      if (!linhas.length) continue;
      const cols = new Set((await db.getAllAsync<{ name: string }>(`PRAGMA table_info(${t})`, [])).map((c) => c.name));
      for (const l of linhas) {
        const ks = Object.keys(l).filter((k) => cols.has(k));
        if (!ks.length) continue;
        await db.runAsync(`INSERT INTO ${t} (${ks.join(',')}) VALUES (${ks.map(() => '?').join(',')})`, ks.map((k) => l[k] as Param));
      }
    }
  });
}

async function semear(db: Db) {
  for (const t of seed.tipos) {
    await db.runAsync('INSERT INTO tipo_servico (id, nome, icone, ordem) VALUES (?,?,?,?)', [t.id, t.nome, t.icone, t.ordem]);
    let o = 0;
    for (const e of t.etapas) await db.runAsync('INSERT INTO etapa_padrao (id, tipo_servico_id, nome, ordem) VALUES (?,?,?,?)', [gerarId(), t.id, e, o++]);
  }
  for (const i of seed.insumos)
    await db.runAsync(
      "INSERT INTO insumo (id, nome, unidade_uso, unidade_compra, fator_compra, preco_compra_cent, preco_referencia_cent, fonte) VALUES (?,?,?,?,?,?,?,'empresa')",
      [i.id, i.nome, i.uso, i.compra, i.fator, i.preco, i.preco],
    );
  for (const f of seed.funcoes)
    await db.runAsync("INSERT INTO funcao_mao_obra (id, nome, unidade, preco_cent, preco_referencia_cent, fonte) VALUES (?,?,?,?,?,'empresa')", [f.id, f.nome, f.unidade, f.preco, f.preco]);
  for (const s of seed.servicos) {
    await db.runAsync('INSERT INTO servico (id, tipo_servico_id, nome, unidade, premissas) VALUES (?,?,?,?,?)', [s.id, s.tipo, s.nome, s.un, `${s.premissas} ${seed.AVISO_EXEMPLO}`]);
    let o = 0;
    for (const [ins, q] of s.mat) await db.runAsync('INSERT INTO composicao_item (id, servico_id, insumo_id, quantidade_por_un, ordem) VALUES (?,?,?,?,?)', [gerarId(), s.id, ins, q, o++]);
    for (const [fn, q] of s.mo) await db.runAsync('INSERT INTO composicao_item (id, servico_id, funcao_id, quantidade_por_un, ordem) VALUES (?,?,?,?,?)', [gerarId(), s.id, fn, q, o++]);
  }
}

// ---------- empresa ----------

export type Empresa = {
  nome: string; documento: string | null; telefone: string | null; email: string | null; endereco: string | null;
  perda_padrao_pct: number; bdi_padrao_pct: number; validade_padrao_dias: number;
  condicao_pagamento_padrao: string | null; observacoes_padrao: string | null;
};

export async function obterEmpresa(db: Db): Promise<Empresa> {
  const e = await db.getFirstAsync<Empresa>("SELECT * FROM empresa WHERE id='empresa'", []);
  if (!e) throw new Error('empresa não encontrada');
  return e;
}

export async function salvarEmpresa(db: Db, e: Empresa) {
  await db.runAsync(
    `UPDATE empresa SET nome=?, documento=?, telefone=?, email=?, endereco=?, perda_padrao_pct=?, bdi_padrao_pct=?,
     validade_padrao_dias=?, condicao_pagamento_padrao=?, observacoes_padrao=?, atualizado_em=? WHERE id='empresa'`,
    [e.nome.trim(), e.documento, e.telefone, e.email, e.endereco, e.perda_padrao_pct, e.bdi_padrao_pct, e.validade_padrao_dias, e.condicao_pagamento_padrao, e.observacoes_padrao, agoraUTC()],
  );
}

// ---------- clientes ----------

export type Cliente = { id: string; nome: string; telefone: string | null; endereco: string | null };

export async function listarClientes(db: Db, busca = ''): Promise<Cliente[]> {
  return db.getAllAsync<Cliente>(
    "SELECT id, nome, telefone, endereco FROM cliente WHERE arquivado=0 AND nome LIKE ? ORDER BY nome COLLATE NOCASE LIMIT 200",
    [`%${busca.trim()}%`],
  );
}

export async function salvarCliente(db: Db, c: { id?: string; nome: string; telefone?: string | null; endereco?: string | null }): Promise<string> {
  const nome = c.nome.trim();
  if (!nome) throw new Error('Informe o nome do cliente.');
  if (c.id) {
    await db.runAsync('UPDATE cliente SET nome=?, telefone=?, endereco=?, atualizado_em=? WHERE id=?', [nome, c.telefone ?? null, c.endereco ?? null, agoraUTC(), c.id]);
    return c.id;
  }
  const id = gerarId();
  await db.runAsync('INSERT INTO cliente (id, nome, telefone, endereco) VALUES (?,?,?,?)', [id, nome, c.telefone ?? null, c.endereco ?? null]);
  return id;
}

// ---------- catálogo ----------

export type Tipo = { id: string; nome: string; icone: string };
export async function listarTipos(db: Db): Promise<Tipo[]> {
  return db.getAllAsync<Tipo>('SELECT id, nome, icone FROM tipo_servico WHERE ativo=1 ORDER BY ordem, nome', []);
}

type LinhaDb = {
  servico_id: string; insumo_id: string | null; funcao_id: string | null; quantidade_por_un: number;
  nome: string; unidade: string; fator_compra: number; unidade_compra: string | null; preco_cent: number;
};

const SQL_LINHAS = `
  SELECT c.servico_id, c.insumo_id, c.funcao_id, c.quantidade_por_un,
         coalesce(i.nome, f.nome) AS nome,
         coalesce(i.unidade_uso, f.unidade) AS unidade,
         coalesce(i.fator_compra, 1) AS fator_compra,
         i.unidade_compra AS unidade_compra,
         coalesce(i.preco_compra_cent, f.preco_cent) AS preco_cent
  FROM composicao_item c
  LEFT JOIN insumo i ON i.id = c.insumo_id
  LEFT JOIN funcao_mao_obra f ON f.id = c.funcao_id`;

function paraLinha(l: LinhaDb): LinhaComposicao {
  return {
    tipo: l.insumo_id ? 'material' : 'mao_de_obra', nome: l.nome, unidade: l.unidade,
    quantidadePorUn: l.quantidade_por_un, fatorCompra: l.fator_compra, unidadeCompra: l.unidade_compra, precoCent: l.preco_cent,
  };
}

export type ServicoLista = { id: string; nome: string; unidade: string; tipo_servico_id: string; precoUnCent: number; itens: number };

/** Serviços com o preço por unidade (material com a perda informada + mão de obra, sem BDI). */
export async function listarServicos(db: Db, opts: { tipoId?: string | null; busca?: string; perdaPct: number; materialDoCliente?: boolean }): Promise<ServicoLista[]> {
  const params: Param[] = [`%${(opts.busca ?? '').trim()}%`];
  let filtro = '';
  if (opts.tipoId) { filtro = ' AND s.tipo_servico_id = ?'; params.push(opts.tipoId); }
  const servs = await db.getAllAsync<{ id: string; nome: string; unidade: string; tipo_servico_id: string }>(
    `SELECT s.id, s.nome, s.unidade, s.tipo_servico_id FROM servico s WHERE s.arquivado=0 AND s.nome LIKE ?${filtro} ORDER BY s.nome COLLATE NOCASE`,
    params,
  );
  if (!servs.length) return [];
  const linhas = await db.getAllAsync<LinhaDb>(`${SQL_LINHAS} WHERE c.servico_id IN (${servs.map(() => '?').join(',')}) ORDER BY c.ordem`, servs.map((s) => s.id));
  const por = new Map<string, LinhaComposicao[]>();
  for (const l of linhas) { const a = por.get(l.servico_id) ?? []; a.push(paraLinha(l)); por.set(l.servico_id, a); }
  return servs.map((s) => {
    const ls = por.get(s.id) ?? [];
    const r = calcularItem(ls, 1, opts.perdaPct, !!opts.materialDoCliente);
    return { ...s, precoUnCent: r.materialCent + r.maoObraCent, itens: ls.length };
  });
}

export type ServicoDetalhe = { id: string; nome: string; unidade: string; premissas: string | null; tipo: string; linhas: LinhaComposicao[] };
export async function obterServico(db: Db, id: string): Promise<ServicoDetalhe | null> {
  const s = await db.getFirstAsync<{ id: string; nome: string; unidade: string; premissas: string | null; tipo: string }>(
    'SELECT s.id, s.nome, s.unidade, s.premissas, t.nome AS tipo FROM servico s JOIN tipo_servico t ON t.id=s.tipo_servico_id WHERE s.id=?', [id]);
  if (!s) return null;
  const linhas = await db.getAllAsync<LinhaDb>(`${SQL_LINHAS} WHERE c.servico_id = ? ORDER BY c.ordem`, [id]);
  return { ...s, linhas: linhas.map(paraLinha) };
}

// ---------- preços ----------

export type Preco = { id: string; nome: string; unidade: string; preco_cent: number; preco_referencia_cent: number | null; ajustado: number };

export async function listarPrecos(db: Db, aba: 'material' | 'mao_de_obra', busca = ''): Promise<Preco[]> {
  const b = `%${busca.trim()}%`;
  if (aba === 'material')
    return db.getAllAsync<Preco>(
      'SELECT id, nome, unidade_compra AS unidade, preco_compra_cent AS preco_cent, preco_referencia_cent, ajustado FROM insumo WHERE arquivado=0 AND nome LIKE ? ORDER BY nome COLLATE NOCASE', [b]);
  return db.getAllAsync<Preco>(
    'SELECT id, nome, unidade, preco_cent, preco_referencia_cent, ajustado FROM funcao_mao_obra WHERE arquivado=0 AND nome LIKE ? ORDER BY nome COLLATE NOCASE', [b]);
}

/** Muda um preço e atualiza os orçamentos em rascunho que o usam. Devolve quantos rascunhos mudaram. */
export async function ajustarPreco(db: Db, aba: 'material' | 'mao_de_obra', id: string, precoCent: number, voltarReferencia = false): Promise<number> {
  let afetados: string[] = [];
  await db.withTransactionAsync(async () => {
    const tabela = aba === 'material' ? 'insumo' : 'funcao_mao_obra';
    const col = aba === 'material' ? 'preco_compra_cent' : 'preco_cent';
    if (voltarReferencia)
      await db.runAsync(`UPDATE ${tabela} SET ${col}=coalesce(preco_referencia_cent, ${col}), ajustado=0, atualizado_em=? WHERE id=?`, [agoraUTC(), id]);
    else await db.runAsync(`UPDATE ${tabela} SET ${col}=?, ajustado=1, atualizado_em=? WHERE id=?`, [precoCent, agoraUTC(), id]);
    const novo = await db.getFirstAsync<{ p: number }>(`SELECT ${col} AS p FROM ${tabela} WHERE id=?`, [id]);
    const colRef = aba === 'material' ? 'insumo_id' : 'funcao_id';
    const orcs = await db.getAllAsync<{ id: string }>(
      `SELECT DISTINCT o.id FROM item_insumo ii JOIN item_orcamento it ON it.id=ii.item_id JOIN etapa e ON e.id=it.etapa_id
       JOIN orcamento o ON o.id=e.orcamento_id WHERE ii.${colRef}=? AND o.status='rascunho'`, [id]);
    afetados = orcs.map((o) => o.id);
    await db.runAsync(
      `UPDATE item_insumo SET preco_cent=? WHERE ${colRef}=? AND item_id IN (
         SELECT it.id FROM item_orcamento it JOIN etapa e ON e.id=it.etapa_id JOIN orcamento o ON o.id=e.orcamento_id WHERE o.status='rascunho')`,
      [novo?.p ?? precoCent, id]);
    for (const o of afetados) await recalcular(db, o);
  });
  return afetados.length;
}

// ---------- orçamentos ----------

export type Status = 'rascunho' | 'enviado' | 'aprovado' | 'recusado';
export type DadosOrcamento = {
  clienteId: string | null; titulo: string; localObra: string; tipoServicoId: string | null; avulso: boolean;
  validoAte: string; perdaPct: number; bdiPct: number; materialDoCliente: boolean; condicaoPagamento: string; observacoes: string;
};

async function proximoNumero(db: Db, agora: Date): Promise<string> {
  const e = await db.getFirstAsync<{ proximo_numero: number; ano_numeracao: number }>("SELECT proximo_numero, ano_numeracao FROM empresa WHERE id='empresa'", []);
  const ano = agora.getFullYear();
  let n = e && e.ano_numeracao === ano ? e.proximo_numero : 1;
  // evita colisão (ex.: depois de restaurar um backup)
  for (;;) {
    const numero = `${ano}-${String(n).padStart(4, '0')}`;
    const existe = await db.getFirstAsync<{ id: string }>('SELECT id FROM orcamento WHERE numero=?', [numero]);
    if (!existe) {
      await db.runAsync("UPDATE empresa SET proximo_numero=?, ano_numeracao=? WHERE id='empresa'", [n + 1, ano]);
      return numero;
    }
    n++;
  }
}

export async function criarOrcamento(db: Db, d: DadosOrcamento, agora = new Date()): Promise<string> {
  const id = gerarId();
  await db.withTransactionAsync(async () => {
    const numero = await proximoNumero(db, agora);
    const emissao = hojeISO(agora);
    await db.runAsync(
      `INSERT INTO orcamento (id, numero, cliente_id, tipo_servico_id, titulo, local_obra, avulso, emissao, valido_ate, perda_pct, bdi_pct,
        material_por_conta, condicao_pagamento, observacoes) VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?)`,
      [id, numero, d.clienteId, d.tipoServicoId, d.titulo.trim() || null, d.localObra.trim() || null, d.avulso ? 1 : 0, emissao,
        d.validoAte < emissao ? emissao : d.validoAte, d.perdaPct, d.bdiPct, d.materialDoCliente ? 'cliente' : 'empresa',
        d.condicaoPagamento.trim() || null, d.observacoes.trim() || null],
    );
    const etapas = d.avulso || !d.tipoServicoId ? [] : await db.getAllAsync<{ nome: string }>('SELECT nome FROM etapa_padrao WHERE tipo_servico_id=? ORDER BY ordem', [d.tipoServicoId]);
    const nomes = etapas.length ? etapas.map((e) => e.nome) : ['Serviços'];
    let o = 0;
    for (const n of nomes) await db.runAsync('INSERT INTO etapa (id, orcamento_id, nome, ordem) VALUES (?,?,?,?)', [gerarId(), id, n, o++]);
  });
  return id;
}

export async function atualizarOrcamento(db: Db, id: string, d: DadosOrcamento) {
  await db.withTransactionAsync(async () => {
    await db.runAsync(
      `UPDATE orcamento SET cliente_id=?, tipo_servico_id=?, titulo=?, local_obra=?, avulso=?, valido_ate=max(?, emissao), perda_pct=?, bdi_pct=?,
        material_por_conta=?, condicao_pagamento=?, observacoes=?, atualizado_em=? WHERE id=?`,
      [d.clienteId, d.tipoServicoId, d.titulo.trim() || null, d.localObra.trim() || null, d.avulso ? 1 : 0, d.validoAte, d.perdaPct, d.bdiPct,
        d.materialDoCliente ? 'cliente' : 'empresa', d.condicaoPagamento.trim() || null, d.observacoes.trim() || null, agoraUTC(), id],
    );
    await recalcular(db, id);
  });
}

export type OrcamentoLista = {
  id: string; numero: string; titulo: string | null; cliente: string | null; status: Status; vencido: boolean;
  valido_ate: string; total_cent: number; emissao: string;
};

export async function listarOrcamentos(db: Db, busca = '', hoje = hojeISO()): Promise<OrcamentoLista[]> {
  const b = `%${busca.trim()}%`;
  const rows = await db.getAllAsync<Omit<OrcamentoLista, 'vencido'>>(
    `SELECT o.id, o.numero, o.titulo, c.nome AS cliente, o.status, o.valido_ate, o.total_cent, o.emissao
     FROM orcamento o LEFT JOIN cliente c ON c.id=o.cliente_id
     WHERE o.numero LIKE ? OR coalesce(o.titulo,'') LIKE ? OR coalesce(c.nome,'') LIKE ? OR coalesce(o.local_obra,'') LIKE ?
     ORDER BY o.criado_em DESC LIMIT 500`, [b, b, b, b]);
  return rows.map((r) => ({ ...r, vencido: r.status === 'enviado' && r.valido_ate < hoje }));
}

export type ItemView = { id: string; nome: string; unidade: string; quantidade: number; material_cent: number; mao_obra_cent: number; horas: number; vendaCent: number; servico_id: string | null };
export type EtapaView = { id: string; nome: string; ordem: number; itens: ItemView[]; vendaCent: number };
export type OrcamentoView = {
  id: string; numero: string; titulo: string | null; local_obra: string | null; status: Status; vencido: boolean;
  cliente_id: string | null; cliente: string | null; cliente_telefone: string | null; tipo_servico_id: string | null; avulso: number;
  emissao: string; valido_ate: string; perda_pct: number; bdi_pct: number; material_por_conta: 'empresa' | 'cliente';
  condicao_pagamento: string | null; observacoes: string | null; etapas: EtapaView[]; totais: Totais;
};

export async function obterOrcamento(db: Db, id: string, hoje = hojeISO()): Promise<OrcamentoView | null> {
  const o = await db.getFirstAsync<Omit<OrcamentoView, 'etapas' | 'totais' | 'vencido'>>(
    `SELECT o.*, c.nome AS cliente, c.telefone AS cliente_telefone FROM orcamento o LEFT JOIN cliente c ON c.id=o.cliente_id WHERE o.id=?`, [id]);
  if (!o) return null;
  const etapas = await db.getAllAsync<{ id: string; nome: string; ordem: number }>('SELECT id, nome, ordem FROM etapa WHERE orcamento_id=? ORDER BY ordem, rowid', [id]);
  const itens = await db.getAllAsync<ItemView & { etapa_id: string }>(
    `SELECT it.id, it.etapa_id, it.nome, it.unidade, it.quantidade, it.material_cent, it.mao_obra_cent, it.horas, it.servico_id
     FROM item_orcamento it JOIN etapa e ON e.id=it.etapa_id WHERE e.orcamento_id=? ORDER BY it.ordem, it.rowid`, [id]);
  const ev: EtapaView[] = etapas.map((e) => {
    const its = itens.filter((i) => i.etapa_id === e.id).map((i) => ({ ...i, vendaCent: precoVendaItem(i.material_cent, i.mao_obra_cent, o.bdi_pct) }));
    return { ...e, itens: its, vendaCent: its.reduce((s, i) => s + i.vendaCent, 0) };
  });
  const totais = totalizar(itens.map((i) => ({ materialCent: i.material_cent, maoObraCent: i.mao_obra_cent, horas: i.horas })), o.bdi_pct);
  return { ...o, etapas: ev, totais, vencido: o.status === 'enviado' && o.valido_ate < hoje };
}

/** Refaz o cálculo de todos os itens a partir do snapshot (item_insumo) e grava os totais. */
export async function recalcular(db: Db, orcamentoId: string) {
  const o = await db.getFirstAsync<{ perda_pct: number; bdi_pct: number; material_por_conta: string }>('SELECT perda_pct, bdi_pct, material_por_conta FROM orcamento WHERE id=?', [orcamentoId]);
  if (!o) return;
  const itens = await db.getAllAsync<{ id: string; quantidade: number }>(
    'SELECT it.id, it.quantidade FROM item_orcamento it JOIN etapa e ON e.id=it.etapa_id WHERE e.orcamento_id=?', [orcamentoId]);
  const res = [];
  for (const it of itens) {
    const ls = await linhasDoItem(db, it.id);
    const r = calcularItem(ls, it.quantidade, o.perda_pct, o.material_por_conta === 'cliente');
    await db.runAsync('UPDATE item_orcamento SET material_cent=?, mao_obra_cent=?, horas=? WHERE id=?', [r.materialCent, r.maoObraCent, r.horas, it.id]);
    res.push(r);
  }
  const t = totalizar(res, o.bdi_pct);
  await db.runAsync('UPDATE orcamento SET material_cent=?, mao_obra_cent=?, bdi_cent=?, total_cent=?, horas_totais=?, atualizado_em=? WHERE id=?',
    [t.materialCent, t.maoObraCent, t.bdiCent, t.totalCent, t.horas, agoraUTC(), orcamentoId]);
}

export async function linhasDoItem(db: Db, itemId: string): Promise<(LinhaComposicao & { chave: string })[]> {
  const ls = await db.getAllAsync<{ tipo: 'material' | 'mao_de_obra'; nome: string; unidade: string; quantidade_por_un: number; fator_compra: number; unidade_compra: string | null; preco_cent: number; insumo_id: string | null; funcao_id: string | null; id: string }>(
    'SELECT * FROM item_insumo WHERE item_id=? ORDER BY rowid', [itemId]);
  return ls.map((l) => ({
    tipo: l.tipo, nome: l.nome, unidade: l.unidade, quantidadePorUn: l.quantidade_por_un, fatorCompra: l.fator_compra,
    unidadeCompra: l.unidade_compra, precoCent: l.preco_cent, chave: l.insumo_id ?? l.funcao_id ?? l.nome,
  }));
}

async function orcamentoDaEtapa(db: Db, etapaId: string): Promise<string> {
  const e = await db.getFirstAsync<{ orcamento_id: string }>('SELECT orcamento_id FROM etapa WHERE id=?', [etapaId]);
  if (!e) throw new Error('Etapa não encontrada.');
  return e.orcamento_id;
}

export async function adicionarItem(db: Db, etapaId: string, servicoId: string, quantidade: number): Promise<string> {
  if (!(quantidade > 0)) throw new Error('Informe uma medida maior que zero.');
  const s = await db.getFirstAsync<{ nome: string; unidade: string; premissas: string | null }>('SELECT nome, unidade, premissas FROM servico WHERE id=?', [servicoId]);
  if (!s) throw new Error('Serviço não encontrado.');
  const id = gerarId();
  await db.withTransactionAsync(async () => {
    const orc = await orcamentoDaEtapa(db, etapaId);
    const ordem = await db.getFirstAsync<{ n: number }>('SELECT coalesce(max(ordem),-1)+1 AS n FROM item_orcamento WHERE etapa_id=?', [etapaId]);
    await db.runAsync('INSERT INTO item_orcamento (id, etapa_id, servico_id, nome, unidade, quantidade, premissas, ordem) VALUES (?,?,?,?,?,?,?,?)',
      [id, etapaId, servicoId, s.nome, s.unidade, quantidade, s.premissas, ordem?.n ?? 0]);
    const linhas = await db.getAllAsync<LinhaDb>(`${SQL_LINHAS} WHERE c.servico_id=? ORDER BY c.ordem`, [servicoId]);
    for (const l of linhas)
      await db.runAsync(
        'INSERT INTO item_insumo (id, item_id, tipo, insumo_id, funcao_id, nome, unidade, quantidade_por_un, fator_compra, unidade_compra, preco_cent) VALUES (?,?,?,?,?,?,?,?,?,?,?)',
        [gerarId(), id, l.insumo_id ? 'material' : 'mao_de_obra', l.insumo_id, l.funcao_id, l.nome, l.unidade, l.quantidade_por_un, l.fator_compra, l.unidade_compra, l.preco_cent]);
    await recalcular(db, orc);
  });
  return id;
}

export async function obterItem(db: Db, itemId: string) {
  return db.getFirstAsync<{ id: string; nome: string; unidade: string; quantidade: number; etapa_id: string; premissas: string | null }>(
    'SELECT id, nome, unidade, quantidade, etapa_id, premissas FROM item_orcamento WHERE id=?', [itemId]);
}

export async function alterarItem(db: Db, itemId: string, quantidade: number) {
  if (!(quantidade > 0)) throw new Error('Informe uma medida maior que zero.');
  await db.withTransactionAsync(async () => {
    const it = await obterItem(db, itemId);
    if (!it) throw new Error('Item não encontrado.');
    await db.runAsync('UPDATE item_orcamento SET quantidade=? WHERE id=?', [quantidade, itemId]);
    await recalcular(db, await orcamentoDaEtapa(db, it.etapa_id));
  });
}

export async function apagarItem(db: Db, itemId: string) {
  await db.withTransactionAsync(async () => {
    const it = await obterItem(db, itemId);
    if (!it) return;
    const orc = await orcamentoDaEtapa(db, it.etapa_id);
    await db.runAsync('DELETE FROM item_orcamento WHERE id=?', [itemId]);
    await recalcular(db, orc);
  });
}

export async function criarEtapa(db: Db, orcamentoId: string, nome: string): Promise<string> {
  const n = nome.trim();
  if (!n) throw new Error('Informe o nome da etapa.');
  const id = gerarId();
  const o = await db.getFirstAsync<{ n: number }>('SELECT coalesce(max(ordem),-1)+1 AS n FROM etapa WHERE orcamento_id=?', [orcamentoId]);
  await db.runAsync('INSERT INTO etapa (id, orcamento_id, nome, ordem) VALUES (?,?,?,?)', [id, orcamentoId, n, o?.n ?? 0]);
  return id;
}

export async function renomearEtapa(db: Db, etapaId: string, nome: string) {
  const n = nome.trim();
  if (!n) throw new Error('Informe o nome da etapa.');
  await db.runAsync('UPDATE etapa SET nome=? WHERE id=?', [n, etapaId]);
}

export async function apagarEtapa(db: Db, etapaId: string) {
  await db.withTransactionAsync(async () => {
    const orc = await orcamentoDaEtapa(db, etapaId);
    await db.runAsync('DELETE FROM etapa WHERE id=?', [etapaId]);
    await recalcular(db, orc);
  });
}

export async function moverEtapa(db: Db, etapaId: string, direcao: -1 | 1) {
  await db.withTransactionAsync(async () => {
    const orc = await orcamentoDaEtapa(db, etapaId);
    const es = await db.getAllAsync<{ id: string }>('SELECT id FROM etapa WHERE orcamento_id=? ORDER BY ordem, rowid', [orc]);
    const i = es.findIndex((e) => e.id === etapaId);
    const j = i + direcao;
    if (i < 0 || j < 0 || j >= es.length) return;
    [es[i], es[j]] = [es[j], es[i]];
    for (let k = 0; k < es.length; k++) await db.runAsync('UPDATE etapa SET ordem=? WHERE id=?', [k, es[k].id]);
  });
}

export async function mudarStatus(db: Db, id: string, status: Status) {
  const agora = agoraUTC();
  await db.runAsync(
    `UPDATE orcamento SET status=?, enviado_em = CASE WHEN ?='enviado' THEN coalesce(enviado_em, ?) ELSE enviado_em END,
      aprovado_em = CASE WHEN ?='aprovado' THEN ? ELSE NULL END, atualizado_em=? WHERE id=?`,
    [status, status, agora, status, agora, agora, id]);
}

export async function apagarOrcamento(db: Db, id: string) {
  await db.runAsync('DELETE FROM orcamento WHERE id=?', [id]);
}

/** Cópia em rascunho com os preços de hoje e validade nova. */
export async function duplicarOrcamento(db: Db, id: string, agora = new Date()): Promise<string> {
  const o = await obterOrcamento(db, id);
  if (!o) throw new Error('Orçamento não encontrado.');
  const emp = await obterEmpresa(db);
  const novo = await criarOrcamento(db, {
    clienteId: o.cliente_id, titulo: o.titulo ?? '', localObra: o.local_obra ?? '', tipoServicoId: null, avulso: true,
    validoAte: somarDias(hojeISO(agora), emp.validade_padrao_dias), perdaPct: o.perda_pct, bdiPct: o.bdi_pct,
    materialDoCliente: o.material_por_conta === 'cliente', condicaoPagamento: o.condicao_pagamento ?? '', observacoes: o.observacoes ?? '',
  }, agora);
  await db.runAsync('UPDATE orcamento SET tipo_servico_id=?, avulso=? WHERE id=?', [o.tipo_servico_id, o.avulso, novo]);
  await db.runAsync('DELETE FROM etapa WHERE orcamento_id=?', [novo]);
  for (const e of o.etapas) {
    const eid = await criarEtapa(db, novo, e.nome);
    for (const it of e.itens) if (it.servico_id) await adicionarItem(db, eid, it.servico_id, it.quantidade);
  }
  return novo;
}

export async function listaDeCompraDoOrcamento(db: Db, id: string) {
  const o = await db.getFirstAsync<{ perda_pct: number }>('SELECT perda_pct FROM orcamento WHERE id=?', [id]);
  const itens = await db.getAllAsync<{ id: string; quantidade: number }>(
    'SELECT it.id, it.quantidade FROM item_orcamento it JOIN etapa e ON e.id=it.etapa_id WHERE e.orcamento_id=?', [id]);
  const dados = [];
  for (const it of itens) dados.push({ quantidade: it.quantidade, linhas: await linhasDoItem(db, it.id) });
  return listaDeCompra(dados, o?.perda_pct ?? 0);
}

export async function padroesNovoOrcamento(db: Db, agora = new Date()) {
  const e = await obterEmpresa(db);
  return {
    validoAte: somarDias(hojeISO(agora), e.validade_padrao_dias),
    perdaPct: e.perda_padrao_pct, bdiPct: e.bdi_padrao_pct,
    condicaoPagamento: e.condicao_pagamento_padrao ?? '', observacoes: e.observacoes_padrao ?? '',
  };
}
