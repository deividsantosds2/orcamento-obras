// Navegador: o PDF sai pela impressão do sistema ("Salvar como PDF" no Windows,
// "Compartilhar" no iPhone). O nome sugerido do arquivo vem do <title>.
import { htmlOrcamento } from './pdf';
import type { Empresa, OrcamentoView } from './repo';

function abrir(o: OrcamentoView, e: Empresa) {
  // Abrir a janela antes de qualquer espera, para o navegador não bloquear.
  const janela = window.open('', '_blank');
  if (!janela) throw new Error('O navegador bloqueou a janela do PDF. Permita janelas para este site e tente de novo.');
  janela.document.open();
  janela.document.write(htmlOrcamento(o, e, { barra: true }));
  janela.document.close();
  setTimeout(() => { try { janela.focus(); janela.print(); } catch { /* o botão da barra continua disponível */ } }, 400);
}

export async function verPdf(o: OrcamentoView, e: Empresa) {
  abrir(o, e);
}

export async function enviarPdf(o: OrcamentoView, e: Empresa) {
  abrir(o, e);
}
