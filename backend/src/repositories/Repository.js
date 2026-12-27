/**
 * REPOSITÓRIO GENÉRICO (CRUD de uma tabela do SQL Server)
 * -------------------------------------------------------
 * O repositório é a ÚNICA camada que escreve SQL. Os services não sabem SQL:
 * só chamam `criar`, `buscarPorId`, `atualizar`, `remover`...
 *
 * Duas regras de segurança aqui:
 *  - Valores SEMPRE vão como parâmetros (@nome), nunca colados no texto do SQL.
 *    Assim ninguém consegue "injetar" SQL por um campo do formulário.
 *  - Nomes de tabela e coluna só são aceitos se forem simples (letras, números, _).
 *
 * Todos os métodos são `async` porque falam com o banco pela rede.
 * Eles aceitam um `transacao` opcional: quando passado, a operação faz parte
 * da transação (tudo ou nada).
 */

import { Banco } from '../database/banco.js';
import { STATUS_PEDIDO } from '../domain/statusPedido.js';

const NOME_SEGURO = /^[A-Za-z_][A-Za-z0-9_]*$/;

/** Garante que um nome de tabela/coluna/parâmetro é seguro antes de ir para o SQL. */
export function nomeSeguro(nome) {
  if (!NOME_SEGURO.test(nome)) {
    throw new Error(`Nome inválido no SQL: ${nome}`);
  }
  return nome;
}

/**
 * Converte o que vem do banco para o formato que a API devolve.
 * Datas viram texto ISO ("2026-12-24T15:00:00.000Z") para o front tratar igual antes.
 */
export function normalizar(linha) {
  const resultado = {};
  for (const [chave, valor] of Object.entries(linha)) {
    resultado[chave] = valor instanceof Date ? valor.toISOString() : valor;
  }
  return resultado;
}

/**
 * Cria os parâmetros de uma lista para usar em `IN (...)`.
 * Ex.: adicionarLista('nf', ['A','B'], p) -> devolve "@nf0, @nf1" e preenche p.nf0 e p.nf1.
 */
export function adicionarLista(prefixo, valores, parametros) {
  return valores
    .map((valor, i) => {
      const nome = nomeSeguro(`${prefixo}${i}`);
      parametros[nome] = valor;
      return `@${nome}`;
    })
    .join(', ');
}

export class Repository {
  /**
   * @param {Banco} banco conexão com o SQL Server
   * @param {string} tabela nome da tabela (ex.: 'pedidos')
   */
  constructor(banco, tabela) {
    this.banco = banco;
    this.tabela = nomeSeguro(tabela);
  }

  /**
   * Executa um SQL com parâmetros nomeados e devolve as linhas.
   * O texto usa @nome; o valor de cada parâmetro vem do objeto `parametros`.
   */
  async consultar(textoSql, parametros = {}, transacao = null) {
    const requisicao = await this.banco.requisicao(transacao);
    for (const [nome, valor] of Object.entries(parametros)) {
      requisicao.input(nomeSeguro(nome), valor);
    }
    const resultado = await requisicao.query(textoSql);
    // Comandos sem OUTPUT (ex.: DELETE simples) não têm recordset: tratamos como lista vazia.
    return (resultado.recordset ?? []).map(normalizar);
  }

  /** Busca uma linha pelo id. Devolve null se não existir. */
  async buscarPorId(id, transacao = null) {
    const linhas = await this.consultar(
      `SELECT * FROM dbo.${this.tabela} WHERE id = @id`,
      { id },
      transacao,
    );
    return linhas[0] ?? null;
  }

  /**
   * Igual ao buscarPorId, mas TRAVA a linha até o fim da transação (UPDLOCK).
   * Usamos em estoque: dois pedidos não podem gastar o mesmo ingrediente ao mesmo tempo.
   */
  async buscarPorIdComTrava(id, transacao) {
    const linhas = await this.consultar(
      `SELECT * FROM dbo.${this.tabela} WITH (UPDLOCK, ROWLOCK) WHERE id = @id`,
      { id },
      transacao,
    );
    return linhas[0] ?? null;
  }

  /**
   * Insere uma linha. `OUTPUT INSERTED.*` faz o SQL Server devolver a linha
   * criada (já com o id gerado pelo IDENTITY), sem precisar de um SELECT extra.
   */
  async criar(dados, transacao = null) {
    const colunas = Object.keys(dados).map(nomeSeguro);
    const linhas = await this.consultar(
      `INSERT INTO dbo.${this.tabela} (${colunas.join(', ')})
       OUTPUT INSERTED.*
       VALUES (${colunas.map((c) => `@${c}`).join(', ')})`,
      dados,
      transacao,
    );
    return linhas[0];
  }

  /**
   * Atualização parcial: só as colunas enviadas em `mudancas` são alteradas.
   * @returns {object|null} linha atualizada, ou null se o id não existe
   */
  async atualizar(id, mudancas, transacao = null) {
    const colunas = Object.keys(mudancas).map(nomeSeguro);
    if (colunas.length === 0) return this.buscarPorId(id, transacao);

    const linhas = await this.consultar(
      `UPDATE dbo.${this.tabela}
       SET ${colunas.map((c) => `${c} = @${c}`).join(', ')}
       OUTPUT INSERTED.*
       WHERE id = @id`,
      { ...mudancas, id },
      transacao,
    );
    return linhas[0] ?? null;
  }

  /** Exclusão física. Devolve true se apagou algo. */
  async remover(id, transacao = null) {
    const linhas = await this.consultar(
      `DELETE FROM dbo.${this.tabela} OUTPUT DELETED.id WHERE id = @id`,
      { id },
      transacao,
    );
    return linhas.length > 0;
  }

  /** Todas as linhas da tabela, na ordem de criação. */
  async listarTodos(transacao = null) {
    return this.consultar(`SELECT * FROM dbo.${this.tabela} ORDER BY id`, {}, transacao);
  }
}
