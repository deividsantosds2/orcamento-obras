// Navegador: SQLite em WebAssembly (sql.js), gravado no IndexedDB do aparelho.
import React, { createContext, useContext, useEffect, useState } from 'react';
import { ActivityIndicator, Text, View } from 'react-native';
// Versão com o WebAssembly embutido: não depende de arquivo extra nem de cabeçalhos especiais.
import initSqlJs from 'sql.js/dist/sql-wasm-inline.js';
import { migrar, type Db } from './repo';

type Param = string | number | null;
type SqlDb = {
  exec(sql: string): unknown;
  run(sql: string, p?: Param[]): void;
  prepare(sql: string): { bind(p: Param[]): void; step(): boolean; getAsObject(): Record<string, unknown>; free(): void };
  export(): Uint8Array;
};

const NOME_IDB = 'orcamento-obras';
const LOJA = 'banco';
const CHAVE = 'principal';

function abrirIdb(): Promise<IDBDatabase> {
  return new Promise((ok, falha) => {
    const r = indexedDB.open(NOME_IDB, 1);
    r.onupgradeneeded = () => r.result.createObjectStore(LOJA);
    r.onsuccess = () => ok(r.result);
    r.onerror = () => falha(r.error);
  });
}
async function lerBytes(): Promise<Uint8Array | null> {
  const idb = await abrirIdb();
  return new Promise((ok, falha) => {
    const r = idb.transaction(LOJA, 'readonly').objectStore(LOJA).get(CHAVE);
    r.onsuccess = () => ok((r.result as Uint8Array) ?? null);
    r.onerror = () => falha(r.error);
  });
}
async function gravarBytes(b: Uint8Array): Promise<void> {
  const idb = await abrirIdb();
  return new Promise((ok, falha) => {
    const t = idb.transaction(LOJA, 'readwrite');
    t.objectStore(LOJA).put(b, CHAVE);
    t.oncomplete = () => ok();
    t.onerror = () => falha(t.error);
  });
}

class BancoWeb implements Db {
  private emTransacao = false;
  private fila: Promise<unknown> = Promise.resolve();
  private timer: ReturnType<typeof setTimeout> | null = null;
  private sujo = false;
  constructor(private d: SqlDb) {}

  private agendarGravacao() {
    this.sujo = true;
    if (this.emTransacao) return;
    if (this.timer) clearTimeout(this.timer);
    this.timer = setTimeout(() => { this.gravar().catch((e) => console.warn('falha ao gravar', e)); }, 250);
  }

  async gravar() {
    if (this.timer) { clearTimeout(this.timer); this.timer = null; }
    if (!this.sujo || this.emTransacao) return;
    this.sujo = false;
    await gravarBytes(this.d.export());
    this.d.exec('PRAGMA foreign_keys = ON;');
  }

  async execAsync(sql: string) { this.d.exec(sql); if (!/^\s*(PRAGMA|SELECT)/i.test(sql)) this.agendarGravacao(); }
  async runAsync(sql: string, p: Param[]) { this.d.run(sql, p); this.agendarGravacao(); return undefined; }
  async getAllAsync<T>(sql: string, p: Param[]): Promise<T[]> {
    const st = this.d.prepare(sql);
    try {
      st.bind(p);
      const out: T[] = [];
      while (st.step()) out.push(st.getAsObject() as T);
      return out;
    } finally { st.free(); }
  }
  async getFirstAsync<T>(sql: string, p: Param[]): Promise<T | null> {
    return (await this.getAllAsync<T>(sql, p))[0] ?? null;
  }
  async withTransactionAsync(fn: () => Promise<void>) {
    if (this.emTransacao) return fn(); // chamada de dentro de outra transação
    const rodar = async () => {
      this.emTransacao = true;
      this.d.exec('BEGIN');
      try {
        await fn();
        this.d.exec('COMMIT');
      } catch (e) {
        this.d.exec('ROLLBACK');
        throw e;
      } finally {
        this.emTransacao = false;
      }
      this.sujo = true;
      await this.gravar();
    };
    const p = this.fila.then(rodar, rodar);
    this.fila = p.catch(() => undefined);
    return p;
  }
}

let atual: BancoWeb | null = null;
export function salvarAgora(): Promise<void> {
  return atual ? atual.gravar() : Promise.resolve();
}

/** Troca o banco inteiro pelos bytes de um backup (usado na restauração). */
export async function substituirBanco(bytes: Uint8Array) {
  await gravarBytes(bytes);
  window.location.reload();
}

const Ctx = createContext<Db | null>(null);

export function BancoProvider({ children }: { children: React.ReactNode }) {
  const [db, setDb] = useState<BancoWeb | null>(null);
  const [erro, setErro] = useState<string | null>(null);
  useEffect(() => {
    (async () => {
      const SQL = await initSqlJs();
      const bytes = await lerBytes();
      const banco = new BancoWeb(bytes ? new SQL.Database(bytes) : new SQL.Database());
      await migrar(banco);
      await banco.gravar();
      try { await navigator.storage?.persist?.(); } catch { /* opcional */ }
      const salvar = () => { banco.gravar().catch(() => undefined); };
      window.addEventListener('pagehide', salvar);
      document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'hidden') salvar(); });
      atual = banco;
      setDb(banco);
    })().catch((e) => setErro(e instanceof Error ? e.message : String(e)));
  }, []);
  if (erro) return <View style={{ padding: 24 }}><Text>Não foi possível abrir os dados: {erro}</Text></View>;
  if (!db) return <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center' }}><ActivityIndicator /></View>;
  return <Ctx.Provider value={db}>{children}</Ctx.Provider>;
}

export function useBanco(): Db {
  const db = useContext(Ctx);
  if (!db) throw new Error('banco não carregado');
  return db;
}
