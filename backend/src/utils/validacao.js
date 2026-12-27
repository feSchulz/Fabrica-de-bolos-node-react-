/**
 * VALIDAÇÃO DE DADOS DE ENTRADA
 * -----------------------------
 * Tudo que vem do cliente (JSON do front, Postman, etc.) é NÃO CONFIÁVEL.
 * Estas funções checam o tipo e o valor antes de qualquer regra de negócio.
 *
 * Cada função recebe o valor, o nome do campo (para a mensagem de erro),
 * e opções. Se estiver errado, lança ValidationError (vira HTTP 400).
 * Se estiver certo, devolve o valor já "limpo" (ex.: texto sem espaços).
 */

import { ValidationError } from '../errors/erros.js';

/** Verdadeiro para undefined, null ou texto vazio. */
const vazio = (valor) => valor === undefined || valor === null || String(valor).trim() === '';

/**
 * Valida um texto.
 * @param {unknown} valor
 * @param {string} campo nome usado na mensagem de erro
 * @param {{obrigatorio?: boolean, max?: number}} [opcoes]
 * @returns {string|null} texto sem espaços nas pontas, ou null se opcional e vazio
 */
export function texto(valor, campo, { obrigatorio = true, max = 255 } = {}) {
  if (vazio(valor)) {
    if (obrigatorio) throw new ValidationError(`O campo "${campo}" é obrigatório.`);
    return null;
  }
  const limpo = String(valor).trim(); // trim() remove espaços do início e do fim
  if (limpo.length > max) {
    throw new ValidationError(`O campo "${campo}" aceita no máximo ${max} caracteres.`);
  }
  return limpo;
}

/**
 * Valida um número.
 * @param {unknown} valor
 * @param {string} campo
 * @param {{min?: number, obrigatorio?: boolean, inteiro?: boolean}} [opcoes]
 * @returns {number|null}
 */
export function numero(valor, campo, { min = 0, obrigatorio = true, inteiro = false } = {}) {
  if (vazio(valor)) {
    if (obrigatorio) throw new ValidationError(`O campo "${campo}" é obrigatório.`);
    return null;
  }
  // Number("12") -> 12 ; Number("abc") -> NaN ; Number("") -> 0 (por isso checamos vazio antes)
  const n = Number(valor);
  if (!Number.isFinite(n)) {
    throw new ValidationError(`O campo "${campo}" precisa ser um número.`);
  }
  if (inteiro && !Number.isInteger(n)) {
    throw new ValidationError(`O campo "${campo}" precisa ser um número inteiro.`);
  }
  if (n < min) {
    throw new ValidationError(`O campo "${campo}" não pode ser menor que ${min}.`);
  }
  return n;
}

/**
 * Valida uma data no formato ISO (ex.: "2026-12-24T15:00:00.000Z").
 * @returns {Date}
 */
export function data(valor, campo) {
  const d = new Date(valor);
  // Date inválida tem getTime() = NaN
  if (vazio(valor) || Number.isNaN(d.getTime())) {
    throw new ValidationError(`O campo "${campo}" precisa ser uma data válida.`);
  }
  return d;
}

/** Valida que o valor é uma lista (array). */
export function lista(valor, campo) {
  if (!Array.isArray(valor)) {
    throw new ValidationError(`O campo "${campo}" precisa ser uma lista.`);
  }
  return valor;
}

/**
 * Arredonda para 2 casas decimais (dinheiro).
 * Math.round(x * 100) / 100 : 10.555 -> 1056 -> 10.56
 */
export const arredondar2 = (n) => Math.round(n * 100) / 100;
