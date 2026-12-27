/**
 * SERVICE DE INGREDIENTES (estoque de matéria-prima)
 * --------------------------------------------------
 * Equivale ao MaterialEstoqueService do projeto Java de origem.
 *
 * Responsabilidade do service: REGRAS DE NEGÓCIO.
 *   - validar dados, decidir se pode apagar ou só inativar, somar estoque...
 * Ele NÃO sabe de HTTP (req/res). Quem fala HTTP é o controller.
 * Ele NÃO sabe SQL. Quem sabe é o repositório.
 *
 * Todos os métodos são `async`: cada um espera o banco responder com `await`.
 */

import { NotFoundError, ValidationError } from '../errors/erros.js';
import * as v from '../utils/validacao.js';

const UNIDADES_VALIDAS = ['g', 'ml', 'unidade'];

/** Lança erro 400 se a unidade não for uma das aceitas. */
function validarUnidade(valor) {
  const unidade = v.texto(valor, 'unidade');
  if (!UNIDADES_VALIDAS.includes(unidade)) {
    throw new ValidationError(`Unidade inválida. Use: ${UNIDADES_VALIDAS.join(', ')}.`);
  }
  return unidade;
}

export class IngredienteService {
  /**
   * Injeção de dependências: o service RECEBE o banco e os repositórios prontos
   * em vez de criá-los sozinho. Isso facilita os testes.
   *
   * @param {{banco: object, ingredienteRepository: object, produtoRepository: object}} deps
   */
  constructor({ banco, ingredienteRepository, produtoRepository }) {
    this.banco = banco;
    this.ingredienteRepository = ingredienteRepository;
    this.produtoRepository = produtoRepository;
  }

  /** Lista os ingredientes ativos, em ordem alfabética (respeitando acentos). */
  async listar() {
    const ingredientes = await this.ingredienteRepository.listarAtivos();
    return ingredientes.sort((a, b) => a.nome.localeCompare(b.nome, 'pt-BR'));
  }

  /**
   * Busca um ingrediente ativo pelo id ou lança NotFoundError (404).
   * Lançar erro faz o fluxo parar aqui e o errorHandler responder sozinho.
   */
  async buscarPorId(id) {
    const ingrediente = await this.ingredienteRepository.buscarPorId(id);
    if (!ingrediente || !ingrediente.ativo) {
      throw new NotFoundError('Ingrediente não encontrado.');
    }
    return ingrediente;
  }

  /** Cria um ingrediente. `dados ?? {}` evita erro quando nada é enviado. */
  async criar(dados = {}) {
    return this.ingredienteRepository.criar({
      nome: v.texto(dados.nome, 'nome', { max: 120 }),
      unidade: validarUnidade(dados.unidade),
      quantidadeEstoque: v.numero(dados.quantidadeEstoque ?? 0, 'quantidadeEstoque'),
      estoqueMinimo: v.numero(dados.estoqueMinimo ?? 0, 'estoqueMinimo'),
      custoUnitario: v.numero(dados.custoUnitario ?? 0, 'custoUnitario'),
      ativo: true,
    });
  }

  /** Atualização parcial: só altera os campos que o cliente enviou. */
  async atualizar(id, dados = {}) {
    await this.buscarPorId(id); // garante que existe (404 se não)

    const mudancas = {};
    if (dados.nome !== undefined) mudancas.nome = v.texto(dados.nome, 'nome', { max: 120 });
    if (dados.unidade !== undefined) mudancas.unidade = validarUnidade(dados.unidade);
    if (dados.quantidadeEstoque !== undefined) {
      mudancas.quantidadeEstoque = v.numero(dados.quantidadeEstoque, 'quantidadeEstoque');
    }
    if (dados.estoqueMinimo !== undefined) {
      mudancas.estoqueMinimo = v.numero(dados.estoqueMinimo, 'estoqueMinimo');
    }
    if (dados.custoUnitario !== undefined) {
      mudancas.custoUnitario = v.numero(dados.custoUnitario, 'custoUnitario');
    }

    return this.ingredienteRepository.atualizar(id, mudancas);
  }

  /**
   * Entrada de estoque (ex.: chegou compra de farinha).
   * Usa TRANSAÇÃO com trava na linha: se duas entradas chegarem juntas, nenhuma se perde.
   */
  async darEntrada(id, quantidade) {
    const qtd = v.numero(quantidade, 'quantidade', { min: 0.0001 });

    return this.banco.transacao(async (tx) => {
      const ingrediente = await this.ingredienteRepository.buscarPorIdComTrava(id, tx);
      if (!ingrediente || !ingrediente.ativo) {
        throw new NotFoundError('Ingrediente não encontrado.');
      }
      return this.ingredienteRepository.atualizar(
        id,
        { quantidadeEstoque: ingrediente.quantidadeEstoque + qtd },
        tx,
      );
    });
  }

  /**
   * Exclusão "inteligente" (mesma ideia do projeto Java):
   *  - se algum produto usa o ingrediente na receita -> só INATIVA
   *    (os pedidos antigos continuam funcionando);
   *  - se ninguém usa -> apaga de verdade.
   *
   * @returns {'inativado'|'removido'}
   */
  async remover(id) {
    await this.buscarPorId(id);

    const usadoEmReceita = await this.produtoRepository.usaIngrediente(id);
    if (usadoEmReceita) {
      await this.ingredienteRepository.atualizar(id, { ativo: false });
      return 'inativado';
    }
    await this.ingredienteRepository.remover(id);
    return 'removido';
  }

  /** Ingredientes cujo estoque chegou no mínimo (ou abaixo): alerta de reposição. */
  async alertasAbaixoDoMinimo() {
    const ingredientes = await this.listar();
    return ingredientes.filter((i) => i.quantidadeEstoque <= i.estoqueMinimo);
  }
}
