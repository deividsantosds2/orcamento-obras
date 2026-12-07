import { Platform, View } from 'react-native';
import { Stack } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import * as Crypto from 'expo-crypto';
import { configurarIds } from '../lib/repo';
import { BancoProvider } from '../lib/banco';
import { MenuHost } from '../components/MenuHost';
import { cor } from '../components/ui';

configurarIds(() => Crypto.randomUUID());

export default function Layout() {
  return (
    <BancoProvider>
      <StatusBar style="dark" />
      {/* No computador, o app fica numa coluna central legível. */}
      <View style={Platform.OS === 'web' ? { flex: 1, width: '100%', maxWidth: 760, alignSelf: 'center', borderLeftWidth: 1, borderRightWidth: 1, borderColor: cor.linha } : { flex: 1 }}>
      <Stack
        screenOptions={{
          headerTintColor: cor.acao, headerTitleStyle: { color: cor.texto }, headerBackButtonDisplayMode: 'minimal',
          contentStyle: { backgroundColor: cor.fundo },
        }}
      >
        <Stack.Screen name="index" options={{ title: 'Orçamentos' }} />
        <Stack.Screen name="orcamento/novo" options={{ title: 'Novo orçamento' }} />
        <Stack.Screen name="orcamento/[id]/index" options={{ title: 'Orçamento' }} />
        <Stack.Screen name="orcamento/[id]/editar" options={{ title: 'Dados do orçamento' }} />
        <Stack.Screen name="orcamento/[id]/servico" options={{ title: 'Qual serviço?', presentation: 'modal' }} />
        <Stack.Screen name="orcamento/[id]/medida" options={{ title: 'Medida', presentation: 'modal' }} />
        <Stack.Screen name="orcamento/[id]/etapa" options={{ title: 'Etapa', presentation: 'modal' }} />
        <Stack.Screen name="orcamento/[id]/material" options={{ title: 'Lista de material' }} />
        <Stack.Screen name="precos/index" options={{ title: 'Meus preços' }} />
        <Stack.Screen name="precos/editar" options={{ title: 'Preço', presentation: 'modal' }} />
        <Stack.Screen name="catalogo/index" options={{ title: 'Catálogo de serviços' }} />
        <Stack.Screen name="catalogo/[id]" options={{ title: 'Serviço' }} />
        <Stack.Screen name="empresa" options={{ title: 'Minha empresa' }} />
      </Stack>
      </View>
      <MenuHost />
    </BancoProvider>
  );
}
