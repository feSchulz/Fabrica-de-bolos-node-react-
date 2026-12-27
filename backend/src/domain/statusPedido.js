/**
 * REGRAS DE STATUS DO PEDIDO (máquina de estados)
 * -----------------------------------------------
 * Inspirado no enum StatusOrdemServico do projeto Java de origem.
 * Um pedido só pode "andar" por caminhos permitidos. Ex.: não dá para ir de
 * PENDENTE direto para ENTREGUE sem passar pela produção.
 *
 * Fluxo permitido:
 *   PENDENTE      -> EM_PRODUCAO | CANCELADO
 *   EM_PRODUCAO   -> PRONTO | CANCELADO
 *   PRONTO        -> ENTREGUE | EM_PRODUCAO   (ex.: decoração não ficou boa, refazer)
 *   ENTREGUE      -> (nenhum: é estado final)
 *   CANCELADO     -> PENDENTE                 (reabrir o pedido)
 *
 * Este arquivo NÃO depende de nada externo: é só regra pura.
 * Isso facilita testar (ver tests/statusPedido.test.js).
 */

// Object.freeze impede alterar o objeto depois de criado (constante de verdade).
export const STATUS_PEDIDO = Object.freeze({
  PENDENTE: 'PENDENTE',
  EM_PRODUCAO: 'EM_PRODUCAO',
  PRONTO: 'PRONTO',
  ENTREGUE: 'ENTREGUE',
  CANCELADO: 'CANCELADO',
});

// Tabela de transições: para cada status atual, a lista do que pode vir depois.
const TRANSICOES = Object.freeze({
  PENDENTE: ['EM_PRODUCAO', 'CANCELADO'],
  EM_PRODUCAO: ['PRONTO', 'CANCELADO'],
  PRONTO: ['ENTREGUE', 'EM_PRODUCAO'],
  ENTREGUE: [],
  CANCELADO: ['PENDENTE'],
});

/**
 * Diz se é permitido ir de `atual` para `destino`.
 * `?? []` evita erro quando `atual` não existe na tabela (status inválido).
 */
export function podeIrPara(atual, destino) {
  return (TRANSICOES[atual] ?? []).includes(destino);
}

/** Lista os próximos status permitidos (cópia, para ninguém alterar a tabela). */
export function proximosPermitidos(atual) {
  return [...(TRANSICOES[atual] ?? [])];
}

/**
 * Pedido concluído do ponto de vista do negócio: ENTREGUE ou CANCELADO.
 * Ele não está mais "em andamento".
 */
export function isFinalizado(status) {
  return status === STATUS_PEDIDO.ENTREGUE || status === STATUS_PEDIDO.CANCELADO;
}

/** Verifica se a string existe entre os status conhecidos. */
export function isStatusValido(status) {
  return Object.hasOwn(STATUS_PEDIDO, status);
}
