/**
 * MODAL: INGREDIENTE (criar ou editar)
 * ------------------------------------
 * Mesma ideia do ProdutoModal: com `ingrediente` edita (PUT), sem ele cria (POST).
 */

import { useState } from 'react';
import Modal from '../Modal.jsx';
import { api } from '../../services/api.js';
import { useNotificacao } from '../../context/NotificacaoContext.jsx';

const UNIDADES = ['g', 'ml', 'unidade'];

export default function IngredienteModal({ ingrediente, onSalvo, onFechar }) {
  const editando = Boolean(ingrediente);

  // Para criar, os campos numéricos começam VAZIOS (não 0): o usuário digita direto.
  const [form, setForm] = useState(
    editando
      ? {
          nome: ingrediente.nome,
          unidade: ingrediente.unidade,
          quantidadeEstoque: ingrediente.quantidadeEstoque,
          estoqueMinimo: ingrediente.estoqueMinimo,
          custoUnitario: ingrediente.custoUnitario,
        }
      : { nome: '', unidade: 'g', quantidadeEstoque: '', estoqueMinimo: '', custoUnitario: '' },
  );
  const [enviando, setEnviando] = useState(false);
  const [erro, setErro] = useState('');
  const notificar = useNotificacao();

  const alterar = (campo) => (e) => setForm({ ...form, [campo]: e.target.value });

  async function enviar(evento) {
    evento.preventDefault();
    setErro('');
    setEnviando(true);
    // Number('') vira 0, então campo vazio vira zero ao enviar.
    const corpo = {
      nome: form.nome,
      unidade: form.unidade,
      quantidadeEstoque: Number(form.quantidadeEstoque || 0),
      estoqueMinimo: Number(form.estoqueMinimo || 0),
      custoUnitario: Number(form.custoUnitario || 0),
    };
    try {
      if (editando) await api.put(`/ingredientes/${ingrediente.id}`, corpo);
      else await api.post('/ingredientes', corpo);
      notificar.sucesso(editando ? 'Ingrediente atualizado.' : 'Ingrediente cadastrado.');
      onSalvo();
    } catch (e) {
      setErro(e.message);
    } finally {
      setEnviando(false);
    }
  }

  return (
    <Modal titulo={editando ? `Editar ${ingrediente.nome}` : 'Novo ingrediente'} onFechar={onFechar} largura="md">
      <form className="form-grid" onSubmit={enviar}>
        <label className="ocupa-2">
          Nome *
          <input value={form.nome} onChange={alterar('nome')} maxLength={120} required autoFocus />
        </label>
        <label>
          Unidade *
          <select value={form.unidade} onChange={alterar('unidade')}>
            {UNIDADES.map((u) => <option key={u} value={u}>{u}</option>)}
          </select>
        </label>
        <label>
          Estoque atual
          <input type="number" min="0" step="any" value={form.quantidadeEstoque} onChange={alterar('quantidadeEstoque')} />
        </label>
        <label>
          Estoque mínimo (alerta)
          <input type="number" min="0" step="any" value={form.estoqueMinimo} onChange={alterar('estoqueMinimo')} />
        </label>
        <label>
          Custo por unidade (R$)
          <input type="number" min="0" step="0.001" value={form.custoUnitario} onChange={alterar('custoUnitario')} />
        </label>

        <div className="ocupa-2 modal-rodape">
          {erro && <p className="aviso-erro">{erro}</p>}
          <div className="modal-acoes">
            <button type="button" className="btn-secundario" onClick={onFechar} disabled={enviando}>Cancelar</button>
            <button type="submit" className="btn-primario" disabled={enviando}>
              {enviando ? 'Salvando...' : 'Salvar'}
            </button>
          </div>
        </div>
      </form>
    </Modal>
  );
}
