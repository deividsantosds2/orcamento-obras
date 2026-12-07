import { useEffect, useState } from 'react';
import { Pressable, Text, View } from 'react-native';
import { useSQLiteContext } from 'expo-sqlite';
import { listarClientes, listarTipos, salvarCliente, type Cliente, type DadosOrcamento, type Tipo } from '../lib/repo';
import { data, lerData, lerPercentual, numero } from '../lib/formato';
import { Botao, Campo, Chips, Interruptor, Secao, Tela, cor, s } from './ui';
import { erro } from '../lib/acoes';

export type Inicial = DadosOrcamento & { clienteNome: string; clienteTelefone: string };

export function FormOrcamento({ inicial, novo, onSalvar }: { inicial: Inicial; novo: boolean; onSalvar: (d: DadosOrcamento) => Promise<void> }) {
  const db = useSQLiteContext();
  const [tipos, setTipos] = useState<Tipo[]>([]);
  const [tipo, setTipo] = useState<string | null>(inicial.tipoServicoId);
  const [avulso, setAvulso] = useState(inicial.avulso);
  const [clienteId, setClienteId] = useState<string | null>(inicial.clienteId);
  const [clienteNome, setClienteNome] = useState(inicial.clienteNome);
  const [telefone, setTelefone] = useState(inicial.clienteTelefone);
  const [sugestoes, setSugestoes] = useState<Cliente[]>([]);
  const [titulo, setTitulo] = useState(inicial.titulo);
  const [local, setLocal] = useState(inicial.localObra);
  const [validade, setValidade] = useState(data(inicial.validoAte));
  const [perda, setPerda] = useState(numero(inicial.perdaPct / 100));
  const [bdi, setBdi] = useState(numero(inicial.bdiPct / 100));
  const [doCliente, setDoCliente] = useState(inicial.materialDoCliente);
  const [condicao, setCondicao] = useState(inicial.condicaoPagamento);
  const [obs, setObs] = useState(inicial.observacoes);
  const [salvando, setSalvando] = useState(false);
  const [tentou, setTentou] = useState(false);

  useEffect(() => { listarTipos(db).then(setTipos); }, [db]);
  useEffect(() => {
    if (!clienteNome.trim() || clienteId) { setSugestoes([]); return; }
    let vivo = true;
    listarClientes(db, clienteNome).then((l) => { if (vivo) setSugestoes(l.slice(0, 5)); });
    return () => { vivo = false; };
  }, [db, clienteNome, clienteId]);

  const vData = lerData(validade);
  const vPerda = lerPercentual(perda);
  const vBdi = lerPercentual(bdi);
  const erros = {
    cliente: !clienteNome.trim() ? 'Informe o cliente.' : null,
    validade: !vData ? 'Use o formato dd/mm/aaaa.' : null,
    perda: vPerda === null || vPerda > 10000 ? 'Informe um percentual entre 0 e 100.' : null,
    bdi: vBdi === null || vBdi > 20000 ? 'Informe um percentual entre 0 e 200.' : null,
  };
  const valido = !Object.values(erros).some(Boolean);

  const salvar = async () => {
    setTentou(true);
    if (!valido) return;
    setSalvando(true);
    try {
      let cid = clienteId;
      if (!cid || clienteNome.trim() !== inicial.clienteNome || telefone !== inicial.clienteTelefone)
        cid = await salvarCliente(db, { id: cid ?? undefined, nome: clienteNome, telefone: telefone.trim() || null });
      await onSalvar({
        clienteId: cid, titulo, localObra: local, tipoServicoId: tipo, avulso, validoAte: vData!, perdaPct: vPerda!, bdiPct: vBdi!,
        materialDoCliente: doCliente, condicaoPagamento: condicao, observacoes: obs,
      });
    } catch (e) {
      erro(e);
    } finally {
      setSalvando(false);
    }
  };

  return (
    <Tela rodape={<Botao titulo={novo ? 'Criar e lançar serviços' : 'Salvar'} onPress={salvar} carregando={salvando} />}>
      {novo ? (
        <>
          <Secao titulo="TIPO DE SERVIÇO" />
          <Chips opcoes={tipos} valor={tipo} onChange={setTipo} />
          <Text style={[s.ajuda, { marginBottom: 12 }]}>O orçamento já começa com as etapas do tipo escolhido.</Text>
          <Interruptor rotulo="Serviço avulso" ajuda="Sem divisão em etapas, para serviço pequeno." valor={avulso} onChange={setAvulso} />
        </>
      ) : null}

      <Secao titulo="CLIENTE" />
      <Campo rotulo="Nome do cliente" value={clienteNome} onChangeText={(t) => { setClienteNome(t); if (clienteId && t !== inicial.clienteNome) setClienteId(null); }}
        erro={tentou ? erros.cliente : null} autoCapitalize="words" returnKeyType="next" />
      {sugestoes.length ? (
        <View style={[s.cartao, { marginTop: -8, paddingVertical: 0 }]}>
          {sugestoes.map((c) => (
            <Pressable key={c.id} onPress={() => { setClienteId(c.id); setClienteNome(c.nome); setTelefone(c.telefone ?? ''); setSugestoes([]); }} style={{ paddingVertical: 12 }}>
              <Text style={s.texto}>{c.nome}</Text>
              {c.telefone ? <Text style={s.apoio}>{c.telefone}</Text> : null}
            </Pressable>
          ))}
        </View>
      ) : null}
      <Campo rotulo="Telefone (opcional)" value={telefone} onChangeText={setTelefone} keyboardType="phone-pad" />

      <Secao titulo="OBRA" />
      <Campo rotulo="Título (opcional)" value={titulo} onChangeText={setTitulo} placeholder="Ex.: Reforma do banheiro" />
      <Campo rotulo="Local da obra" value={local} onChangeText={setLocal} placeholder="Endereço ou bairro" />
      <Campo rotulo="Válido até" value={validade} onChangeText={setValidade} placeholder="dd/mm/aaaa" keyboardType="numbers-and-punctuation" erro={tentou ? erros.validade : null} />

      <Secao titulo="PERDA, BDI E CONDIÇÕES" />
      <View style={{ flexDirection: 'row', gap: 12 }}>
        <View style={{ flex: 1 }}><Campo rotulo="Perda de material" sufixo="%" value={perda} onChangeText={setPerda} keyboardType="decimal-pad" ajuda="Quebra e recorte" erro={erros.perda} /></View>
        <View style={{ flex: 1 }}><Campo rotulo="BDI" sufixo="%" value={bdi} onChangeText={setBdi} keyboardType="decimal-pad" ajuda="Lucro e despesas" erro={erros.bdi} /></View>
      </View>
      <Interruptor rotulo="Material por conta do cliente" ajuda="O orçamento cobra só a mão de obra." valor={doCliente} onChange={setDoCliente} />
      <Campo rotulo="Condição de pagamento" value={condicao} onChangeText={setCondicao} placeholder="Ex.: 30% de entrada e o restante por etapa" multiline />
      <Campo rotulo="Observações" value={obs} onChangeText={setObs} multiline placeholder="Sai no PDF do orçamento" />
      <Text style={[s.ajuda, { color: cor.apoio }]}>Perda e BDI valem só para este orçamento. Os padrões ficam em Minha empresa.</Text>
    </Tela>
  );
}
