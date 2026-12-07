// Formatos brasileiros: R$ 1.234,56; 12,35 m²; datas dd/mm/aaaa.

export function lerNumero(texto: string): number | null {
  let t = (texto ?? '').trim().replace(/\s/g, '').replace(/^R\$/, '');
  if (!t) return null;
  if (t.includes(',')) t = t.replace(/\./g, '').replace(',', '.');
  else if (/^\d{1,3}(\.\d{3})+$/.test(t)) t = t.replace(/\./g, '');
  if (!/^-?\d*\.?\d+$/.test(t) && !/^-?\d+\.$/.test(t)) return null;
  const n = Number(t);
  return Number.isFinite(n) ? n : null;
}

export function lerReaisEmCentavos(texto: string): number | null {
  const n = lerNumero(texto);
  return n === null || n < 0 ? null : Math.round(n * 100);
}

export function lerPercentual(texto: string): number | null {
  const n = lerNumero(texto);
  return n === null || n < 0 ? null : Math.round(n * 100);
}

function milhar(inteiro: string): string {
  return inteiro.replace(/\B(?=(\d{3})+(?!\d))/g, '.');
}

export function reais(cent: number): string {
  const neg = cent < 0;
  const abs = Math.abs(Math.round(cent));
  const s = `R$ ${milhar(String(Math.floor(abs / 100)))},${String(abs % 100).padStart(2, '0')}`;
  return neg ? `- ${s}` : s;
}

export function numero(n: number, casasMax = 2): string {
  const fator = 10 ** casasMax;
  const r = Math.round(n * fator) / fator;
  const [int, dec] = Math.abs(r).toFixed(casasMax).split('.');
  const decLimpo = (dec ?? '').replace(/0+$/, '');
  return `${r < 0 ? '-' : ''}${milhar(int)}${decLimpo ? ',' + decLimpo : ''}`;
}

export function percentual(pct100: number): string {
  return `${numero(pct100 / 100)}%`;
}

export function hojeISO(agora = new Date()): string {
  const y = agora.getFullYear();
  const m = String(agora.getMonth() + 1).padStart(2, '0');
  const d = String(agora.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function somarDias(iso: string, dias: number): string {
  const [y, m, d] = iso.split('-').map(Number);
  return hojeISO(new Date(y, m - 1, d + dias));
}

export function data(iso: string | null | undefined): string {
  if (!iso) return '';
  const [y, m, d] = iso.slice(0, 10).split('-');
  return `${d}/${m}/${y}`;
}

/** Lê dd/mm/aaaa (ou dd/mm/aa) e devolve aaaa-mm-dd, ou null se inválida. */
export function lerData(texto: string): string | null {
  const m = (texto ?? '').trim().match(/^(\d{1,2})\/(\d{1,2})\/(\d{2}|\d{4})$/);
  if (!m) return null;
  const d = Number(m[1]), mes = Number(m[2]);
  let y = Number(m[3]);
  if (y < 100) y += 2000;
  const dt = new Date(y, mes - 1, d);
  if (dt.getFullYear() !== y || dt.getMonth() !== mes - 1 || dt.getDate() !== d) return null;
  return hojeISO(dt);
}

export function agoraUTC(): string {
  return new Date().toISOString().replace(/\.\d{3}Z$/, 'Z');
}
