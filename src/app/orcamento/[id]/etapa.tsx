import { useState } from 'react';
import { Stack, useLocalSearchParams, useRouter } from 'expo-router';
import { useSQLiteContext } from 'expo-sqlite';
import { criarEtapa, renomearEtapa } from '../../../lib/repo';
import { Botao, Campo, Tela } from '../../../components/ui';
import { erro } from '../../../lib/acoes';

export default function Etapa() {
  const { id, etapa, nome: atual } = useLocalSearchParams<{ id: string; etapa?: string; nome?: string }>();
  const db = useSQLiteContext();
  const router = useRouter();
  const [nome, setNome] = useState(atual ?? '');
  const salvar = async () => {
    try {
      if (etapa) await renomearEtapa(db, etapa, nome);
      else await criarEtapa(db, id, nome);
      router.back();
    } catch (e) { erro(e); }
  };
  return (
    <Tela rodape={<Botao titulo="Salvar" onPress={salvar} desabilitado={!nome.trim()} />}>
      <Stack.Screen options={{ title: etapa ? 'Renomear etapa' : 'Nova etapa' }} />
      <Campo rotulo="Nome da etapa" value={nome} onChangeText={setNome} autoFocus placeholder="Ex.: Banheiro, Fachada, Acabamento" returnKeyType="done" onSubmitEditing={salvar} />
    </Tela>
  );
}
