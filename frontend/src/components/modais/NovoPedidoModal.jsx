/**
 * MODAL: NOVO PEDIDO
 * ------------------
 * Demonstra um FORMULÁRIO CONTROLADO:
 *  - cada campo tem seu valor em um `useState` (form);
 *  - `onChange` atualiza o estado; o `value` do input vem do estado.
 *
 * Também mostra: estado de "enviando" (desabilita o botão), erro dentro do
 * modal e fechar/atualizar a tela quando dá certo.
 */

import { useState } from 'react';
import Modal from '../Modal.jsx';
import { api, moeda } from '../../services/api.js';
import { useNotificacao } from '../../context/NotificacaoContext.jsx';

const FORM_VAZIO = {
  clienteNome: '',
  clienteTelefone: '',
  produtoId: '',
  quantidade: 1,
  dataEntrega: '',
  observacao: '',
};

/**
 * @param {object} props
 * @param {Array} props.produtos  lista de produtos ativos (vem da página)
 * @param {() => void} props.onSalvo  chamado depois de criar, para a página recarregar
 * @param {() => void} props.onFechar
 */
export default function NovoPedidoModal({ produtos, onSalvo, onFechar }) {
  const [form, setForm] = useState(FORM_VAZIO);
  const [enviando, setEnviando] = useState(false);
  const [erro, setErro] = useState('');
  const notificar = useNotificacao();

  /**
   * Devolve uma função que atualiza UM campo. Ex.: alterar('clienteNome')(evento).
   * Usamos o spread para manter os outros campos como estavam.
   */
  const alterar = (campo) => (evento) => setForm({ ...form, [campo]: evento.target.value });

  // Preview do valor total, calculado na hora (não precisa ir ao servidor).
  const produtoEscolhido = produtos.find((p) => p.id === Number(form.produtoId));
  const total = produtoEscolhido ? produtoEscolhido.precoVenda * Number(form.quantidade || 0) : 0;

  async function enviar(evento) {
    evento.preventDefault(); // impede o recarregamento da página (comportamento padrão do form)
    setErro('');
    setEnviando(true);
    try {
      await api.post('/pedidos', {
        clienteNome: form.clienteNome,
        clienteTelefone: form.clienteTelefone,
        observacao: form.observacao,
        produtoId: Number(form.produtoId),
        quantidade: Number(form.quantidade),
        // O input datetime-local não tem fuso; convertemos para ISO (UTC) para a API.
        dataEntrega: new Date(form.dataEntrega).toISOString(),
      });
      notificar.sucesso('Pedido criado com sucesso.');
      onSalvo();
    } catch (e) {
      setErro(e.message); // o erro aparece dentro do modal, perto do botão
    } finally {
      setEnviando(false);
    }
  }

  return (
    <Modal titulo="Novo pedido" onFechar={onFechar} largura="lg">
      <form className="form-grid" onSubmit={enviar}>
        <label>
          Cliente *
          <input value={form.clienteNome} onChange={alterar('clienteNome')} maxLength={120} required autoFocus />
        </label>

        <label>
          Telefone
          <input value={form.clienteTelefone} onChange={alterar('clienteTelefone')} maxLength={30} placeholder="(11) 99999-0000" />
        </label>

        <label className="ocupa-2">
          Bolo *
          <select value={form.produtoId} onChange={alterar('produtoId')} required>
            <option value="">Escolha um bolo...</option>
            {produtos.map((p) => (
              <option key={p.id} value={p.id}>
                {p.nome} — {moeda(p.precoVenda)}
              </option>
            ))}
          </select>
        </label>

        <label>
          Quantidade *
          <input type="number" min="1" step="1" value={form.quantidade} onChange={alterar('quantidade')} required />
        </label>

        <label>
          Data e hora de entrega *
          <input type="datetime-local" value={form.dataEntrega} onChange={alterar('dataEntrega')} required />
        </label>

        <label className="ocupa-2">
          Observação
          <textarea rows={2} maxLength={500} value={form.observacao} onChange={alterar('observacao')} placeholder="Ex.: sem castanhas, escrever 'Parabéns Ana'" />
        </label>

        <div className="ocupa-2 modal-rodape">
          <span className="total-previa">
            Total: <strong>{moeda(total)}</strong>
          </span>
          {erro && <p className="aviso-erro">{erro}</p>}
          <div className="modal-acoes">
            <button type="button" className="btn-secundario" onClick={onFechar} disabled={enviando}>
              Cancelar
            </button>
            <button type="submit" className="btn-primario" disabled={enviando || produtos.length === 0}>
              {enviando ? 'Salvando...' : 'Criar pedido'}
            </button>
          </div>
        </div>
      </form>
    </Modal>
  );
}
