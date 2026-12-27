/**
 * MODAL: DETALHES DO PEDIDO
 * -------------------------
 * Demonstra:
 *  - um componente que BUSCA os próprios dados (usa o hook useApi);
 *  - ações de status geradas pela API (`proximosStatus`): o front não decide as regras;
 *  - um modal de confirmação ABERTO POR CIMA deste (modais empilhados);
 *  - histórico de mudanças vindo do backend.
 */

import { useState } from 'react';
import Modal from '../Modal.jsx';
import ConfirmModal from '../ConfirmModal.jsx';
import StatusBadge from '../StatusBadge.jsx';
import { useApi } from '../../hooks/useApi.js';
import { api, dataHora, estaAtrasado, moeda, ROTULO_STATUS } from '../../services/api.js';
import { useNotificacao } from '../../context/NotificacaoContext.jsx';

export default function DetalhesPedidoModal({ pedidoId, onAlterado, onFechar }) {
  // O hook busca GET /api/pedidos/:id e devolve dados, carregando, erro e recarregar.
  const { dados: pedido, carregando, erro, recarregar } = useApi(`/pedidos/${pedidoId}`);
  const [observacao, setObservacao] = useState('');
  const [enviando, setEnviando] = useState(false);
  const [erroAcao, setErroAcao] = useState('');
  // Qual confirmação está aberta: 'CANCELADO', 'EXCLUIR' ou null.
  const [confirmacao, setConfirmacao] = useState(null);
  const notificar = useNotificacao();

  /** Muda o status pela API. Se a regra recusar (ex.: estoque), mostra o motivo. */
  async function mudarStatus(novoStatus) {
    setErroAcao('');
    setEnviando(true);
    try {
      await api.patch(`/pedidos/${pedidoId}/status`, {
        status: novoStatus,
        observacao: observacao.trim() || undefined, // undefined = o campo nem é enviado
      });
      notificar.sucesso(`Pedido #${pedidoId}: ${ROTULO_STATUS[novoStatus]}.`);
      setObservacao('');
      recarregar();   // atualiza este modal
      onAlterado();   // avisa a página para atualizar a lista
    } catch (e) {
      setErroAcao(e.message);
    } finally {
      setEnviando(false);
      setConfirmacao(null);
    }
  }

  /** Apaga o pedido (o backend devolve o estoque se ele já tinha sido consumido). */
  async function excluir() {
    setEnviando(true);
    try {
      await api.delete(`/pedidos/${pedidoId}`);
      notificar.sucesso(`Pedido #${pedidoId} excluído.`);
      onAlterado();
      onFechar();
    } catch (e) {
      setErroAcao(e.message);
      setConfirmacao(null);
    } finally {
      setEnviando(false);
    }
  }

  /** Clique num botão de status: cancelar pede confirmação antes. */
  function escolherStatus(novoStatus) {
    if (novoStatus === 'CANCELADO') setConfirmacao('CANCELADO');
    else mudarStatus(novoStatus);
  }

  return (
    <>
      <Modal titulo={`Pedido #${pedidoId}`} onFechar={onFechar} largura="lg" ativo={!confirmacao}>
        {carregando && !pedido && <p>Carregando...</p>}
        {erro && <p className="aviso-erro">{erro}</p>}

        {pedido && (
          <>
            <div className="detalhes-topo">
              <StatusBadge status={pedido.status} />
              {estaAtrasado(pedido) && <span className="badge badge-atrasado">Atrasado</span>}
            </div>

            <dl className="detalhes-grid">
              <dt>Cliente</dt><dd>{pedido.clienteNome}{pedido.clienteTelefone ? ` · ${pedido.clienteTelefone}` : ''}</dd>
              <dt>Bolo</dt><dd>{pedido.quantidade}× {pedido.nomeProduto} ({moeda(pedido.valorUnitario)} cada)</dd>
              <dt>Total</dt><dd><strong>{moeda(pedido.valorTotal)}</strong></dd>
              <dt>Entrega</dt><dd>{dataHora(pedido.dataEntrega)}</dd>
              <dt>Criado em</dt><dd>{dataHora(pedido.dataCriacao)}</dd>
              <dt>Estoque</dt><dd>{pedido.estoqueBaixado ? 'Ingredientes já descontados' : 'Ainda não descontado'}</dd>
              {pedido.observacao && (<><dt>Observação</dt><dd>{pedido.observacao}</dd></>)}
            </dl>

            <h4>Ações</h4>
            {pedido.proximosStatus.length === 0 ? (
              <p className="texto-suave">Este pedido já está finalizado.</p>
            ) : (
              <>
                <label className="campo-observacao">
                  Observação para esta mudança (opcional)
                  <input value={observacao} onChange={(e) => setObservacao(e.target.value)} maxLength={500} />
                </label>
                <div className="modal-acoes">
                  {pedido.proximosStatus.map((novo) => (
                    <button
                      type="button"
                      key={novo}
                      className={novo === 'CANCELADO' ? 'btn-perigo' : 'btn-primario'}
                      disabled={enviando}
                      onClick={() => escolherStatus(novo)}
                    >
                      Mover para {ROTULO_STATUS[novo]}
                    </button>
                  ))}
                </div>
              </>
            )}

            {erroAcao && <p className="aviso-erro">{erroAcao}</p>}

            <h4>Histórico</h4>
            <ul className="historico">
              {/* O backend guarda do mais antigo para o mais novo; invertemos para mostrar o recente primeiro. */}
              {[...pedido.historico].reverse().map((h, i) => (
                <li key={i}>
                  <span className="historico-data">{dataHora(h.dataHora)}</span>{' '}
                  {h.statusAnterior ? `${ROTULO_STATUS[h.statusAnterior]} → ` : ''}
                  <strong>{ROTULO_STATUS[h.statusNovo]}</strong>
                  {h.observacao && <em> — {h.observacao}</em>}
                </li>
              ))}
            </ul>

            <div className="modal-rodape-esquerda">
              <button type="button" className="btn-perigo-suave" onClick={() => setConfirmacao('EXCLUIR')} disabled={enviando}>
                Excluir pedido
              </button>
            </div>
          </>
        )}
      </Modal>

      {confirmacao === 'CANCELADO' && (
        <ConfirmModal
          titulo="Cancelar pedido?"
          mensagem="Se os ingredientes já foram descontados, eles voltam para o estoque."
          textoConfirmar="Sim, cancelar"
          perigo
          enviando={enviando}
          onConfirmar={() => mudarStatus('CANCELADO')}
          onFechar={() => setConfirmacao(null)}
        />
      )}

      {confirmacao === 'EXCLUIR' && (
        <ConfirmModal
          titulo="Excluir pedido?"
          mensagem="O pedido some da lista e não pode ser recuperado."
          textoConfirmar="Excluir"
          perigo
          enviando={enviando}
          onConfirmar={excluir}
          onFechar={() => setConfirmacao(null)}
        />
      )}
    </>
  );
}
