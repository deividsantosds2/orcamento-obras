// Navegador: menus num painel próprio (MenuHost) e alertas do navegador.
export type Opcao = { titulo: string; acao: () => void; perigo?: boolean };
type Menu = { titulo: string; opcoes: Opcao[] } | null;

let ouvinte: ((m: Menu) => void) | null = null;
export function assinarMenu(fn: (m: Menu) => void) {
  ouvinte = fn;
  return () => { if (ouvinte === fn) ouvinte = null; };
}

export function menu(titulo: string, opcoes: Opcao[]) {
  ouvinte?.({ titulo, opcoes });
}

export function confirmar(titulo: string, texto: string, _acao: string, fn: () => void) {
  if (window.confirm(`${titulo}\n\n${texto}`)) fn();
}

export function perguntar(titulo: string, texto: string, _sim: string, _nao?: string): Promise<boolean> {
  return Promise.resolve(window.confirm(`${titulo}\n\n${texto}`));
}

export function aviso(titulo: string, texto: string) {
  window.alert(`${titulo}\n\n${texto}`);
}

export function erro(e: unknown) {
  window.alert(`Não foi possível concluir\n\n${e instanceof Error ? e.message : String(e)}`);
}

export async function compartilharTexto(texto: string) {
  if (navigator.share) {
    try { await navigator.share({ text: texto }); return; } catch (e) {
      if (e instanceof Error && e.name === 'AbortError') return;
    }
  }
  try {
    await navigator.clipboard.writeText(texto);
    window.alert('Lista copiada. Cole no WhatsApp ou onde quiser.');
  } catch {
    window.prompt('Copie a lista:', texto);
  }
}
