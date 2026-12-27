/**
 * MODAL: PRODUTO (criar ou editar)
 * --------------------------------
 * O MESMO modal serve para criar e para editar:
 *  - sem a prop `produto` -> cria (POST);
 *  - com `produto` -> preenche os campos e salva (PUT).
 *
 * Demonstra LISTA DINÂMICA: a receita é um array no estado, com botões
 * para adicionar e remover linhas. Usamos `key` em cada linha.
 */

import { useState } from 'react';
import Modal from '../Modal.jsx';
import { api, moeda } from '../../services/api.js';
import { useNotificacao } from '../../context/NotificacaoContext.jsx';

/** Monta o estado inicial: vazio para criar, ou com os dados do produto para editar. */
function estadoInicial(produto, ingredientes) {
  if (produto) {
    return {
      nome: produto.nome,
      descricao: produto.descricao ?? '',
      precoVenda: produto.precoVenda,
      receita: produto.receita.map((r) => ({ ingredienteId: r.ingredienteId, quantidade: r.quantidade })),
    };
  }
  return {
    nome: '',
    descricao: '',
    precoVenda: '',
    // Já começa com uma linha, apontando para o primeiro ingrediente disponível.
    receita: ingredientes.length > 0 ? [{ ingredienteId: ingredientes[0].id, quantidade: '' }] : [],
  };
}

export default function ProdutoModal({ produto, ingredientes, onSalvo, onFechar }) {
  const [form, setForm] = useState(() => estadoInicial(produto, ingredientes));
  const [enviando, setEnviando] = useState(false);
  const [erro, setErro] = useState('');
  const notificar = useNotificacao();
  const editando = Boolean(produto);

  const alterarCampo = (campo) => (e) => setForm({ ...form, [campo]: e.target.value });

  /** Altera um campo de UMA linha da receita (identificada pelo índice). */
  function alterarLinha(indice, campo, valor) {
    setForm({
      ...form,
      // map cria um novo array; só a linha `indice` muda (spread cria um novo objeto).
      receita: form.receita.map((linha, i) => (i === indice ? { ...linha, [campo]: valor } : linha)),
    });
  }

  function adicionarLinha() {
    setForm({ ...form, receita: [...form.receita, { ingredienteId: ingredientes[0]?.id, quantidade: '' }] });
  }

  function removerLinha(indice) {
    // filter devolve um novo array sem a linha removida.
    setForm({ ...form, receita: form.receita.filter((_, i) => i !== indice) });
  }

  // Custo estimado da receita, usando o custo unitário de cada ingrediente.
  const custoEstimado = form.receita.reduce((soma, linha) => {
    const ing = ingredientes.find((i) => i.id === Number(linha.ingredienteId));
    return soma + (ing ? ing.custoUnitario * Number(linha.quantidade || 0) : 0);
  }, 0);

  async function enviar(evento) {
    evento.preventDefault();
    setErro('');
    setEnviando(true);
    const corpo = {
      nome: form.nome,
      descricao: form.descricao,
      precoVenda: Number(form.precoVenda),
      receita: form.receita.map((l) => ({ ingredienteId: Number(l.ingredienteId), quantidade: Number(l.quantidade) })),
    };
    try {
      if (editando) await api.put(`/produtos/${produto.id}`, corpo);
      else await api.post('/produtos', corpo);
      notificar.sucesso(editando ? 'Produto atualizado.' : 'Produto cadastrado.');
      onSalvo();
    } catch (e) {
      setErro(e.message);
    } finally {
      setEnviando(false);
    }
  }

  return (
    <Modal titulo={editando ? `Editar ${produto.nome}` : 'Novo produto'} onFechar={onFechar} largura="lg">
      <form onSubmit={enviar}>
        <div className="form-grid">
          <label className="ocupa-2">
            Nome do bolo *
            <input value={form.nome} onChange={alterarCampo('nome')} maxLength={120} required autoFocus />
          </label>
          <label>
            Preço de venda *
            <input type="number" min="0" step="0.01" value={form.precoVenda} onChange={alterarCampo('precoVenda')} required />
          </label>
          <label>
            Descrição
            <input value={form.descricao} onChange={alterarCampo('descricao')} maxLength={500} />
          </label>
        </div>

        <h4>Receita (ingredientes para 1 bolo)</h4>
        {form.receita.length === 0 && <p className="texto-suave">Nenhum ingrediente. Cadastre ingredientes primeiro.</p>}

        {form.receita.map((linha, indice) => (
          <div className="linha-receita" key={indice}>
            <select value={linha.ingredienteId} onChange={(e) => alterarLinha(indice, 'ingredienteId', e.target.value)} aria-label="Ingrediente">
              {ingredientes.map((i) => (
                <option key={i.id} value={i.id}>{i.nome} ({i.unidade})</option>
              ))}
            </select>
            <input
              type="number"
              min="0.0001"
              step="any"
              placeholder="Quantidade"
              value={linha.quantidade}
              onChange={(e) => alterarLinha(indice, 'quantidade', e.target.value)}
              aria-label="Quantidade"
              required
            />
            <button type="button" className="btn-icone" onClick={() => removerLinha(indice)} aria-label="Remover ingrediente">
              ✕
            </button>
          </div>
        ))}

        <button type="button" className="btn-secundario" onClick={adicionarLinha} disabled={ingredientes.length === 0}>
          + Adicionar ingrediente
        </button>

        <div className="modal-rodape">
          <span className="total-previa">
            Custo estimado da receita: <strong>{moeda(custoEstimado)}</strong>
          </span>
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
