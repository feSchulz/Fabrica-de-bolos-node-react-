/**
 * CONTROLLER DO DASHBOARD
 * -----------------------
 * Um único endpoint de leitura: GET /api/dashboard/resumo
 */

import { servicos } from '../container.js';

const { dashboardService } = servicos;

/** Devolve os totais e alertas da tela inicial. */
export async function resumo(req, res) {
  res.json(await dashboardService.resumo());
}
