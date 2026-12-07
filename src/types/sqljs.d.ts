declare module 'sql.js/dist/sql-wasm-inline.js' {
  const initSqlJs: (config?: unknown) => Promise<{ Database: new (data?: Uint8Array) => any }>;
  export default initSqlJs;
}
