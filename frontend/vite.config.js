/**
 * CONFIGURAÇÃO DO VITE (ferramenta de build e servidor de desenvolvimento)
 * -----------------------------------------------------------------------
 * O Vite roda o React em http://localhost:5173 e recarrega a página a cada
 * alteração (hot reload).
 *
 * `proxy`: qualquer chamada do front para /api/... é redirecionada para a
 * API (porta 3001). Assim o navegador não sofre bloqueio de CORS no
 * desenvolvimento, e o código do front usa caminhos curtos como "/api/pedidos".
 */

import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

export default defineConfig({
  plugins: [react()],
  server: {
    port: 5173,
    proxy: {
      '/api': {
        // API_URL permite apontar para outra cópia da API (ex.: testes); o padrão é a porta 3001.
        target: process.env.API_URL || 'http://localhost:3001',
        changeOrigin: true,
      },
    },
  },
});
