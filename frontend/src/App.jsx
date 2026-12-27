/**
 * COMPONENTE RAIZ
 * ---------------
 * Guarda a aba aberta (useState) e envolve tudo no Provider de notificações
 * (Context), para que qualquer página consiga mostrar um aviso.
 */

import { Fragment, useState } from 'react';
import DashboardPage from './pages/DashboardPage.jsx';
import IngredientesPage from './pages/IngredientesPage.jsx';
import ProdutosPage from './pages/ProdutosPage.jsx';
import PedidosPage from './pages/PedidosPage.jsx';
import EntregasPage from './pages/EntregasPage.jsx';
import CatalogoPage from './pages/CatalogoPage.jsx';
import { NotificacaoProvider } from './context/NotificacaoContext.jsx';

// Guardar as abas em um array evita repetir o menu e mantém tudo em um lugar.
// `grupo` separa a vitrine (o que o cliente vê) da gestão; o menu desenha um divisor entre eles.
const ABAS = [
  { id: 'catalogo', titulo: 'Catálogo', grupo: 'vitrine', Componente: CatalogoPage },
  { id: 'dashboard', titulo: 'Painel', grupo: 'gestao', Componente: DashboardPage },
  { id: 'pedidos', titulo: 'Pedidos', grupo: 'gestao', Componente: PedidosPage },
  { id: 'entregas', titulo: 'Entregas', grupo: 'gestao', Componente: EntregasPage },
  { id: 'produtos', titulo: 'Produtos', grupo: 'gestao', Componente: ProdutosPage },
  { id: 'ingredientes', titulo: 'Ingredientes', grupo: 'gestao', Componente: IngredientesPage },
];

export default function App() {
  const [abaAtiva, setAbaAtiva] = useState('catalogo');
  const { Componente } = ABAS.find((aba) => aba.id === abaAtiva);

  return (
    <NotificacaoProvider>
      <div className="app">
        <header className="cabecalho">
          <div className="marca">Fábrica de Bolos</div>
          <nav aria-label="Seções da fábrica">
            {ABAS.map((aba, i) => (
              <Fragment key={aba.id}>
                {i > 0 && aba.grupo !== ABAS[i - 1].grupo && <span className="nav-divisor" aria-hidden="true" />}
                <button
                  type="button"
                  className={aba.id === abaAtiva ? 'aba ativa' : 'aba'}
                  aria-current={aba.id === abaAtiva ? 'page' : undefined}
                  onClick={() => setAbaAtiva(aba.id)}
                >
                  {aba.titulo}
                </button>
              </Fragment>
            ))}
          </nav>
        </header>

        <main>
          <Componente />
        </main>
      </div>
    </NotificacaoProvider>
  );
}
