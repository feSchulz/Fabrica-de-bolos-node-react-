/**
 * SERVICE DO CATÁLOGO (vitrine para os clientes) E DAS FOTOS
 * ----------------------------------------------------------
 * O catálogo mostra só o que o cliente precisa ver: nome, descrição, preço e se
 * tem foto. A receita e os custos ficam de fora (são informação interna da fábrica).
 */

import { NotFoundError } from '../errors/erros.js';
import { validarFoto } from '../utils/imagem.js';

export class CatalogoService {
  /**
   * @param {{banco: object, produtoService: object, imagemRepository: object}} deps
   */
  constructor({ banco, produtoService, imagemRepository }) {
    this.banco = banco;
    this.produtoService = produtoService;
    this.imagemRepository = imagemRepository;
  }

  /**
   * Bolos ativos, em ordem alfabética, no formato da vitrine.
   * `fotoVersao` muda sempre que a foto é trocada: o front põe esse número no endereço
   * da imagem, e assim o navegador nunca mostra uma foto antiga guardada.
   */
  async listar() {
    const [produtos, versoes] = await Promise.all([
      this.produtoService.listar(),
      this.imagemRepository.versoesDasFotos(),
    ]);
    return produtos.map(({ id, nome, descricao, precoVenda }) => ({
      id,
      nome,
      descricao,
      precoVenda,
      temFoto: versoes.has(id),
      fotoVersao: versoes.get(id) ?? null,
    }));
  }

  /** Grava ou troca a foto de um bolo ativo. */
  async salvarFoto(produtoId, conteudo) {
    const tipo = validarFoto(conteudo); // 400 se não for uma imagem aceita
    await this.produtoService.buscarPorId(produtoId); // 404 se o bolo não existe
    await this.banco.transacao((tx) => this.imagemRepository.salvar(produtoId, tipo, conteudo, tx));
  }

  /** Devolve { tipo, conteudo } ou lança 404. */
  async buscarFoto(produtoId) {
    const imagem = await this.imagemRepository.buscar(produtoId);
    if (!imagem) throw new NotFoundError('Este produto ainda não tem foto.');
    return imagem;
  }

  async removerFoto(produtoId) {
    const removida = await this.imagemRepository.remover(produtoId);
    if (!removida) throw new NotFoundError('Este produto ainda não tem foto.');
  }
}
