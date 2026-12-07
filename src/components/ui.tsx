import React from 'react';
import { ActivityIndicator, Pressable, ScrollView, StyleSheet, Switch, Text, TextInput, View, type TextInputProps, type ViewStyle } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Ionicons from '@expo/vector-icons/Ionicons';

export const cor = {
  fundo: '#FFFFFF', fundoSuave: '#F3F4F6', texto: '#111827', apoio: '#4B5563', linha: '#E5E7EB',
  acao: '#1D4ED8', acaoSuave: '#DBEAFE', perigo: '#B91C1C', ok: '#15803D', alerta: '#B45309',
};

export function Tela({ children, rodape, rolar = true }: { children: React.ReactNode; rodape?: React.ReactNode; rolar?: boolean }) {
  const ins = useSafeAreaInsets();
  return (
    <View style={{ flex: 1, backgroundColor: cor.fundo }}>
      {rolar ? (
        <ScrollView contentContainerStyle={{ padding: 16, paddingBottom: 32 }} keyboardShouldPersistTaps="handled" keyboardDismissMode="on-drag" automaticallyAdjustKeyboardInsets>
          {children}
        </ScrollView>
      ) : (
        <View style={{ flex: 1 }}>{children}</View>
      )}
      {rodape ? <View style={[s.rodape, { paddingBottom: Math.max(ins.bottom, 12) }]}>{rodape}</View> : null}
    </View>
  );
}

export function Botao({ titulo, onPress, tipo = 'primario', icone, desabilitado, carregando, estilo }: {
  titulo: string; onPress: () => void; tipo?: 'primario' | 'secundario' | 'perigo' | 'texto'; icone?: keyof typeof Ionicons.glyphMap;
  desabilitado?: boolean; carregando?: boolean; estilo?: ViewStyle;
}) {
  const fundo = tipo === 'primario' ? cor.acao : tipo === 'perigo' ? cor.fundo : tipo === 'texto' ? 'transparent' : cor.fundo;
  const corTexto = tipo === 'primario' ? '#FFFFFF' : tipo === 'perigo' ? cor.perigo : cor.acao;
  const borda = tipo === 'secundario' ? cor.acao : tipo === 'perigo' ? cor.perigo : 'transparent';
  return (
    <Pressable
      accessibilityRole="button" onPress={onPress} disabled={desabilitado || carregando}
      style={({ pressed }) => [s.botao, { backgroundColor: fundo, borderColor: borda, opacity: desabilitado ? 0.45 : pressed ? 0.75 : 1 }, estilo]}
    >
      {carregando ? <ActivityIndicator color={corTexto} /> : (
        <>
          {icone ? <Ionicons name={icone} size={20} color={corTexto} style={{ marginRight: 8 }} /> : null}
          <Text style={[s.botaoTexto, { color: corTexto }]}>{titulo}</Text>
        </>
      )}
    </Pressable>
  );
}

export function Campo({ rotulo, ajuda, erro, sufixo, ...props }: TextInputProps & { rotulo: string; ajuda?: string; erro?: string | null; sufixo?: string }) {
  return (
    <View style={{ marginBottom: 14 }}>
      <Text style={s.rotulo}>{rotulo}</Text>
      <View style={[s.campo, erro ? { borderColor: cor.perigo } : null, props.multiline ? { minHeight: 88, alignItems: 'flex-start' } : null]}>
        <TextInput placeholderTextColor="#9CA3AF" style={[s.input, props.multiline ? { textAlignVertical: 'top', paddingTop: 10 } : null]} {...props} />
        {sufixo ? <Text style={s.sufixo}>{sufixo}</Text> : null}
      </View>
      {erro ? <Text style={[s.ajuda, { color: cor.perigo }]}>{erro}</Text> : ajuda ? <Text style={s.ajuda}>{ajuda}</Text> : null}
    </View>
  );
}

export function Interruptor({ rotulo, ajuda, valor, onChange }: { rotulo: string; ajuda?: string; valor: boolean; onChange: (v: boolean) => void }) {
  return (
    <Pressable onPress={() => onChange(!valor)} style={[s.linhaCartao, { marginBottom: 14 }]} accessibilityRole="switch" accessibilityState={{ checked: valor }}>
      <View style={{ flex: 1, paddingRight: 12 }}>
        <Text style={s.texto}>{rotulo}</Text>
        {ajuda ? <Text style={s.ajuda}>{ajuda}</Text> : null}
      </View>
      <Switch value={valor} onValueChange={onChange} trackColor={{ true: cor.acao }} />
    </Pressable>
  );
}

export function Secao({ titulo, acao }: { titulo: string; acao?: React.ReactNode }) {
  return (
    <View style={s.secao}>
      <Text style={s.secaoTexto}>{titulo}</Text>
      {acao}
    </View>
  );
}

export function Linha({ titulo, subtitulo, valor, valorApoio, onPress, direita }: {
  titulo: string; subtitulo?: string | null; valor?: string; valorApoio?: string; onPress?: () => void; direita?: React.ReactNode;
}) {
  return (
    <Pressable onPress={onPress} disabled={!onPress} style={({ pressed }) => [s.linha, pressed && onPress ? { backgroundColor: cor.fundoSuave } : null]}>
      <View style={{ flex: 1, paddingRight: 12 }}>
        <Text style={s.texto}>{titulo}</Text>
        {subtitulo ? <Text style={s.apoio}>{subtitulo}</Text> : null}
      </View>
      {valor ? (
        <View style={{ alignItems: 'flex-end' }}>
          <Text style={s.valor}>{valor}</Text>
          {valorApoio ? <Text style={s.apoio}>{valorApoio}</Text> : null}
        </View>
      ) : null}
      {direita}
      {onPress && !direita ? <Ionicons name="chevron-forward" size={18} color="#9CA3AF" style={{ marginLeft: 6 }} /> : null}
    </Pressable>
  );
}

export function Chips<T extends string>({ opcoes, valor, onChange }: { opcoes: { id: T; nome: string }[]; valor: T | null; onChange: (v: T | null) => void }) {
  return (
    <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 8, paddingVertical: 4 }} keyboardShouldPersistTaps="handled">
      {opcoes.map((o) => {
        const ativo = o.id === valor;
        return (
          <Pressable key={o.id} onPress={() => onChange(ativo ? null : o.id)} style={[s.chip, ativo ? { backgroundColor: cor.acao, borderColor: cor.acao } : null]}>
            <Text style={[s.chipTexto, ativo ? { color: '#FFFFFF' } : null]}>{o.nome}</Text>
          </Pressable>
        );
      })}
    </ScrollView>
  );
}

export function Busca(props: TextInputProps) {
  return (
    <View style={[s.campo, { marginBottom: 10 }]}>
      <Ionicons name="search" size={18} color="#6B7280" style={{ marginLeft: 10 }} />
      <TextInput placeholderTextColor="#9CA3AF" style={s.input} clearButtonMode="while-editing" autoCorrect={false} {...props} />
    </View>
  );
}

export function Vazio({ texto }: { texto: string }) {
  return <Text style={[s.apoio, { textAlign: 'center', paddingVertical: 32, paddingHorizontal: 16 }]}>{texto}</Text>;
}

export function Aviso({ texto, tom = 'info' }: { texto: string; tom?: 'info' | 'alerta' }) {
  return (
    <View style={[s.aviso, tom === 'alerta' ? { backgroundColor: '#FEF3C7' } : null]}>
      <Ionicons name={tom === 'alerta' ? 'alert-circle-outline' : 'information-circle-outline'} size={20} color={tom === 'alerta' ? cor.alerta : cor.apoio} />
      <Text style={[s.apoio, { flex: 1, marginLeft: 8, marginTop: 0 }]}>{texto}</Text>
    </View>
  );
}

export function Selo({ texto, tom }: { texto: string; tom: 'neutro' | 'acao' | 'ok' | 'alerta' | 'perigo' }) {
  const c = { neutro: cor.apoio, acao: cor.acao, ok: cor.ok, alerta: cor.alerta, perigo: cor.perigo }[tom];
  return <Text style={[s.selo, { color: c, borderColor: c }]}>{texto}</Text>;
}

export function seloStatus(o: { status: string; vencido: boolean }) {
  if (o.vencido) return <Selo texto="Vencido" tom="alerta" />;
  if (o.status === 'enviado') return <Selo texto="Enviado" tom="acao" />;
  if (o.status === 'aprovado') return <Selo texto="Aprovado" tom="ok" />;
  if (o.status === 'recusado') return <Selo texto="Recusado" tom="perigo" />;
  return <Selo texto="Rascunho" tom="neutro" />;
}

export function LinhaTotal({ rotulo, valor, forte }: { rotulo: string; valor: string; forte?: boolean }) {
  return (
    <View style={s.linhaTotal}>
      <Text style={forte ? s.totalForte : s.apoioGrande}>{rotulo}</Text>
      <Text style={forte ? s.totalForte : s.valor}>{valor}</Text>
    </View>
  );
}

export const s = StyleSheet.create({
  rodape: { borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: cor.linha, paddingHorizontal: 16, paddingTop: 12, backgroundColor: cor.fundo, flexDirection: 'row', gap: 12 },
  botao: { minHeight: 48, borderRadius: 8, paddingHorizontal: 16, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', borderWidth: 1.5, flexGrow: 1 },
  botaoTexto: { fontSize: 16, fontWeight: '600' },
  rotulo: { fontSize: 14, fontWeight: '600', color: cor.texto, marginBottom: 6 },
  campo: { flexDirection: 'row', alignItems: 'center', borderWidth: 1, borderColor: '#D1D5DB', borderRadius: 8, backgroundColor: cor.fundo, minHeight: 48 },
  input: { flex: 1, fontSize: 16, color: cor.texto, paddingHorizontal: 12, paddingVertical: 10 },
  sufixo: { fontSize: 16, color: cor.apoio, paddingRight: 12 },
  ajuda: { fontSize: 13, color: cor.apoio, marginTop: 4 },
  linhaCartao: { flexDirection: 'row', alignItems: 'center', borderWidth: 1, borderColor: cor.linha, borderRadius: 8, padding: 12, minHeight: 56 },
  texto: { fontSize: 16, color: cor.texto },
  apoio: { fontSize: 14, color: cor.apoio, marginTop: 2 },
  apoioGrande: { fontSize: 16, color: cor.apoio },
  valor: { fontSize: 16, color: cor.texto, fontWeight: '600', fontVariant: ['tabular-nums'] },
  secao: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginTop: 18, marginBottom: 8 },
  secaoTexto: { fontSize: 14, fontWeight: '700', color: cor.apoio },
  linha: { flexDirection: 'row', alignItems: 'center', paddingVertical: 12, minHeight: 56, borderBottomWidth: StyleSheet.hairlineWidth, borderBottomColor: cor.linha },
  chip: { borderWidth: 1, borderColor: '#D1D5DB', borderRadius: 20, paddingHorizontal: 14, minHeight: 40, justifyContent: 'center' },
  chipTexto: { fontSize: 15, color: cor.texto, fontWeight: '500' },
  aviso: { flexDirection: 'row', alignItems: 'flex-start', backgroundColor: cor.fundoSuave, borderRadius: 8, padding: 12, marginBottom: 12 },
  selo: { fontSize: 13, fontWeight: '600', borderWidth: 1, borderRadius: 4, paddingHorizontal: 6, paddingVertical: 1, overflow: 'hidden' },
  linhaTotal: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingVertical: 6 },
  totalForte: { fontSize: 20, fontWeight: '700', color: cor.texto, fontVariant: ['tabular-nums'] },
  cartao: { borderWidth: 1, borderColor: cor.linha, borderRadius: 8, padding: 12, marginBottom: 12 },
});
