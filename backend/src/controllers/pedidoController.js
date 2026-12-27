/**
 * CONTROLLER DE PEDIDOS
 * ---------------------
 * Equivale ao OrdemServicoController do projeto Java.
 * Os filtros vêm de `req.query` (a parte depois do "?" na URL):
 *   GET /api/pedidos?status=PENDENTE&atrasados=true&page=0&size=10
 */

import { servicos } from '../container.js';

const { pedidoService } = servicos;

/** GET /api/pedidos — lista paginada com filtros. */
export async function listar(req, res) {
  const { status, atrasados, page, size } = req.query;
  res.json(
    await pedidoService.listar({
      status: status || undefined,        // string vazia vira undefined (sem filtro)
      atrasados: atrasados === 'true',    // query vem sempre como texto
      page,
      size,
    }),
  );
}

/** GET /api/pedidos/:id */
export async function buscarPorId(req, res) {
  res.json(await pedidoService.buscarPorId(Number(req.params.id)));
}

/** POST /api/pedidos */
export async function criar(req, res) {
  res.status(201).json(await pedidoService.criar(req.body));
}

/**
 * PATCH /api/pedidos/:id/status — muda o status.
 * PATCH = alteração parcial (só um campo). PUT substituiria o recurso inteiro.
 */
export async function alterarStatus(req, res) {
  res.json(await pedidoService.alterarStatus(Number(req.params.id), req.body));
}

/** DELETE /api/pedidos/:id */
export async function remover(req, res) {
  await pedidoService.remover(Number(req.params.id));
  // 204 = "deu certo e não tem corpo para devolver"
  res.status(204).end();
}
