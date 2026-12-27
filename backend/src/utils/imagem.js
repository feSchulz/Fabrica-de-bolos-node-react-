/**
 * VALIDAÇÃO DA FOTO (funções puras, sem banco)
 * --------------------------------------------
 * Não confiamos no tipo que o navegador diz (Content-Type): qualquer um pode mandar
 * um arquivo qualquer dizendo "sou uma imagem". Olhamos os primeiros bytes do arquivo
 * (a "assinatura") e só aceitamos JPG, PNG e WEBP. O tipo gravado é o que NÓS detectamos.
 */

import { ValidationError } from '../errors/erros.js';

/** Tamanho máximo da foto: 2 MB. */
export const LIMITE_FOTO = 2 * 1024 * 1024;

/**
 * Lê a assinatura do arquivo.
 * @param {Buffer} b
 * @returns {'image/jpeg'|'image/png'|'image/webp'|null}
 */
export function detectarTipoImagem(b) {
  if (b.length >= 3 && b[0] === 0xff && b[1] === 0xd8 && b[2] === 0xff) return 'image/jpeg';
  if (b.length >= 8 && b.subarray(0, 8).equals(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]))) {
    return 'image/png';
  }
  if (b.length >= 12 && b.toString('latin1', 0, 4) === 'RIFF' && b.toString('latin1', 8, 12) === 'WEBP') {
    return 'image/webp';
  }
  return null;
}

/**
 * Confere o arquivo e devolve o tipo detectado.
 * Lança ValidationError (400) se estiver vazio, for grande demais ou não for JPG, PNG ou WEBP.
 * @param {unknown} conteudo
 */
export function validarFoto(conteudo) {
  if (!Buffer.isBuffer(conteudo) || conteudo.length === 0) {
    throw new ValidationError('Envie o arquivo da foto.');
  }
  if (conteudo.length > LIMITE_FOTO) {
    throw new ValidationError('A foto pode ter no máximo 2 MB.');
  }
  const tipo = detectarTipoImagem(conteudo);
  if (!tipo) throw new ValidationError('Formato não aceito. Use uma foto JPG, PNG ou WEBP.');
  return tipo;
}
