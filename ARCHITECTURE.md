# Organização do código — Conecta Voluntários

O projeto está organizado por responsabilidade e funcionalidade para facilitar manutenção e evolução.

## Estrutura de `src/`

- `app/`: configuração e providers que envolvem a aplicação.
  - `providers/`: contextos globais, como o estado do workspace.
- `components/`: componentes reutilizáveis entre funcionalidades.
  - `actions/`: ações reutilizáveis de interface, como abertura de formulários.
  - `layout/`: estrutura visual global, navegação, cabeçalho e notificações.
  - `ui/`: componentes primitivos do shadcn/ui. Evite colocar regras de negócio aqui.
- `features/`: código agrupado por domínio/funcionalidade.
  - `records/`: formulários de cadastro e edição.
  - `workspace/`: visualizações do painel e acesso aos dados do domínio.
    - `components/`: telas e componentes de visualização.
    - `data/`: schemas, tipos e funções de acesso aos dados.
- `hooks/`: hooks React reutilizáveis.
- `integrations/`: clientes e adaptadores de serviços externos, como Supabase e Lovable.
- `lib/`: utilitários transversais e tratamento de erros.
- `routes/`: rotas do TanStack Router. `routeTree.gen.ts` é gerado automaticamente; não editar manualmente.
- `styles.css`: folha global atualmente importada pela rota raiz.
- `test/`: testes automatizados, organizados por tipo.
  - `unit/`: testes unitários.

## Convenções

1. Coloque regras de negócio na feature correspondente, não em `components/ui/`.
2. Mantenha componentes de layout sem lógica específica de uma única página sempre que possível.
3. Use o alias `@/` para imports internos.
4. Não versionar `.env` nem outros arquivos com segredos. Use `.env.example` com valores fictícios para documentar variáveis necessárias.
5. Não mover nem editar manualmente arquivos gerados pelo TanStack Router.

## Observação

As visualizações do dashboard, listagens e relatórios ainda compartilham `features/workspace/components/workspace-views.tsx`. A separação física dos módulos foi feita nesta etapa sem reescrever a lógica visual; uma divisão interna mais granular pode ser feita depois, com testes de regressão para preservar o layout.
