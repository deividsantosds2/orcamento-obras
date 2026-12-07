import { useEffect, useState } from 'react';
import { Modal, Pressable, Text, View } from 'react-native';
import { assinarMenu, type Opcao } from '../lib/acoes';
import { cor, s } from './ui';

export function MenuHost() {
  const [m, setM] = useState<{ titulo: string; opcoes: Opcao[] } | null>(null);
  useEffect(() => assinarMenu(setM), []);
  if (!m) return null;
  const fechar = () => setM(null);
  return (
    <Modal transparent visible animationType="fade" onRequestClose={fechar}>
      <Pressable onPress={fechar} style={{ flex: 1, backgroundColor: 'rgba(17,24,39,0.45)', justifyContent: 'flex-end', alignItems: 'center' }}>
        <Pressable style={{ width: '100%', maxWidth: 480, backgroundColor: cor.fundo, borderTopLeftRadius: 12, borderTopRightRadius: 12, padding: 8, paddingBottom: 16 }}>
          <Text style={[s.apoio, { textAlign: 'center', paddingVertical: 10 }]}>{m.titulo}</Text>
          {m.opcoes.map((o) => (
            <Pressable key={o.titulo} onPress={() => { fechar(); o.acao(); }}
              style={({ pressed, hovered }: { pressed: boolean; hovered?: boolean }) => [{ paddingVertical: 14, paddingHorizontal: 16, borderRadius: 8 }, pressed || hovered ? { backgroundColor: cor.fundoSuave } : null]}>
              <Text style={[s.texto, { color: o.perigo ? cor.perigo : cor.acao, textAlign: 'center', fontWeight: '500' }]}>{o.titulo}</Text>
            </Pressable>
          ))}
          <View style={{ height: 1, backgroundColor: cor.linha, marginVertical: 6 }} />
          <Pressable onPress={fechar} style={{ paddingVertical: 14 }}>
            <Text style={[s.texto, { textAlign: 'center', fontWeight: '700' }]}>Cancelar</Text>
          </Pressable>
        </Pressable>
      </Pressable>
    </Modal>
  );
}
