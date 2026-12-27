/**
 * ERROS DA APLICAÇÃO
 * ------------------
 * Em vez de lançar `new Error("...")` em qualquer lugar, criamos erros com
 * um código HTTP associado. O middleware de erro (errorHandler) lê o campo
 * `status` e responde ao cliente com o código certo (400, 404, 409...).
 *
 * Isso é parecido com as exceções do Java (ex.: RuntimeException no service
 * do projeto de origem), só que aqui o HTTP é decidido em um lugar só.
 */

/** Erro genérico da aplicação, com código HTTP. */
export class AppError extends Error {
  /**
   * @param {string} message  texto que será enviado ao cliente
   * @param {number} status   código HTTP (padrão 400)
   */
  constructor(message, status = 400) {
    super(message);            // chama o construtor de Error com a mensagem
    this.name = 'AppError';    // nome que aparece em logs e no stack trace
    this.status = status;
  }
}

/** Dados enviados são inválidos (campo faltando, número negativo...). 400 */
export class ValidationError extends AppError {
  constructor(message) {
    super(message, 400);
    this.name = 'ValidationError';
  }
}

/** Recurso não existe. 404 */
export class NotFoundError extends AppError {
  constructor(message = 'Recurso não encontrado.') {
    super(message, 404);
    this.name = 'NotFoundError';
  }
}

/**
 * Ação não pode ser feita agora por causa do estado atual
 * (ex.: transição de status inválida, estoque insuficiente). 409
 */
export class ConflictError extends AppError {
  constructor(message) {
    super(message, 409);
    this.name = 'ConflictError';
  }
}
