import { useLocalSearchParams, useRouter } from 'expo-router';
import { useSQLiteContext } from 'expo-sqlite';
import { atualizarOrcamento, obterOrcamento } from '../../../lib/repo';
import { useDados } from '../../../lib/useDados';
import { FormOrcamento } from '../../../components/FormOrcamento';

export default function Editar() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const db = useSQLiteContext();
  const router = useRouter();
  const { dados: o } = useDados(() => obterOrcamento(db, id), [db, id]);
  if (!o) return null;
  return (
    <FormOrcamento
      novo={false}
      inicial={{
        clienteId: o.cliente_id, clienteNome: o.cliente ?? '', clienteTelefone: o.cliente_telefone ?? '', titulo: o.titulo ?? '', localObra: o.local_obra ?? '',
        tipoServicoId: o.tipo_servico_id, avulso: !!o.avulso, validoAte: o.valido_ate, perdaPct: o.perda_pct, bdiPct: o.bdi_pct,
        materialDoCliente: o.material_por_conta === 'cliente', condicaoPagamento: o.condicao_pagamento ?? '', observacoes: o.observacoes ?? '',
      }}
      onSalvar={async (d) => {
        await atualizarOrcamento(db, id, d);
        router.back();
      }}
    />
  );
}
