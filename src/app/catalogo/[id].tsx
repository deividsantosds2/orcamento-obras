import { Text, View } from 'react-native';
import { Stack, useLocalSearchParams } from 'expo-router';
import { useSQLiteContext } from 'expo-sqlite';
import { obterEmpresa, obterServico } from '../../lib/repo';
import { calcularItem } from '../../lib/calculo';
import { useDados } from '../../lib/useDados';
import { numero, percentual, reais } from '../../lib/formato';
import { Aviso, LinhaTotal, Secao, Tela, cor, s } from '../../components/ui';

export default function Servico() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const db = useSQLiteContext();
  const { dados } = useDados(async () => ({ sv: await obterServico(db, id), e: await obterEmpresa(db) }), [db, id]);
  if (!dados?.sv) return null;
  const { sv, e } = dados;
  const r = calcularItem(sv.linhas, 1, e.perda_padrao_pct, false);
  const linha = (tipo: 'material' | 'mao_de_obra') => r.linhas.filter((l) => l.tipo === tipo).map((l, i) => (
    <View key={tipo + i} style={{ flexDirection: 'row', paddingVertical: 8, borderBottomWidth: 1, borderBottomColor: cor.linha }}>
      <Text style={[s.texto, { flex: 1, fontSize: 15 }]}>{l.nome}</Text>
      <Text style={[s.apoio, { marginRight: 12, marginTop: 0 }]}>{numero(l.quantidade, 3)} {l.unidade}</Text>
      <Text style={[s.valor, { fontSize: 15, minWidth: 84, textAlign: 'right' }]}>{reais(l.custoCent)}</Text>
    </View>
  ));
  return (
    <Tela>
      <Stack.Screen options={{ title: sv.tipo }} />
      <Text style={[s.texto, { fontSize: 18, fontWeight: '700' }]}>{sv.nome}</Text>
      <Text style={[s.apoio, { marginBottom: 12 }]}>Composição para 1 {sv.unidade}</Text>
      {sv.premissas ? <Aviso texto={sv.premissas} /> : null}
      <Secao titulo={`MATERIAL (com perda de ${percentual(e.perda_padrao_pct)})`} />
      {linha('material')}
      <Secao titulo="MÃO DE OBRA" />
      {linha('mao_de_obra')}
      <View style={[s.cartao, { marginTop: 16 }]}>
        <LinhaTotal rotulo="Material" valor={reais(r.materialCent)} />
        <LinhaTotal rotulo="Mão de obra" valor={reais(r.maoObraCent)} />
        <LinhaTotal rotulo={`Custo por ${sv.unidade}`} valor={reais(r.materialCent + r.maoObraCent)} forte />
      </View>
      <Text style={s.ajuda}>Os preços vêm de Meus preços. Edição das composições chega na próxima versão.</Text>
    </Tela>
  );
}
