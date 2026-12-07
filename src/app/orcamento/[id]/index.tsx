import { useState } from 'react';
import { Platform, Pressable, Text, View } from 'react-native';
import { Stack, useLocalSearchParams, useRouter } from 'expo-router';
import { useBanco } from '@/lib/banco';
import Ionicons from '@expo/vector-icons/Ionicons';
import { apagarEtapa, apagarOrcamento, duplicarOrcamento, moverEtapa, mudarStatus, obterEmpresa, obterOrcamento } from '../../../lib/repo';
import { useDados } from '../../../lib/useDados';
import { data, numero, percentual, reais } from '../../../lib/formato';
import { Aviso, Botao, LinhaTotal, Tela, cor, s, seloStatus } from '../../../components/ui';
import { confirmar, erro, menu, perguntar } from '../../../lib/acoes';
import { enviarPdf, verPdf } from '../../../lib/compartilhar';

export default function Orcamento() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const db = useBanco();
  const router = useRouter();
  const [ocupado, setOcupado] = useState<null | 'ver' | 'enviar'>(null);
  const { dados, recarregar } = useDados(async () => ({ o: await obterOrcamento(db, id), e: await obterEmpresa(db) }), [db, id]);
  const o = dados?.o;

  if (!dados) return null;
  if (!o) return <Tela><Text style={s.texto}>Este orçamento foi apagado.</Text></Tela>;

  const exec = (fn: () => Promise<unknown>) => () => { fn().then(recarregar).catch(erro); };
  const temItens = o.etapas.some((e) => e.itens.length);
  const multiEtapas = !o.avulso || o.etapas.length > 1;

  const menuOrcamento = () =>
    menu(`Orçamento ${o.numero}`, [
      { titulo: 'Editar dados, perda e BDI', acao: () => router.push(`/orcamento/${id}/editar`) },
      { titulo: 'Lista de material', acao: () => router.push(`/orcamento/${id}/material`) },
      { titulo: 'Duplicar', acao: () => duplicarOrcamento(db, id).then((n) => router.push(`/orcamento/${n}`)).catch(erro) },
      ...(o.status !== 'aprovado' ? [{ titulo: 'Marcar como aprovado', acao: exec(() => mudarStatus(db, id, 'aprovado')) }] : []),
      ...(o.status !== 'recusado' ? [{ titulo: 'Marcar como recusado', acao: exec(() => mudarStatus(db, id, 'recusado')) }] : []),
      ...(o.status !== 'rascunho' ? [{ titulo: 'Voltar para rascunho', acao: exec(() => mudarStatus(db, id, 'rascunho')) }] : []),
      { titulo: 'Apagar orçamento', perigo: true, acao: () => confirmar('Apagar orçamento?', `O orçamento ${o.numero} será apagado deste celular.`, 'Apagar', () => apagarOrcamento(db, id).then(() => router.back()).catch(erro)) },
    ]);

  const menuEtapa = (etapaId: string, nome: string, n: number) =>
    menu(nome, [
      { titulo: 'Renomear', acao: () => router.push({ pathname: '/orcamento/[id]/etapa', params: { id, etapa: etapaId, nome } }) },
      { titulo: 'Mover para cima', acao: exec(() => moverEtapa(db, etapaId, -1)) },
      { titulo: 'Mover para baixo', acao: exec(() => moverEtapa(db, etapaId, 1)) },
      { titulo: 'Apagar etapa', perigo: true, acao: () => confirmar('Apagar etapa?', n ? `Os ${n} serviço(s) desta etapa também serão apagados.` : 'A etapa está vazia.', 'Apagar', exec(() => apagarEtapa(db, etapaId))) },
    ]);

  const ver = async () => { setOcupado('ver'); try { await verPdf(o, dados.e); } catch (e) { erro(e); } finally { setOcupado(null); } };
  const enviar = async () => {
    setOcupado('enviar');
    try {
      await enviarPdf(o, dados.e);
      if (o.status === 'rascunho') {
        const marcar = Platform.OS !== 'web' || (await perguntar('Marcar como enviado?', 'Depois de mandar o PDF ao cliente, marque o orçamento como enviado. Assim os valores dele não mudam se você reajustar preços.', 'Marcar'));
        if (marcar) { await mudarStatus(db, id, 'enviado'); recarregar(); }
      }
    } catch (e) { erro(e); } finally { setOcupado(null); }
  };

  return (
    <Tela rodape={Platform.OS === 'web' ? (
      <Botao titulo="Gerar PDF" icone="document-text-outline" onPress={enviar} carregando={ocupado === 'enviar'} desabilitado={!temItens} />
    ) : (<>
      <Botao titulo="Ver PDF" tipo="secundario" icone="document-text-outline" onPress={ver} carregando={ocupado === 'ver'} desabilitado={!temItens} estilo={{ flexGrow: 0, flexBasis: '38%' }} />
      <Botao titulo="Enviar" icone="send" onPress={enviar} carregando={ocupado === 'enviar'} desabilitado={!temItens} />
    </>)}>
      <Stack.Screen options={{
        title: `Nº ${o.numero}`,
        headerRight: () => (
          <Pressable onPress={menuOrcamento} hitSlop={12} accessibilityLabel="Opções do orçamento" style={{ padding: 4 }}>
            <Ionicons name="ellipsis-horizontal-circle" size={26} color={cor.acao} />
          </Pressable>
        ),
      }} />

      <Pressable onPress={() => router.push(`/orcamento/${id}/editar`)} style={[s.cartao, { flexDirection: 'row' }]}>
        <View style={{ flex: 1 }}>
          <Text style={[s.texto, { fontWeight: '700', fontSize: 18 }]}>{o.cliente || 'Sem cliente'}</Text>
          {o.titulo ? <Text style={s.apoio}>{o.titulo}</Text> : null}
          {o.local_obra ? <Text style={s.apoio}>{o.local_obra}</Text> : null}
          <Text style={s.apoio}>Válido até {data(o.valido_ate)} · perda {percentual(o.perda_pct)} · BDI {percentual(o.bdi_pct)}</Text>
        </View>
        <View style={{ alignItems: 'flex-end', justifyContent: 'space-between' }}>
          {seloStatus(o)}
          <Ionicons name="create-outline" size={20} color={cor.acao} />
        </View>
      </Pressable>

      {o.status !== 'rascunho' ? <Aviso texto="Este orçamento já foi enviado: mudanças na tabela de preços não alteram os valores dele." /> : null}

      {o.etapas.map((e) => (
        <View key={e.id} style={s.cartao}>
          <View style={{ flexDirection: 'row', alignItems: 'center', marginBottom: 4 }}>
            <Text style={[s.texto, { fontWeight: '700', flex: 1 }]}>{multiEtapas ? e.nome : 'Serviços'}</Text>
            <Text style={s.valor}>{reais(e.vendaCent)}</Text>
            {multiEtapas ? (
              <Pressable onPress={() => menuEtapa(e.id, e.nome, e.itens.length)} hitSlop={10} style={{ paddingLeft: 10 }} accessibilityLabel={`Opções da etapa ${e.nome}`}>
                <Ionicons name="ellipsis-horizontal" size={22} color={cor.apoio} />
              </Pressable>
            ) : null}
          </View>
          {e.itens.length === 0 ? <Text style={s.apoio}>Nenhum serviço</Text> : null}
          {e.itens.map((i) => (
            <Pressable key={i.id} onPress={() => router.push({ pathname: '/orcamento/[id]/medida', params: { id, item: i.id } })}
              style={({ pressed }) => [{ flexDirection: 'row', paddingVertical: 10, borderTopWidth: 1, borderTopColor: cor.linha }, pressed ? { backgroundColor: cor.fundoSuave } : null]}>
              <View style={{ flex: 1, paddingRight: 8 }}>
                <Text style={s.texto}>{i.nome}</Text>
                <Text style={s.apoio}>{numero(i.quantidade)} {i.unidade}</Text>
              </View>
              <Text style={s.valor}>{reais(i.vendaCent)}</Text>
            </Pressable>
          ))}
          <Botao titulo="Adicionar serviço" tipo="texto" icone="add" onPress={() => router.push({ pathname: '/orcamento/[id]/servico', params: { id, etapa: e.id } })} />
        </View>
      ))}
      {multiEtapas ? <Botao titulo="Nova etapa" tipo="secundario" icone="add" onPress={() => router.push({ pathname: '/orcamento/[id]/etapa', params: { id } })} /> : null}

      <View style={[s.cartao, { marginTop: 16 }]}>
        <LinhaTotal rotulo="Material" valor={o.material_por_conta === 'cliente' ? 'por conta do cliente' : reais(o.totais.materialCent)} />
        <LinhaTotal rotulo="Mão de obra" valor={reais(o.totais.maoObraCent)} />
        <LinhaTotal rotulo="Seu custo" valor={reais(o.totais.custoCent)} />
        <LinhaTotal rotulo={`BDI (${percentual(o.bdi_pct)})`} valor={reais(o.totais.bdiCent)} />
        <View style={{ height: 1, backgroundColor: cor.linha, marginVertical: 6 }} />
        <LinhaTotal rotulo="Total para o cliente" valor={reais(o.totais.totalCent)} forte />
        {o.totais.horas > 0 ? <Text style={s.apoio}>Mão de obra estimada: {numero(o.totais.horas, 1)} h</Text> : null}
      </View>
      {o.bdi_pct === 0 && temItens ? <Aviso tom="alerta" texto="BDI em 0%: o total é só o seu custo, sem lucro nem despesas. Ajuste em Editar dados." /> : null}
    </Tela>
  );
}
