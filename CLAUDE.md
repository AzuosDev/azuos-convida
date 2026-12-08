# Azuos Convida — contexto do projeto

SaaS de convites digitais com lista de presentes paga (Pix/cartão) para qualquer evento: casamento, aniversário, chá de bebê, chá de panela, formatura, festa.
Produto da Azuos Dev. Nome: Azuos Convida (repo `azuos-convida`).

## Como funciona
- O anfitrião cria uma conta, monta o evento (dados, fotos, lista de presentes) e conecta a conta Mercado Pago dele.
- O convidado recebe o link `azuosconvida.com.br/{slug}`, vê o convite, confirma presença e dá um presente pagando por Pix ou cartão.
- O dinheiro cai direto na conta Mercado Pago do anfitrião (Mercado Pago OAuth / marketplace). A plataforma pode reter uma comissão via `marketplace_fee`.

## Stack
- Next.js 14 (App Router) + TypeScript, deploy na Vercel
- MongoDB Atlas + Mongoose
- Auth.js (NextAuth v5): login com Google e e-mail/senha
- Vercel Blob para upload de fotos
- Mercado Pago Checkout Pro + OAuth + webhooks
- CSS puro (globals.css + CSS Modules). Fontes via @fontsource (não usar next/font/google)

## Convenções
- Textos de UI, comentários, nomes de campos, rotas e coleções em pt-BR (ex: `evento`, `presentes`, `anfitriaoId`, `/painel/eventos`)
- Valores sempre validados no servidor; nunca confiar em preço vindo do navegador
- Tokens do Mercado Pago salvos criptografados (AES-256-GCM, chave em `ENCRYPTION_KEY`)
- Mobile-first: o convite é aberto quase sempre no celular (largura máx. 480px)
- Nunca commitar `.env*`

## Origem
O código inicial veio de um convite de casamento único (config em `config/evento.ts`). O layout dele vira o tema `classico-rosa`.

## Aparência — não se refaz

A interface da plataforma foi redesenhada e aprovada no protótipo
`https://claude.ai/artifact/8TnRN2HTBauMfGqF2EpPwJ`, implementada no commit `94b5a3f`.
**Esse desenho é o ponto de partida de toda tela nova.** A regra completa, com o que
é proibido e o que conferir antes do commit, está em `PROMPTS.md` → "Regra permanente".
Resumo: tokens `--az-*` de `styles/plataforma.css`, classes de
`components/painel/painel.module.css`, ícones de `components/plataforma/Icone.tsx`;
superfície é sombra + anel `inset`, nunca `border: 1px solid`; sem cor literal, sem
`style` inline, sem CSS Module novo no painel, sem emoji; seção nova entra no array
`SECOES` do editor e passo novo no `PASSOS` do assistente, nunca como página solta;
nunca inventar preço, taxa ou número.
Antes de commitar qualquer fase, rodar `git diff --stat` e reverter todo arquivo de
layout que mudou sem a fase ter pedido.

## Fluxo de trabalho com o Claude Code
- Rodar **um prompt do `PROMPTS.md` por vez, na ordem**.
- Ao terminar uma fase: `npm run build` sem erros → commit da fase → **parar e esperar a confirmação do Felipe** antes de começar a próxima.
- Cada fase é um commit próprio, com mensagem no padrão `feat:` / `chore:`.
- Respostas no chat: no máximo **5 linhas**.
