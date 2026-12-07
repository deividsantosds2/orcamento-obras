import { useCallback, useState } from 'react';
import { useFocusEffect } from 'expo-router';

/** Carrega dados quando a tela aparece (inclusive ao voltar de outra tela). */
export function useDados<T>(carregar: () => Promise<T>, deps: unknown[]) {
  const [dados, setDados] = useState<T | null>(null);
  const [versao, setVersao] = useState(0);
  // eslint-disable-next-line react-hooks/exhaustive-deps
  const fn = useCallback(carregar, deps);
  useFocusEffect(
    useCallback(() => {
      let vivo = true;
      fn().then((d) => { if (vivo) setDados(d); }).catch((e) => console.warn(e));
      return () => { vivo = false; };
    }, [fn, versao]),
  );
  return { dados, recarregar: () => setVersao((v) => v + 1) };
}
