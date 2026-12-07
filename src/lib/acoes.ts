import { ActionSheetIOS, Alert, Platform, Share } from 'react-native';

export type Opcao = { titulo: string; acao: () => void; perigo?: boolean };

/** Menu de opções: folha nativa no iPhone, alerta no Android. */
export function menu(titulo: string, opcoes: Opcao[]) {
  if (Platform.OS === 'ios') {
    const nomes = [...opcoes.map((o) => o.titulo), 'Cancelar'];
    const destr = opcoes.map((o, i) => (o.perigo ? i : -1)).filter((i) => i >= 0);
    ActionSheetIOS.showActionSheetWithOptions(
      { title: titulo, options: nomes, cancelButtonIndex: nomes.length - 1, destructiveButtonIndex: destr },
      (i) => { if (i < opcoes.length) opcoes[i].acao(); },
    );
  } else {
    Alert.alert(titulo, undefined, [
      ...opcoes.map((o) => ({ text: o.titulo, onPress: o.acao, style: (o.perigo ? 'destructive' : 'default') as 'destructive' | 'default' })),
      { text: 'Cancelar', style: 'cancel' as const },
    ], { cancelable: true });
  }
}

export function confirmar(titulo: string, texto: string, acao: string, fn: () => void) {
  Alert.alert(titulo, texto, [{ text: 'Cancelar', style: 'cancel' }, { text: acao, style: 'destructive', onPress: fn }]);
}

export function perguntar(titulo: string, texto: string, sim: string, nao = 'Agora não'): Promise<boolean> {
  return new Promise((ok) => Alert.alert(titulo, texto, [{ text: nao, style: 'cancel', onPress: () => ok(false) }, { text: sim, onPress: () => ok(true) }], { cancelable: false }));
}

export function aviso(titulo: string, texto: string) {
  Alert.alert(titulo, texto);
}

export function erro(e: unknown) {
  Alert.alert('Não foi possível concluir', e instanceof Error ? e.message : String(e));
}

export async function compartilharTexto(texto: string) {
  await Share.share({ message: texto });
}

/** Só existe no navegador; no celular o MenuHost não faz nada. */
export function assinarMenu(_fn: (m: { titulo: string; opcoes: Opcao[] } | null) => void) {
  return () => undefined;
}
