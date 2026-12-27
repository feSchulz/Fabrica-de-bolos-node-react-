/**
 * PÁGINA: PAINEL (visão geral)
 * ----------------------------
 * Mostra só a visão geral: totais, pedidos por status e estoque para repor.
 * A agenda de entregas fica na aba Entregas (EntregasPage.jsx).
 */

import { useApi } from '../hooks/useApi.js';
import { moeda, nivelEstoque, ROTULO_STATUS } from '../services/api.js';

const ORDEM_STATUS = ['PENDENTE', 'EM_PRODUCAO', 'PRONTO', 'ENTREGUE', 'CANCELADO'];

export default function DashboardPage() {
  const { dados: resumo, carregando, erro, recarregar } = useApi('/dashboard/resumo');

  if (erro) {
    return (
      <section>
        <p className="aviso-erro">{erro}</p>
        <button type="button" className="btn-secundario" onClick={recarregar}>Tentar de novo</button>
      </section>
    );
  }
  if (carregando && !resumo) return <p className="texto-suave">Carregando painel...</p>;
  if (!resumo) return null;

  const total = resumo.totalPedidos;
  const dataTexto = new Date().toLocaleDateString('pt-BR', {
    weekday: 'long', day: '2-digit', month: 'long', year: 'numeric',
  });
  const hoje = dataTexto.charAt(0).toUpperCase() + dataTexto.slice(1); // "Domingo, 20 de dezembro de 2026"

  return (
    <section>
      <div className="cabecalho-pagina">
        <div>
          <h2>Visão geral</h2>
          <p className="subtitulo">{hoje}</p>
        </div>
        <button type="button" className="btn-secundario" onClick={recarregar}>Atualizar</button>
      </div>

      <div className="kpis">
        <Kpi titulo="Pedidos no total" valor={total} />
        <Kpi titulo="Em produção" valor={resumo.porStatus.EM_PRODUCAO ?? 0} />
        <Kpi titulo="Faturamento do mês" valor={moeda(resumo.faturamentoMes)} tom="verde" />
        <Kpi
          titulo="Pedidos atrasados"
          valor={resumo.pedidosAtrasados}
          tom={resumo.pedidosAtrasados > 0 ? 'vermelho' : undefined}
        />
      </div>

      <div className="duas-colunas">
        <div className="painel">
          <h3>Pedidos por status</h3>
          <ul className="barras">
            {ORDEM_STATUS.map((status) => {
              const quantidade = resumo.porStatus[status] ?? 0;
              const porcentagem = total > 0 ? (quantidade / total) * 100 : 0;
              return (
                <li key={status}>
                  <div className="barra-linha">
                    <span>{ROTULO_STATUS[status]}</span>
                    <strong>{quantidade}</strong>
                  </div>
                  <div className="barra">
                    <div className={`barra-preenchimento status-${status}`} style={{ width: `${porcentagem}%` }} />
                  </div>
                </li>
              );
            })}
          </ul>
        </div>

        <div className="painel">
          <h3>Estoque para repor</h3>
          {resumo.ingredientesAbaixoDoMinimo.length === 0 ? (
            <p className="vazio-pequeno">Tudo certo: nenhum ingrediente abaixo do mínimo.</p>
          ) : (
            <ul className="barras">
              {resumo.ingredientesAbaixoDoMinimo.map((i) => (
                <li key={i.id} className="barra-alerta">
                  <div className="barra-linha">
                    <span>{i.nome}</span>
                    <strong>{i.quantidadeEstoque} {i.unidade}</strong>
                  </div>
                  <div className="barra">
                    <div className="barra-preenchimento" style={{ width: `${nivelEstoque(i)}%` }} />
                  </div>
                  <div className="texto-suave">mínimo {i.estoqueMinimo} {i.unidade}</div>
                </li>
              ))}
            </ul>
          )}
        </div>
      </div>
    </section>
  );
}

/** Cartão de indicador. `tom` ("verde" ou "vermelho") muda a cor de destaque. */
function Kpi({ titulo, valor, tom }) {
  const classes = ['kpi', tom && `kpi-${tom}`].filter(Boolean).join(' ');
  return (
    <div className={classes}>
      <div className="kpi-corpo">
        <span className="kpi-titulo">{titulo}</span>
        <strong>{valor}</strong>
      </div>
    </div>
  );
}
