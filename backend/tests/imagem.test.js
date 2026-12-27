/**
 * TESTES DA VALIDAÇÃO DA FOTO (funções puras, sem banco)
 * Rode com: npm test
 */

import { test, describe } from 'node:test';
import assert from 'node:assert/strict';
import { detectarTipoImagem, validarFoto, LIMITE_FOTO } from '../src/utils/imagem.js';

const JPEG = Buffer.from([0xff, 0xd8, 0xff, 0xe0, 0, 0]);
const PNG = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0, 0]);
const WEBP = Buffer.concat([Buffer.from('RIFF'), Buffer.alloc(4), Buffer.from('WEBP'), Buffer.alloc(2)]);

describe('validação da foto', () => {
  test('reconhece JPG, PNG e WEBP pela assinatura', () => {
    assert.equal(validarFoto(JPEG), 'image/jpeg');
    assert.equal(validarFoto(PNG), 'image/png');
    assert.equal(validarFoto(WEBP), 'image/webp');
  });

  test('recusa texto disfarçado de imagem', () => {
    const texto = Buffer.from('<script>alert(1)</script>');
    assert.equal(detectarTipoImagem(texto), null);
    assert.throws(() => validarFoto(texto), { status: 400 });
  });

  test('recusa corpo vazio ou que não é arquivo', () => {
    assert.throws(() => validarFoto(Buffer.alloc(0)), { message: 'Envie o arquivo da foto.' });
    assert.throws(() => validarFoto(undefined), { status: 400 });
    assert.throws(() => validarFoto({}), { status: 400 });
  });

  test('aceita no limite exato e recusa 1 byte acima', () => {
    const noLimite = Buffer.alloc(LIMITE_FOTO);
    JPEG.copy(noLimite);
    assert.equal(validarFoto(noLimite), 'image/jpeg');

    const acima = Buffer.alloc(LIMITE_FOTO + 1);
    JPEG.copy(acima);
    assert.throws(() => validarFoto(acima), { message: 'A foto pode ter no máximo 2 MB.' });
  });
});
