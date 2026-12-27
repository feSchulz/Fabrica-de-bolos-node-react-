/**
 * PONTO DE ENTRADA DO SERVIDOR
 * ----------------------------
 * `node src/server.js` começa aqui:
 *   1. garante que o banco e as tabelas existem (migração);
 *   2. liga o app numa porta;
 *   3. ao receber Ctrl+C, fecha as conexões com o banco antes de sair.
 */

import { config } from './config/index.js';
import { banco } from './container.js';
import { criarApp } from './app.js';
import { migrar } from './database/migrar.js';

async function iniciar() {
  await migrar(config.banco); // cria o banco "fabrica_bolos" e as tabelas, se faltarem

  const app = criarApp();

  // listen abre a porta de rede; o callback roda quando o servidor já está pronto.
  const servidor = app.listen(config.porta, () => {
    console.log(`🎂 Fábrica de bolos API rodando em http://localhost:${config.porta}/api`);
  });

  // Desligamento limpo: fecha o servidor HTTP e depois o pool do banco.
  process.on('SIGINT', () => {
    servidor.close(async () => {
      await banco.fechar();
      process.exit(0);
    });
  });
}

iniciar().catch((erro) => {
  console.error('❌ Não foi possível iniciar a API:', erro.message);
  console.error('   Confira o SQL Server: DB_HOST, DB_PORT, DB_USER e DB_PASSWORD (ver README).');
  process.exit(1);
});
