/**
 * CONFIGURAÇÃO CENTRAL DA APLICAÇÃO
 * ---------------------------------
 * Aqui ficam todos os valores que mudam entre ambientes (desenvolvimento,
 * testes, produção). A regra de ouro: nenhum outro arquivo deve ler
 * `process.env` diretamente — sempre importe `config` deste arquivo.
 *
 * `process.env` é onde o Node guarda as variáveis de ambiente do sistema
 * operacional. Ex.: no PowerShell você pode rodar `$env:DB_PASSWORD="outra"; npm run dev`.
 */

import path from 'node:path';

export const config = Object.freeze({
  // Porta HTTP. `Number(...)` converte o texto do env para número.
  // O `||` usa o valor padrão quando a variável não existe ou é inválida.
  porta: Number(process.env.PORT) || 3001,

  // Origem permitida para o CORS (o front React roda em outra porta/origem).
  corsOrigin: process.env.CORS_ORIGIN || 'http://localhost:5173',

  // Conexão com o SQL Server. Os valores padrão são os MESMOS do projeto Java
  // (application.yaml: localhost:1433, usuário sa), mas o banco é outro:
  // `fabrica_bolos`, separado do `logos` usado pelo projeto Java.
  banco: Object.freeze({
    servidor: process.env.DB_HOST || 'localhost',
    porta: Number(process.env.DB_PORT) || 1433,
    usuario: process.env.DB_USER || 'sa',
    senha: process.env.DB_PASSWORD || '123',
    nome: process.env.DB_NAME || 'fabrica_bolos',
    criptografar: true,          // exigido pelo SQL Server 2022 (encrypt=true no Java)
    confiarCertificado: true,    // certificado local de desenvolvimento (trustServerCertificate=true)
  }),
});
