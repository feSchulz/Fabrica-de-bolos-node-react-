/**
 * CLIENTE HTTP (conversa com a API Node)
 * --------------------------------------
 * Centraliza TODAS as chamadas à API. Se a URL ou o jeito de tratar erro mudar,
 * você mexe só aqui.
 *
 * Usa a função `fetch` nativa do navegador. `fetch` devolve uma Promise:
 * `await` espera a resposta sem travar a tela.
 */

// Em desenvolvimento a URL é "/api" e o Vite redireciona para a API (vite.config.js).
const BASE_URL = import.meta.env.VITE_API_URL ?? '/api';

/**
 * Faz uma requisição e devolve o JSON. Se der erro, lança Error com uma
 * mensagem que pode ser mostrada direto ao usuário.
 */
async function requisicao(caminho, { method = 'GET', body } = {}) {
  let resposta;
  try {
    resposta = await fetch(BASE_URL + caminho, {
      method,
      headers: { 'Content-Type': 'application/json' },
      body: body !== undefined ? JSON.stringify(body) : undefined,
    });
  } catch {
    // fetch só lança erro quando não consegue nem conectar (API desligada, rede caiu).
    throw new Error('Não foi possível conectar à API. Ela está rodando na porta 3001?');
  }

  // 204 (sem conteúdo) não tem JSON para ler.
  const dados = resposta.status === 204 ? null : await resposta.json().catch(() => null);

  if (!resposta.ok) {
    // O backend responde { erro: "mensagem" } quando a regra de negócio recusa algo.
    throw new Error(dados?.erro ?? `Erro inesperado (HTTP ${resposta.status}).`);
  }
  return dados;
}

/** Funções prontas para cada verbo HTTP. */
export const api = {
  get: (caminho) => requisicao(caminho),
  post: (caminho, body) => requisicao(caminho, { method: 'POST', body }),
  put: (caminho, body) => requisicao(caminho, { method: 'PUT', body }),
  patch: (caminho, body) => requisicao(caminho, { method: 'PATCH', body }),
  delete: (caminho) => requisicao(caminho, { method: 'DELETE' }),
};

/** Tamanho máximo da foto (o backend confere de novo: 2 MB). */
export const LIMITE_FOTO = 2 * 1024 * 1024;

/**
 * Envia a foto de um bolo. O corpo é o PRÓPRIO arquivo (não JSON nem formulário):
 * fetch aceita um File como body e manda os bytes como estão.
 */
export async function enviarFoto(produtoId, arquivo) {
  let resposta;
  try {
    resposta = await fetch(`${BASE_URL}/catalogo/${produtoId}/imagem`, {
      method: 'PUT',
      headers: { 'Content-Type': arquivo.type || 'application/octet-stream' },
      body: arquivo,
    });
  } catch {
    throw new Error('Não foi possível conectar à API. Ela está rodando na porta 3001?');
  }
  const dados = await resposta.json().catch(() => null);
  if (!resposta.ok) throw new Error(dados?.erro ?? `Erro inesperado (HTTP ${resposta.status}).`);
  return dados;
}

/**
 * Endereço da foto para usar no <img>. O "?v=" muda quando a foto é trocada,
 * e assim o navegador busca a imagem nova em vez de reaproveitar a antiga.
 */
export const urlFoto = (produtoId, versao = 0) => `${BASE_URL}/catalogo/${produtoId}/imagem?v=${versao}`;

/** Formata número como moeda brasileira: 80 -> "R$ 80,00" */
export const moeda = (valor) =>
  Number(valor ?? 0).toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });

/** Formata data ISO para dd/mm/aaaa hh:mm */
export const dataHora = (iso) =>
  iso ? new Date(iso).toLocaleString('pt-BR', { dateStyle: 'short', timeStyle: 'short' }) : '-';

/** Rótulos amigáveis dos status (o backend manda em MAIÚSCULAS). */
export const ROTULO_STATUS = {
  PENDENTE: 'Pendente',
  EM_PRODUCAO: 'Em produção',
  PRONTO: 'Pronto',
  ENTREGUE: 'Entregue',
  CANCELADO: 'Cancelado',
};

/**
 * Um pedido está atrasado quando o prazo passou e ele ainda não foi finalizado.
 * (A mesma regra existe no backend; aqui calculamos só para destacar na tela.)
 */
export const estaAtrasado = (pedido) =>
  !['ENTREGUE', 'CANCELADO'].includes(pedido.status) && new Date(pedido.dataEntrega) < new Date();

/**
 * Nível do estoque em porcentagem, para a barra visual.
 * 100% = estoque de pelo menos o DOBRO do mínimo. Sem mínimo definido, a barra fica cheia.
 */
export const nivelEstoque = (ingrediente) => {
  const alvo = Number(ingrediente.estoqueMinimo) * 2;
  if (alvo <= 0) return 100;
  return Math.max(0, Math.min(100, (Number(ingrediente.quantidadeEstoque) / alvo) * 100));
};
