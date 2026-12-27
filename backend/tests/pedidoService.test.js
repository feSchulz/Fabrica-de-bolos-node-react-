/**
 * TESTES DO SERVICE DE PEDIDOS (com banco de TESTE no SQL Server)
 * ---------------------------------------------------------------
 * Os testes usam o banco `fabrica_bolos_teste`, separado do banco real
 * `fabrica_bolos`. Antes de cada teste apagamos os dados das tabelas,
 * então um teste nunca depende do que o anterior deixou.
 *
 * `before`/`after` rodam uma vez (antes/depois de todos os testes do arquivo).
 * `beforeEach` roda antes de cada teste.
 * Como tudo é assíncrono, usamos `await` e `assert.rejects` (em vez de `assert.throws`).
 */

import { after, before, beforeEach, describe, test } from 'node:test';
import assert from 'node:assert/strict';

import { config } from '../src/config/index.js';
import { Banco } from '../src/database/banco.js';
import { migrar } from '../src/database/migrar.js';
import { criarServicos } from '../src/services/index.js';

const configTeste = { ...config.banco, nome: 'fabrica_bolos_teste' };
let banco;
let s; // ambiente de cada teste: services + ingredientes + produto de exemplo

before(async () => {
  await migrar(configTeste); // cria o banco de teste e as tabelas, se faltarem
  banco = new Banco(configTeste);
});

after(async () => {
  await banco.fechar(); // sem isso o processo de teste não termina
});

/** Apaga os dados de todas as tabelas. A ordem respeita as chaves estrangeiras. */
async function limparBanco() {
  for (const tabela of ['pedido_historico', 'pedidos', 'produto_ingredientes', 'produtos', 'ingredientes']) {
    const requisicao = await banco.requisicao();
    await requisicao.query(`DELETE FROM dbo.${tabela}`);
  }
}

/** Monta o ambiente: banco limpo + estoque inicial + um bolo de exemplo. */
async function prepararAmbiente() {
  await limparBanco();
  const servicos = criarServicos(banco);

  // Estoque inicial: 1000 g de farinha, 2 ovos.
  const farinha = await servicos.ingredienteService.criar({ nome: 'Farinha', unidade: 'g', quantidadeEstoque: 1000 });
  const ovos = await servicos.ingredienteService.criar({ nome: 'Ovos', unidade: 'unidade', quantidadeEstoque: 2 });

  // Bolo: 300 g de farinha + 1 ovo por unidade.
  const bolo = await servicos.produtoService.criar({
    nome: 'Bolo teste',
    precoVenda: 50,
    receita: [
      { ingredienteId: farinha.id, quantidade: 300 },
      { ingredienteId: ovos.id, quantidade: 1 },
    ],
  });

  return { ...servicos, farinha, ovos, bolo };
}

/** Atalho para criar um pedido de teste (entrega amanhã). */
function novoPedido(quantidade = 1) {
  return s.pedidoService.criar({
    clienteNome: 'Maria',
    produtoId: s.bolo.id,
    quantidade,
    dataEntrega: new Date(Date.now() + 86_400_000).toISOString(),
  });
}

/** Quantidade atual de um ingrediente no banco. */
async function estoqueDe(ingrediente) {
  return (await s.ingredienteService.buscarPorId(ingrediente.id)).quantidadeEstoque;
}

beforeEach(async () => {
  s = await prepararAmbiente();
});

describe('PedidoService', () => {
  test('criar pedido: começa PENDENTE, sem baixa e com valor calculado', async () => {
    const pedido = await novoPedido(2);
    assert.equal(pedido.status, 'PENDENTE');
    assert.equal(pedido.estoqueBaixado, false);
    assert.equal(pedido.valorTotal, 100); // 2 bolos x 50
    assert.deepEqual(pedido.proximosStatus, ['EM_PRODUCAO', 'CANCELADO']);
  });

  test('EM_PRODUCAO dá baixa no estoque proporcional à quantidade', async () => {
    const pedido = await novoPedido(2);
    await s.pedidoService.alterarStatus(pedido.id, { status: 'EM_PRODUCAO' });

    assert.equal(await estoqueDe(s.farinha), 1000 - 600);
    assert.equal(await estoqueDe(s.ovos), 0);
  });

  test('estoque insuficiente bloqueia a produção e NÃO altera nada (tudo ou nada)', async () => {
    const pedido = await novoPedido(3); // precisa 3 ovos, só tem 2
    await assert.rejects(
      () => s.pedidoService.alterarStatus(pedido.id, { status: 'EM_PRODUCAO' }),
      /Estoque insuficiente/,
    );
    // A farinha NÃO pode ter sido descontada, mesmo tendo estoque suficiente.
    assert.equal(await estoqueDe(s.farinha), 1000);
    assert.equal((await s.pedidoService.buscarPorId(pedido.id)).status, 'PENDENTE');
  });

  test('CANCELADO depois da produção devolve os ingredientes', async () => {
    const pedido = await novoPedido(1);
    await s.pedidoService.alterarStatus(pedido.id, { status: 'EM_PRODUCAO' });
    await s.pedidoService.alterarStatus(pedido.id, { status: 'CANCELADO' });

    assert.equal(await estoqueDe(s.farinha), 1000);
    assert.equal(await estoqueDe(s.ovos), 2);
  });

  test('voltar de PRONTO para EM_PRODUCAO não baixa o estoque de novo', async () => {
    const pedido = await novoPedido(1);
    await s.pedidoService.alterarStatus(pedido.id, { status: 'EM_PRODUCAO' });
    await s.pedidoService.alterarStatus(pedido.id, { status: 'PRONTO' });
    await s.pedidoService.alterarStatus(pedido.id, { status: 'EM_PRODUCAO' });

    assert.equal(await estoqueDe(s.farinha), 700);
  });

  test('transição inválida lança ConflictError (409)', async () => {
    const pedido = await novoPedido();
    await assert.rejects(
      () => s.pedidoService.alterarStatus(pedido.id, { status: 'ENTREGUE' }),
      /Não é possível mudar/,
    );
  });

  test('histórico registra cada mudança de status', async () => {
    const pedido = await novoPedido();
    const atualizado = await s.pedidoService.alterarStatus(pedido.id, {
      status: 'EM_PRODUCAO',
      observacao: 'Entrou no forno',
    });
    assert.equal(atualizado.historico.length, 2);
    assert.equal(atualizado.historico[1].statusAnterior, 'PENDENTE');
    assert.equal(atualizado.historico[1].statusNovo, 'EM_PRODUCAO');
    assert.equal(atualizado.historico[1].observacao, 'Entrou no forno');
  });

  test('excluir pedido já produzido devolve o estoque antes de apagar', async () => {
    const pedido = await novoPedido(1);
    await s.pedidoService.alterarStatus(pedido.id, { status: 'EM_PRODUCAO' });
    await s.pedidoService.remover(pedido.id);

    assert.equal(await estoqueDe(s.farinha), 1000);
    await assert.rejects(() => s.pedidoService.buscarPorId(pedido.id), /não encontrado/);
  });

  test('listar com filtro de status e paginação', async () => {
    await novoPedido();
    await novoPedido();
    const emProducao = await novoPedido();
    await s.pedidoService.alterarStatus(emProducao.id, { status: 'EM_PRODUCAO' });

    const pagina = await s.pedidoService.listar({ status: 'EM_PRODUCAO', page: 0, size: 10 });
    assert.equal(pagina.total, 1);
    assert.equal(pagina.conteudo[0].id, emProducao.id);

    const todos = await s.pedidoService.listar({ page: 0, size: 2 });
    assert.equal(todos.total, 3);
    assert.equal(todos.totalPaginas, 2);
    assert.equal(todos.conteudo.length, 2);
  });

  test('dashboard soma faturamento apenas de pedidos ENTREGUES', async () => {
    const pedido = await novoPedido(2);
    await s.pedidoService.alterarStatus(pedido.id, { status: 'EM_PRODUCAO' });
    await s.pedidoService.alterarStatus(pedido.id, { status: 'PRONTO' });
    await s.pedidoService.alterarStatus(pedido.id, { status: 'ENTREGUE' });
    await novoPedido(); // pendente: não entra no faturamento

    const resumo = await s.dashboardService.resumo();
    assert.equal(resumo.faturamentoMes, 100);
    assert.equal(resumo.porStatus.ENTREGUE, 1);
    assert.equal(resumo.porStatus.PENDENTE, 1);
  });
});

describe('ProdutoService e IngredienteService', () => {
  test('ingrediente usado em receita é só inativado ao remover', async () => {
    const resultado = await s.ingredienteService.remover(s.farinha.id);
    assert.equal(resultado, 'inativado');
    await assert.rejects(() => s.ingredienteService.buscarPorId(s.farinha.id), /não encontrado/);
  });

  test('ingrediente sem uso é apagado de verdade', async () => {
    const novo = await s.ingredienteService.criar({ nome: 'Canela', unidade: 'g' });
    assert.equal(await s.ingredienteService.remover(novo.id), 'removido');
  });

  test('receita com ingrediente inexistente é recusada', async () => {
    await assert.rejects(
      () => s.produtoService.criar({
        nome: 'Inválido',
        precoVenda: 10,
        receita: [{ ingredienteId: 999999, quantidade: 1 }],
      }),
      /não existe/,
    );
  });

  test('unidade inválida é recusada com erro de validação', async () => {
    await assert.rejects(
      () => s.ingredienteService.criar({ nome: 'X', unidade: 'litros' }),
      /Unidade inválida/,
    );
  });

  test('entrada de estoque soma a quantidade ao estoque atual', async () => {
    await s.ingredienteService.darEntrada(s.farinha.id, 500);
    assert.equal(await estoqueDe(s.farinha), 1500);
  });
});
