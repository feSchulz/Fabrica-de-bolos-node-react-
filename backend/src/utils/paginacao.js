/**
 * PAGINAÇÃO
 * ---------
 * Em vez de devolver 10.000 pedidos de uma vez, devolvemos "páginas".
 * Ex.: GET /api/pedidos?page=0&size=10 -> primeiros 10 registros.
 *
 * `page` começa em 0 (igual ao Spring/Java do projeto de origem).
 * O corte da página agora é feito pelo SQL Server (OFFSET/FETCH), no repositório.
 * Aqui só limpamos os números que vieram da URL.
 */

/**
 * Converte page/size (que chegam como texto na URL) em números seguros.
 *
 * @param {number|string} page número da página (0, 1, 2...)
 * @param {number|string} size itens por página (entre 1 e 100)
 * @returns {{pagina: number, tamanho: number}}
 */
export function normalizarPaginacao(page = 0, size = 10) {
  // Number(...) converte a query string ("2") em número; || usa o padrão se for NaN/0.
  const tamanho = Math.min(Math.max(Math.floor(Number(size)) || 10, 1), 100);
  const pagina = Math.max(Math.floor(Number(page)) || 0, 0); // nunca negativa
  return { pagina, tamanho };
}
