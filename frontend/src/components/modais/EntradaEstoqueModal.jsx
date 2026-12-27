/**
 * MODAL: ENTRADA DE ESTOQUE
 * -------------------------
 * Substitui o window.prompt do navegador. Soma a quantidade comprada ao estoque.
 */

import { useState } from 'react';
import Modal from '../Modal.jsx';
import { api } from '../../services/api.js';
import { useNotificacao } from '../../context/NotificacaoContext.jsx';

export default function EntradaEstoqueModal({ ingrediente, onSalvo, onFechar }) {
  const [quantidade, setQuantidade] = useState('');
  const [enviando, setEnviando] = useState(false);
  const [erro, setErro] = useState('');
  const notificar = useNotificacao();

  async function enviar(evento) {
    evento.preventDefault();
    setErro('');
    setEnviando(true);
    try {
      await api.post(`/ingredientes/${ingrediente.id}/entrada`, { quantidade: Number(quantidade) });
      notificar.sucesso(`Entrada registrada: ${quantidade} ${ingrediente.unidade} de ${ingrediente.nome}.`);
      onSalvo();
    } catch (e) {
      setErro(e.message);
    } finally {
      setEnviando(false);
    }
  }

  return (
    <Modal titulo={`Entrada de ${ingrediente.nome}`} onFechar={onFechar} largura="sm">
      <form onSubmit={enviar}>
        <p className="texto-suave">
          Estoque atual: <strong>{ingrediente.quantidadeEstoque} {ingrediente.unidade}</strong>
        </p>
        <label className="campo-bloco">
          Quantidade que chegou ({ingrediente.unidade}) *
          <input
            type="number"
            min="0.0001"
            step="any"
            value={quantidade}
            onChange={(e) => setQuantidade(e.target.value)}
            required
            autoFocus
          />
        </label>
        {erro && <p className="aviso-erro">{erro}</p>}
        <div className="modal-acoes">
          <button type="button" className="btn-secundario" onClick={onFechar} disabled={enviando}>Cancelar</button>
          <button type="submit" className="btn-primario" disabled={enviando}>
            {enviando ? 'Salvando...' : 'Registrar entrada'}
          </button>
        </div>
      </form>
    </Modal>
  );
}
