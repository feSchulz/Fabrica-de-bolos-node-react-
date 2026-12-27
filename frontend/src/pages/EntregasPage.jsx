/**
 * PÁGINA: ENTREGAS (agenda)
 * -------------------------
 * Mostra só os pedidos que ainda estão em aberto, agrupados pelo dia da entrega.
 * É a tela de quem separa e entrega os bolos. Os detalhes abrem no mesmo modal
 * usado na aba Pedidos.
 */

import { useState } from 'react';
import { useApi } from '../hooks/useApi.js';
import StatusBadge from '../components/StatusBadge.jsx';
import DetalhesPedidoModal from '../components/modais/DetalhesPedidoModal.jsx';
import { estaAtrasado, moeda } from '../services/api.js';

const FINALIZADOS = ['ENTREGUE', 'CANCELADO'];
const DIA_MS = 86400000;

/** Zera as horas: compara só o dia do calendário. */
const inicioDoDia = (data) => new Date(data.getFullYear(), data.getMonth(), data.getDate());

/** Em qual grupo o pedido cai, comparando o dia da entrega com hoje. */
function grupoDe(pedido, hoje) {
  if (estaAtrasado(pedido)) return 'Atrasados';
  const diasAte = Math.round((inicioDoDia(new Date(pedido.dataEntrega)) - hoje) / DIA_MS);
  if (diasAte === 0) return 'Hoje';
  if (diasAte === 1) return 'Amanhã';
  if (diasAte <= 7) return 'Nos próximos 7 dias';
  return 'Depois';
}

const ORDEM_GRUPOS = ['Atrasados', 'Hoje', 'Amanhã', 'Nos próximos 7 dias', 'Depois'];

const hora = (iso) => new Date(iso).toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' });
const diaCurto = (iso) => new Date(iso).toLocaleDateString('pt-BR', { weekday: 'short', day: '2-digit', month: '2-digit' });

export default function EntregasPage() {
  // Até 100 pedidos mais recentes (limite da API por página).
  const pedidosApi = useApi('/pedidos?size=100');
  const [pedidoAberto, setPedidoAberto] = useState(null);

  const hoje = inicioDoDia(new Date());
  const abertos = (pedidosApi.dados?.conteudo ?? [])
    .filter((p) => !FINALIZADOS.includes(p.status))
    .sort((a, b) => new Date(a.dataEntrega) - new Date(b.dataEntrega));

  const grupos = ORDEM_GRUPOS
    .map((nome) => ({ nome, pedidos: abertos.filter((p) => grupoDe(p, hoje) === nome) }))
    .filter((grupo) => grupo.pedidos.length > 0);

  return (
    <section>
      <div className="cabecalho-pagina">
        <div>
          <h2>Entregas</h2>
          <p className="subtitulo">{abertos.length} pedido(s) em aberto</p>
        </div>
        <button type="button" className="btn-secundario" onClick={pedidosApi.recarregar}>Atualizar</button>
      </div>

      {pedidosApi.erro && <p className="aviso-erro">{pedidosApi.erro}</p>}
      {pedidosApi.carregando && !pedidosApi.dados && <p className="texto-suave">Carregando entregas...</p>}

      {!pedidosApi.carregando && abertos.length === 0 && !pedidosApi.erro && (
        <div className="vazio-cartao">
          <p>Nenhuma entrega em aberto.</p>
        </div>
      )}

      {grupos.map((grupo) => (
        <section key={grupo.nome} className="grupo-entregas">
          <h3 className={grupo.nome === 'Atrasados' ? 'titulo-atrasado' : ''}>
            {grupo.nome}
            <span className="chip-contagem">{grupo.pedidos.length}</span>
          </h3>

          <ul className="linhas-entrega">
            {grupo.pedidos.map((p) => (
              <li key={p.id} className={estaAtrasado(p) ? 'atrasada' : ''}>
                <div className="entrega-hora">
                  <strong>{hora(p.dataEntrega)}</strong>
                  <span>{diaCurto(p.dataEntrega)}</span>
                </div>

                <div className="entrega-info">
                  <strong>{p.clienteNome}</strong>
                  <span className="texto-suave">
                    {p.quantidade}× {p.nomeProduto} · {moeda(p.valorTotal)}
                  </span>
                </div>

                <StatusBadge status={p.status} />

                <button type="button" className="btn-secundario" onClick={() => setPedidoAberto(p.id)}>
                  Abrir
                </button>
              </li>
            ))}
          </ul>
        </section>
      ))}

      {pedidoAberto !== null && (
        <DetalhesPedidoModal
          pedidoId={pedidoAberto}
          onFechar={() => setPedidoAberto(null)}
          onAlterado={pedidosApi.recarregar}
        />
      )}
    </section>
  );
}
