/**
 * PÁGINA: INGREDIENTES (estoque)
 * ------------------------------
 * Lista do estoque com alertas de reposição. Ações (entrada, editar, remover)
 * abrem modais. Demonstra o mesmo padrão da página de produtos: um único
 * estado `modal` decide qual janela aparece.
 */

import { useState } from 'react';
import { useApi } from '../hooks/useApi.js';
import IngredienteModal from '../components/modais/IngredienteModal.jsx';
import EntradaEstoqueModal from '../components/modais/EntradaEstoqueModal.jsx';
import ConfirmModal from '../components/ConfirmModal.jsx';
import { api, nivelEstoque } from '../services/api.js';
import { useNotificacao } from '../context/NotificacaoContext.jsx';

export default function IngredientesPage() {
  const ingredientes = useApi('/ingredientes');
  const notificar = useNotificacao();

  // null | { tipo: 'novo' | 'editar' | 'entrada' | 'remover', ingrediente? }
  const [modal, setModal] = useState(null);
  const [enviando, setEnviando] = useState(false);
  const [erro, setErro] = useState('');

  const lista = ingredientes.dados ?? [];
  const emAlerta = lista.filter((i) => i.quantidadeEstoque <= i.estoqueMinimo).length;

  async function remover() {
    setEnviando(true);
    setErro('');
    try {
      const resposta = await api.delete(`/ingredientes/${modal.ingrediente.id}`);
      notificar.sucesso(resposta.mensagem);
      setModal(null);
      ingredientes.recarregar();
    } catch (e) {
      setErro(e.message);
    } finally {
      setEnviando(false);
    }
  }

  function aoSalvar() {
    setModal(null);
    ingredientes.recarregar();
  }

  return (
    <section>
      <div className="cabecalho-pagina">
        <div>
          <h2>Ingredientes</h2>
          {emAlerta > 0 && <p className="aviso-alerta">{emAlerta} ingrediente(s) precisam de reposição</p>}
        </div>
        <button type="button" className="btn-primario" onClick={() => setModal({ tipo: 'novo' })}>
          + Novo ingrediente
        </button>
      </div>

      {ingredientes.erro && <p className="aviso-erro">{ingredientes.erro}</p>}
      {erro && <p className="aviso-erro">{erro}</p>}

      <div className="tabela-container">
        <table>
          <thead>
            <tr>
              <th>Nome</th>
              <th className="numero">Estoque</th>
              <th className="numero">Mínimo</th>
              <th>Unidade</th>
              <th className="numero">Custo</th>
              <th />
            </tr>
          </thead>
          <tbody>
            {lista.map((i) => {
              const abaixo = i.quantidadeEstoque <= i.estoqueMinimo;
              return (
                <tr key={i.id} className={abaixo ? 'linha-alerta' : ''}>
                  <td>{i.nome}{abaixo && <span className="badge badge-atrasado">Repor</span>}</td>
                  <td className="numero">
                    {i.quantidadeEstoque}
                    <div className={`barra barra-mini${abaixo ? ' barra-alerta' : ''}`}>
                      <div className="barra-preenchimento" style={{ width: `${nivelEstoque(i)}%` }} />
                    </div>
                  </td>
                  <td className="numero">{i.estoqueMinimo}</td>
                  <td>{i.unidade}</td>
                  <td className="numero">R$ {Number(i.custoUnitario).toFixed(3).replace('.', ',')}</td>
                  <td className="coluna-acao">
                    <button type="button" className="btn-primario-suave" onClick={() => setModal({ tipo: 'entrada', ingrediente: i })}>
                      + Entrada
                    </button>{' '}
                    <button type="button" className="btn-secundario" onClick={() => setModal({ tipo: 'editar', ingrediente: i })}>
                      Editar
                    </button>{' '}
                    <button type="button" className="btn-perigo-suave" onClick={() => setModal({ tipo: 'remover', ingrediente: i })}>
                      Remover
                    </button>
                  </td>
                </tr>
              );
            })}
            {!ingredientes.carregando && lista.length === 0 && (
              <tr><td colSpan={6} className="vazio">Nenhum ingrediente cadastrado ainda.</td></tr>
            )}
          </tbody>
        </table>
      </div>

      {(modal?.tipo === 'novo' || modal?.tipo === 'editar') && (
        <IngredienteModal
          ingrediente={modal.tipo === 'editar' ? modal.ingrediente : null}
          onFechar={() => setModal(null)}
          onSalvo={aoSalvar}
        />
      )}

      {modal?.tipo === 'entrada' && (
        <EntradaEstoqueModal
          ingrediente={modal.ingrediente}
          onFechar={() => setModal(null)}
          onSalvo={aoSalvar}
        />
      )}

      {modal?.tipo === 'remover' && (
        <ConfirmModal
          titulo={`Remover ${modal.ingrediente.nome}?`}
          mensagem="Se ele estiver em alguma receita, será apenas desativado."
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
