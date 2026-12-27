/**
 * CONEXÃO COM O SQL SERVER
 * ------------------------
 * O projeto Java de origem usa SQL Server (jdbc:sqlserver://localhost:1433).
 * Aqui usamos o pacote `mssql`, que fala o mesmo protocolo com o servidor.
 *
 * A classe `Banco` faz duas coisas:
 *   - `requisicao()`: dá um jeito de executar SQL (usando o pool de conexões);
 *   - `transacao()`:  agrupa várias operações que precisam dar certo TODAS juntas
 *                     (tudo ou nada). Se uma falhar, todas são desfeitas (rollback).
 */

import sql from 'mssql';

export class Banco {
  /**
   * @param {{servidor: string, porta: number, usuario: string, senha: string,
   *          nome: string, criptografar: boolean, confiarCertificado: boolean}} opcoes
   */
  constructor(opcoes) {
    this.opcoes = opcoes;
    this.pool = null; // conjunto de conexões abertas; criado na primeira vez
  }

  /**
   * Abre o pool de conexões. Só cria na primeira chamada: as seguintes
   * devolvem o mesmo pool (reaproveitar conexões é muito mais rápido).
   */
  async conectar() {
    if (!this.pool) {
      this.pool = await new sql.ConnectionPool({
        server: this.opcoes.servidor,
        port: this.opcoes.porta,
        user: this.opcoes.usuario,
        password: this.opcoes.senha,
        database: this.opcoes.nome,
        options: {
          encrypt: this.opcoes.criptografar,
          trustServerCertificate: this.opcoes.confiarCertificado,
        },
        pool: { max: 10, min: 0, idleTimeoutMillis: 30000 },
      }).connect();
    }
    return this.pool;
  }

  /** Fecha todas as conexões. Chamado ao desligar o servidor e no fim dos testes. */
  async fechar() {
    if (this.pool) {
      await this.pool.close();
      this.pool = null;
    }
  }

  /**
   * Cria uma nova requisição SQL.
   * Se receber uma `transacao`, a requisição faz parte dela; senão usa o pool.
   */
  async requisicao(transacao = null) {
    if (transacao) return new sql.Request(transacao);
    const pool = await this.conectar();
    return pool.request();
  }

  /**
   * Executa `funcao(tx)` dentro de uma transação.
   *  - Se a função terminar sem erro -> COMMIT (grava tudo).
   *  - Se lançar erro -> ROLLBACK (desfaz tudo) e repassa o erro.
   *
   * @param {(tx: sql.Transaction) => Promise<any>} funcao
   */
  async transacao(funcao) {
    const pool = await this.conectar();
    const tx = new sql.Transaction(pool);
    await tx.begin();
    try {
      const resultado = await funcao(tx);
      await tx.commit();
      return resultado;
    } catch (erro) {
      await tx.rollback();
      throw erro;
    }
  }
}
