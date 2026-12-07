// Motor de cálculo do orçamento. Puro: sem banco, sem tela.
// Dinheiro em centavos inteiros; percentuais em centésimos de ponto (10% = 1000).

export type LinhaComposicao = {
  tipo: 'material' | 'mao_de_obra';
  nome: string;
  unidade: string; // unidade de uso (kg, m³, un) ou 'h' / 'dia'
  quantidadePorUn: number; // por unidade do serviço
  fatorCompra: number; // material: quantas unidades de uso cabem na unidade de compra (saco 50 kg = 50)
  unidadeCompra: string | null;
  precoCent: number; // material: por unidade de compra; mão de obra: por h ou dia
};

export type ResultadoItem = {
  materialCent: number; // já com perda; 0 se o material é do cliente
  maoObraCent: number;
  horas: number;
  linhas: {
    nome: string;
    tipo: LinhaComposicao['tipo'];
    quantidade: number; // em unidade de uso, com perda (material)
    unidade: string;
    custoCent: number; // sem arredondar para centavo inteiro na soma
  }[];
};

export function arredondar(valor: number): number {
  // meio para cima, com tolerância para erro de ponto flutuante (2,675 -> 2,68)
  return Math.round(Number(valor.toFixed(6)));
}

export function calcularItem(
  linhas: LinhaComposicao[],
  quantidade: number,
  perdaPct: number,
  materialDoCliente: boolean,
): ResultadoItem {
  const perda = 1 + perdaPct / 10000;
  let material = 0;
  let maoObra = 0;
  let horas = 0;
  const out: ResultadoItem['linhas'] = [];
  for (const l of linhas) {
    if (l.tipo === 'material') {
      const qtd = l.quantidadePorUn * quantidade * perda;
      const custo = (qtd / (l.fatorCompra || 1)) * l.precoCent;
      if (!materialDoCliente) material += custo;
      out.push({ nome: l.nome, tipo: l.tipo, quantidade: qtd, unidade: l.unidade, custoCent: materialDoCliente ? 0 : custo });
    } else {
      const qtd = l.quantidadePorUn * quantidade;
      const custo = qtd * l.precoCent;
      maoObra += custo;
      if (l.unidade === 'h') horas += qtd;
      out.push({ nome: l.nome, tipo: l.tipo, quantidade: qtd, unidade: l.unidade, custoCent: custo });
    }
  }
  return { materialCent: arredondar(material), maoObraCent: arredondar(maoObra), horas, linhas: out };
}

/** Preço de venda do item: custo do item com o BDI, arredondado no item. */
export function precoVendaItem(materialCent: number, maoObraCent: number, bdiPct: number): number {
  return arredondar((materialCent + maoObraCent) * (1 + bdiPct / 10000));
}

export type Totais = {
  materialCent: number;
  maoObraCent: number;
  custoCent: number;
  bdiCent: number;
  totalCent: number;
  horas: number;
};

/** Total = soma dos preços de venda dos itens. BDI = total - custo. Assim o PDF sempre fecha. */
export function totalizar(itens: { materialCent: number; maoObraCent: number; horas: number }[], bdiPct: number): Totais {
  let materialCent = 0, maoObraCent = 0, totalCent = 0, horas = 0;
  for (const i of itens) {
    materialCent += i.materialCent;
    maoObraCent += i.maoObraCent;
    totalCent += precoVendaItem(i.materialCent, i.maoObraCent, bdiPct);
    horas += i.horas;
  }
  const custoCent = materialCent + maoObraCent;
  return { materialCent, maoObraCent, custoCent, bdiCent: totalCent - custoCent, totalCent, horas };
}

export type LinhaCompra = { nome: string; unidadeCompra: string; quantidadeCompra: number; quantidadeUso: number; unidadeUso: string; custoCent: number };

/** Lista de compra: soma o mesmo material de todos os itens e só então arredonda para a unidade de compra. */
export function listaDeCompra(
  itens: { quantidade: number; linhas: (LinhaComposicao & { chave: string })[] }[],
  perdaPct: number,
): LinhaCompra[] {
  const perda = 1 + perdaPct / 10000;
  const mapa = new Map<string, { l: LinhaComposicao; uso: number }>();
  for (const it of itens) {
    for (const l of it.linhas) {
      if (l.tipo !== 'material') continue;
      const atual = mapa.get(l.chave) ?? { l, uso: 0 };
      atual.uso += l.quantidadePorUn * it.quantidade * perda;
      mapa.set(l.chave, atual);
    }
  }
  return [...mapa.values()]
    .map(({ l, uso }) => {
      const compra = Math.ceil(uso / (l.fatorCompra || 1) - 1e-9);
      return {
        nome: l.nome,
        unidadeCompra: l.unidadeCompra ?? l.unidade,
        quantidadeCompra: compra,
        quantidadeUso: uso,
        unidadeUso: l.unidade,
        custoCent: compra * l.precoCent,
      };
    })
    .sort((a, b) => a.nome.localeCompare(b.nome, 'pt-BR'));
}

/** Prazo em dias de trabalho; null se a equipe não foi informada. */
export function prazoDias(horas: number, pessoas: number | null, horasPorDia: number): number | null {
  if (!pessoas || pessoas <= 0 || horas <= 0) return null;
  return Math.ceil(horas / (horasPorDia * pessoas) - 1e-9);
}
