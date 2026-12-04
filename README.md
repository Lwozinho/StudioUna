# Studio Una — Beleza que aproxima

Sistema administrativo exclusivo do **Studio Una** desenvolvido como **Projeto de Extensao** para gestao completa do salao: agenda multi-profissional, equipe e comissoes, clientes com controle de aniversarios (mimos), lembretes gratuitos via WhatsApp (`wa.me`) e financeiro com divisao transparente entre **Pro-labore das socias (Dalila de Paula e Roberta)**, **Comissoes da equipe** e **Caixa do Salao**.

## Arquitetura e Stack

O repositorio esta organizado com **`backend/`** e **`frontend/`** separados:

- **Backend (`backend/`)**: Node.js + TypeScript + Fastify (`@fastify/helmet` + `@fastify/rate-limit`) + Prisma ORM + Zod + JWT (`bcryptjs` + *refresh tokens* multi-dispositivo).
- **Banco de Dados**: PostgreSQL relacional gerenciado via **Supabase**.
- **Frontend (`frontend/`)**: React 19 + Vite + TypeScript + React Router v7 + Tailwind CSS v4 + TanStack Query, identidade visual oficial do **Studio Una** (*Quiet Luxury*), preparado como **PWA para iPhone e iPad (Safari)** com icones PNG dedicados e bloqueio de indexacao (`robots.txt` + `noindex`).

## Principais Funcionalidades

- **Duas Administradoras**: contas independentes para **Dalila de Paula** e **Roberta**, mantendo sessao simultanea em iPhone, iPad e Desktop.
- **Equipe & Comissoes (sem login para funcionarias)**: cadastro de profissionais com percentual padrao em *basis points*, edicao de preco e `%` por procedimento no agendamento (sem descontar taxa de cartao), *snapshot* historico imutavel e acao de **"Marcar como paga"** (por mes ou por procedimento).
- **Agenda Diaria Multi-Profissional**: filtro por profissional, deteccao de choque de horario por profissional (permitindo atendimentos simultaneos em cabines distintas) com opcao de encaixe, alem da **Fila WhatsApp do Dia**.
- **Clientes & Aniversarios**: cadastro com WhatsApp e data de aniversario (dia/mes + ano opcional), filtro de aniversariantes do mes e disparo de parabens/mimo em 1 toque no WhatsApp.
- **Dashboard Financeiro & Pro-labore vs. Caixa**: rendimento explicito por profissional, demonstrativo da divisao entre Receita Liquida, Gastos, Comissoes da Equipe, Pro-labore das Socias e Reserva do Caixa do Salao, grafico de 6 meses e exportacao em **CSV**.

## Modo Preview (Avaliacao de UX/UI sem Supabase)

Para navegar por todas as telas com dados ilustrativos em memoria antes de conectar o Supabase, crie `frontend/.env.local` com:

```env
VITE_DEMO_MODE=true
```

Quando for conectar ao backend real, basta definir `VITE_DEMO_MODE=false` (ou remover `frontend/.env.local`).

## Como Rodar Localmente com Supabase

1. Crie um projeto gratuito no [Supabase](https://supabase.com/) e copie as *connection strings* PostgreSQL.
2. Crie `backend/.env` a partir de `backend/.env.example` e preencha `DATABASE_URL`, `DIRECT_URL` e `JWT_SECRET`.
3. Crie `frontend/.env` a partir de `frontend/.env.example`.
4. Aplique o schema, rode o seed (cria as administradoras Dalila de Paula e Roberta, categorias e servicos iniciais) e suba os servidores:

```bash
npm run prisma:generate
npm --prefix backend run prisma:push
npm run prisma:seed

# Em dois terminais:
npm run dev:backend
npm run dev:frontend
```

## Testes e Build

```bash
npm run test:backend
npm run build:backend
npm run build:frontend
```
