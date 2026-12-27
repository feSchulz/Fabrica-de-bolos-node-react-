/**
 * REPOSITÓRIO DE PEDIDOS
 * ----------------------
 * Pedido e histórico vivem em tabelas separadas (pedidos e pedido_historico).
 * Aqui também ficam as consultas pesadas (filtro, paginação, dashboard):
 * o próprio SQL Server faz WHERE, ORDER BY, COUNT e SUM, em vez de o Node
 * carregar tudo na memória.
 */

import { STATUS_PEDIDO, isFinalizado } from '../domain/statusPedido.js';
import { Repository, adicionarLista } from './Repository.js';

// Status que ainda não estão concluídos (PENDENTE, EM_PRODUCAO, PRONTO).
const EM_ANDAMENTO = Object.values(STATUS_PEDIDO).filter((s) => !isFinalizado(s));

export class PedidoRepository extends Repository {
  constructor(banco) {
    super(banco, 'pedidos');
  }

  /**
   * Anexa o histórico a uma lista de pedidos com UMA consulta só
   * (WHERE pedidoId IN (...)), e não uma consulta por pedido.
   */
  async anexarHistorico(pedidos, transacao = null) {
    if (pedidos.length === 0) return [];

    // Os ids são números vindos do próprio banco; Number() garante que não há texto no SQL.
    const ids = pedidos.map((p) => Number(p.id)).join(', ');
    const historicos = await this.consultar(
      `SELECT pedidoId, statusAnterior, statusNovo, dataHora, observacao
       FROM dbo.pedido_historico
       WHERE pedidoId IN (${ids})
       ORDER BY id`,
      {},
      transacao,
    );

    return pedidos.map((pedido) => ({
      ...pedido,
      historico: historicos
        .filter((h) => h.pedidoId === pedido.id)
        .map(({ pedidoId, ...registro }) => registro), // tira o pedidoId: já está no pai
    }));
  }

  async buscarPorId(id, transacao = null) {
    const pedido = await super.buscarPorId(id, transacao);
    if (!pedido) return null;
    const [completo] = await this.anexarHistorico([pedido], transacao);
    return completo;
  }

  /** Cria o pedido e a primeira linha do histórico (dentro da mesma transação). */
  async criar(dados, transacao = null) {
    const { historico, ...campos } = dados;
    const pedido = await super.criar(campos, transacao);
    for (const registro of historico) {
      await this.adicionarHistorico(pedido.id, registro, transacao);
    }
    return this.buscarPorId(pedido.id, transacao);
  }

  /** Acrescenta uma linha ao histórico de um pedido. */
  async adicionarHistorico(pedidoId, registro, transacao = null) {
    await this.consultar(
      `INSERT INTO dbo.pedido_historico (pedidoId, statusAnterior, statusNovo, dataHora, observacao)
       VALUES (@pedidoId, @statusAnterior, @statusNovo, @dataHora, @observacao)`,
      {
        pedidoId,
        statusAnterior: registro.statusAnterior,
        statusNovo: registro.statusNovo,
        dataHora: registro.dataHora,
        observacao: registro.observacao,
      },
      transacao,
    );
  }

  /**
   * Lista paginada com filtros feitos NO BANCO.
   * OFFSET/FETCH é a paginação do SQL Server: pula `pagina*tamanho` linhas e pega `tamanho`.
   *
   * @returns {{total: number, pedidos: object[]}}
   */
  async listarPaginado({ status, atrasados, agora, pagina, tamanho }, transacao = null) {
    const parametros = {};
    const condicoes = [];

    if (status) {
      condicoes.push('status = @status');
      parametros.status = status;
    }
    // Atrasado = prazo passou e o pedido ainda está em andamento.
    if (atrasados) {
      const lista = adicionarLista('nf', EM_ANDAMENTO, parametros);
      condicoes.push(`dataEntrega < @agora AND status IN (${lista})`);
      parametros.agora = agora;
    }
    const where = condicoes.length > 0 ? `WHERE ${condicoes.join(' AND ')}` : '';

    // Total de registros (para calcular quantas páginas existem).
    const [{ total }] = await this.consultar(
      `SELECT COUNT(*) AS total FROM dbo.pedidos ${where}`,
      parametros,
      transacao,
    );

    // A página em si. Mais recentes primeiro.
    const linhas = await this.consultar(
      `SELECT * FROM dbo.pedidos ${where}
       ORDER BY dataCriacao DESC, id DESC
       OFFSET @deslocamento ROWS FETCH NEXT @tamanho ROWS ONLY`,
      { ...parametros, deslocamento: pagina * tamanho, tamanho },
      transacao,
    );

    return { total, pedidos: await this.anexarHistorico(linhas, transacao) };
  }

  /**
   * Números do dashboard, calculados pelo banco:
   *  - quantos pedidos em cada status (GROUP BY);
   *  - faturamento = soma das vendas ENTREGUES com conclusão desde o início do mês (SUM);
   *  - atrasados = prazo passou e ainda em andamento (COUNT).
   */
  async resumo({ agora, inicioDoMes }) {
    const linhasPorStatus = await this.consultar(
      'SELECT status, COUNT(*) AS total FROM dbo.pedidos GROUP BY status',
    );

    const [{ faturamento }] = await this.consultar(
      `SELECT ISNULL(SUM(valorTotal), 0) AS faturamento
       FROM dbo.pedidos
       WHERE status = @entregue AND dataConclusao >= @inicioDoMes`,
      { entregue: STATUS_PEDIDO.ENTREGUE, inicioDoMes },
    );

    const parametros = { agora };
    const lista = adicionarLista('nf', EM_ANDAMENTO, parametros);
    const [{ atrasados }] = await this.consultar(
      `SELECT COUNT(*) AS atrasados
       FROM dbo.pedidos
       WHERE dataEntrega < @agora AND status IN (${lista})`,
      parametros,
    );

    return {
      linhasPorStatus,
      faturamentoMes: faturamento,
      pedidosAtrasados: atrasados,
    };
  }
}
