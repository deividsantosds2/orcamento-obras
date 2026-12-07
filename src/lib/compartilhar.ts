import * as Print from 'expo-print';
import * as Sharing from 'expo-sharing';
import { File, Paths } from 'expo-file-system';
import { htmlOrcamento } from './pdf';
import type { Empresa, OrcamentoView } from './repo';

async function gerarArquivo(o: OrcamentoView, e: Empresa): Promise<string> {
  const { uri } = await Print.printToFileAsync({ html: htmlOrcamento(o, e), width: 595, height: 842 });
  try {
    const destino = new File(Paths.cache, `Orcamento-${o.numero}.pdf`);
    if (destino.exists) destino.delete();
    await new File(uri).move(destino);
    return destino.uri;
  } catch {
    return uri; // se não conseguir renomear, envia com o nome gerado
  }
}

export async function verPdf(o: OrcamentoView, e: Empresa) {
  await Print.printAsync({ html: htmlOrcamento(o, e), width: 595, height: 842 });
}

/** Gera o PDF e abre a folha de compartilhar (WhatsApp, e-mail...). */
export async function enviarPdf(o: OrcamentoView, e: Empresa) {
  const arquivo = await gerarArquivo(o, e);
  if (!(await Sharing.isAvailableAsync())) throw new Error('Compartilhamento indisponível neste aparelho.');
  await Sharing.shareAsync(arquivo, { mimeType: 'application/pdf', UTI: 'com.adobe.pdf', dialogTitle: `Orçamento ${o.numero}` });
}
