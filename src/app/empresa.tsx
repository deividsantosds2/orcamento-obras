import { useState } from 'react';
import { Text, View } from 'react-native';
import { useRouter } from 'expo-router';
import { useBanco } from '@/lib/banco';
import { exportarDados, gravarConfig, lerBackup, lerConfig, obterEmpresa, restaurarDados, resumoBackup, salvarEmpresa, type Empresa } from '../lib/repo';
import { useDados } from '../lib/useDados';
import { agoraUTC, data, hojeISO, lerNumero, lerPercentual, numero } from '../lib/formato';
import { baixarTexto, escolherTexto, recarregarApp } from '../lib/arquivo';
import { salvarAgora } from '../lib/banco';
import { Botao, Campo, Secao, Tela, s } from '../components/ui';
import { aviso, erro, perguntar } from '../lib/acoes';

export default function MinhaEmpresa() {
  const db = useBanco();
  const { dados } = useDados(async () => ({ e: await obterEmpresa(db), ultimo: await lerConfig(db, 'ultimo_backup') }), [db]);
  return dados ? <Form e={dados.e} ultimo={dados.ultimo} /> : null;
}

function Form({ e, ultimo: ultimoInicial }: { e: Empresa; ultimo: string | null }) {
  const db = useBanco();
  const [ultimo, setUltimo] = useState(ultimoInicial);
  const router = useRouter();
  const [f, setF] = useState({
    nome: e.nome, documento: e.documento ?? '', telefone: e.telefone ?? '', email: e.email ?? '', endereco: e.endereco ?? '',
    perda: numero(e.perda_padrao_pct / 100), bdi: numero(e.bdi_padrao_pct / 100), validade: String(e.validade_padrao_dias),
    condicao: e.condicao_pagamento_padrao ?? '', obs: e.observacoes_padrao ?? '',
  });
  const set = (k: keyof typeof f) => (v: string) => setF((x) => ({ ...x, [k]: v }));
  const perda = lerPercentual(f.perda), bdi = lerPercentual(f.bdi), dias = lerNumero(f.validade);
  const ok = perda !== null && perda <= 10000 && bdi !== null && bdi <= 20000 && dias !== null && dias >= 1 && Number.isInteger(dias);

  const salvar = () => {
    if (!ok) return;
    salvarEmpresa(db, {
      nome: f.nome, documento: f.documento.trim() || null, telefone: f.telefone.trim() || null, email: f.email.trim() || null, endereco: f.endereco.trim() || null,
      perda_padrao_pct: perda!, bdi_padrao_pct: bdi!, validade_padrao_dias: dias!, condicao_pagamento_padrao: f.condicao.trim() || null, observacoes_padrao: f.obs.trim() || null,
    }).then(() => router.back()).catch(erro);
  };

  const fazerBackup = async () => {
    try {
      const b = await exportarDados(db);
      await baixarTexto(`backup-orcamentos-${hojeISO()}.json`, JSON.stringify(b));
      const agora = agoraUTC();
      await gravarConfig(db, 'ultimo_backup', agora);
      setUltimo(agora);
      await salvarAgora();
      aviso('Backup feito', 'Guarde o arquivo num lugar seguro (Google Drive, e-mail ou pen drive). Ele traz todos os orçamentos, clientes e preços.');
    } catch (x) { erro(x); }
  };
  const restaurar = async () => {
    try {
      const texto = await escolherTexto();
      if (!texto) return;
      const b = lerBackup(texto);
      const r = resumoBackup(b);
      const sim = await perguntar('Restaurar este backup?', `Backup de ${data(r.criado_em)} com ${r.orcamentos} orçamento(s) e ${r.clientes} cliente(s). Os dados atuais deste aparelho serão substituídos.`, 'Restaurar');
      if (!sim) return;
      await restaurarDados(db, b);
      await salvarAgora();
      aviso('Backup restaurado', 'Os dados foram carregados.');
      recarregarApp();
      router.dismissAll();
    } catch (x) { erro(x); }
  };

  return (
    <Tela rodape={<Botao titulo="Salvar" onPress={salvar} desabilitado={!ok} />}>
      <Secao titulo="DADOS QUE SAEM NO PDF" />
      <Campo rotulo="Nome da empresa" value={f.nome} onChangeText={set('nome')} autoCapitalize="words" />
      <Campo rotulo="CNPJ ou CPF" value={f.documento} onChangeText={set('documento')} keyboardType="numbers-and-punctuation" />
      <Campo rotulo="Telefone / WhatsApp" value={f.telefone} onChangeText={set('telefone')} keyboardType="phone-pad" />
      <Campo rotulo="E-mail" value={f.email} onChangeText={set('email')} keyboardType="email-address" autoCapitalize="none" />
      <Campo rotulo="Endereço" value={f.endereco} onChangeText={set('endereco')} />
      <Secao titulo="PADRÕES DE UM ORÇAMENTO NOVO" />
      <Campo rotulo="Perda de material" sufixo="%" value={f.perda} onChangeText={set('perda')} keyboardType="decimal-pad" />
      <Campo rotulo="BDI (lucro e despesas)" sufixo="%" value={f.bdi} onChangeText={set('bdi')} keyboardType="decimal-pad" />
      <Campo rotulo="Validade" sufixo="dias" value={f.validade} onChangeText={set('validade')} keyboardType="number-pad" />
      <Campo rotulo="Condição de pagamento" value={f.condicao} onChangeText={set('condicao')} multiline />
      <Campo rotulo="Observações" value={f.obs} onChangeText={set('obs')} multiline />
      <Secao titulo="BACKUP" />
      <Text style={[s.apoio, { marginBottom: 10 }]}>
        Os dados ficam só neste aparelho. Faça backup toda semana e guarde o arquivo fora dele.{'\n'}
        Último backup: {ultimo ? data(ultimo) : 'nunca'}.
      </Text>
      <View style={{ gap: 10 }}>
        <Botao titulo="Fazer backup agora" tipo="secundario" icone="download-outline" onPress={fazerBackup} />
        <Botao titulo="Restaurar um backup" tipo="texto" icone="refresh-outline" onPress={restaurar} />
      </View>
    </Tela>
  );
}
