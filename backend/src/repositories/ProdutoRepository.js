/**
 * REPOSITÓRIO DE PRODUTOS (com a receita)
 * ---------------------------------------
 * Um produto e sua receita são gravados em DUAS tabelas:
 *   produtos               -> nome, preço...
 *   produto_ingredientes   -> uma linha por ingrediente da receita
 * Este repositório junta as duas partes para o service receber um objeto só:
 *   { id, nome, precoVenda, ..., receita: [{ingredienteId, quantidade}, ...] }
 */

import { Repository } from './Repository.js';

export class ProdutoRepository extends Repository {
  constructor(banco) {
    super(banco, 'produtos');
  }

  /** Acrescenta a receita a um produto (uma consulta). */
  async comReceita(produto, transacao = null) {
    const receita = await this.consultar(
      `SELECT ingredienteId, quantidade
       FROM dbo.produto_ingredientes
       WHERE produtoId = @produtoId
       ORDER BY id`,
      { produtoId: produto.id },
      transacao,
    );
    return { ...produto, receita };
  }

  async buscarPorId(id, transacao = null) {
    const produto = await super.buscarPorId(id, transacao);
    return produto ? this.comReceita(produto, transacao) : null;
  }

  /** Lista todos os produtos com receita usando só DUAS consultas (não uma por produto). */
  async listarTodos(transacao = null) {
    const produtos = await super.listarTodos(transacao);
    const receitas = await this.consultar(
      `SELECT produtoId, ingredienteId, quantidade
       FROM dbo.produto_ingredientes
       ORDER BY id`,
      {},
      transacao,
    );
    return produtos.map((produto) => ({
      ...produto,
      receita: receitas
        .filter((item) => item.produtoId === produto.id)
        .map(({ ingredienteId, quantidade }) => ({ ingredienteId, quantidade })),
    }));
  }

  /** Substitui a receita inteira: apaga a antiga e insere as novas linhas. */
  async salvarReceita(produtoId, receita, transacao) {
    await this.consultar(
      'DELETE FROM dbo.produto_ingredientes WHERE produtoId = @produtoId',
      { produtoId },
      transacao,
    );
    for (const item of receita) {
      await this.consultar(
        `INSERT INTO dbo.produto_ingredientes (produtoId, ingredienteId, quantidade)
         VALUES (@produtoId, @ingredienteId, @quantidade)`,
        { produtoId, ingredienteId: item.ingredienteId, quantidade: item.quantidade },
        transacao,
      );
    }
  }

  /**
   * Cria o produto e sua receita. Deve rodar dentro de uma transação (tx),
   * para não sobrar produto sem receita se algo falhar no meio.
   */
  async criar(dados, transacao = null) {
    const { receita, ...campos } = dados;
    const produto = await super.criar(campos, transacao);
    await this.salvarReceita(produto.id, receita, transacao);
    return this.buscarPorId(produto.id, transacao);
  }

  /** Atualização parcial. Se `receita` veio, ela é substituída inteira. */
  async atualizar(id, mudancas, transacao = null) {
    const { receita, ...campos } = mudancas;
    if (receita !== undefined) await this.salvarReceita(id, receita, transacao);
    if (Object.keys(campos).length > 0) await super.atualizar(id, campos, transacao);
    return this.buscarPorId(id, transacao);
  }

  /** Existe algum pedido com este produto? Se existir, o produto só é inativado. */
  async temPedidos(produtoId, transacao = null) {
    const [{ total }] = await this.consultar(
      'SELECT COUNT(*) AS total FROM dbo.pedidos WHERE produtoId = @produtoId',
      { produtoId },
      transacao,
    );
    return total > 0;
  }

  /** Algum produto usa este ingrediente na receita? */
  async usaIngrediente(ingredienteId, transacao = null) {
    const [{ total }] = await this.consultar(
      'SELECT COUNT(*) AS total FROM dbo.produto_ingredientes WHERE ingredienteId = @ingredienteId',
      { ingredienteId },
      transacao,
    );
    return total > 0;
  }
}
