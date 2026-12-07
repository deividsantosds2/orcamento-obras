import { useState } from 'react';
import { FlatList, Pressable, Text, View } from 'react-native';
import { Stack, useRouter } from 'expo-router';
import { useBanco } from '@/lib/banco';
import Ionicons from '@expo/vector-icons/Ionicons';
import { lerConfig, listarOrcamentos, obterEmpresa, type OrcamentoLista } from '../lib/repo';
import { useDados } from '../lib/useDados';
import { data, reais } from '../lib/formato';
import { Aviso, Botao, Busca, Tela, Vazio, cor, s, seloStatus } from '../components/ui';
import { menu } from '../lib/acoes';

export default function Inicio() {
  const db = useBanco();
  const router = useRouter();
  const [busca, setBusca] = useState('');
  const { dados } = useDados(async () => ({ lista: await listarOrcamentos(db, busca), empresa: await obterEmpresa(db), ultimo: await lerConfig(db, 'ultimo_backup') }), [db, busca]);
  const semBackup = !!dados && dados.lista.length > 0 && !busca && (!dados.ultimo || Date.now() - Date.parse(dados.ultimo) > 7 * 24 * 3600 * 1000);

  const abrirMenu = () =>
    menu('Cadastros', [
      { titulo: 'Meus preços', acao: () => router.push('/precos') },
      { titulo: 'Catálogo de serviços', acao: () => router.push('/catalogo') },
      { titulo: 'Minha empresa', acao: () => router.push('/empresa') },
    ]);

  const item = ({ item: o }: { item: OrcamentoLista }) => (
    <Pressable onPress={() => router.push(`/orcamento/${o.id}`)} style={({ pressed }) => [s.linha, { paddingHorizontal: 16 }, pressed ? { backgroundColor: cor.fundoSuave } : null]}>
      <View style={{ flex: 1, paddingRight: 12 }}>
        <Text style={s.texto} numberOfLines={1}>{o.cliente || o.titulo || 'Sem cliente'}</Text>
        <Text style={s.apoio} numberOfLines={1}>Nº {o.numero} · {o.titulo && o.cliente ? `${o.titulo} · ` : ''}válido até {data(o.valido_ate)}</Text>
      </View>
      <View style={{ alignItems: 'flex-end', gap: 4 }}>
        <Text style={s.valor}>{reais(o.total_cent)}</Text>
        {seloStatus(o)}
      </View>
    </Pressable>
  );

  return (
    <Tela rolar={false} rodape={<Botao titulo="Novo orçamento" icone="add" onPress={() => router.push('/orcamento/novo')} />}>
      <Stack.Screen
        options={{
          headerRight: () => (
            <Pressable onPress={abrirMenu} hitSlop={12} accessibilityLabel="Cadastros" style={{ padding: 4 }}>
              <Ionicons name="menu" size={26} color={cor.acao} />
            </Pressable>
          ),
        }}
      />
      <View style={{ paddingHorizontal: 16, paddingTop: 12 }}>
        {dados && !dados.empresa.nome ? (
          <Pressable onPress={() => router.push('/empresa')}>
            <Aviso tom="alerta" texto="Cadastre o nome e o telefone da sua empresa para saírem no PDF. Toque aqui." />
          </Pressable>
        ) : null}
        {semBackup ? (
          <Pressable onPress={() => router.push('/empresa')}>
            <Aviso tom="alerta" texto={dados?.ultimo ? 'Faz mais de 7 dias do último backup. Toque aqui para fazer agora.' : 'Você ainda não fez backup dos orçamentos. Toque aqui para fazer.'} />
          </Pressable>
        ) : null}
        <Busca placeholder="Buscar por cliente, número ou local" value={busca} onChangeText={setBusca} />
      </View>
      <FlatList
        data={dados?.lista ?? []}
        keyExtractor={(o) => o.id}
        renderItem={item}
        keyboardShouldPersistTaps="handled"
        ListEmptyComponent={dados ? <Vazio texto={busca ? 'Nenhum orçamento encontrado.' : 'Nenhum orçamento ainda. Toque em "Novo orçamento" para começar.'} /> : undefined}
      />
    </Tela>
  );
}
