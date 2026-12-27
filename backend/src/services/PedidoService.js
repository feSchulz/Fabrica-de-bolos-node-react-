/**
 * SERVICE DE PEDIDOS (equivale ao OrdemServicoService do projeto Java)
 * -------------------------------------------------------------------
 * É o coração do sistema. Aqui ficam as regras mais importantes:
 *   1. Criar pedido: guarda uma "foto" do preço no momento da venda.
 *   2. Mudar status: só pelo fluxo permitido (ver domain/statusPedido.js).
 *   3. Ao entrar em EM_PRODUCAO: DÁ BAIXA no estoque dos ingredientes.
 *   4. Ao CANCELAR um pedido que já tinha baixa: DEVOLVE os ingredientes.
 *   5. Registra histórico de cada mudança de status.
 *
 * As operações que mexem em estoque rodam dentro de TRANSAÇÃO (banco.transacao):
 * ou tudo é gravado, ou nada é. Assim o estoque nunca fica pela metade.
 */

import { ConflictError, NotFoundError, ValidationError } from '../errors/erros.js';
import { normalizarPaginacao } from '../utils/paginacao.js';
import * as v from '../utils/validacao.js';
import {
  STATUS_PEDIDO,
  isFinalizado,
  isStatusValido,
  podeIrPara,
  proximosPermitidos,
} from '../domain/statusPedido.js';

/**
 * Cria um registro do histórico de status.
 * Guardamos de->para, quando e a observação, como o HistoricoStatusOS do Java.
 */
function registrarHistorico(statusAnterior, statusNovo, observacao, momento) {
  return {
    statusAnterior,              // null quando o pedido acabou de ser criado
    statusNovo,
    dataHora: momento,           // Date: o repositório grava no banco
    observacao: observacao ?? null,
  };
}

/**
 * Acrescenta campos calculados ao pedido antes de devolver ao cliente.
 * `proximosStatus` diz ao front quais botões mostrar: a regra fica SÓ no backend.
 */
function montarResposta(pedido) {
  return { ...pedido, proximosStatus: proximosPermitidos(pedido.status) };
}

export class PedidoService {
  /**
   * @param {{banco: object, pedidoRepository: object, produtoRepository: object,
   *          ingredienteRepository: object}} deps
   */
  constructor({ banco, pedidoRepository, produtoRepository, ingredienteRepository }) {
    this.banco = banco;
    this.pedidoRepository = pedidoRepository;
    this.produtoRepository = produtoRepository;
    this.ingredienteRepository = ingredienteRepository;
  }

  /**
   * Lista pedidos com filtros e paginação. Os filtros rodam no SQL Server.
   * @param {{status?: string, atrasados?: boolean, page?: number, size?: number}} filtros
   */
  async listar({ status, atrasados = false, page = 0, size = 10 } = {}) {
    const { pagina, tamanho } = normalizarPaginacao(page, size);

    const { total, pedidos } = await this.pedidoRepository.listarPaginado({
      status: status || null,
      atrasados,
      agora: new Date(),
      pagina,
      tamanho,
    });

    return {
      conteudo: pedidos.map(montarResposta),
      pagina,
      tamanho,
      total,
      totalPaginas: Math.ceil(total / tamanho),
    };
  }

  /** Busca um pedido pelo id ou lança 404. */
  async buscarPorId(id) {
    const pedido = await this.pedidoRepository.buscarPorId(id);
    if (!pedido) throw new NotFoundError('Pedido não encontrado.');
    return montarResposta(pedido);
  }

  /**
   * Cria um pedido novo. Sempre começa como PENDENTE e SEM baixa de estoque.
   * O estoque só é consumido quando a produção começa (EM_PRODUCAO).
   */
  async criar(dados = {}) {
    const produtoId = v.numero(dados.produtoId, 'produtoId', { min: 1, inteiro: true });
    const quantidade = v.numero(dados.quantidade ?? 1, 'quantidade', { min: 1, inteiro: true });
    const dataEntrega = v.data(dados.dataEntrega, 'dataEntrega');

    const produto = await this.produtoRepository.buscarPorId(produtoId);
    if (!produto || !produto.ativo) throw new NotFoundError('Produto não encontrado.');

    const agora = new Date();
    const pedido = await this.banco.transacao((tx) =>
      this.pedidoRepository.criar({
        clienteNome: v.texto(dados.clienteNome, 'clienteNome', { max: 120 }),
        clienteTelefone: v.texto(dados.clienteTelefone, 'clienteTelefone', { obrigatorio: false, max: 30 }),
        observacao: v.texto(dados.observacao, 'observacao', { obrigatorio: false, max: 500 }),

        produtoId,
        // "Foto" do produto no momento da venda: se o preço mudar depois,
        // o pedido antigo continua com o valor que o cliente aceitou.
        nomeProduto: produto.nome,
        valorUnitario: produto.precoVenda,
        quantidade,
        valorTotal: v.arredondar2(produto.precoVenda * quantidade),

        dataEntrega,
        dataCriacao: agora,
        dataConclusao: null,

        status: STATUS_PEDIDO.PENDENTE,
        estoqueBaixado: false, // controla se os ingredientes já foram consumidos
        historico: [registrarHistorico(null, STATUS_PEDIDO.PENDENTE, 'Pedido criado', agora)],
      }, tx),
    );
    return montarResposta(pedido);
  }

  /**
   * Muda o status do pedido seguindo o fluxo permitido. Tudo numa transação.
   *
   * Passo a passo:
   *  1. Trava o pedido no banco (ninguém mexe nele até acabarmos).
   *  2. Confere se o status existe e se a transição é permitida.
   *  3. Se entrou em produção pela 1ª vez -> dá baixa no estoque (ou falha, sem gravar nada).
   *  4. Se foi cancelado tendo baixa -> devolve os ingredientes.
   *  5. Grava o novo status, a data de conclusão e o histórico.
   */
  async alterarStatus(id, { status, observacao } = {}) {
    const textoObservacao = v.texto(observacao, 'observacao', { obrigatorio: false, max: 500 });

    return this.banco.transacao(async (tx) => {
      const pedido = await this.pedidoRepository.buscarPorIdComTrava(id, tx);
      if (!pedido) throw new NotFoundError('Pedido não encontrado.');

      if (!isStatusValido(status)) {
        throw new ValidationError(`Status inválido: ${status}.`);
      }
      const atual = pedido.status;
      if (!podeIrPara(atual, status)) {
        throw new ConflictError(`Não é possível mudar o pedido de ${atual} para ${status}.`);
      }

      // `mudancas` acumula só o que precisa ser gravado no pedido.
      const mudancas = {};

      if (status === STATUS_PEDIDO.EM_PRODUCAO && !pedido.estoqueBaixado) {
        await this.baixarEstoque(pedido, tx); // lança erro se faltar ingrediente
        mudancas.estoqueBaixado = true;
      }

      if (status === STATUS_PEDIDO.CANCELADO && pedido.estoqueBaixado) {
        await this.devolverEstoque(pedido, tx);
        mudancas.estoqueBaixado = false;
      }

      const agora = new Date();
      mudancas.status = status;
      // Data de conclusão só existe para pedidos finalizados (entregue/cancelado).
      mudancas.dataConclusao = isFinalizado(status) ? agora : null;

      await this.pedidoRepository.atualizar(id, mudancas, tx);
      await this.pedidoRepository.adicionarHistorico(
        id,
        registrarHistorico(atual, status, textoObservacao, agora),
        tx,
      );

      return montarResposta(await this.pedidoRepository.buscarPorId(id, tx));
    });
  }

  /**
   * Calcula quanto de cada ingrediente o pedido precisa.
   * Usa um Map (chave = ingredienteId, valor = quantidade total).
   * Ex.: receita = farinha 300 g por bolo; pedido de 2 bolos -> 600 g.
   */
  calcularNecessidades(produto, quantidade) {
    const necessidades = new Map();
    for (const item of produto.receita) {
      const total = (necessidades.get(item.ingredienteId) ?? 0) + item.quantidade * quantidade;
      necessidades.set(item.ingredienteId, total);
    }
    return necessidades;
  }

  /**
   * Dá baixa no estoque. É "tudo ou nada":
   *  1ª etapa: TRAVA e CONFERE todos os ingredientes, sem subtrair nada.
   *  2ª etapa: só se estiver tudo ok, subtrai do estoque.
   */
  async baixarEstoque(pedido, tx) {
    const produto = await this.produtoRepository.buscarPorId(pedido.produtoId, tx);
    const necessidades = this.calcularNecessidades(produto, pedido.quantidade);

    const ingredientes = new Map();
    const faltas = [];
    for (const [ingredienteId, precisa] of necessidades) {
      const ingrediente = await this.ingredienteRepository.buscarPorIdComTrava(ingredienteId, tx);
      ingredientes.set(ingredienteId, ingrediente);

      if (!ingrediente || ingrediente.quantidadeEstoque < precisa) {
        const nome = ingrediente?.nome ?? `ingrediente ${ingredienteId}`;
        const tem = ingrediente?.quantidadeEstoque ?? 0;
        faltas.push(`${nome} (precisa ${precisa}, tem ${tem})`);
      }
    }
    if (faltas.length > 0) {
      throw new ConflictError(`Estoque insuficiente: ${faltas.join('; ')}.`);
    }

    // Segunda etapa: aplica a subtração (ainda dentro da mesma transação).
    for (const [ingredienteId, precisa] of necessidades) {
      const ingrediente = ingredientes.get(ingredienteId);
      await this.ingredienteRepository.atualizar(
        ingredienteId,
        { quantidadeEstoque: ingrediente.quantidadeEstoque - precisa },
        tx,
      );
    }
  }

  /** Devolve ao estoque o que foi consumido (inverso de baixarEstoque). */
  async devolverEstoque(pedido, tx) {
    const produto = await this.produtoRepository.buscarPorId(pedido.produtoId, tx);
    if (!produto) return; // produto apagado: nada a devolver com segurança

    for (const [ingredienteId, quantidade] of this.calcularNecessidades(produto, pedido.quantidade)) {
      const ingrediente = await this.ingredienteRepository.buscarPorIdComTrava(ingredienteId, tx);
      if (ingrediente) {
        await this.ingredienteRepository.atualizar(
          ingredienteId,
          { quantidadeEstoque: ingrediente.quantidadeEstoque + quantidade },
          tx,
        );
      }
    }
  }

  /**
   * Exclui um pedido. Se os ingredientes já tinham sido consumidos,
   * devolve antes de apagar (senão o estoque "sumiria").
   */
  async remover(id) {
    await this.banco.transacao(async (tx) => {
      const pedido = await this.pedidoRepository.buscarPorIdComTrava(id, tx);
      if (!pedido) throw new NotFoundError('Pedido não encontrado.');

      if (pedido.estoqueBaixado) await this.devolverEstoque(pedido, tx);
      await this.pedidoRepository.remover(id, tx); // o histórico some junto (CASCADE)
    });
  }
}
