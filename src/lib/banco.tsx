// Celular: SQLite nativo (expo-sqlite).
import React from 'react';
import { SQLiteProvider, useSQLiteContext } from 'expo-sqlite';
import { migrar, type Db } from './repo';

export function BancoProvider({ children }: { children: React.ReactNode }) {
  return <SQLiteProvider databaseName="orcamentos.db" onInit={(db) => migrar(db)}>{children}</SQLiteProvider>;
}

export function useBanco(): Db {
  return useSQLiteContext();
}

export function salvarAgora(): Promise<void> {
  return Promise.resolve();
}
