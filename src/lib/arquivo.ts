// Celular: salvar o backup pela folha de compartilhar. Restaurar chega numa próxima versão.
import * as Sharing from 'expo-sharing';
import { File, Paths } from 'expo-file-system';

export async function baixarTexto(nome: string, conteudo: string) {
  const f = new File(Paths.cache, nome);
  if (f.exists) f.delete();
  f.create();
  await f.write(conteudo);
  await Sharing.shareAsync(f.uri, { mimeType: 'application/json', dialogTitle: 'Salvar backup' });
}

export async function escolherTexto(): Promise<string | null> {
  throw new Error('Restaurar backup no app de celular chega numa próxima versão.');
}

export function recarregarApp() {}
