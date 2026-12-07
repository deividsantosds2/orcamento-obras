// HTML do orçamento para virar PDF (expo-print). Puro: testável fora do celular.
import type { Empresa, OrcamentoView } from './repo';
import { data, numero, reais } from './formato';

const esc = (t: string | null | undefined) =>
  String(t ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]!);

export function htmlOrcamento(o: OrcamentoView, e: Empresa, opc: { barra?: boolean } = {}): string {
  const doCliente = o.material_por_conta === 'cliente';
  const contato = [e.telefone, e.email].filter(Boolean).map(esc).join(' · ');
  const etapas = o.etapas.filter((et) => et.itens.length > 0);
  const linhasEtapas = etapas.map((et) => `
    <tr class="etapa"><td colspan="3">${esc(et.nome)}</td><td class="num">${reais(et.vendaCent)}</td></tr>
    ${et.itens.map((i) => `<tr><td>${esc(i.nome)}</td><td class="num">${numero(i.quantidade)}</td><td>${esc(i.unidade)}</td><td class="num">${reais(i.vendaCent)}</td></tr>`).join('')}
  `).join('');
  const titulo = o.titulo || o.cliente || 'Orçamento';
  return `<!DOCTYPE html><html lang="pt-BR"><head><meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>Orcamento-${esc(o.numero)}</title>
<style>
  @page { margin: 18mm 14mm; }
  body { font-family: -apple-system, Helvetica, Arial, sans-serif; color: #111827; font-size: 11pt; margin: 0; }
  .topo { display: flex; justify-content: space-between; align-items: flex-start; border-bottom: 2px solid #111827; padding-bottom: 8px; }
  .empresa { font-size: 16pt; font-weight: 700; }
  .cinza { color: #4B5563; font-size: 9.5pt; }
  .doc { text-align: right; }
  .doc b { font-size: 13pt; }
  h1 { font-size: 14pt; margin: 16px 0 6px; }
  .quadro { display: flex; gap: 24px; background: #F3F4F6; padding: 10px 12px; border-radius: 4px; margin-bottom: 14px; }
  .quadro div { flex: 1; }
  table { width: 100%; border-collapse: collapse; }
  th { text-align: left; font-size: 9pt; color: #4B5563; border-bottom: 1px solid #9CA3AF; padding: 4px 6px; }
  td { padding: 5px 6px; border-bottom: 1px solid #E5E7EB; vertical-align: top; }
  tr { page-break-inside: avoid; }
  .etapa td { background: #E5E7EB; font-weight: 700; }
  .num { text-align: right; white-space: nowrap; }
  .totais { margin: 12px 0 0 auto; width: 55%; }
  .totais td { border: 0; padding: 3px 6px; }
  .total td { font-size: 13pt; font-weight: 700; border-top: 2px solid #111827; padding-top: 6px; }
  .bloco { margin-top: 14px; page-break-inside: avoid; }
  .bloco b { display: block; font-size: 9.5pt; color: #4B5563; margin-bottom: 2px; }
  .assin { display: flex; gap: 40px; margin-top: 48px; page-break-inside: avoid; }
  .assin div { flex: 1; border-top: 1px solid #111827; padding-top: 4px; text-align: center; font-size: 9.5pt; }
  .barra { position: sticky; top: 0; background: #1D4ED8; color: #fff; padding: 10px 14px; display: flex; gap: 10px; align-items: center; font-size: 11pt; margin: -8px -8px 12px; }
  .barra button { font: inherit; font-weight: 600; background: #fff; color: #1D4ED8; border: 0; border-radius: 6px; padding: 10px 14px; cursor: pointer; }
  @media screen { body { max-width: 820px; margin: 0 auto; padding: 8px; } }
  @media print { .barra { display: none; } }
</style></head><body>
  ${opc.barra ? '<div class="barra"><button onclick="window.print()">Imprimir / salvar PDF</button><span>No iPhone: toque em Compartilhar na tela de impressão para mandar no WhatsApp.</span></div>' : ''}
  <div class="topo">
    <div>
      <div class="empresa">${esc(e.nome) || 'Sua empresa'}</div>
      <div class="cinza">${[e.documento ? `CNPJ/CPF ${esc(e.documento)}` : '', contato, esc(e.endereco)].filter(Boolean).join('<br>')}</div>
    </div>
    <div class="doc">
      <div class="cinza">${doCliente ? 'ORÇAMENTO DE MÃO DE OBRA' : 'ORÇAMENTO'}</div>
      <b>Nº ${esc(o.numero)}</b>
      <div class="cinza">Emissão: ${data(o.emissao)}<br>Válido até: ${data(o.valido_ate)}</div>
    </div>
  </div>
  <h1>${esc(titulo)}</h1>
  <div class="quadro">
    <div><span class="cinza">Cliente</span><br>${esc(o.cliente) || '—'}</div>
    <div><span class="cinza">Local da obra</span><br>${esc(o.local_obra) || '—'}</div>
  </div>
  <table>
    <thead><tr><th>Serviço</th><th class="num">Qtd</th><th>Un</th><th class="num">Valor</th></tr></thead>
    <tbody>${linhasEtapas || '<tr><td colspan="4">Nenhum serviço lançado.</td></tr>'}</tbody>
  </table>
  <table class="totais">
    <tr class="total"><td>TOTAL</td><td class="num">${reais(o.totais.totalCent)}</td></tr>
  </table>
  ${doCliente ? '<div class="bloco">Valores referentes somente à mão de obra. Materiais por conta do contratante.</div>' : ''}
  ${o.condicao_pagamento ? `<div class="bloco"><b>Condição de pagamento</b>${esc(o.condicao_pagamento)}</div>` : ''}
  ${o.observacoes ? `<div class="bloco"><b>Observações</b>${esc(o.observacoes).replace(/\n/g, '<br>')}</div>` : ''}
  <div class="assin"><div>${esc(e.nome) || 'Contratada'}</div><div>${esc(o.cliente) || 'Contratante'}</div></div>
</body></html>`;
}

export function textoListaCompra(numeroOrc: string, linhas: { nome: string; quantidadeCompra: number; unidadeCompra: string }[]): string {
  return [`Lista de material – orçamento ${numeroOrc}`, '', ...linhas.map((l) => `• ${l.nome}: ${numero(l.quantidadeCompra, 0)} ${l.unidadeCompra}`)].join('\n');
}
