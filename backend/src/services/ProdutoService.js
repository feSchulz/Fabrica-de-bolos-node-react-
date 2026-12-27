/**
 * SERVICE DE PRODUTOS (os bolos do cardápio)
 * ------------------------------------------
 * Equivale ao EquipamentoService/ModeloService do projeto Java.
 *
 * Cada produto tem uma RECEITA: a lista de ingredientes e quantidades
 * necessárias para fazer UM bolo. Ex.:
 *   Bolo de Chocolate = [ {ingredienteId: 1, quantidade: 300}   // 300 g de farinha
 *                         {ingredienteId: 2, quantidade: 3} ]    // 3 ovos
 * É esta receita que o PedidoService usa para dar baixa no estoque.
 */

import { NotFoundError, ValidationError } from '../errors/erros.js';
import * as v from '../utils/validacao.js';

export class ProdutoService {
  /**
   * @param {{banco: object, produtoRepository: object, ingredienteRepository: object}} deps
   */
  constructor({ banco, produtoRepository, ingredienteRepository }) {
    this.banco = banco;
    this.produtoRepository = produtoRepository;
    this.ingredienteRepository = ingredienteRepository;
  }

  /** Lista produtos ativos em ordem alfabética. */
  async listar() {
    const produtos = await this.produtoRepository.listarTodos();
    return produtos
      .filter((p) => p.ativo)
      .sort((a, b) => a.nome.localeCompare(b.nome, 'pt-BR'));
  }

  /** Busca produto ativo pelo id ou lança 404. */
  async buscarPorId(id) {
    const produto = await this.produtoRepository.buscarPorId(id);
    if (!produto || !produto.ativo) throw new NotFoundError('Produto não encontrado.');
    return produto;
  }

  /**
   * Valida a receita enviada pelo cliente e devolve uma versão "limpa".
   * Garante que cada ingrediente existe, está ativo e tem quantidade positiva.
   *
   * @param {unknown} receita
   * @returns {Promise<Array<{ingredienteId: number, quantidade: number}>>}
   */
  async validarReceita(receita) {
    // Receita vazia é permitida (ex.: produto "sob encomenda" sem baixa de estoque).
    const itens = v.lista(receita ?? [], 'receita');

    const limpos = [];
    for (const item of itens) {
      const ingredienteId = v.numero(item.ingredienteId, 'ingredienteId', { min: 1, inteiro: true });
      const quantidade = v.numero(item.quantidade, 'quantidade da receita', { min: 0.0001 });

      const ingrediente = await this.ingredienteRepository.buscarPorId(ingredienteId);
      if (!ingrediente || !ingrediente.ativo) {
        throw new ValidationError(`Ingrediente ${ingredienteId} não existe ou está inativo.`);
      }
      limpos.push({ ingredienteId, quantidade });
    }
    return limpos;
  }

  /**
   * Cria um produto com a receita dentro de UMA transação:
   * ou grava o produto com a receita inteira, ou não grava nada.
   */
  async criar(dados = {}) {
    const campos = {
      nome: v.texto(dados.nome, 'nome', { max: 120 }),
      descricao: v.texto(dados.descricao, 'descricao', { obrigatorio: false, max: 500 }),
      precoVenda: v.numero(dados.precoVenda, 'precoVenda', { min: 0 }),
      ativo: true,
    };
    const receita = await this.validarReceita(dados.receita);

    return this.banco.transacao((tx) =>
      this.produtoRepository.criar({ ...campos, receita }, tx),
    );
  }

  /** Atualização parcial, igual ao IngredienteService. */
  async atualizar(id, dados = {}) {
    await this.buscarPorId(id);

    const mudancas = {};
    if (dados.nome !== undefined) mudancas.nome = v.texto(dados.nome, 'nome', { max: 120 });
    if (dados.descricao !== undefined) {
      mudancas.descricao = v.texto(dados.descricao, 'descricao', { obrigatorio: false, max: 500 });
    }
    if (dados.precoVenda !== undefined) {
      mudancas.precoVenda = v.numero(dados.precoVenda, 'precoVenda', { min: 0 });
    }
    if (dados.receita !== undefined) mudancas.receita = await this.validarReceita(dados.receita);

    return this.banco.transacao((tx) => this.produtoRepository.atualizar(id, mudancas, tx));
  }

  /**
   * Remove um produto: se já existe pedido com ele, só inativa (preserva histórico).
   * @returns {'inativado'|'removido'}
   */
  async remover(id) {
    await this.buscarPorId(id);

    const usadoEmPedido = await this.produtoRepository.temPedidos(id);
    if (usadoEmPedido) {
      await this.produtoRepository.atualizar(id, { ativo: false });
      return 'inativado';
    }
    await this.produtoRepository.remover(id); // a receita some junto (ON DELETE CASCADE)
    return 'removido';
  }
}
