/**
 * MIDDLEWARES DE ERRO E ROTA NÃO ENCONTRADA
 * -----------------------------------------
 * Middleware no Express é uma função (req, res, next). Ela roda no meio do
 * caminho entre a requisição e a resposta.
 *
 * - Middleware de erro tem 4 parâmetros: (err, req, res, next).
 *   O Express só o chama quando alguém lança um erro (ou chama next(err)).
 * - Middleware 404 vem depois de todas as rotas: se nenhuma respondeu, ele responde.
 */

/** Captura qualquer rota que não existe e responde 404. */
export function rotaNaoEncontrada(req, res) {
  res.status(404).json({ erro: `Rota não encontrada: ${req.method} ${req.originalUrl}` });
}

/**
 * Converte qualquer erro em uma resposta JSON padronizada: { erro: "mensagem" }.
 * Erros conhecidos (AppError e filhos) têm `status`. Os desconhecidos viram 500.
 */
// eslint-disable-next-line no-unused-vars  (o Express exige os 4 parâmetros)
export function errorHandler(err, req, res, next) {
  // Erro de JSON mal formado no corpo da requisição (body-parser).
  if (err.type === 'entity.parse.failed') {
    return res.status(400).json({ erro: 'JSON inválido no corpo da requisição.' });
  }
  // Corpo maior que o limite da rota (ex.: foto acima de 2 MB).
  if (err.type === 'entity.too.large') {
    return res.status(413).json({ erro: 'Arquivo grande demais. A foto pode ter no máximo 2 MB.' });
  }

  const status = err.status ?? 500;

  // Erros 5xx são bugs nossos: registramos no terminal para investigar,
  // e NÃO mostramos detalhes internos ao cliente (segurança).
  if (status >= 500) {
    console.error('[erro interno]', err);
    return res.status(500).json({ erro: 'Erro interno do servidor.' });
  }

  return res.status(status).json({ erro: err.message });
}
