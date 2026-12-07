import { useState } from 'react';
import { Alert, Text } from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { useSQLiteContext } from 'expo-sqlite';
import { ajustarPreco, listarPrecos } from '../../lib/repo';
import { useDados } from '../../lib/useDados';
import { lerReaisEmCentavos, numero, reais } from '../../lib/formato';
import { Botao, Campo, Tela, s } from '../../components/ui';
import { erro } from '../../lib/acoes';

export default function EditarPreco() {
  const { aba, id } = useLocalSearchParams<{ aba: 'material' | 'mao_de_obra'; id: string }>();
  const db = useSQLiteContext();
  const router = useRouter();
  const { dados } = useDados(async () => (await listarPrecos(db, aba)).find((p) => p.id === id) ?? null, [db, aba, id]);
  const [texto, setTexto] = useState<string | null>(null);
  if (!dados) return null;
  const valor = texto ?? numero(dados.preco_cent / 100);
  const cent = lerReaisEmCentavos(valor);

  const concluir = (n: number) => {
    if (n > 0) Alert.alert('Preço atualizado', `${n} orçamento(s) em rascunho foram recalculados. Os já enviados não mudam.`);
    router.back();
  };
  const salvar = () => { if (cent !== null) ajustarPreco(db, aba, id, cent).then(concluir).catch(erro); };
  const voltar = () => ajustarPreco(db, aba, id, 0, true).then(concluir).catch(erro);

  return (
    <Tela rodape={<>
      {dados.ajustado && dados.preco_referencia_cent != null ? <Botao titulo="Usar o de exemplo" tipo="secundario" onPress={voltar} estilo={{ flexGrow: 0, flexBasis: '45%' }} /> : null}
      <Botao titulo="Salvar" onPress={salvar} desabilitado={cent === null} />
    </>}>
      <Text style={[s.texto, { fontSize: 18, fontWeight: '700', marginBottom: 12 }]}>{dados.nome}</Text>
      <Campo rotulo={`Preço por ${dados.unidade}`} value={valor} onChangeText={setTexto} keyboardType="decimal-pad" autoFocus
        sufixo={`/ ${dados.unidade}`} erro={cent === null ? 'Digite um valor, ex.: 39,90' : null} />
      {dados.preco_referencia_cent != null ? <Text style={s.ajuda}>Preço de exemplo: {reais(dados.preco_referencia_cent)}</Text> : null}
      <Text style={[s.ajuda, { marginTop: 12 }]}>Ao salvar, os orçamentos em rascunho que usam este item são recalculados. Os já enviados continuam com o preço da época.</Text>
    </Tela>
  );
}
