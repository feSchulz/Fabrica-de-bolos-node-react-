/**
 * SERVICE DO DASHBOARD (resumo para a tela inicial)
 * -------------------------------------------------
 * Não grava nada: só LÊ e organiza os números. As contas pesadas (COUNT, SUM)
 * são feitas pelo SQL Server dentro do PedidoRepository.
 */

import { STATUS_PEDIDO } from '../domain/statusPedido.js';
import { arredondar2 } from '../utils/validacao.js';

export class DashboardService {
  /**
   * @param {{pedidoRepository: object, ingredienteService: object}} deps
   */
  constructor({ pedidoRepository, ingredienteService }) {
    this.pedidoRepository = pedidoRepository;
    this.ingredienteService = ingredienteService;
  }

  /** Monta o resumo: contagem por status, faturamento do mês, atrasados e alertas de estoque. */
  async resumo() {
    const agora = new Date();
    // Primeiro instante do mês atual (dia 1, 00:00, horário local).
    const inicioDoMes = new Date(agora.getFullYear(), agora.getMonth(), 1);

    const { linhasPorStatus, faturamentoMes, pedidosAtrasados } =
      await this.pedidoRepository.resumo({ agora, inicioDoMes });

    // Começa com todos os status em 0 e depois soma: o front sempre recebe todas as chaves.
    const porStatus = Object.fromEntries(Object.keys(STATUS_PEDIDO).map((s) => [s, 0]));
    let totalPedidos = 0;
    for (const { status, total } of linhasPorStatus) {
      porStatus[status] = total;
      totalPedidos += total;
    }

    return {
      totalPedidos,
      porStatus,
      faturamentoMes: arredondar2(faturamentoMes),
      pedidosAtrasados,
      ingredientesAbaixoDoMinimo: await this.ingredienteService.alertasAbaixoDoMinimo(),
    };
  }
}
