/**
 * REPOSITÓRIO DE INGREDIENTES
 * ---------------------------
 * Herda o CRUD genérico (Repository) e acrescenta só a consulta específica.
 */

import { Repository } from './Repository.js';

export class IngredienteRepository extends Repository {
  constructor(banco) {
    super(banco, 'ingredientes');
  }

  /** Só os ingredientes ativos (os inativados ficam no banco para o histórico). */
  async listarAtivos() {
    return this.consultar('SELECT * FROM dbo.ingredientes WHERE ativo = 1');
  }
}
