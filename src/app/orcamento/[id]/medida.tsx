import { useMemo, useState } from 'react';
import { Text, View } from 'react-native';
import { Stack, useLocalSearchParams, useRouter } from 'expo-router';
import { useSQLiteContext } from 'expo-sqlite';
import { adicionarItem, alterarItem, apagarItem, linhasDoItem, obterItem, obterOrcamento, obterServico } from '../../../lib/repo';
import { calcularItem, precoVendaItem } from '../../../lib/calculo';
import { useDados } from '../../../lib/useDados';
import { lerNumero, numero, percentual, reais } from '../../../lib/formato';
import { Aviso, Botao, Campo, LinhaTotal, Secao, Tela, cor, s } from '../../../components/ui';
import { confirmar, erro } from '../../../lib/acoes';

export default function Medida() {
  const { id, etapa, servico, item } = useLocalSearchParams<{ id: string; etapa?: string; servico?: string; item?: string }>();
  const db = useSQLiteContext();
  const router = useRouter();
  const [texto, setTexto] = useState<string | null>(null);
  const [salvando, setSalvando] = useState(false);

  const { dados } = useDados(async () => {
    const o = await obterOrcamento(db, id);
    if (item) {
      const it = await obterItem(db, item);
      if (!it) return null;
      return { o, nome: it.nome, unidade: it.unidade, premissas: it.premissas, linhas: await linhasDoItem(db, item), quantidade: it.quantidade };
    }
    const sv = await obterServico(db, servico!);
    if (!sv) return null;
    return { o, nome: sv.nome, unidade: sv.unidade, premissas: sv.premissas, linhas: sv.linhas, quantidade: null as number | null };
  }, [db, id, item, servico]);

  const valorTexto = texto ?? (dados?.quantidade != null ? numero(dados.quantidade, 4) : '');
  const qtd = lerNumero(valorTexto);
  const prev = useMemo(() => {
    if (!dados?.o || !qtd || qtd <= 0) return null;
    const r = calcularItem(dados.linhas, qtd, dados.o.perda_pct, dados.o.material_por_conta === 'cliente');
    return { ...r, venda: precoVendaItem(r.materialCent, r.maoObraCent, dados.o.bdi_pct) };
  }, [dados, qtd]);

  if (!dados) return null;
  const o = dados.o!;

  const salvar = async () => {
    if (!qtd || qtd <= 0) return;
    setSalvando(true);
    try {
      if (item) await alterarItem(db, item, qtd);
      else await adicionarItem(db, etapa!, servico!, qtd);
      router.dismissTo(`/orcamento/${id}`);
    } catch (e) { erro(e); setSalvando(false); }
  };

  return (
    <Tela rodape={<>
      {item ? <Botao titulo="Remover" tipo="perigo" estilo={{ flexGrow: 0, flexBasis: '34%' }}
        onPress={() => confirmar('Remover serviço?', dados.nome, 'Remover', () => apagarItem(db, item).then(() => router.back()).catch(erro))} /> : null}
      <Botao titulo={item ? 'Salvar' : 'Adicionar'} onPress={salvar} carregando={salvando} desabilitado={!qtd || qtd <= 0} />
    </>}>
      <Stack.Screen options={{ title: item ? 'Editar medida' : 'Medida' }} />
      <Text style={[s.texto, { fontSize: 18, fontWeight: '700', marginBottom: 4 }]}>{dados.nome}</Text>
      {dados.premissas ? <Aviso texto={dados.premissas} /> : null}
      <Campo rotulo={`Medida (${dados.unidade})`} sufixo={dados.unidade} value={valorTexto} onChangeText={setTexto} keyboardType="decimal-pad" autoFocus
        placeholder="0" erro={valorTexto && (!qtd || qtd <= 0) ? 'Digite um número maior que zero, ex.: 12,5' : null} style={{ flex: 1, fontSize: 28, fontWeight: '700', paddingHorizontal: 12, color: cor.texto }} />
      {prev ? (
        <>
          <Secao titulo="O QUE ENTRA" />
          {prev.linhas.map((l, i) => (
            <View key={i} style={{ flexDirection: 'row', paddingVertical: 6, borderBottomWidth: 1, borderBottomColor: cor.linha }}>
              <Text style={[s.texto, { flex: 1, fontSize: 15 }]}>{l.nome}</Text>
              <Text style={[s.apoio, { marginRight: 12, marginTop: 0 }]}>{numero(l.quantidade, 2)} {l.unidade}</Text>
              <Text style={[s.valor, { fontSize: 15, minWidth: 92, textAlign: 'right' }]}>{l.tipo === 'material' && o.material_por_conta === 'cliente' ? '—' : reais(l.custoCent)}</Text>
            </View>
          ))}
          <View style={[s.cartao, { marginTop: 14 }]}>
            <LinhaTotal rotulo={`Material (perda ${percentual(o.perda_pct)})`} valor={o.material_por_conta === 'cliente' ? 'do cliente' : reais(prev.materialCent)} />
            <LinhaTotal rotulo="Mão de obra" valor={reais(prev.maoObraCent)} />
            <LinhaTotal rotulo={`Com BDI de ${percentual(o.bdi_pct)}`} valor={reais(prev.venda)} forte />
          </View>
        </>
      ) : null}
    </Tela>
  );
}
