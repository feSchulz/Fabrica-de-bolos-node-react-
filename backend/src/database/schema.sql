-- ============================================================================
-- SCHEMA DA FÁBRICA DE BOLOS (SQL Server)
-- ----------------------------------------------------------------------------
-- Equivale às migrações do Flyway do projeto Java (db/migration).
-- Cada bloco separado por GO vai para o servidor como um lote próprio.
-- Os blocos usam IF OBJECT_ID(...) IS NULL, então podem rodar várias vezes.
-- ============================================================================

IF OBJECT_ID(N'dbo.ingredientes', N'U') IS NULL
CREATE TABLE dbo.ingredientes (
  id                INT IDENTITY(1,1) PRIMARY KEY,
  nome              NVARCHAR(120)  NOT NULL,
  unidade           NVARCHAR(20)   NOT NULL,          -- g, ml ou unidade
  quantidadeEstoque DECIMAL(18,4)  NOT NULL DEFAULT 0,
  estoqueMinimo     DECIMAL(18,4)  NOT NULL DEFAULT 0,
  custoUnitario     DECIMAL(18,4)  NOT NULL DEFAULT 0,
  ativo             BIT            NOT NULL DEFAULT 1  -- exclusão "lógica": 0 = inativo
);
GO

IF OBJECT_ID(N'dbo.produtos', N'U') IS NULL
CREATE TABLE dbo.produtos (
  id          INT IDENTITY(1,1) PRIMARY KEY,
  nome        NVARCHAR(120)  NOT NULL,
  descricao   NVARCHAR(500)  NULL,
  precoVenda  DECIMAL(18,2)  NOT NULL,
  ativo       BIT            NOT NULL DEFAULT 1
);
GO

-- Receita: quantos gramas/unidades de cada ingrediente levam para fazer UM bolo.
IF OBJECT_ID(N'dbo.produto_ingredientes', N'U') IS NULL
CREATE TABLE dbo.produto_ingredientes (
  id            INT IDENTITY(1,1) PRIMARY KEY,
  produtoId     INT NOT NULL REFERENCES dbo.produtos(id) ON DELETE CASCADE,
  ingredienteId INT NOT NULL REFERENCES dbo.ingredientes(id),
  quantidade    DECIMAL(18,4) NOT NULL
);
GO

IF OBJECT_ID(N'dbo.pedidos', N'U') IS NULL
CREATE TABLE dbo.pedidos (
  id               INT IDENTITY(1,1) PRIMARY KEY,
  clienteNome      NVARCHAR(120)  NOT NULL,
  clienteTelefone  NVARCHAR(30)   NULL,
  observacao       NVARCHAR(500)  NULL,
  produtoId        INT            NOT NULL REFERENCES dbo.produtos(id),
  -- "foto" do produto no momento da venda (se o preço mudar, o pedido antigo não muda)
  nomeProduto      NVARCHAR(120)  NOT NULL,
  valorUnitario    DECIMAL(18,2)  NOT NULL,
  quantidade       INT            NOT NULL,
  valorTotal       DECIMAL(18,2)  NOT NULL,
  dataEntrega      DATETIME2(3)   NOT NULL,
  dataCriacao      DATETIME2(3)   NOT NULL,
  dataConclusao    DATETIME2(3)   NULL,
  status           NVARCHAR(20)   NOT NULL,
  estoqueBaixado   BIT            NOT NULL DEFAULT 0
);
GO

-- Foto de cada bolo para o catálogo. Fica no próprio banco (não numa pasta do servidor).
-- Um produto tem no máximo uma foto; se o produto for apagado, a foto vai junto.
IF OBJECT_ID(N'dbo.produto_imagens', N'U') IS NULL
CREATE TABLE dbo.produto_imagens (
  produtoId    INT            PRIMARY KEY REFERENCES dbo.produtos(id) ON DELETE CASCADE,
  tipo         NVARCHAR(30)   NOT NULL,          -- image/jpeg, image/png ou image/webp
  conteudo     VARBINARY(MAX) NOT NULL,          -- os bytes do arquivo
  atualizadoEm DATETIME2(3)   NOT NULL DEFAULT SYSDATETIME()
);
GO

-- Histórico de mudanças de status (um pedido tem várias linhas aqui).
IF OBJECT_ID(N'dbo.pedido_historico', N'U') IS NULL
CREATE TABLE dbo.pedido_historico (
  id             INT IDENTITY(1,1) PRIMARY KEY,
  pedidoId       INT           NOT NULL REFERENCES dbo.pedidos(id) ON DELETE CASCADE,
  statusAnterior NVARCHAR(20)  NULL,
  statusNovo     NVARCHAR(20)  NOT NULL,
  dataHora       DATETIME2(3)  NOT NULL,
  observacao     NVARCHAR(500) NULL
);
GO
