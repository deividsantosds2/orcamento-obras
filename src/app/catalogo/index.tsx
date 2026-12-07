import { useState } from 'react';
import { FlatList, View } from 'react-native';
import { useRouter } from 'expo-router';
import { useSQLiteContext } from 'expo-sqlite';
import { listarServicos, listarTipos, obterEmpresa } from '../../lib/repo';
import { useDados } from '../../lib/useDados';
import { reais } from '../../lib/formato';
import { Busca, Chips, Linha, Tela, Vazio } from '../../components/ui';

export default function Catalogo() {
  const db = useSQLiteContext();
  const router = useRouter();
  const [tipo, setTipo] = useState<string | null>('pedreiro');
  const [busca, setBusca] = useState('');
  const { dados: base } = useDados(async () => ({ tipos: await listarTipos(db), e: await obterEmpresa(db) }), [db]);
  const perda = base?.e.perda_padrao_pct ?? 0;
  const { dados } = useDados(() => listarServicos(db, { tipoId: busca ? null : tipo, busca, perdaPct: perda }), [db, tipo, busca, perda]);
  return (
    <Tela rolar={false}>
      <View style={{ paddingHorizontal: 16, paddingTop: 12 }}>
        <Busca placeholder="Buscar serviço" value={busca} onChangeText={setBusca} />
        <Chips opcoes={base?.tipos ?? []} valor={tipo} onChange={setTipo} />
      </View>
      <FlatList
        data={dados ?? []}
        keyExtractor={(x) => x.id}
        contentContainerStyle={{ paddingHorizontal: 16, paddingBottom: 32 }}
        renderItem={({ item }) => (
          <Linha titulo={item.nome} subtitulo={`${item.itens} itens · por ${item.unidade}`} valor={`${reais(item.precoUnCent)} / ${item.unidade}`}
            onPress={() => router.push(`/catalogo/${item.id}`)} />
        )}
        ListEmptyComponent={dados ? <Vazio texto="Nenhum serviço neste tipo ainda." /> : undefined}
      />
    </Tela>
  );
}
