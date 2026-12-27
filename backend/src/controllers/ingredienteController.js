/**
 * CONTROLLER DE INGREDIENTES
 * --------------------------
 * Controller = a "porta de entrada" HTTP. Sua função é só:
 *   1. ler o que chegou na requisição (req.params, req.body, req.query);
 *   2. chamar o service certo (com `await`, porque o banco responde depois);
 *   3. devolver a resposta (res.json / res.status).
 *
 * NÃO coloque regra de negócio aqui. Se a regra mudar, mexa no service.
 *
 * Todas as funções são `async`: se algo der errado com `await`, o Express 5
 * repassa o erro automaticamente para o errorHandler.
 */

import { servicos } from '../container.js';

const { ingredienteService } = servicos;

/** GET /api/ingredientes — lista os ingredientes ativos. */
export async function listar(req, res) {
  res.json(await ingredienteService.listar());
}

/** GET /api/ingredientes/:id — um ingrediente. `req.params.id` é sempre texto. */
export async function buscarPorId(req, res) {
  res.json(await ingredienteService.buscarPorId(Number(req.params.id)));
}

/** GET /api/ingredientes/alertas/abaixo-minimo — o que precisa repor. */
export async function alertas(req, res) {
  res.json(await ingredienteService.alertasAbaixoDoMinimo());
}

/** POST /api/ingredientes — cria. 201 = "criado com sucesso". */
export async function criar(req, res) {
  const criado = await ingredienteService.criar(req.body);
  res.status(201).json(criado);
}

/** PUT /api/ingredientes/:id — atualização parcial dos campos enviados. */
export async function atualizar(req, res) {
  res.json(await ingredienteService.atualizar(Number(req.params.id), req.body));
}

/** POST /api/ingredientes/:id/entrada — soma quantidade ao estoque (compra). */
export async function darEntrada(req, res) {
  res.json(await ingredienteService.darEntrada(Number(req.params.id), req.body.quantidade));
}

/** DELETE /api/ingredientes/:id — inativa ou remove (ver service). */
export async function remover(req, res) {
  const resultado = await ingredienteService.remover(Number(req.params.id));
  res.json({ mensagem: `Ingrediente ${resultado} com sucesso.` });
}
