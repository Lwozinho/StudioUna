# Studio Una

Sistema de gestão do salão Studio Una, com agenda, cadastro de clientes e equipe, serviços e controle financeiro.

## Funcionalidades

- Agenda diária e mensal, com agendamentos vinculados a clientes, serviços e profissionais.
- Controle de horários, status, pagamentos, descontos e encaixes.
- Atalhos para enviar confirmações e mensagens de aniversário pelo WhatsApp.
- Cadastro de clientes, incluindo telefone e data de aniversário.
- Gestão de profissionais, comissões e repasses.
- Cadastro de serviços e ajustes das mensagens e informações do salão.
- Resumo mensal, receitas, despesas e exportação financeira em CSV.
- Acesso administrativo com autenticação e sessões por dispositivo.

## Tecnologias

- **Frontend:** React 19, TypeScript, Vite, React Router e TanStack Query.
- **Backend:** Node.js, TypeScript, Fastify, Zod e Prisma.
- **Banco de dados:** PostgreSQL.

O repositório contém duas aplicações independentes: `frontend/` e `backend/`.

## Requisitos

- Node.js e npm.
- Banco PostgreSQL acessível pelo backend. O projeto pode ser usado com Supabase.

## Configuração local

1. Instale as dependências:

   ```bash
   npm --prefix backend ci
   npm --prefix frontend ci
   ```

2. Crie `backend/.env` com as configurações do banco e da API:

   ```env
   NODE_ENV=development
   PORT=3333
   HOST=0.0.0.0
   CORS_ORIGIN=http://localhost:5173
   DATABASE_URL="postgresql://..."
   DIRECT_URL="postgresql://..."
   JWT_SECRET="substitua-por-um-segredo-com-pelo-menos-16-caracteres"
   JWT_ACCESS_EXPIRES_IN=15m
   REFRESH_TOKEN_EXPIRES_IN_DAYS=30
   ```

   `DATABASE_URL` e `DIRECT_URL` devem apontar para o banco PostgreSQL. O segredo JWT precisa ter pelo menos 16 caracteres.

3. Antes de executar o seed, configure as senhas das contas administrativas em `backend/.env`:

   ```env
   SEED_ADMIN_DALILA_PASSWORD="defina-uma-senha-forte"
   SEED_ADMIN_ROBERTA_PASSWORD="defina-uma-senha-forte"
   ```

   Os e-mails e nomes também podem ser personalizados com `SEED_ADMIN_DALILA_EMAIL`, `SEED_ADMIN_DALILA_NAME`, `SEED_ADMIN_ROBERTA_EMAIL` e `SEED_ADMIN_ROBERTA_NAME`. O seed cria essas contas, configurações iniciais e categorias de despesas. Para incluir serviços de exemplo, defina `SEED_SAMPLE_SERVICES=true`.

4. Gere o cliente Prisma, crie as tabelas e carregue os dados iniciais:

   ```bash
   npm run prisma:generate
   npm --prefix backend run prisma:push
   npm run prisma:seed
   ```

5. Inicie o backend e o frontend em terminais separados:

   ```bash
   npm run dev:backend
   ```

   ```bash
   npm run dev:frontend
   ```

   O frontend usa `http://localhost:3333` como URL padrão da API. Para apontar para outro endereço, crie `frontend/.env` e defina `VITE_API_URL`.

## Testes e build

```bash
npm run test:backend
npm run build:backend
npm run build:frontend
```
