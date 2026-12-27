/**
 * PÁGINA: PEDIDOS
 * ---------------
 * Cartões de pedidos com filtros (chips de status, "só atrasados", busca) e paginação.
 * Criar e ver detalhes acontecem em MODAIS.
 *
 * Conceito: "elevar o estado" (lifting state up). Os filtros e a página atual
 * ficam aqui porque a lista depende deles. Os modais avisam a página quando algo
 * mudou (prop `onAlterado` / `onSalvo`), e a página recarrega a lista e os totais.
 */

import { useState } from 'react';
import { useApi } from '../hooks/useApi.js';
import StatusBadge from '../components/StatusBadge.jsx';
import NovoPedidoModal from '../components/modais/NovoPedidoModal.jsx';
import DetalhesPedidoModal from '../components/modais/DetalhesPedidoModal.jsx';
import { dataHora, estaAtrasado, moeda, ROTULO_STATUS } from '../services/api.js';

const FINALIZADOS = ['ENTREGUE', 'CANCELADO'];

/**
 * Texto do prazo: "faltam 3 dias" ou "atrasado há 2 h".
 * Pedidos finalizados não têm prazo a contar (o selo de status já mostra o estado).
 */
function textoPrazo(pedido) {
  if (FINALIZADOS.includes(pedido.status)) return '';

  const diferenca = new Date(pedido.dataEntrega) - new Date(); // ms; negativo = já passou
  const horas = Math.floor(Math.abs(diferenca) / 3600000);
  let duracao;
  if (horas < 1) duracao = 'menos de 1 hora';
  else if (horas < 24) duracao = `${horas} h`;
  else {
    const dias = Math.floor(horas / 24);
    duracao = `${dias} ${dias === 1 ? 'dia' : 'dias'}`;
  }
  return diferenca < 0 ? `atrasado há ${duracao}` : `faltam ${duracao}`;
}

export default function PedidosPage() {
  const [pagina, setPagina] = useState(0);
  const [filtroStatus, setFiltroStatus] = useState('');
  const [soAtrasados, setSoAtrasados] = useState(false);
  const [busca, setBusca] = useState('');
  const [novoAberto, setNovoAberto] = useState(false);
  const [pedidoAberto, setPedidoAberto] = useState(null); // id do pedido com modal de detalhes

  // A URL muda sempre que um filtro muda; o hook busca de novo automaticamente.
  const params = new URLSearchParams({ page: pagina, size: 10 });
  if (filtroStatus) params.set('status', filtroStatus);
  if (soAtrasados) params.set('atrasados', 'true');

  const lista = useApi(`/pedidos?${params}`);
  const produtos = useApi('/produtos');
  const resumo = useApi('/dashboard/resumo'); // contagens para os chips de status

  /** Mudar um filtro volta para a primeira página (senão a página pode ficar vazia). */
  const mudarFiltro = (fn) => (valor) => {
    fn(valor);
    setPagina(0);
  };

  function atualizarTudo() {
    lista.recarregar();
    resumo.recarregar();
  }

  // A busca filtra só os pedidos da página atual (o backend não pesquisa por texto).
  const termo = busca.trim().toLowerCase();
  const todos = lista.dados?.conteudo ?? [];
  const pedidos = termo
    ? todos.filter((p) => `${p.clienteNome} ${p.nomeProduto}`.toLowerCase().includes(termo))
    : todos;

  const porStatus = resumo.dados?.porStatus;
  const total = resumo.dados?.totalPedidos;
  const emAndamento = porStatus
    ? (porStatus.PENDENTE ?? 0) + (porStatus.EM_PRODUCAO ?? 0) + (porStatus.PRONTO ?? 0)
    : null;

  const chips = [
    { valor: '', rotulo: 'Todos', quantidade: total },
    ...Object.entries(ROTULO_STATUS).map(([valor, rotulo]) => ({
      valor,
      rotulo,
      quantidade: porStatus?.[valor],
    })),
  ];

  const semFiltro = !filtroStatus && !soAtrasados && !termo;

  return (
    <section>
      <div className="cabecalho-pagina">
        <div>
          <h2>Pedidos</h2>
          <p className="subtitulo">
            {emAndamento === null ? 'Carregando...' : `${emAndamento} em andamento · ${total} no total`}
          </p>
        </div>
        <button
          type="button"
          className="btn-primario"
          onClick={() => setNovoAberto(true)}
          disabled={!produtos.dados || produtos.dados.length === 0}
          title={produtos.dados?.length === 0 ? 'Cadastre um produto antes' : ''}
        >
          + Novo pedido
        </button>
      </div>

      <div className="chips-filtro" role="group" aria-label="Filtrar por status">
        {chips.map((chip) => {
          const ativo = filtroStatus === chip.valor;
          return (
            <button
              key={chip.valor || 'todos'}
              type="button"
              className={ativo ? 'chip ativo' : 'chip'}
              aria-pressed={ativo}
              onClick={() => mudarFiltro(setFiltroStatus)(chip.valor)}
            >
              {chip.rotulo}
              <span className="chip-contagem">{chip.quantidade ?? '–'}</span>
            </button>
          );
        })}
      </div>

      <div className="barra-ferramentas">
        <input
          type="search"
          className="busca"
          placeholder="Buscar cliente ou bolo nesta página"
          value={busca}
          onChange={(e) => setBusca(e.target.value)}
        />
        <label className="toggle">
          <input type="checkbox" checked={soAtrasados} onChange={(e) => mudarFiltro(setSoAtrasados)(e.target.checked)} />
          Só atrasados
        </label>
        {lista.carregando && <span className="texto-suave">Atualizando...</span>}
      </div>

      {lista.erro && <p className="aviso-erro">{lista.erro}</p>}

      <div className="grade-pedidos">
        {pedidos.map((p) => {
          const atrasado = estaAtrasado(p);
          return (
            <article key={p.id} className={`pedido-card st-${p.status}${atrasado ? ' atrasado' : ''}`}>
              <div className="pedido-topo">
                <div>
                  <h3>{p.clienteNome}</h3>
                  <span className="pedido-id">Pedido #{p.id}</span>
                </div>
                <StatusBadge status={p.status} />
              </div>

              <div className="pedido-bolo">{p.quantidade}× {p.nomeProduto}</div>

              <div className={`pedido-prazo${atrasado ? ' vermelho' : ''}`}>
                {dataHora(p.dataEntrega)}
                {textoPrazo(p) && ` · ${textoPrazo(p)}`}
              </div>

              <div className="pedido-rodape">
                <span className="pedido-total">{moeda(p.valorTotal)}</span>
                <button type="button" className="btn-secundario" onClick={() => setPedidoAberto(p.id)}>
                  Abrir
                </button>
              </div>
            </article>
          );
        })}

        {!lista.carregando && pedidos.length === 0 && (
          <div className="vazio-cartao">
            <p>{semFiltro ? 'Nenhum pedido ainda.' : 'Nenhum pedido encontrado com esses filtros.'}</p>
            {semFiltro && (
              <button
                type="button"
                className="btn-primario"
                onClick={() => setNovoAberto(true)}
                disabled={!produtos.dados?.length}
              >
                + Criar primeiro pedido
              </button>
            )}
          </div>
        )}
      </div>

      {lista.dados && (
        <div className="paginacao">
          <button type="button" className="btn-secundario" disabled={pagina === 0} onClick={() => setPagina(pagina - 1)}>
            ‹ Anterior
          </button>
          <span>
            Página {lista.dados.pagina + 1} de {Math.max(lista.dados.totalPaginas, 1)} · {lista.dados.total} pedido(s)
          </span>
          <button
            type="button"
            className="btn-secundario"
            disabled={pagina + 1 >= lista.dados.totalPaginas}
            onClick={() => setPagina(pagina + 1)}
          >
            Próxima ›
          </button>
        </div>
      )}

      {novoAberto && (
        <NovoPedidoModal
          produtos={produtos.dados ?? []}
          onFechar={() => setNovoAberto(false)}
          onSalvo={() => {
            setNovoAberto(false);
            atualizarTudo();
          }}
        />
      )}

      {pedidoAberto !== null && (
        <DetalhesPedidoModal
          pedidoId={pedidoAberto}
          onFechar={() => setPedidoAberto(null)}
          onAlterado={atualizarTudo}
        />
      )}
    </section>
  );
}
