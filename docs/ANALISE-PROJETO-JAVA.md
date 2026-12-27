# Análise do projeto Java de origem

Projeto analisado: `java-projeto-assistencia-tecnica` (Spring Boot + JPA + Flyway + JWT, com front React em `frontend/`).
O projeto Node desta pasta reaproveita as **ideias de negócio** (não o código).

## 1. O que o sistema original faz

Sistema de **assistência técnica**: clientes trazem equipamentos, são abertas **Ordens de Serviço (OS)**, as peças são retiradas de um **estoque de materiais** e a OS passa por um fluxo de status até a conclusão.

Entidades principais (`src/main/java/.../model`):

| Entidade Java | Função no negócio |
|---|---|
| `OrdemServico` | Serviço a executar: cliente, equipamento, valor, prazo, status, garantia |
| `PecaOrdemServico` | Peça usada numa OS (liga OS ↔ material, com quantidade e valor) |
| `MaterialEstoque` | Peça em estoque, com quantidade, estoque mínimo e valor unitário |
| `HistoricoStatusOS` | Registro de cada mudança de status (de, para, quem, quando) |
| `Cliente`, `Equipamento`, `Funcionario`, `Usuario`, `Papel` | Cadastros e autenticação |
| `Marca`, `Modelo`, `Estado`, `Cidade`, `Endereco` | Cadastros auxiliares |

## 2. Regras de negócio que foram aproveitadas

1. **Máquina de estados da OS** (`StatusOrdemServico.java`): só transições permitidas (ex.: `ABERTA → EM_ANDAMENTO`, nunca `ABERTA → CONCLUIDA`). Aproveitado como `domain/statusPedido.js`.
2. **Histórico de status** a cada mudança (`HistoricoStatusOS`). Aproveitado como array `historico` dentro do pedido.
3. **Baixa de estoque** ao usar peças e **devolução** ao excluir a OS (`OrdemServicoService.deletar`). Aproveitado: o pedido dá baixa ao entrar em produção e devolve ao cancelar/excluir.
4. **Exclusão lógica**: material/cliente já usado vira `ativo = false`; quem nunca foi usado é apagado de verdade. Aproveitado em ingredientes e produtos.
5. **Alerta de estoque mínimo** (`abaixoMinimo`). Aproveitado em `alertasAbaixoDoMinimo()`.
6. **Valor "congelado"**: o orçamento aprovado vira o valor da OS. Aproveitado: o pedido guarda `valorUnitario` e `nomeProduto` no momento da venda.
7. **Lista paginada** com filtros e "atrasadas" (prazo vencido e não finalizada). Aproveitado em `PedidoService.listar`.
8. **Dashboard** com faturamento do mês (soma só de finalizados). Aproveitado em `DashboardService`.

## 3. Pontos fortes e fracos observados no original

Fortes:
- Separação clara em camadas (controller → service → repository).
- Regras de transição explícitas e testáveis.
- Validações e mensagens de erro em português.

Fracos (e como o projeto Node evita):
- Services com **regra e persistência misturadas** e uso de Dozer: o próprio código comenta vários workarounds (`montarOS`, `resolverRelacionamentos`). No Node, o mapeamento é explícito e simples.
- Controllers com `try/catch` repetido e `e.printStackTrace()`. No Node, um único `errorHandler` cuida disso.
- Status guardados como **número** (`Long status`) com um enum por cima. No Node usamos a própria string (`'EM_PRODUCAO'`), mais legível no JSON.
- Datas com `GregorianCalendar` e fuso horário (o código tem correções para isso). No Node usamos `Date` e strings ISO 8601 (UTC).

## 4. Mapeamento Java → Node (para estudar)

| Conceito Java/Spring | Equivalente neste projeto Node |
|---|---|
| `@Entity` / tabela | tabela do SQL Server (`src/database/schema.sql`) |
| `JpaRepository` | `Repository` genérico (`src/repositories/Repository.js`) + repositórios específicos |
| `@Service` | classes `*Service.js` (recebem dependências no construtor) |
| `@RestController` + `@RequestMapping` | `controllers/*.js` + `routes/index.js` |
| `@Valid` / validações | `utils/validacao.js` |
| `RuntimeException` / exceções | `errors/erros.js` (com `status` HTTP) |
| `@ControllerAdvice` | `middlewares/errorHandler.js` |
| `application.yaml` (datasource SQL Server) | `src/config/index.js` + variáveis `DB_*`, mesmo servidor e usuário, banco `fabrica_bolos` |
| `@Transactional` | `banco.transacao(...)` (`src/database/banco.js`) |
| Flyway (migrations) | `src/database/schema.sql` executado por `src/database/migrar.js` ao subir a API |
| `pom.xml` / Maven | `package.json` / npm |
| Spring Security + JWT | **não implementado** neste estudo (sugestão de evolução) |
| Front React (CRA) | `frontend/` com Vite, como microsserviço separado |

## 5. O que foi adaptado para a fábrica de bolos

| Assistência técnica | Fábrica de bolos |
|---|---|
| Ordem de Serviço | **Pedido** de bolo |
| Material em estoque | **Ingrediente** (g, ml ou unidade) |
| Peça usada na OS | **Receita** do produto (ingredientes por bolo) |
| Equipamento / cliente | **Produto** (bolo) / nome e telefone do cliente |
| Status da OS | **Status do pedido**: PENDENTE → EM_PRODUCAO → PRONTO → ENTREGUE (ou CANCELADO) |
| Garantia | não entrou (fora do escopo) |
