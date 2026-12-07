import { useState } from 'react';
import { FlatList, Pressable, Text, View } from 'react-native';
import { useRouter } from 'expo-router';
import { useSQLiteContext } from 'expo-sqlite';
import { listarPrecos } from '../../lib/repo';
import { useDados } from '../../lib/useDados';
import { reais } from '../../lib/formato';
import { Aviso, Busca, Linha, Tela, Vazio, cor, s } from '../../components/ui';

type Aba = 'material' | 'mao_de_obra';

export default function Precos() {
  const db = useSQLiteContext();
  const router = useRouter();
  const [aba, setAba] = useState<Aba>('material');
  const [busca, setBusca] = useState('');
  const { dados } = useDados(() => listarPrecos(db, aba, busca), [db, aba, busca]);
  const pendentes = (dados ?? []).filter((p) => !p.ajustado).length;

  return (
    <Tela rolar={false}>
      <View style={{ flexDirection: 'row', borderBottomWidth: 1, borderBottomColor: cor.linha }}>
        {(['material', 'mao_de_obra'] as Aba[]).map((a) => (
          <Pressable key={a} onPress={() => setAba(a)} style={{ flex: 1, alignItems: 'center', paddingVertical: 14, borderBottomWidth: 3, borderBottomColor: aba === a ? cor.acao : 'transparent' }}>
            <Text style={[s.texto, { fontWeight: '600', color: aba === a ? cor.acao : cor.apoio }]}>{a === 'material' ? 'Material' : 'Mão de obra'}</Text>
          </Pressable>
        ))}
      </View>
      <View style={{ paddingHorizontal: 16, paddingTop: 12 }}>
        <Busca placeholder={aba === 'material' ? 'Buscar material' : 'Buscar função'} value={busca} onChangeText={setBusca} />
        {pendentes > 0 && !busca ? <Aviso tom="alerta" texto={`${pendentes} preço(s) ainda são de exemplo. Toque para colocar o preço que você paga.`} /> : null}
      </View>
      <FlatList
        data={dados ?? []}
        keyExtractor={(p) => p.id}
        keyboardShouldPersistTaps="handled"
        contentContainerStyle={{ paddingHorizontal: 16, paddingBottom: 32 }}
        renderItem={({ item: p }) => (
          <Linha titulo={p.nome} subtitulo={p.ajustado ? 'seu preço' : 'preço de exemplo — toque para ajustar'}
            valor={reais(p.preco_cent)} valorApoio={`por ${p.unidade}`}
            onPress={() => router.push({ pathname: '/precos/editar', params: { aba, id: p.id } })} />
        )}
        ListEmptyComponent={dados ? <Vazio texto="Nada encontrado." /> : undefined}
      />
    </Tela>
  );
}
