/**
 * CONTROLLER DO CATÁLOGO E DAS FOTOS
 * ----------------------------------
 * A rota de envio recebe o PRÓPRIO arquivo no corpo (não JSON). Quem transforma
 * o corpo em Buffer é o `express.raw`, configurado na rota (routes/index.js).
 */

import { servicos } from '../container.js';

const { catalogoService } = servicos;

/** GET /api/catalogo */
export async function listar(req, res) {
  res.json(await catalogoService.listar());
}

/** GET /api/catalogo/:id/imagem -> os bytes da imagem, não JSON */
export async function foto(req, res) {
  const imagem = await catalogoService.buscarFoto(Number(req.params.id));
  res.set({
    'Content-Type': imagem.tipo,
    // no-cache: o navegador confere de novo a cada vez, então a foto trocada aparece na hora.
    'Cache-Control': 'no-cache',
    // nosniff: o navegador não tenta "adivinhar" outro tipo para o arquivo.
    'X-Content-Type-Options': 'nosniff',
  });
  res.send(imagem.conteudo);
}

/** PUT /api/catalogo/:id/imagem (corpo = arquivo da foto) */
export async function salvarFoto(req, res) {
  await catalogoService.salvarFoto(Number(req.params.id), req.body);
  res.json({ mensagem: 'Foto salva.' });
}

/** DELETE /api/catalogo/:id/imagem */
export async function removerFoto(req, res) {
  await catalogoService.removerFoto(Number(req.params.id));
  res.json({ mensagem: 'Foto removida.' });
}
