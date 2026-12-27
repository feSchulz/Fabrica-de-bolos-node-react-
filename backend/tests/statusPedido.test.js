/**
 * TESTES DAS REGRAS DE STATUS (função pura, sem banco)
 * ----------------------------------------------------
 * Rode com: npm test
 *
 * Usamos o módulo `node:test` (nativo do Node, sem instalar nada) e
 * `node:assert/strict` para comparar valores.
 *   - test('nome', () => {...})  define um teste
 *   - assert.equal(a, b)         falha se a !== b
 */

import { test, describe } from 'node:test';
import assert from 'node:assert/strict';
import { STATUS_PEDIDO, podeIrPara, proximosPermitidos, isFinalizado } from '../src/domain/statusPedido.js';

describe('máquina de estados do pedido', () => {
  test('PENDENTE pode ir para EM_PRODUCAO e CANCELADO', () => {
    assert.equal(podeIrPara('PENDENTE', 'EM_PRODUCAO'), true);
    assert.equal(podeIrPara('PENDENTE', 'CANCELADO'), true);
  });

  test('não pode pular etapas: PENDENTE -> ENTREGUE é proibido', () => {
    assert.equal(podeIrPara('PENDENTE', 'ENTREGUE'), false);
  });

  test('ENTREGUE é estado final (não sai dele)', () => {
    assert.deepEqual(proximosPermitidos('ENTREGUE'), []);
    assert.equal(isFinalizado('ENTREGUE'), true);
  });

  test('CANCELADO pode ser reaberto para PENDENTE', () => {
    assert.equal(podeIrPara('CANCELADO', 'PENDENTE'), true);
  });

  test('status desconhecido não tem transições', () => {
    assert.deepEqual(proximosPermitidos('INVENTADO'), []);
    assert.equal(podeIrPara('INVENTADO', 'PENDENTE'), false);
  });

  test('a lista de status tem os 5 valores esperados', () => {
    assert.deepEqual(Object.keys(STATUS_PEDIDO), [
      'PENDENTE', 'EM_PRODUCAO', 'PRONTO', 'ENTREGUE', 'CANCELADO',
    ]);
  });
});
