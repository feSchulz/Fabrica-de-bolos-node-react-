/**
 * PÁGINA: CATÁLOGO (o que o cliente vê)
 * -------------------------------------
 * Vitrine dos bolos ativos: foto, nome, descrição e preço.
 * Não mostra receita, custos nem botões de administração.
 *
 * Os dados vêm de /catalogo, que já devolve só o que o cliente precisa.
 * A busca roda aqui mesmo, sem nova chamada à API.
 *
 * Visual: cada bolo aparece redondo, visto de cima, sobre uma toalhinha
 * rendada (o papel de renda que vai embaixo do bolo), desenhada em SVG.
 */

import { useState } from 'react';
import { useApi } from '../hooks/useApi.js';
import { moeda, urlFoto } from '../services/api.js';
import '../styles-catalogo.css';

export default function CatalogoPage() {
  const catalogo = useApi('/catalogo');
  const [busca, setBusca] = useState('');

  const itens = catalogo.dados ?? [];
  const termo = busca.trim().toLowerCase();
  const visiveis = itens.filter(
    (i) => !termo || `${i.nome} ${i.descricao ?? ''}`.toLowerCase().includes(termo),
  );

  return (
    <section>
      <header className="cat-abertura">
        <div>
          <h2>Bolos sob encomenda</h2>
          <p className="subtitulo">Cada bolo é feito para a data que você escolher.</p>
        </div>
        <input
          type="search"
          placeholder="Buscar bolo"
          aria-label="Buscar bolo"
          value={busca}
          onChange={(e) => setBusca(e.target.value)}
        />
      </header>

      {catalogo.erro && <p className="aviso-erro">{catalogo.erro}</p>}

      <div className="cat-grade">
        {visiveis.map((item) => (
          <article key={item.id} className="cat-item">
            <div className="cat-prato">
              <Toalhinha />
              <div className="cat-bolo">
                {item.temFoto ? (
                  <img src={urlFoto(item.id, item.fotoVersao)} alt={`Foto de ${item.nome}`} loading="lazy" />
                ) : (
                  <span className="cat-inicial" aria-hidden="true">{inicial(item.nome)}</span>
                )}
              </div>
            </div>
            <h3>{item.nome}</h3>
            {item.descricao && <p>{item.descricao}</p>}
            <span className="cat-preco">{moeda(item.precoVenda)}</span>
          </article>
        ))}
      </div>

      {!catalogo.carregando && visiveis.length === 0 && !catalogo.erro && (
        <p className="cat-vazio">
          {itens.length === 0
            ? 'Ainda não há bolos no catálogo. Cadastre o primeiro na aba Produtos.'
            : 'Nenhum bolo com essa busca. Tente outro nome.'}
        </p>
      )}
    </section>
  );
}

/** Primeira letra do nome sem o "Bolo de", para o bolo sem foto. */
function inicial(nome) {
  const curto = nome.replace(/^bolo\s+(de|da|do)\s+/i, '').trim();
  return (curto[0] ?? '?').toUpperCase();
}

/*
 * Toalhinha rendada em SVG (decorativa, por isso aria-hidden).
 * - borda recortada: um círculo grande + 36 bolinhas em volta, todos da mesma cor;
 * - furinhos da renda: 36 pontinhos da cor do fundo;
 * - anel pontilhado por dentro, como o relevo do papel.
 * As posições são calculadas uma vez (fora do componente).
 */
const PONTAS = 36;
const recortes = Array.from({ length: PONTAS }, (_, i) => {
  const angulo = (i / PONTAS) * Math.PI * 2;
  return { x: 100 + Math.cos(angulo) * 90, y: 100 + Math.sin(angulo) * 90 };
});
const furos = Array.from({ length: PONTAS }, (_, i) => {
  const angulo = ((i + 0.5) / PONTAS) * Math.PI * 2;
  return { x: 100 + Math.cos(angulo) * 82, y: 100 + Math.sin(angulo) * 82 };
});

function Toalhinha() {
  return (
    <svg className="cat-toalhinha" viewBox="0 0 200 200" aria-hidden="true" focusable="false">
      <g className="renda">
        <circle cx="100" cy="100" r="90" />
        {recortes.map((p, i) => <circle key={i} cx={p.x.toFixed(2)} cy={p.y.toFixed(2)} r="8.2" />)}
      </g>
      <g className="furos">
        {furos.map((p, i) => <circle key={i} cx={p.x.toFixed(2)} cy={p.y.toFixed(2)} r="2.4" />)}
      </g>
      <circle className="relevo" cx="100" cy="100" r="74" />
    </svg>
  );
}
