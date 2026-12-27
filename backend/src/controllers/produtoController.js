/**
 * CONTROLLER DE PRODUTOS (bolos do cardápio)
 * ------------------------------------------
 * Mesmo padrão do ingredienteController: recebe HTTP, chama o service (com await), responde.
 */

import { servicos } from '../container.js';

const { produtoService } = servicos;

/** GET /api/produtos */
export async function listar(req, res) {
  res.json(await produtoService.listar());
}

/** GET /api/produtos/:id */
export async function buscarPorId(req, res) {
  res.json(await produtoService.buscarPorId(Number(req.params.id)));
}

/** POST /api/produtos */
export async function criar(req, res) {
  res.status(201).json(await produtoService.criar(req.body));
}

/** PUT /api/produtos/:id */
export async function atualizar(req, res) {
  res.json(await produtoService.atualizar(Number(req.params.id), req.body));
}

/** DELETE /api/produtos/:id */
export async function remover(req, res) {
  const resultado = await produtoService.remover(Number(req.params.id));
  res.json({ mensagem: `Produto ${resultado} com sucesso.` });
}
