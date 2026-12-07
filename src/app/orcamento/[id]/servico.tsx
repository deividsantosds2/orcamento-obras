import { useState } from 'react';
import { FlatList, Text, View } from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { useSQLiteContext } from 'expo-sqlite';
import { listarServicos, listarTipos, obterOrcamento } from '../../../lib/repo';
import { useDados } from '../../../lib/useDados';
import { percentual, reais } from '../../../lib/formato';
import { Busca, Chips, Linha, Tela, Vazio, s } from '../../../components/ui';

export default function EscolherServico() {
  const { id, etapa } = useLocalSearchParams<{ id: string; etapa: string }>();
  const db = useSQLiteContext();
  const router = useRouter();
  const [busca, setBusca] = useState('');
  const [tipo, setTipo] = useState<string | null | undefined>(undefined);
  const { dados: base } = useDados(async () => ({ o: await obterOrcamento(db, id), tipos: await listarTipos(db) }), [db, id]);
  const tipoAtual = tipo === undefined ? base?.o?.tipo_servico_id ?? null : tipo;
  const perda = base?.o?.perda_pct ?? 0;
  const doCliente = base?.o?.material_por_conta === 'cliente';
  const { dados: lista } = useDados(
    () => listarServicos(db, { tipoId: busca ? null : tipoAtual, busca, perdaPct: perda, materialDoCliente: doCliente }),
    [db, busca, tipoAtual, perda, doCliente],
  );

  return (
    <Tela rolar={false}>
      <View style={{ paddingHorizontal: 16, paddingTop: 12 }}>
        <Busca placeholder="Buscar serviço" value={busca} onChangeText={setBusca} autoFocus={false} />
        <Chips opcoes={base?.tipos ?? []} valor={tipoAtual} onChange={(v) => setTipo(v)} />
        <Text style={[s.ajuda, { marginBottom: 4 }]}>
          {doCliente ? 'Preço por unidade sem material (material por conta do cliente), antes do BDI.' : `Preço por unidade com perda de ${percentual(perda)} no material, antes do BDI.`}
        </Text>
      </View>
      <FlatList
        data={lista ?? []}
        keyExtractor={(x) => x.id}
        keyboardShouldPersistTaps="handled"
        contentContainerStyle={{ paddingHorizontal: 16, paddingBottom: 32 }}
        renderItem={({ item }) => (
          <Linha titulo={item.nome} subtitulo={`por ${item.unidade}`} valor={`${reais(item.precoUnCent)} / ${item.unidade}`}
            onPress={() => router.push({ pathname: '/orcamento/[id]/medida', params: { id, etapa, servico: item.id } })} />
        )}
        ListEmptyComponent={lista ? <Vazio texto={busca ? 'Nenhum serviço com esse nome.' : 'Nenhum serviço neste tipo. Cadastre no Catálogo de serviços.'} /> : undefined}
      />
    </Tela>
  );
}
