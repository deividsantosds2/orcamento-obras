import { test } from 'node:test';
import assert from 'node:assert/strict';
import { DatabaseSync } from 'node:sqlite';
import { randomUUID } from 'node:crypto';
import * as repo from './repo';

function novoDb(): repo.Db {
  const d = new DatabaseSync(':memory:');
  return {
    async execAsync(sql) { d.exec(sql); },
    async runAsync(sql, p) { return d.prepare(sql).run(...p); },
    async getAllAsync<T>(sql: string, p: (string | number | null)[]) { return d.prepare(sql).all(...p) as T[]; },
    async getFirstAsync<T>(sql: string, p: (string | number | null)[]) { return (d.prepare(sql).get(...p) as T) ?? null; },
    async withTransactionAsync(fn) {
      const dentro = d.isTransaction;
      if (dentro) return fn();
      d.exec('BEGIN');
      try { await fn(); d.exec('COMMIT'); } catch (e) { d.exec('ROLLBACK'); throw e; }
    },
  };
}
repo.configurarIds(randomUUID);
const DEZ = new Date(2026, 11, 7);

async function base() {
  const db = novoDb();
  await repo.migrar(db, DEZ);
  return db;
}

const dados = (o: Partial<repo.DadosOrcamento> = {}): repo.DadosOrcamento => ({
  clienteId: null, titulo: 'Casa', localObra: 'Centro', tipoServicoId: 'pedreiro', avulso: false, validoAte: '2026-12-22',
  perdaPct: 1000, bdiPct: 0, materialDoCliente: false, condicaoPagamento: '', observacoes: '', ...o,
});

test('migração cria base de exemplo e é idempotente', async () => {
  const db = await base();
  await repo.migrar(db, DEZ);
  const tipos = await repo.listarTipos(db);
  assert.ok(tipos.length >= 4);
  const s = await repo.listarServicos(db, { tipoId: 'pedreiro', perdaPct: 1000 });
  assert.ok(s.length >= 5 && s.every((x) => x.precoUnCent > 0));
});

test('orçamento: numeração, etapas do tipo, item e totais', async () => {
  const db = await base();
  const cli = await repo.salvarCliente(db, { nome: 'Maria' });
  const a = await repo.criarOrcamento(db, dados({ clienteId: cli }), DEZ);
  const b = await repo.criarOrcamento(db, dados({ avulso: true }), DEZ);
  const oa = (await repo.obterOrcamento(db, a, '2026-12-07'))!;
  const ob = (await repo.obterOrcamento(db, b, '2026-12-07'))!;
  assert.equal(oa.numero, '2026-0001');
  assert.equal(ob.numero, '2026-0002');
  assert.deepEqual(oa.etapas.map((e) => e.nome), ['Preliminares', 'Alvenaria', 'Revestimento', 'Piso']);
  assert.deepEqual(ob.etapas.map((e) => e.nome), ['Serviços']);
  assert.equal(oa.cliente, 'Maria');

  const etapa = oa.etapas[1].id;
  await repo.adicionarItem(db, etapa, 'alv9', 10);
  const lista = await repo.listarServicos(db, { busca: 'Alvenaria de bloco cerâmico 9', perdaPct: 1000 });
  const o = (await repo.obterOrcamento(db, a))!;
  // preço da lista (por m², com a perda do orçamento) × 10 m² ≈ total sem BDI
  assert.ok(Math.abs(o.totais.totalCent - lista[0].precoUnCent * 10) <= 10);
  assert.equal(o.etapas[1].itens.length, 1);
  assert.equal(o.totais.bdiCent, 0);
});

test('BDI, material do cliente e PDF fecha', async () => {
  const db = await base();
  const id = await repo.criarOrcamento(db, dados({ bdiPct: 3000 }), DEZ);
  let o = (await repo.obterOrcamento(db, id))!;
  await repo.adicionarItem(db, o.etapas[0].id, 'chapisco', 33.3);
  await repo.adicionarItem(db, o.etapas[2].id, 'reboco', 47.25);
  o = (await repo.obterOrcamento(db, id))!;
  const somaItens = o.etapas.flatMap((e) => e.itens).reduce((s, i) => s + i.vendaCent, 0);
  assert.equal(somaItens, o.totais.totalCent);
  assert.equal(o.totais.custoCent + o.totais.bdiCent, o.totais.totalCent);
  await repo.atualizarOrcamento(db, id, dados({ bdiPct: 3000, materialDoCliente: true }));
  o = (await repo.obterOrcamento(db, id))!;
  assert.equal(o.totais.materialCent, 0);
  assert.ok(o.totais.maoObraCent > 0);
});

test('reajuste de preço muda rascunho e não muda enviado', async () => {
  const db = await base();
  const r = await repo.criarOrcamento(db, dados(), DEZ);
  const e = await repo.criarOrcamento(db, dados(), DEZ);
  for (const id of [r, e]) {
    const o = (await repo.obterOrcamento(db, id))!;
    await repo.adicionarItem(db, o.etapas[3].id, 'contrapiso', 20);
  }
  await repo.mudarStatus(db, e, 'enviado');
  const antesR = (await repo.obterOrcamento(db, r))!.totais.totalCent;
  const antesE = (await repo.obterOrcamento(db, e))!.totais.totalCent;
  const n = await repo.ajustarPreco(db, 'material', 'cimento', 5990);
  assert.equal(n, 1);
  assert.ok((await repo.obterOrcamento(db, r))!.totais.totalCent > antesR);
  assert.equal((await repo.obterOrcamento(db, e))!.totais.totalCent, antesE);
  const precos = await repo.listarPrecos(db, 'material', 'Cimento');
  assert.equal(precos[0].ajustado, 1);
  await repo.ajustarPreco(db, 'material', 'cimento', 0, true);
  assert.equal((await repo.listarPrecos(db, 'material', 'Cimento'))[0].ajustado, 0);
  assert.equal((await repo.obterOrcamento(db, r))!.totais.totalCent, antesR);
});

test('itens: alterar, apagar; etapas: criar, mover, apagar', async () => {
  const db = await base();
  const id = await repo.criarOrcamento(db, dados({ avulso: true }), DEZ);
  let o = (await repo.obterOrcamento(db, id))!;
  const it = await repo.adicionarItem(db, o.etapas[0].id, 'pintura', 10);
  const t10 = (await repo.obterOrcamento(db, id))!.totais.totalCent;
  await repo.alterarItem(db, it, 20);
  const t20 = (await repo.obterOrcamento(db, id))!.totais.totalCent;
  assert.ok(Math.abs(t20 - 2 * t10) <= 1);
  await assert.rejects(repo.alterarItem(db, it, 0));
  const e2 = await repo.criarEtapa(db, id, 'Extra');
  await repo.moverEtapa(db, e2, -1);
  o = (await repo.obterOrcamento(db, id))!;
  assert.deepEqual(o.etapas.map((e) => e.nome), ['Extra', 'Serviços']);
  await repo.apagarItem(db, it);
  await repo.apagarEtapa(db, e2);
  o = (await repo.obterOrcamento(db, id))!;
  assert.equal(o.totais.totalCent, 0);
  assert.equal(o.etapas.length, 1);
});

test('vencido, duplicar, lista de compra e busca', async () => {
  const db = await base();
  const cli = await repo.salvarCliente(db, { nome: 'João Souza' });
  const id = await repo.criarOrcamento(db, dados({ clienteId: cli, validoAte: '2026-12-10' }), DEZ);
  const o = (await repo.obterOrcamento(db, id))!;
  await repo.adicionarItem(db, o.etapas[1].id, 'alv9', 4);
  await repo.adicionarItem(db, o.etapas[2].id, 'reboco', 8);
  await repo.mudarStatus(db, id, 'enviado');
  assert.equal((await repo.obterOrcamento(db, id, '2026-12-11'))!.vencido, true);
  assert.equal((await repo.listarOrcamentos(db, 'Souza', '2026-12-11'))[0].vencido, true);
  const dup = await repo.duplicarOrcamento(db, id, DEZ);
  const d = (await repo.obterOrcamento(db, dup))!;
  assert.equal(d.status, 'rascunho');
  assert.equal(d.totais.totalCent, (await repo.obterOrcamento(db, id))!.totais.totalCent);
  const compra = await repo.listaDeCompraDoOrcamento(db, id);
  const cimento = compra.find((c) => c.nome.startsWith('Cimento'))!;
  // (4 × 1,9 + 8 × 4,5) × 1,1 = 47,96 kg -> 1 saco
  assert.equal(cimento.quantidadeCompra, 1);
  await repo.apagarOrcamento(db, id);
  assert.equal(await repo.obterOrcamento(db, id), null);
});

test('backup: exporta, valida e restaura tudo', async () => {
  const db = await base();
  const cli = await repo.salvarCliente(db, { nome: 'Ana' });
  const id = await repo.criarOrcamento(db, dados({ clienteId: cli, bdiPct: 2000 }), DEZ);
  const o = (await repo.obterOrcamento(db, id))!;
  await repo.adicionarItem(db, o.etapas[1].id, 'alv14', 7.5);
  await repo.ajustarPreco(db, 'material', 'cimento', 4590);
  const antes = (await repo.obterOrcamento(db, id))!;
  const texto = JSON.stringify(await repo.exportarDados(db));

  const outro = await base(); // celular novo
  const b = repo.lerBackup(texto);
  assert.deepEqual({ o: repo.resumoBackup(b).orcamentos, c: repo.resumoBackup(b).clientes }, { o: 1, c: 1 });
  await repo.restaurarDados(outro, b);
  const depois = (await repo.obterOrcamento(outro, id))!;
  assert.equal(depois.totais.totalCent, antes.totais.totalCent);
  assert.equal(depois.cliente, 'Ana');
  assert.equal((await repo.listarPrecos(outro, 'material', 'Cimento'))[0].preco_cent, 4590);
  // numeração continua sem repetir
  const novo = await repo.criarOrcamento(outro, dados(), DEZ);
  assert.equal((await repo.obterOrcamento(outro, novo))!.numero, '2026-0002');

  assert.throws(() => repo.lerBackup('{"x":1}'), /não é um backup/);
  assert.throws(() => repo.lerBackup('lixo'), /não é um backup/);
  const ruim = JSON.parse(texto); ruim.tabelas.orcamento[0].status = 'invalido';
  await assert.rejects(repo.restaurarDados(outro, ruim));
  assert.equal((await repo.listarOrcamentos(outro)).length, 2); // erro não apagou nada
});

test('config e migração 2', async () => {
  const db = await base();
  assert.equal(await repo.lerConfig(db, 'ultimo_backup'), null);
  await repo.gravarConfig(db, 'ultimo_backup', 'x');
  await repo.gravarConfig(db, 'ultimo_backup', 'y');
  assert.equal(await repo.lerConfig(db, 'ultimo_backup'), 'y');
});
