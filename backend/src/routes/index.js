/**
 * ROTAS (mapa de URLs -> controllers)
 * -----------------------------------
 * Router do Express: agrupa rotas por assunto. Depois `app.js` monta tudo
 * sob o prefixo /api.
 *
 * ORDEM IMPORTA: o Express testa as rotas de cima para baixo. Por isso
 * '/alertas/abaixo-minimo' fica ANTES de '/:id', senão "alertas" seria
 * interpretado como um id.
 */

import express, { Router } from 'express';
import * as catalogo from '../controllers/catalogoController.js';
import * as ingrediente from '../controllers/ingredienteController.js';
import * as produto from '../controllers/produtoController.js';
import * as pedido from '../controllers/pedidoController.js';
import * as dashboard from '../controllers/dashboardController.js';
import { LIMITE_FOTO } from '../utils/imagem.js';

const router = Router();

// ---- Ingredientes -------------------------------------------------------
router.get('/ingredientes', ingrediente.listar);
router.get('/ingredientes/alertas/abaixo-minimo', ingrediente.alertas);
router.get('/ingredientes/:id', ingrediente.buscarPorId);
router.post('/ingredientes', ingrediente.criar);
router.put('/ingredientes/:id', ingrediente.atualizar);
router.post('/ingredientes/:id/entrada', ingrediente.darEntrada);
router.delete('/ingredientes/:id', ingrediente.remover);

// ---- Produtos -----------------------------------------------------------
router.get('/produtos', produto.listar);
router.get('/produtos/:id', produto.buscarPorId);
router.post('/produtos', produto.criar);
router.put('/produtos/:id', produto.atualizar);
router.delete('/produtos/:id', produto.remover);

// ---- Pedidos ------------------------------------------------------------
router.get('/pedidos', pedido.listar);
router.get('/pedidos/:id', pedido.buscarPorId);
router.post('/pedidos', pedido.criar);
router.patch('/pedidos/:id/status', pedido.alterarStatus);
router.delete('/pedidos/:id', pedido.remover);

// ---- Catálogo e fotos ---------------------------------------------------
// express.raw entrega o corpo como Buffer (os bytes do arquivo), aceitando qualquer
// Content-Type; quem decide se é imagem é a validação pela assinatura (utils/imagem.js).
// O limite um pouco acima de 2 MB deixa a mensagem amigável da validação responder;
// acima disso o próprio Express recusa sem ler o resto (ver errorHandler).
const corpoDaFoto = express.raw({ type: () => true, limit: LIMITE_FOTO + 1 });

router.get('/catalogo', catalogo.listar);
router.get('/catalogo/:id/imagem', catalogo.foto);
router.put('/catalogo/:id/imagem', corpoDaFoto, catalogo.salvarFoto);
router.delete('/catalogo/:id/imagem', catalogo.removerFoto);

// ---- Dashboard ----------------------------------------------------------
router.get('/dashboard/resumo', dashboard.resumo);

export default router;
