import { Share, Text } from 'react-native';
import { useLocalSearchParams } from 'expo-router';
import { useSQLiteContext } from 'expo-sqlite';
import { listaDeCompraDoOrcamento, obterOrcamento } from '../../../lib/repo';
import { useDados } from '../../../lib/useDados';
import { numero, percentual, reais } from '../../../lib/formato';
import { textoListaCompra } from '../../../lib/pdf';
import { Aviso, Botao, Linha, LinhaTotal, Tela, Vazio, s } from '../../../components/ui';
import { erro } from '../../../lib/acoes';

export default function Material() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const db = useSQLiteContext();
  const { dados } = useDados(async () => ({ o: await obterOrcamento(db, id), l: await listaDeCompraDoOrcamento(db, id) }), [db, id]);
  if (!dados?.o) return null;
  const { o, l } = dados;
  const total = l.reduce((t, x) => t + x.custoCent, 0);
  const compartilhar = () => Share.share({ message: textoListaCompra(o.numero, l) }).catch(erro);
  return (
    <Tela rodape={l.length ? <Botao titulo="Compartilhar lista" icone="share-outline" onPress={compartilhar} /> : undefined}>
      <Aviso texto={`Quantidades somadas de todos os serviços, com perda de ${percentual(o.perda_pct)}, arredondadas para a embalagem de compra.`} />
      {l.length === 0 ? <Vazio texto="Este orçamento ainda não tem material." /> : null}
      {l.map((x) => (
        <Linha key={x.nome} titulo={x.nome} subtitulo={`precisa de ${numero(x.quantidadeUso, 2)} ${x.unidadeUso}`}
          valor={`${numero(x.quantidadeCompra, 0)} ${x.unidadeCompra}`} valorApoio={reais(x.custoCent)} />
      ))}
      {l.length ? <LinhaTotal rotulo="Estimativa de compra" valor={reais(total)} forte /> : null}
      {l.length ? <Text style={s.ajuda}>Valor da compra com embalagens inteiras; pode ser maior que o material do orçamento.</Text> : null}
    </Tela>
  );
}
