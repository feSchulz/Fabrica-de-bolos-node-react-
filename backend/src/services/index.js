/**
 * "FÁBRICA" DE SERVIÇOS (composição das dependências)
 * ---------------------------------------------------
 * Este arquivo é o único lugar que decide QUAIS repositórios e services existem
 * e como eles se conectam. Chamamos isso de "composition root".
 *
 * Recebe um `banco` (conexão com o SQL Server) e devolve todos os services prontos.
 *   - a aplicação usa o banco `fabrica_bolos`;
 *   - os testes usam o banco `fabrica_bolos_teste`.
 */

import { IngredienteRepository } from '../repositories/IngredienteRepository.js';
import { ProdutoRepository } from '../repositories/ProdutoRepository.js';
import { PedidoRepository } from '../repositories/PedidoRepository.js';
import { IngredienteService } from './IngredienteService.js';
import { ProdutoService } from './ProdutoService.js';
import { PedidoService } from './PedidoService.js';
import { DashboardService } from './DashboardService.js';
import { ImagemRepository } from '../repositories/ImagemRepository.js';
import { CatalogoService } from './CatalogoService.js';

/**
 * @param {import('../database/banco.js').Banco} banco
 * @returns {{ingredienteService: IngredienteService, produtoService: ProdutoService,
 *            pedidoService: PedidoService, dashboardService: DashboardService}}
 */
export function criarServicos(banco) {
  // Um repositório por tabela. Todos compartilham a mesma conexão (banco).
  const ingredienteRepository = new IngredienteRepository(banco);
  const produtoRepository = new ProdutoRepository(banco);
  const pedidoRepository = new PedidoRepository(banco);

  const ingredienteService = new IngredienteService({ banco, ingredienteRepository, produtoRepository });
  const produtoService = new ProdutoService({ banco, produtoRepository, ingredienteRepository });
  const pedidoService = new PedidoService({
    banco,
    pedidoRepository,
    produtoRepository,
    ingredienteRepository,
  });
  const dashboardService = new DashboardService({ pedidoRepository, ingredienteService });
  const catalogoService = new CatalogoService({
    banco,
    produtoService,
    imagemRepository: new ImagemRepository(banco),
  });

  return { ingredienteService, produtoService, pedidoService, dashboardService, catalogoService };
}
