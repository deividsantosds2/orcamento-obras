// Base de EXEMPLO para testar o app. Não é a base oficial da empresa.
// Coeficientes aproximados de manuais técnicos e preços fictícios: tudo marcado
// como "referência" para a empreiteira conferir e ajustar. A base definitiva
// vem do SINAPI (Caixa) e da produtividade da equipe.

export const AVISO_EXEMPLO = 'Composição de exemplo: confira os coeficientes antes de usar.';

export const tipos = [
  { id: 'pedreiro', nome: 'Pedreiro', icone: 'hammer-outline', ordem: 1, etapas: ['Preliminares', 'Alvenaria', 'Revestimento', 'Piso'] },
  { id: 'pisos', nome: 'Pisos e revestimentos', icone: 'grid-outline', ordem: 2, etapas: ['Regularização', 'Assentamento', 'Acabamento'] },
  { id: 'pintor', nome: 'Pintor', icone: 'brush-outline', ordem: 3, etapas: ['Preparação', 'Pintura'] },
  { id: 'demolicao', nome: 'Demolição e remoção', icone: 'trash-outline', ordem: 4, etapas: ['Demolição', 'Remoção'] },
  { id: 'eletricista', nome: 'Eletricista', icone: 'flash-outline', ordem: 5, etapas: ['Infraestrutura', 'Fiação', 'Acabamento'] },
  { id: 'encanador', nome: 'Encanador', icone: 'water-outline', ordem: 6, etapas: ['Água fria', 'Esgoto', 'Louças e metais'] },
];

// unidade de uso, unidade de compra, fator (uso por compra), preço da unidade de compra em centavos
export const insumos = [
  { id: 'cimento', nome: 'Cimento CP-II (saco 50 kg)', uso: 'kg', compra: 'sc', fator: 50, preco: 3990 },
  { id: 'cal', nome: 'Cal hidratada (saco 20 kg)', uso: 'kg', compra: 'sc', fator: 20, preco: 2190 },
  { id: 'areia', nome: 'Areia média', uso: 'm³', compra: 'm³', fator: 1, preco: 15000 },
  { id: 'brita', nome: 'Brita 1', uso: 'm³', compra: 'm³', fator: 1, preco: 16000 },
  { id: 'bloco9', nome: 'Bloco cerâmico 9x19x39', uso: 'un', compra: 'un', fator: 1, preco: 230 },
  { id: 'bloco14', nome: 'Bloco cerâmico 14x19x39', uso: 'un', compra: 'un', fator: 1, preco: 310 },
  { id: 'ac2', nome: 'Argamassa colante AC-II (saco 20 kg)', uso: 'kg', compra: 'sc', fator: 20, preco: 3290 },
  { id: 'rejunte', nome: 'Rejunte (pacote 1 kg)', uso: 'kg', compra: 'pct', fator: 1, preco: 1200 },
  { id: 'piso', nome: 'Piso cerâmico (preço do escolhido)', uso: 'm²', compra: 'm²', fator: 1, preco: 4990 },
  { id: 'revest', nome: 'Revestimento de parede (preço do escolhido)', uso: 'm²', compra: 'm²', fator: 1, preco: 5490 },
  { id: 'tinta', nome: 'Tinta acrílica (lata 18 L)', uso: 'L', compra: 'lata', fator: 18, preco: 38900 },
  { id: 'selador', nome: 'Selador acrílico (lata 18 L)', uso: 'L', compra: 'lata', fator: 18, preco: 15900 },
  { id: 'massa', nome: 'Massa corrida (balde 25 kg)', uso: 'kg', compra: 'bd', fator: 25, preco: 8900 },
  { id: 'lixa', nome: 'Lixa para parede', uso: 'un', compra: 'un', fator: 1, preco: 150 },
];

export const funcoes = [
  { id: 'pedreiro', nome: 'Pedreiro', unidade: 'h', preco: 2600 },
  { id: 'servente', nome: 'Servente', unidade: 'h', preco: 1700 },
  { id: 'azulejista', nome: 'Azulejista', unidade: 'h', preco: 2700 },
  { id: 'pintor', nome: 'Pintor', unidade: 'h', preco: 2500 },
  { id: 'eletricista', nome: 'Eletricista', unidade: 'h', preco: 2900 },
  { id: 'encanador', nome: 'Encanador', unidade: 'h', preco: 2800 },
  { id: 'diaria_ajudante', nome: 'Diária de ajudante', unidade: 'dia', preco: 14000 },
];

type C = [string, number]; // [insumo ou função, quantidade por unidade do serviço]
export const servicos: { id: string; tipo: string; nome: string; un: string; premissas: string; mat: C[]; mo: C[] }[] = [
  { id: 'alv9', tipo: 'pedreiro', nome: 'Alvenaria de bloco cerâmico 9 cm', un: 'm²', premissas: 'Bloco 9x19x39 deitado, junta de 1 cm, argamassa 1:2:8. Não inclui chapisco nem reboco.',
    mat: [['bloco9', 12.5], ['cimento', 1.9], ['cal', 1.9], ['areia', 0.012]], mo: [['pedreiro', 0.75], ['servente', 0.75]] },
  { id: 'alv14', tipo: 'pedreiro', nome: 'Alvenaria de bloco cerâmico 14 cm', un: 'm²', premissas: 'Bloco 14x19x39, junta de 1 cm, argamassa 1:2:8. Não inclui chapisco nem reboco.',
    mat: [['bloco14', 12.5], ['cimento', 3], ['cal', 3], ['areia', 0.018]], mo: [['pedreiro', 0.9], ['servente', 0.9]] },
  { id: 'chapisco', tipo: 'pedreiro', nome: 'Chapisco', un: 'm²', premissas: 'Traço 1:3, espessura de 5 mm.',
    mat: [['cimento', 2.4], ['areia', 0.006]], mo: [['pedreiro', 0.1], ['servente', 0.1]] },
  { id: 'reboco', tipo: 'pedreiro', nome: 'Reboco / massa única 2 cm', un: 'm²', premissas: 'Argamassa 1:2:8, espessura média de 2 cm. Não inclui chapisco.',
    mat: [['cimento', 4.5], ['cal', 4.5], ['areia', 0.024]], mo: [['pedreiro', 0.6], ['servente', 0.6]] },
  { id: 'contrapiso', tipo: 'pedreiro', nome: 'Contrapiso 4 cm', un: 'm²', premissas: 'Argamassa 1:4, espessura de 4 cm, sarrafeado.',
    mat: [['cimento', 10], ['areia', 0.045]], mo: [['pedreiro', 0.35], ['servente', 0.45]] },
  { id: 'concreto', tipo: 'pedreiro', nome: 'Concreto feito na obra (25 MPa)', un: 'm³', premissas: 'Traço aproximado 1:2:3, misturado em betoneira, lançado e adensado. Não inclui forma nem armação.',
    mat: [['cimento', 350], ['areia', 0.7], ['brita', 0.8]], mo: [['pedreiro', 1.5], ['servente', 6]] },
  { id: 'piso_cer', tipo: 'pisos', nome: 'Assentamento de piso cerâmico', un: 'm²', premissas: 'Sobre contrapiso pronto, argamassa colante, rejunte. Preço do piso a ajustar.',
    mat: [['piso', 1], ['ac2', 5], ['rejunte', 0.3]], mo: [['azulejista', 0.6], ['servente', 0.3]] },
  { id: 'revest_par', tipo: 'pisos', nome: 'Revestimento cerâmico em parede', un: 'm²', premissas: 'Sobre reboco pronto, argamassa colante, rejunte. Preço do revestimento a ajustar.',
    mat: [['revest', 1], ['ac2', 5], ['rejunte', 0.3]], mo: [['azulejista', 0.8], ['servente', 0.4]] },
  { id: 'rodape', tipo: 'pisos', nome: 'Rodapé cerâmico até 10 cm', un: 'm', premissas: 'Corte do próprio piso, argamassa colante e rejunte.',
    mat: [['piso', 0.1], ['ac2', 0.6], ['rejunte', 0.05]], mo: [['azulejista', 0.15]] },
  { id: 'pintura', tipo: 'pintor', nome: 'Pintura acrílica, 2 demãos', un: 'm²', premissas: 'Parede já preparada. Rendimento aproximado de 8 m² por litro por demão.',
    mat: [['tinta', 0.25], ['lixa', 0.1]], mo: [['pintor', 0.35], ['servente', 0.1]] },
  { id: 'massa_corrida', tipo: 'pintor', nome: 'Selador e massa corrida', un: 'm²', premissas: '1 demão de selador e 2 de massa corrida, lixadas.',
    mat: [['selador', 0.12], ['massa', 0.8], ['lixa', 0.2]], mo: [['pintor', 0.45]] },
  { id: 'demol_alv', tipo: 'demolicao', nome: 'Demolição de alvenaria', un: 'm²', premissas: 'Manual, sem reaproveitamento. Não inclui caçamba.',
    mat: [], mo: [['servente', 1.2]] },
];
