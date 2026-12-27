/**
 * REPOSITÓRIO DAS FOTOS DOS PRODUTOS (tabela produto_imagens)
 * -----------------------------------------------------------
 * A chave da tabela é o produtoId (uma foto por produto), por isso este repositório
 * não usa o CRUD genérico por `id`: tem os próprios métodos, todos com parâmetros @nome.
 */

import { Repository } from './Repository.js';

export class ImagemRepository extends Repository {
  constructor(banco) {
    super(banco, 'produto_imagens');
  }

  /** Grava ou troca a foto (apaga a antiga e insere a nova, dentro da transação). */
  async salvar(produtoId, tipo, conteudo, transacao) {
    await this.remover(produtoId, transacao);
    await this.consultar(
      `INSERT INTO dbo.produto_imagens (produtoId, tipo, conteudo, atualizadoEm)
       VALUES (@produtoId, @tipo, @conteudo, SYSDATETIME())`,
      { produtoId, tipo, conteudo }, // conteudo é um Buffer: o driver manda como VARBINARY
      transacao,
    );
  }

  /** Devolve { tipo, conteudo } ou null se o produto não tem foto. */
  async buscar(produtoId) {
    const linhas = await this.consultar(
      'SELECT tipo, conteudo FROM dbo.produto_imagens WHERE produtoId = @produtoId',
      { produtoId },
    );
    return linhas[0] ?? null;
  }

  /** Apaga a foto. Devolve true se havia foto. */
  async remover(produtoId, transacao = null) {
    const linhas = await this.consultar(
      'DELETE FROM dbo.produto_imagens OUTPUT DELETED.produtoId WHERE produtoId = @produtoId',
      { produtoId },
      transacao,
    );
    return linhas.length > 0;
  }

  /**
   * Versão da foto de cada produto que tem foto (sem trazer os bytes):
   * Map produtoId -> momento em que a foto foi salva (milissegundos).
   */
  async versoesDasFotos() {
    const linhas = await this.consultar('SELECT produtoId, atualizadoEm FROM dbo.produto_imagens');
    // `normalizar` já converteu a data em texto ISO; aqui viramos número.
    return new Map(linhas.map((l) => [l.produtoId, new Date(l.atualizadoEm).getTime()]));
  }
}
