/**
 * CONTAINER DA APLICAÇÃO (instância única usada pela API)
 * -------------------------------------------------------
 * Cria a conexão com o SQL Server (ainda sem conectar: a conexão abre na primeira
 * consulta) e os services UMA vez. Os controllers importam `servicos` daqui.
 *
 * Os testes NÃO importam este arquivo: eles criam o próprio banco de teste.
 */

import { config } from './config/index.js';
import { Banco } from './database/banco.js';
import { criarServicos } from './services/index.js';

export const banco = new Banco(config.banco);
export const servicos = criarServicos(banco);
