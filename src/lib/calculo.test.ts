import { test } from 'node:test';
import assert from 'node:assert/strict';
import { calcularItem, totalizar, listaDeCompra, prazoDias, arredondar, type LinhaComposicao } from './calculo';
import { lerNumero, reais, numero, lerData, somarDias, percentual, lerPercentual } from './formato';

const alvenaria: LinhaComposicao[] = [
  { tipo: 'material', nome: 'Bloco', unidade: 'un', quantidadePorUn: 12.5, fatorCompra: 1, unidadeCompra: 'un', precoCent: 300 },
  { tipo: 'material', nome: 'Cimento', unidade: 'kg', quantidadePorUn: 3, fatorCompra: 50, unidadeCompra: 'sc', precoCent: 4000 },
  { tipo: 'mao_de_obra', nome: 'Pedreiro', unidade: 'h', quantidadePorUn: 0.85, fatorCompra: 1, unidadeCompra: null, precoCent: 2800 },
  { tipo: 'mao_de_obra', nome: 'Servente', unidade: 'h', quantidadePorUn: 0.85, fatorCompra: 1, unidadeCompra: null, precoCent: 1800 },
];

test('perda só no material; mão de obra sem perda', () => {
  const r = calcularItem(alvenaria, 1, 1000, false);
  // blocos 12,5 × 1,1 = 13,75 × 3,00 = 41,25 ; cimento 3,3 kg / 50 × 40,00 = 2,64
  assert.equal(r.materialCent, 4389);
  assert.equal(r.maoObraCent, 3910); // 0,85 × 28 + 0,85 × 18 = 39,10
  assert.ok(Math.abs(r.horas - 1.7) < 1e-9);
});

test('material por conta do cliente zera o material', () => {
  const r = calcularItem(alvenaria, 10, 1000, true);
  assert.equal(r.materialCent, 0);
  assert.equal(r.maoObraCent, 39100);
});

test('quantidade decimal', () => {
  const r = calcularItem(alvenaria, 12.35, 0, false);
  // material/m² sem perda: 37,50 + 2,40 = 39,90 × 12,35 = 492,765 -> 492,77
  assert.equal(r.materialCent, 49277);
});

test('BDI 0% e 30%; total fecha com a soma dos itens', () => {
  const a = { materialCent: 4389, maoObraCent: 3910, horas: 1.7 };
  const b = { materialCent: 1001, maoObraCent: 0, horas: 0 };
  const t0 = totalizar([a, b], 0);
  assert.equal(t0.totalCent, 9300);
  assert.equal(t0.bdiCent, 0);
  const t30 = totalizar([a, b], 3000);
  // 8299 × 1,3 = 10788,7 -> 10789 ; 1001 × 1,3 = 1301,3 -> 1301
  assert.equal(t30.totalCent, 12090);
  assert.equal(t30.custoCent, 9300);
  assert.equal(t30.bdiCent, 2790);
});

test('item sem material', () => {
  const r = calcularItem([alvenaria[2]], 2, 1000, false);
  assert.equal(r.materialCent, 0);
  assert.equal(r.maoObraCent, 4760);
});

test('lista de compra soma antes de arredondar', () => {
  const linhas = [{ ...alvenaria[1], chave: 'cimento' }];
  // 3 itens de 8,333 m² × 3 kg = 25 kg cada -> 75 kg = 1,5 saco -> 2 sacos (não 3)
  const l = listaDeCompra([1, 2, 3].map(() => ({ quantidade: 25 / 3, linhas })), 0);
  assert.equal(l.length, 1);
  assert.equal(l[0].quantidadeCompra, 2);
  assert.equal(l[0].custoCent, 8000);
});

test('lista de compra com perda arredonda blocos para cima', () => {
  const l = listaDeCompra([{ quantidade: 1, linhas: [{ ...alvenaria[0], chave: 'b' }] }], 1000);
  assert.equal(l[0].quantidadeCompra, 14);
});

test('prazo', () => {
  assert.equal(prazoDias(17, 1, 8), 3);
  assert.equal(prazoDias(16, 2, 8), 1);
  assert.equal(prazoDias(10, null, 8), null);
});

test('arredondamento meio para cima', () => {
  assert.equal(arredondar(0.5), 1);
  assert.equal(arredondar(267.49999999999997), 268); // ruído de 267,5
  assert.equal(arredondar(267.4999), 267);
  assert.equal(arredondar(1.005 * 100), 101);
});

test('números brasileiros', () => {
  assert.equal(lerNumero('12,35'), 12.35);
  assert.equal(lerNumero('12.35'), 12.35);
  assert.equal(lerNumero('1.250'), 1250);
  assert.equal(lerNumero('1.250,5'), 1250.5);
  assert.equal(lerNumero('R$ 38,90'), 38.9);
  assert.equal(lerNumero('abc'), null);
  assert.equal(lerNumero(''), null);
  assert.equal(lerPercentual('8,5'), 850);
  assert.equal(reais(258500), 'R$ 2.585,00');
  assert.equal(reais(5), 'R$ 0,05');
  assert.equal(numero(13.75), '13,75');
  assert.equal(numero(1234.5), '1.234,5');
  assert.equal(numero(12.4, 0), '12');
  assert.equal(numero(1250, 0), '1.250');
  assert.equal(percentual(1000), '10%');
  assert.equal(percentual(850), '8,5%');
});

test('datas', () => {
  assert.equal(lerData('21/12/2026'), '2026-12-21');
  assert.equal(lerData('31/02/2026'), null);
  assert.equal(somarDias('2026-12-20', 15), '2027-01-04');
});
