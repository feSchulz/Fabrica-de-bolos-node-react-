/**
 * PÁGINA: PRODUTOS (bolos)
 * ------------------------
 * Cartões com nome, preço e receita + modais de criar/editar e confirmação para remover.
 * A página só guarda O QUE ESTÁ ABERTO (estado `modal`), e cada modal
 * recebe o que precisa por props.
 */

import { useState } from 'react';
import { useApi } from '../hooks/useApi.js';
import ProdutoModal from '../components/modais/ProdutoModal.jsx';
import FotoModal from '../components/modais/FotoModal.jsx';
import ConfirmModal from '../components/ConfirmModal.jsx';
import { api, moeda, urlFoto } from '../services/api.js';
import { useNotificacao } from '../context/NotificacaoContext.jsx';
import '../styles-catalogo.css';

export default function ProdutosPage() {
  const produtos = useApi('/produtos');
  const ingredientes = useApi('/ingredientes');
  // O catálogo diz quais bolos têm foto e a versão de cada foto.
  const catalogo = useApi('/catalogo');
  const notificar = useNotificacao();

  // Map: id do bolo -> versão da foto (só para quem tem foto).
  const versoesFoto = new Map(
    (catalogo.dados ?? []).filter((i) => i.temFoto).map((i) => [i.id, i.fotoVersao]),
  );

  // Modal aberto: null | { tipo: 'novo' } | { tipo: 'editar' | 'foto' | 'remover', produto }
  const [modal, setModal] = useState(null);
  const [enviando, setEnviando] = useState(false);
  const [erro, setErro] = useState('');

  const lista = produtos.dados ?? [];

  /** Texto de uma linha da receita: "300 g Farinha de trigo" ou "3 × Ovos". */
  function descreverItem(r) {
    const ingrediente = ingredientes.dados?.find((i) => i.id === r.ingredienteId);
    if (!ingrediente) return `${r.quantidade} · ingrediente #${r.ingredienteId}`;
    return ingrediente.unidade === 'unidade'
      ? `${r.quantidade} × ${ingrediente.nome}`
      : `${r.quantidade} ${ingrediente.unidade} ${ingrediente.nome}`;
  }

  async function remover() {
    setEnviando(true);
    setErro('');
    try {
      const resposta = await api.delete(`/produtos/${modal.produto.id}`);
      notificar.sucesso(resposta.mensagem);
      setModal(null);
      produtos.recarregar();
    } catch (e) {
      setErro(e.message);
    } finally {
      setEnviando(false);
    }
  }

  function aoSalvar() {
    setModal(null);
    produtos.recarregar();
    catalogo.recarregar();
  }

  return (
    <section>
      <div className="cabecalho-pagina">
        <div>
          <h2>Produtos</h2>
          <p className="subtitulo">{lista.length} {lista.length === 1 ? 'bolo' : 'bolos'} no cardápio</p>
        </div>
        <button type="button" className="btn-primario" onClick={() => setModal({ tipo: 'novo' })}>
          + Novo produto
        </button>
      </div>

      {produtos.erro && <p className="aviso-erro">{produtos.erro}</p>}
      {erro && <p className="aviso-erro">{erro}</p>}

      <div className="grade-produtos">
        {lista.map((p) => (
          <article key={p.id} className="produto-card">
            <div className="produto-foto">
              {versoesFoto.has(p.id) ? (
                <img src={urlFoto(p.id, versoesFoto.get(p.id))} alt={`Foto de ${p.nome}`} />
              ) : (
                <span>Sem foto</span>
              )}
            </div>

            <div className="produto-topo">
              <h3>{p.nome}</h3>
              <span className="preco">{moeda(p.precoVenda)}</span>
            </div>
            {p.descricao && <p className="texto-suave">{p.descricao}</p>}

            <div>
              <div className="rotulo-secao">Receita para 1 bolo</div>
              {p.receita.length === 0 ? (
                <p className="texto-suave">Sem receita: não dá baixa no estoque.</p>
              ) : (
                <ul className="chips">
                  {p.receita.map((r) => (
                    <li key={r.ingredienteId}>{descreverItem(r)}</li>
                  ))}
                </ul>
              )}
            </div>

            <div className="produto-acoes">
              <button type="button" className="btn-secundario" onClick={() => setModal({ tipo: 'editar', produto: p })}>
                Editar
              </button>
              <button type="button" className="btn-secundario" onClick={() => setModal({ tipo: 'foto', produto: p })}>
                Foto
              </button>
              <button type="button" className="btn-perigo-suave" onClick={() => setModal({ tipo: 'remover', produto: p })}>
                Remover
              </button>
            </div>
          </article>
        ))}

        {!produtos.carregando && lista.length === 0 && (
          <div className="vazio-cartao">
            <p>Nenhum produto cadastrado ainda.</p>
            <button type="button" className="btn-primario" onClick={() => setModal({ tipo: 'novo' })}>
              + Cadastrar o primeiro bolo
            </button>
          </div>
        )}
      </div>

      {(modal?.tipo === 'novo' || modal?.tipo === 'editar') && (
        <ProdutoModal
          produto={modal.tipo === 'editar' ? modal.produto : null}
          ingredientes={ingredientes.dados ?? []}
          onFechar={() => setModal(null)}
          onSalvo={aoSalvar}
        />
      )}

      {modal?.tipo === 'foto' && (
        <FotoModal
          produto={modal.produto}
          temFoto={versoesFoto.has(modal.produto.id)}
          versaoFoto={versoesFoto.get(modal.produto.id)}
          onFechar={() => setModal(null)}
          onSalvo={aoSalvar}
        />
      )}

      {modal?.tipo === 'remover' && (
        <ConfirmModal
          titulo={`Remover ${modal.produto.nome}?`}
          mensagem="Se ele já foi vendido, o produto só será desativado para preservar os pedidos antigos."
          textoConfirmar="Remover"
          perigo
          enviando={enviando}
          onConfirmar={remover}
          onFechar={() => setModal(null)}
        />
      )}
    </section>
  );
}
