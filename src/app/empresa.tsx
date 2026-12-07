import { useState } from 'react';
import { Text } from 'react-native';
import { useRouter } from 'expo-router';
import { useSQLiteContext } from 'expo-sqlite';
import { obterEmpresa, salvarEmpresa, type Empresa } from '../lib/repo';
import { useDados } from '../lib/useDados';
import { lerNumero, lerPercentual, numero } from '../lib/formato';
import { Botao, Campo, Secao, Tela, s } from '../components/ui';
import { erro } from '../lib/acoes';

export default function MinhaEmpresa() {
  const db = useSQLiteContext();
  const { dados } = useDados(() => obterEmpresa(db), [db]);
  return dados ? <Form e={dados} /> : null;
}

function Form({ e }: { e: Empresa }) {
  const db = useSQLiteContext();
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
      <Text style={s.ajuda}>Os dados ficam só neste celular.</Text>
    </Tela>
  );
}
