# Prompts para o Claude Code — Azuos Convida

Rode um prompt por vez, na ordem. Ao fim de cada fase: `npm run build` sem erros, revisar e commitar.

**A "Regra permanente" logo abaixo faz parte de todo prompt daqui em diante.** Ela existe porque fases posteriores ao redesenho foram desfazendo o desenho aprovado.

---
## Regra permanente — a aparência já está decidida

> **Leia isto antes de qualquer fase. Vale para toda fase daqui em diante.**

A interface da plataforma foi redesenhada e **aprovada** no protótipo
`https://claude.ai/artifact/8TnRN2HTBauMfGqF2EpPwJ` e implementada no commit
`94b5a3f` (landing, entrar/cadastrar, Minhas festas, assistente e editor).
**Esse desenho é o ponto de partida de toda tela nova e não se refaz.**

Peças oficiais, nesta ordem:

| O quê | Onde |
|---|---|
| Cores, sombras, raios, fontes, larguras | `styles/plataforma.css` (tokens `--az-*`) |
| Classes da plataforma (botão, campo, folha, grade, cartão, chip, stepper…) | `components/painel/painel.module.css` |
| Ícones | `components/plataforma/Icone.tsx` — um `<svg>` por nome |
| Arte de convite (miniatura e folha) | `components/plataforma/ArteConvite.tsx` |
| Temas do convite (o que o convidado vê) | `temas/<slug>/` — nunca usa `--az-*` |

**Não faça, em nenhuma fase:**

1. `border: 1px solid` para desenhar caixa. Superfície é
   `background: var(--az-superficie); box-shadow: var(--az-sombra-2), inset 0 0 0 1px var(--az-borda);`
   Borda só como separador de uma linha só (`border-top`).
2. Cor literal (`#aabbcc`, `rgb(...)`) fora de `styles/plataforma.css` e das paletas em `temas/*/paleta.ts`.
3. `style={{ ... }}` inline em componente. Classe nova no CSS Module da área.
4. CSS Module novo para o painel: o painel inteiro usa `painel.module.css`.
5. Emoji ou biblioteca de ícones: acrescente o desenho em `Icone.tsx`.
6. `next/font/google`: fontes só por `@fontsource` em `components/plataforma/fontes.ts`.
7. Número, preço, prazo, taxa ou prova social inventados. Se o dado não existe no
   banco nem no `.env`, escreva o que é verdade ("a definir") ou não mostre nada.

**Faça sempre:**

- Formulário e texto dentro de uma folha estreita (`folha`, `--az-largura-folha`);
  lista em `grade`; fluxo em passos com rodapé fixo (`rodapeFluxo`).
- Seção nova do editor: entra no array `SECOES` de
  `app/(plataforma)/painel/eventos/[id]/page.tsx`. Passo novo do assistente: entra
  no array `PASSOS` de `components/painel/AssistenteNovoEvento.tsx`.
  **Nunca** crie uma página solta pendurada num link.
- Um assunto por tela. Se a fase traz um assunto novo, ele vira passo ou seção —
  nunca um bloco empilhado no fim de uma página que já existe (a queixa original
  foi exatamente rolagem longa demais e caixas cinzas demais).
- No celular: largura máxima 480px no convite, `barraInferior` no editor,
  botão principal sempre alcançável com o polegar.

**No fim de toda fase, antes do commit:**

1. `npm run build` sem erro.
2. `git diff --stat` — nenhum arquivo de layout aparece sem que a fase tenha
   pedido. Se `painel.module.css`, `plataforma.css`, a landing, o assistente ou o
   editor mudaram "de passagem", reverta.
3. Abrir `/`, `/entrar`, `/painel`, `/painel/eventos/novo` e o editor e conferir
   que continuam **iguais** ao protótipo, com a fase nova encaixada dentro dele.

---


## Fase 0 — Repositório

```
Este projeto é o ponto de partida do SaaS "Azuos Convida" (leia o CLAUDE.md).
1. Renomeie o package.json para "azuos-convida".
2. Inicialize o git, crie o .gitignore adequado (node_modules, .next, .env*) e faça o commit inicial "chore: base do convite único".
3. Crie o repositório privado "azuos-convida" no GitHub com `gh repo create azuos-convida --private --source=. --push`.
Não altere nenhuma funcionalidade ainda.
```

---

## Fase 1 — Multi-evento com MongoDB

```
Transforme o convite único em multi-evento, mantendo o visual atual idêntico.

1. Instale mongoose e crie `lib/db.ts` com conexão em cache (padrão serverless da Vercel), usando MONGODB_URI.
2. Crie os models em `models/`:
   - Evento: slug (único, indexado), tipo ("casamento" | "aniversario" | "cha-de-bebe" | "cha-de-panela" | "formatura" | "festa"), tema (default "classico-rosa"), anfitriaoId, publicado (bool), titulo, anfitrioes (nomes exibidos), iniciais, data (Date), local principal e secundário (nome + link do mapa), whatsappRsvp, mensagemRsvp, textos opcionais (versiculo, versiculoRef, bencao, pais/família em dois grupos), fotos (topo, meio, final), acrescimoPercentual, valorLivre { ativo, minimo }, timestamps.
   - Presente: eventoId, nome, valor, imagem, ordem, ativo, cotas (opcional: total de cotas; null = ilimitado).
3. Troque as rotas para `/[slug]` (convite), `/[slug]/presentes` e `/[slug]/obrigado`, lendo do banco. Evento inexistente ou não publicado → 404.
4. Seções opcionais só aparecem se preenchidas (versículo, pais etc.), para servir a aniversários e festas.
5. Mova o layout atual para `temas/classico-rosa/` (componentes + CSS Module) e crie um registro de temas em `temas/index.ts` para receber outros depois.
6. Ajuste `/api/checkout` para receber `slug` + `presenteId` e buscar evento e valor no banco (por enquanto ainda usa MP_ACCESS_TOKEN do .env).
7. Crie `scripts/seed.ts` que importa os dados de `config/evento.ts` como evento de exemplo com slug "talita-e-kel". Depois apague `config/evento.ts`.
8. Gere metadata/OpenGraph dinâmicos por evento (título e foto ao compartilhar no WhatsApp).
9. Atualize o .env.example.
```

---

## Fase 2 — Autenticação e painel do anfitrião

```
Crie a área do anfitrião.

1. Auth.js (NextAuth v5) com Google e e-mail/senha (bcrypt), adaptador MongoDB. Model Usuario: nome, email, senhaHash, plano ("gratis" | "pro"), timestamps.
2. Páginas públicas: `/entrar` e `/cadastrar`. Middleware protegendo `/painel/*`.
3. Painel (mobile-first, mesmo estilo visual do convite):
   - `/painel` — lista dos eventos do usuário + botão "Novo evento"
   - `/painel/eventos/novo` — assistente em passos: tipo de evento → dados → fotos → presentes → revisar e publicar
   - `/painel/eventos/[id]` — abas: Dados, Fotos, Presentes, Recebidos, Convidados, Compartilhar
4. Os campos do formulário mudam conforme o tipo (casamento mostra pais dos noivos e versículo; aniversário mostra idade/aniversariante; chá de bebê mostra nome do bebê etc.). Centralize isso em `lib/tiposEvento.ts`.
5. Upload de fotos com Vercel Blob (BLOB_READ_WRITE_TOKEN), com compressão no navegador antes de enviar (máx. 1600px, JPEG 80%).
6. Slug gerado a partir dos nomes, editável, validado como único.
7. CRUD de presentes com reordenação, ativar/desativar e sugestões prontas por tipo de evento (lista inicial que o anfitrião pode aceitar e editar).
8. Aba Compartilhar: link do convite, botão copiar, botão "Enviar no WhatsApp" e QR code do link.
9. Toda rota de API do painel valida que o evento pertence ao usuário logado.
```

---

## Fase 3 — Mercado Pago por anfitrião (OAuth) + presentes recebidos

```
Cada anfitrião recebe na própria conta Mercado Pago.

1. Implemente o OAuth do Mercado Pago:
   - `/api/mp/conectar` redireciona para a autorização (MP_CLIENT_ID, MP_REDIRECT_URI).
   - `/api/mp/callback` troca o code por access_token/refresh_token e salva no Usuario criptografado (AES-256-GCM com ENCRYPTION_KEY), com mpUserId e validade.
   - Renovação automática do token quando expirar.
   - No painel: status "Mercado Pago conectado" / botão "Conectar Mercado Pago" e aviso de que é preciso ter chave Pix cadastrada.
2. Evento só pode ser publicado com Mercado Pago conectado.
3. `/api/checkout` passa a usar o token do anfitrião do evento, com `marketplace_fee` calculado por plano (variáveis TAXA_PLATAFORMA_GRATIS e TAXA_PLATAFORMA_PRO, em %), mantendo só Pix e crédito.
4. Model Pagamento: eventoId, presenteId, convidadoNome, recado, valor, valorLiquido, metodo (pix/cartao), status, mpPaymentId (único), timestamps. Criar como "pendente" ao gerar o checkout (external_reference = id do Pagamento).
5. `/api/mp/webhook`: validar assinatura (x-signature com MP_WEBHOOK_SECRET), buscar o pagamento na API com o token do anfitrião correto e atualizar status. Idempotente.
6. Presentes com cotas: decrementar ao aprovar; esgotado some da lista ou mostra "Presenteado".
7. Aba Recebidos no painel: total arrecadado, lista com convidado, presente, valor, método, status e recado; exportar CSV.
8. Página `/[slug]/obrigado` mostra o status real lendo o Pagamento.
```

---
## Fases extras já executadas (fora desta lista)

Depois da Fase 3 rodaram, por pedido do Felipe: painel admin da Azuos
(`4724898`), publicação paga por evento com confirmação manual (`0204022`),
presente por Pix direto na conta do anfitrião (`ad38a67`) e Mercado Pago do
anfitrião como modo do cartão (`55dd500`). O que vem abaixo já conta com elas.

---

## Fase 4 — Aparência do convite: temas de verdade

```
Leia a "Regra permanente" no topo do PROMPTS.md antes de escrever uma linha.

Hoje existe um tema só (`classico-rosa`) e um convite sem fotos fica uma coluna
branca quase vazia: o anfitrião não tem como deixar bonito. Esta fase resolve
isso. Nada da plataforma (landing, painel, assistente, editor) muda de aparência
— só ganha a seção e o passo que faltam.

1. Generalize o tema. Em `temas/tipos.ts`, amplie `Paleta` com o que um tema
   precisa de verdade: fundoPagina, fundo, texto, textoSuave, primaria,
   primariaEscura, traço/ornamento, e as fontes (titulo, corpo, assinatura).
   Mova para `temas/base/` os componentes que hoje são do classico-rosa
   (Convite, ListaPresentes, Obrigado, Foto) numa versão dirigida por paleta,
   para cada tema ser paleta + fontes + ornamento, sem copiar layout.

2. Seis temas registrados em `temas/index.ts`, com nome, descrição e o tipo de
   festa que combina com cada um:
   - `classico-rosa`   — caligrafia e rosé (casamento). Igual ao de hoje: não mude.
   - `creme-sereno`    — creme e tipografia serifada (casamento, chá de panela).
   - `salvia`          — verde-sálvia e traço fino (chá de bebê, chá de panela).
   - `noite`           — fundo escuro, dourado discreto (formatura, festa).
   - `confete`         — cores vivas e formas soltas (aniversário).
   - `minimal`         — preto no branco, só tipografia (qualquer festa).
   Cada tema define `tiposIndicados`, e `lib/tiposEvento.ts` ganha `temaPadrao`
   por tipo, usado quando o anfitrião ainda não escolheu.

3. **Convite bonito sem foto nenhuma.** Essa é a entrega principal da fase.
   Quando `fotos.topo/meio/final` estão vazias, o tema não pode só sumir com a
   seção: desenha a capa em CSS (fundo, ornamento, monograma ou iniciais,
   filete, data em destaque), do mesmo jeito que `ArteConvite.tsx` faz a
   miniatura. Um convite recém-criado, sem foto e sem local, já tem de parecer
   um convite — nome, chamada, data, contagem regressiva e o botão de presentes
   respirando numa folha, não três linhas perdidas no topo de uma página branca.
   Trate também o desktop: hoje sobra cinza dos dois lados da coluna de 480px —
   o tema pinta esse fundo (textura, cor da paleta, foto esmaecida) e a coluna
   ganha moldura de papel. O conteúdo continua com 480px no máximo.

4. Seção **Aparência** no editor, entre Presentes e Prévia, com ícone `paleta`
   (acrescente o desenho em `Icone.tsx`): os seis temas em cartões com a
   miniatura de verdade (`MiniConvite`), o escolhido marcado, e a prévia ao
   lado trocando na hora. Sem recarregar a página inteira.

5. Passo **"O convite"** no assistente, em terceiro lugar, ícone `envelope`:
   o convite grande no centro e um carrossel de temas embaixo (seta, nome do
   tema, "N de 6"), como no protótipo. O assistente passa a ter seis passos:
   A festa · Quem convida · O convite · Presentes · Recebimento · O link.
   O passo "Recebimento" mostra o que a Fase Pix/Mercado Pago já construiu —
   reaproveite o componente, não escreva outro.
   "Fotos" sai do assistente e continua só no editor: foto é o que mais trava
   quem está criando a festa.

6. `tema` já existe no model Evento. Valide no servidor contra o registro de
   temas (slug desconhecido → tema padrão do tipo), aceite a troca no
   PATCH do evento e use em `/[slug]`, `/previa/[id]`, `/[slug]/presentes` e
   `/[slug]/obrigado` — as três páginas do convidado seguem o mesmo tema.

7. Miniatura e cartão de evento no painel passam a usar a paleta do tema
   escolhido, não mais a paleta fixa por tipo.

Ao terminar: `npm run build`, abrir o convite de exemplo em cada um dos seis
temas, com e sem foto, no celular e no desktop.
```

---

## Fase 5 — Confirmação de presença própria

```
Leia a "Regra permanente" no topo do PROMPTS.md antes de escrever uma linha.

Além do WhatsApp, crie a confirmação de presença no próprio site.

1. Model Confirmacao: eventoId, nome, telefone, acompanhantes (quantidade e
   nomes), vai (sim/não), mensagem, timestamps.
2. No convite, "Confirmar presença" abre um formulário **no estilo do tema do
   evento** (nunca com as cores `--az-*` da plataforma): modal no celular,
   folha no desktop. Config no evento: modoRsvp = "formulario" | "whatsapp" |
   "ambos" e data limite.
3. Os campos de RSVP entram na seção **Dados da festa** que já existe no editor,
   como um bloco com título e ajuda — não como aba nova nem página nova.
4. Seção **Confirmações** do editor sai do texto provisório e passa a mostrar os
   números reais (confirmados, pessoas no total, não vão), a lista com busca e
   exportar CSV. Use `grade`, `cartaoEvento` e os números do mesmo jeito que
   "Minhas festas" — nenhum componente de tabela novo.
5. Rate limit simples por IP nas rotas públicas (RSVP e checkout).
```

---

## Fase 6 — Planos, limites, páginas legais e SEO

```
Leia a "Regra permanente" no topo do PROMPTS.md antes de escrever uma linha.

A landing já existe e está aprovada (`app/(plataforma)/page.tsx`). Esta fase
**não redesenha a landing**: só liga os planos de verdade e fecha o que falta.

1. Planos vindos do banco (`ConfigPlano`), não escritos no código nem na página:
   a seção de planos da landing lê os valores reais. Enquanto um preço não
   estiver definido no banco, a página mostra "Preço a definir" — nunca um
   número de exemplo.
2. Aplique os limites no servidor (festas publicadas por vez, presentes por
   lista, temas liberados). Quando o anfitrião bate no limite, a mensagem
   aparece onde ele está, no estilo das mensagens que já existem no painel.
3. Páginas `/termos` e `/privacidade` usando a mesma folha estreita da
   plataforma (`folha`, `--az-largura-folha`), com o texto marcado como rascunho
   para revisão jurídica.
4. SEO: sitemap.xml (landing, termos, privacidade e eventos publicados),
   robots.txt, favicon e imagem OG padrão. OG do evento continua por evento.
5. FAQ na landing: acrescente a seção ao final, antes do rodapé, no padrão das
   seções que já estão lá (`secao`, `secaoTitulo`, `secaoTexto`). Perguntas
   reais sobre Pix, prazo do link no ar e troca de tema.
```

---

## Fase 7 — Deploy na Vercel

```
Leia a "Regra permanente" no topo do PROMPTS.md antes de escrever uma linha.

1. Revise o `.env.example` com todas as variáveis em uso (MONGODB_URI,
   AUTH_SECRET, AUTH_GOOGLE_ID, AUTH_GOOGLE_SECRET, BLOB_READ_WRITE_TOKEN,
   MP_CLIENT_ID, MP_CLIENT_SECRET, MP_REDIRECT_URI, MP_WEBHOOK_SECRET,
   ENCRYPTION_KEY, SITE_URL e as demais que as fases criaram). Nunca commitar
   `.env*`.
2. `npm run build` sem erro nem warning de tipo.
3. Vercel CLI: `vercel link`, `vercel env add` (production e preview),
   `vercel --prod`.
4. DEPLOY.md com o passo a passo manual: cluster no MongoDB Atlas, Blob store,
   aplicação no Mercado Pago Developers (redirect URI e webhook), credenciais do
   Google OAuth, domínio próprio.
5. Depois do deploy, teste o fluxo completo e me devolva um checklist do que
   validar em produção — incluindo abrir um convite publicado no celular e
   conferir que a aparência é a mesma do protótipo aprovado.
```

---

## Fase 8 — Baixar o convite em imagem e PDF

```
Leia a "Regra permanente" no topo do PROMPTS.md antes de escrever uma linha.

O anfitrião precisa de um arquivo do convite — para mandar no grupo da família,
imprimir ou guardar. Hoje o convite só existe como link.

1. A exportação roda no navegador, em cima do convite de verdade: um iframe
   oculto de 480px carrega `/previa/<id>` (a mesma página da seção Prévia) e o
   `<main>` dele vira PNG com `html-to-image`; o PDF é esse PNG numa página só,
   do tamanho exato do convite, com `jspdf`. Nada de Chromium na Vercel e
   nenhuma segunda versão do layout para sair do lugar.
2. Os dois botões entram na seção **Compartilhar** que já existe, como bloco
   depois do QR code, separado por `separa` — é lá que mora o assunto "mandar o
   convite". Nenhuma seção nova no array `SECOES`, nenhuma página solta.
3. Foto hospedada no Vercel Blob sai em branco quando o canvas a trata como
   externa: antes de capturar, troque o `src` das imagens de outro domínio por
   `/api/painel/imagem?u=<url>` — rota autenticada, que só aceita host do Blob e
   devolve os bytes a partir do nosso domínio.
4. Enquanto gera, o botão mostra "Gerando…" e fica desabilitado; o que falhar
   vira mensagem no padrão `erro` do painel, sem derrubar a página.
5. Nome do arquivo: `convite-<slug>.png` e `convite-<slug>.pdf`.
6. `html-to-image` e `jspdf` entram por `import()` dentro do clique: o bundle do
   painel não cresce para quem nunca exporta.
```
