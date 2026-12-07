import { Stack } from 'expo-router';
import { SQLiteProvider } from 'expo-sqlite';
import { StatusBar } from 'expo-status-bar';
import * as Crypto from 'expo-crypto';
import { configurarIds, migrar } from '../lib/repo';
import { cor } from '../components/ui';

configurarIds(() => Crypto.randomUUID());

export default function Layout() {
  return (
    <SQLiteProvider databaseName="orcamentos.db" onInit={(db) => migrar(db)}>
      <StatusBar style="dark" />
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
    </SQLiteProvider>
  );
}
