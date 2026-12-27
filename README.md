# 🎂 Fábrica de Bolos — projeto de estudo Node.js + React

Sistema para uma fábrica de bolos: cadastro de **ingredientes** (estoque), **produtos** (bolos com receita), **pedidos** (com fluxo de produção) e um **painel** com totais e alertas.

Foi construído a partir das regras de negócio do projeto Java `java-projeto-assistencia-tecnica` (veja `docs/ANALISE-PROJETO-JAVA.md`).

```
Projeto node Fabrica de bolos/
├── backend/    ← API REST em Node.js + Express (porta 3001)
├── frontend/   ← Interface em React + Vite (porta 5173) — microsserviço separado
└── docs/       ← análise do projeto Java e mapeamento Java → Node
```

---

## ▶️ Como rodar

Requisitos: **Node.js 18+** (testado com 22) e **SQL Server** rodando localmente (o mesmo servidor do projeto Java: `localhost:1433`).

### 🗄️ Banco de dados

O banco é `fabrica_bolos`, separado do `logos` usado pelo projeto Java. Você **não precisa criá-lo à mão**: ao subir a API, ela cria o banco e as tabelas automaticamente (arquivo `backend/src/database/schema.sql`, executado por `migrar.js`, como o Flyway faz no Java).

A conexão usa as variáveis abaixo (valores padrão entre parênteses):

| Variável | Padrão | Para que serve |
|---|---|---|
| `DB_HOST` | `localhost` | Servidor do SQL Server |
| `DB_PORT` | `1433` | Porta |
| `DB_USER` | `sa` | Usuário |
| `DB_PASSWORD` | `123` | Senha (a mesma do `application.yaml` do projeto Java) |
| `DB_NAME` | `fabrica_bolos` | Nome do banco da fábrica |

Para usar outra senha, sem mudar o código:
```powershell
$env:DB_PASSWORD = "sua-senha"
npm run dev
```

Terminal 1 — API:
```powershell
cd "D:\Estudo\Projeto Original\Projeto node Fabrica de bolos\backend"
npm install
npm run seed      # cria dados de exemplo (só na primeira vez)
npm run dev       # cria o banco se faltar e sobe a API em http://localhost:3001/api
```

Terminal 2 — Front:
```powershell
cd "D:\Estudo\Projeto Original\Projeto node Fabrica de bolos\frontend"
npm install
npm run dev       # abre em http://localhost:5173
```

Testes da API (usam o banco separado `fabrica_bolos_teste`, criado automaticamente):
```powershell
cd "D:\Estudo\Projeto Original\Projeto node Fabrica de bolos\backend"
npm test
```

---

## 🧭 Roteiro de estudo sugerido

1. Leia `backend/src/server.js` → `app.js` → `routes/index.js` (o caminho de uma requisição).
2. Acompanhe uma chamada: `POST /api/pedidos` → `pedidoController.criar` → `PedidoService.criar` → `PedidoRepository.criar` → tabelas `pedidos` e `pedido_historico`.
3. Estude `domain/statusPedido.js` (regra pura, sem banco) e `tests/statusPedido.test.js`.
4. Estude `services/PedidoService.js` em `alterarStatus`, `baixarEstoque` e `devolverEstoque` (o coração do sistema, dentro de `banco.transacao`).
5. Estude `database/banco.js` (pool de conexões e transações) e `repositories/Repository.js` (SQL com parâmetros `@nome`, nunca texto colado).
6. Depois, no frontend: `App.jsx` (useState) → `pages/PedidosPage.jsx` (useEffect, formulários, listas).

---

## 🌐 Endpoints principais

| Método | Rota | O que faz |
|---|---|---|
| GET | `/api/saude` | Diz se a API está no ar |
| GET / POST | `/api/ingredientes` | Lista / cria ingrediente |
| GET | `/api/ingredientes/alertas/abaixo-minimo` | Ingredientes para repor |
| POST | `/api/ingredientes/:id/entrada` | Dá entrada de estoque (compra) |
| PUT / DELETE | `/api/ingredientes/:id` | Atualiza / inativa ou remove |
| GET / POST | `/api/produtos` | Lista / cria produto com receita |
| PUT / DELETE | `/api/produtos/:id` | Atualiza / inativa ou remove |
| GET | `/api/pedidos?status=&atrasados=&page=&size=` | Lista paginada com filtros |
| POST | `/api/pedidos` | Cria pedido (começa PENDENTE) |
| PATCH | `/api/pedidos/:id/status` | Muda status (`{"status":"EM_PRODUCAO"}`) |
| DELETE | `/api/pedidos/:id` | Exclui (devolve estoque, se houver) |
| GET | `/api/dashboard/resumo` | Totais, faturamento do mês e alertas |
| GET | `/api/catalogo` | Vitrine para o cliente: bolos ativos com preço, `temFoto` e `fotoVersao` (sem receita) |
| GET | `/api/catalogo/:id/imagem` | A foto do bolo (bytes da imagem) |
| PUT | `/api/catalogo/:id/imagem` | Envia ou troca a foto; o corpo é o próprio arquivo (`curl -X PUT --data-binary @foto.jpg ...`) |
| DELETE | `/api/catalogo/:id/imagem` | Remove a foto |

**Catálogo e fotos:** a aba Catálogo é a vitrine para o cliente (com busca). A foto de cada bolo fica no banco (`produto_imagens`, uma por produto) e é enviada pela aba Produtos, botão **Foto**. Só aceita JPG, PNG ou WEBP de até 2 MB; o tipo é conferido pelos primeiros bytes do arquivo, não pelo nome. Acima de 2 MB a API responde 413. Como não há login, qualquer um que chegue à API pode trocar uma foto.

Exemplo de criação de pedido:
```json
{
  "clienteNome": "Ana",
  "clienteTelefone": "11 99999-0000",
  "produtoId": 1,
  "quantidade": 2,
  "dataEntrega": "2027-01-10T15:00:00Z"
}
```

Erros voltam sempre como `{ "erro": "mensagem" }`, com o código HTTP certo (400, 404, 409, 413, 500).

---

## 🔁 Fluxo do pedido (máquina de estados)

```
PENDENTE ──► EM_PRODUCAO ──► PRONTO ──► ENTREGUE (final)
   │              │            │
   ▼              ▼            ▼ (refazer)
CANCELADO ◄───────┘        EM_PRODUCAO
   │
   ▼ (reabrir)
PENDENTE
```

- Ao **entrar em EM_PRODUCAO** pela primeira vez, os ingredientes da receita são **descontados** do estoque. Se faltar algo, nada é descontado e a API responde 409.
- Ao **cancelar** um pedido que já tinha descontado, os ingredientes são **devolvidos**.

---

## 🧱 Padrão de camadas (para aprender)

```
HTTP  →  routes  →  controllers  →  services  →  repositories  →  SQL Server (fabrica_bolos)
          (URLs)    (lê req/res)   (regras)      (SQL)            (tabelas)
```

Regra de ouro: cada camada só conversa com a de baixo. O controller **não** tem regra de negócio; o service **não** escreve SQL e **não** conhece HTTP.

Como tudo fala com o banco pela rede, todos os métodos dos services e repositórios são `async` e usam `await`.

---

## 🚀 Próximos passos sugeridos

- Adicionar autenticação com JWT (como o projeto Java faz com Spring Security).
- Escrever testes de HTTP com `supertest`.
- Adicionar um Dockerfile para cada microsserviço.
