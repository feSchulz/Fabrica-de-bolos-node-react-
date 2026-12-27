/**
 * MONTAGEM DO APP EXPRESS
 * -----------------------
 * Aqui "montamos a casa": registramos os middlewares globais e as rotas.
 * Separar app.js de server.js é uma boa prática: o app pode ser testado sem
 * abrir uma porta de rede (é o que faria um teste com supertest, por exemplo).
 *
 * Ordem dos middlewares (importa!):
 *   1. cors            -> libera o front (outra origem) a chamar a API
 *   2. express.json()  -> transforma o corpo JSON em req.body
 *   3. rotas           -> /api/...
 *   4. 404             -> rota inexistente
 *   5. errorHandler    -> qualquer erro vira resposta JSON
 */

import express from 'express';
import cors from 'cors';
import { config } from './config/index.js';
import routes from './routes/index.js';
import { errorHandler, rotaNaoEncontrada } from './middlewares/errorHandler.js';

export function criarApp() {
  const app = express();

  app.use(cors({ origin: config.corsOrigin }));
  app.use(express.json({ limit: '100kb' })); // limite evita corpos gigantes

  // Rota de saúde: útil para ver se a API está de pé (ex.: num deploy).
  app.get('/api/saude', (req, res) => {
    res.json({ status: 'ok', servico: 'fabrica-bolos-api' });
  });

  app.use('/api', routes);

  app.use(rotaNaoEncontrada);
  app.use(errorHandler);

  return app;
}
