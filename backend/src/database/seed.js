/**
 * SEED (dados de exemplo)
 * -----------------------
 * Popula o banco com ingredientes e produtos para você testar rapidamente.
 * Rode com: npm run seed
 *
 * Só insere se o banco ainda não tiver produtos (não duplica os dados).
 */

import { config } from '../config/index.js';
import { banco, servicos } from '../container.js';
import { migrar } from './migrar.js';

async function popularBanco() {
  await migrar(config.banco); // garante tabelas antes de inserir

  const { ingredienteService, produtoService } = servicos;

  if ((await produtoService.listar()).length > 0) {
    console.log('Banco já tem dados. Nada foi inserido.');
    return;
  }

  // Cria os ingredientes e guarda os ids para montar as receitas.
  const farinha = await ingredienteService.criar({ nome: 'Farinha de trigo', unidade: 'g', quantidadeEstoque: 5000, estoqueMinimo: 1000, custoUnitario: 0.006 });
  const acucar = await ingredienteService.criar({ nome: 'Açúcar', unidade: 'g', quantidadeEstoque: 3000, estoqueMinimo: 500, custoUnitario: 0.005 });
  const ovos = await ingredienteService.criar({ nome: 'Ovos', unidade: 'unidade', quantidadeEstoque: 60, estoqueMinimo: 12, custoUnitario: 1.2 });
  const leite = await ingredienteService.criar({ nome: 'Leite', unidade: 'ml', quantidadeEstoque: 2000, estoqueMinimo: 500, custoUnitario: 0.004 });
  const chocolate = await ingredienteService.criar({ nome: 'Chocolate em pó', unidade: 'g', quantidadeEstoque: 400, estoqueMinimo: 100, custoUnitario: 0.03 });
  const cenoura = await ingredienteService.criar({ nome: 'Cenoura', unidade: 'g', quantidadeEstoque: 800, estoqueMinimo: 200, custoUnitario: 0.004 });
  await ingredienteService.criar({ nome: 'Manteiga', unidade: 'g', quantidadeEstoque: 50, estoqueMinimo: 200, custoUnitario: 0.04 }); // abaixo do mínimo de propósito

  // Cada produto tem uma receita: quantidade de cada ingrediente para UM bolo.
  await produtoService.criar({
    nome: 'Bolo de Chocolate',
    descricao: 'Massa de chocolate com cobertura cremosa',
    precoVenda: 80,
    receita: [
      { ingredienteId: farinha.id, quantidade: 300 },
      { ingredienteId: acucar.id, quantidade: 200 },
      { ingredienteId: ovos.id, quantidade: 3 },
      { ingredienteId: leite.id, quantidade: 200 },
      { ingredienteId: chocolate.id, quantidade: 50 },
    ],
  });

  await produtoService.criar({
    nome: 'Bolo de Cenoura',
    descricao: 'Bolo fofinho com cobertura de chocolate',
    precoVenda: 70,
    receita: [
      { ingredienteId: farinha.id, quantidade: 250 },
      { ingredienteId: acucar.id, quantidade: 180 },
      { ingredienteId: ovos.id, quantidade: 3 },
      { ingredienteId: cenoura.id, quantidade: 200 },
    ],
  });

  console.log('✅ Dados de exemplo criados (ingredientes e produtos).');
}

try {
  await popularBanco();
} finally {
  await banco.fechar(); // fecha a conexão para o processo terminar
}
