import { useRouter } from 'expo-router';
import { useSQLiteContext } from 'expo-sqlite';
import { criarOrcamento, padroesNovoOrcamento } from '../../lib/repo';
import { useDados } from '../../lib/useDados';
import { FormOrcamento } from '../../components/FormOrcamento';

export default function Novo() {
  const db = useSQLiteContext();
  const router = useRouter();
  const { dados } = useDados(() => padroesNovoOrcamento(db), [db]);
  if (!dados) return null;
  return (
    <FormOrcamento
      novo
      inicial={{ ...dados, clienteId: null, clienteNome: '', clienteTelefone: '', titulo: '', localObra: '', tipoServicoId: 'pedreiro', avulso: false, materialDoCliente: false }}
      onSalvar={async (d) => {
        const id = await criarOrcamento(db, d);
        router.replace(`/orcamento/${id}`);
      }}
    />
  );
}
