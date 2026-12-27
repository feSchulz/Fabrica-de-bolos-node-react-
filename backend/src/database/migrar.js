/**
 * MIGRAÇÃO DO BANCO (equivale ao Flyway do projeto Java)
 * ------------------------------------------------------
 * Garante que o banco e as tabelas existem antes de a API funcionar:
 *   1. Se o banco `fabrica_bolos` não existir, cria (conectando no banco `master`).
 *   2. Executa o `schema.sql`, lote por lote (separado pelas linhas GO).
 *
 * Pode ser chamada pelo servidor, pelo seed, pelos testes ou direto no terminal:
 *   node src/database/migrar.js
 */

import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

import { config } from '../config/index.js';
import { Banco } from './banco.js';

const ARQUIVO_SCHEMA = path.join(path.dirname(fileURLToPath(import.meta.url)), 'schema.sql');

// Só aceitamos nomes simples de banco, porque o nome vai dentro do SQL.
const NOME_SEGURO = /^[A-Za-z_][A-Za-z0-9_]*$/;

/**
 * @param {typeof config.banco} opcoes dados de conexão (mesmo formato de config.banco)
 */
export async function migrar(opcoes) {
  if (!NOME_SEGURO.test(opcoes.nome)) {
    throw new Error(`Nome de banco inválido: ${opcoes.nome}`);
  }

  // 1) O banco "master" existe sempre: é por ele que criamos o banco da fábrica.
  const master = new Banco({ ...opcoes, nome: 'master' });
  try {
    const requisicao = await master.requisicao();
    await requisicao.query(
      `IF DB_ID(N'${opcoes.nome}') IS NULL CREATE DATABASE [${opcoes.nome}];`,
    );
  } finally {
    await master.fechar(); // sempre fecha, mesmo se der erro
  }

  // 2) Conecta no banco da fábrica e cria as tabelas.
  const banco = new Banco(opcoes);
  try {
    // Divide o arquivo nas linhas que contêm só "GO" (o driver não entende GO).
    const lotes = fs
      .readFileSync(ARQUIVO_SCHEMA, 'utf-8')
      .split(/^\s*GO\s*$/im)
      .map((lote) => lote.trim())
      .filter((lote) => lote.length > 0);

    for (const lote of lotes) {
      const requisicao = await banco.requisicao(); // uma requisição nova por lote
      await requisicao.query(lote);
    }
  } finally {
    await banco.fechar();
  }
}

// Se o arquivo for executado direto (`node src/database/migrar.js`), roda a migração.
if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  await migrar(config.banco);
  console.log(`✅ Banco "${config.banco.nome}" e tabelas prontos.`);
}
