// Gera um PDF de exemplo fora do celular, para conferir o layout: npx tsx scripts/pdf-exemplo.ts <saida.html>
import { DatabaseSync } from 'node:sqlite';
import { randomUUID } from 'node:crypto';
import { writeFileSync } from 'node:fs';
import * as repo from '../src/lib/repo';
import { htmlOrcamento } from '../src/lib/pdf';

const d = new DatabaseSync(':memory:');
const db: repo.Db = {
  async execAsync(sql) { d.exec(sql); },
  async runAsync(sql, p) { return d.prepare(sql).run(...p); },
  async getAllAsync<T>(sql: string, p: (string | number | null)[]) { return d.prepare(sql).all(...p) as T[]; },
  async getFirstAsync<T>(sql: string, p: (string | number | null)[]) { return (d.prepare(sql).get(...p) as T) ?? null; },
  async withTransactionAsync(fn) { if (d.isTransaction) return fn(); d.exec('BEGIN'); try { await fn(); d.exec('COMMIT'); } catch (e) { d.exec('ROLLBACK'); throw e; } },
};
repo.configurarIds(randomUUID);
(async () => {
  await repo.migrar(db);
  const e = await repo.obterEmpresa(db);
  await repo.salvarEmpresa(db, { ...e, nome: 'Construtora Exemplo Ltda', telefone: '(00) 00000-0000', documento: '00.000.000/0001-00', bdi_padrao_pct: 2500 });
  const cli = await repo.salvarCliente(db, { nome: 'Cliente de Teste' });
  const id = await repo.criarOrcamento(db, {
    clienteId: cli, titulo: 'Ampliação da área de serviço', localObra: 'Rua Exemplo, 100 – Centro', tipoServicoId: 'pedreiro', avulso: false,
    validoAte: '2026-12-22', perdaPct: 1000, bdiPct: 2500, materialDoCliente: false,
    condicaoPagamento: '30% de entrada e o restante conforme a evolução das etapas.', observacoes: 'Prazo estimado de 15 dias úteis.\nNão inclui instalações elétricas.',
  });
  const o = (await repo.obterOrcamento(db, id))!;
  await repo.adicionarItem(db, o.etapas[1].id, 'alv14', 18.5);
  await repo.adicionarItem(db, o.etapas[2].id, 'chapisco', 37);
  await repo.adicionarItem(db, o.etapas[2].id, 'reboco', 37);
  await repo.adicionarItem(db, o.etapas[3].id, 'contrapiso', 12.4);
  await repo.adicionarItem(db, o.etapas[3].id, 'piso_cer', 12.4);
  const final = (await repo.obterOrcamento(db, id))!;
  writeFileSync(process.argv[2], htmlOrcamento(final, await repo.obterEmpresa(db)));
  console.log('total', final.totais);
})();
