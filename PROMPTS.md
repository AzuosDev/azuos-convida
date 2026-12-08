# Prompts para o Claude Code — Azuos Convida

Rode um prompt por vez, na ordem. Ao fim de cada fase: `npm run build` sem erros, revisar e commitar.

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

## Fase 4 — Confirmação de presença própria

```
Além do WhatsApp, crie a confirmação de presença no próprio site.

1. Model Confirmacao: eventoId, nome, telefone, quantidade de acompanhantes, nomes dos acompanhantes, vai (sim/não), mensagem, timestamps.
2. No convite, o botão "Confirmar presença" abre um formulário (modal no estilo do tema). Config no evento: modoRsvp = "formulario" | "whatsapp" | "ambos", e data limite.
3. Aba Convidados no painel: contadores (confirmados, pessoas no total, não vão), lista, busca, exportar CSV.
4. Rate limit simples nas rotas públicas (RSVP e checkout) por IP.
```

---

## Fase 5 — Temas por tipo de evento

```
Crie mais temas no registro `temas/` reaproveitando a estrutura do classico-rosa:
- "minimal-preto" (elegante, preto e branco, serve para formatura e festa)
- "aniversario-colorido" (alegre, cores vivas)
- "cha-de-bebe" (tons pastel azul/verde, ilustrações simples em SVG)
Cada tema exporta: Convite, ListaPresentes, Obrigado e paleta. O anfitrião escolhe o tema no painel com pré-visualização ao vivo. Cada tipo de evento tem um tema padrão.
```

---

## Fase 6 — Landing page e planos

```
1. Landing page em `/` (fora do painel): apresentação do Azuos Convida, como funciona em 3 passos, tipos de evento, exemplos de convite (usar o evento de seed), planos, FAQ e CTA "Criar meu convite grátis". Rodapé "Feito por Azuos Dev".
2. Planos:
   - Grátis: 1 evento ativo, até 15 presentes, comissão TAXA_PLATAFORMA_GRATIS.
   - Pro: eventos ilimitados, presentes ilimitados, cotas, todos os temas, comissão TAXA_PLATAFORMA_PRO.
   Aplique os limites no servidor. Upgrade por enquanto manual (campo plano no banco), deixando o ponto preparado para cobrança futura.
3. Páginas `/termos` e `/privacidade` com texto base (marcar como rascunho para revisão).
4. SEO: sitemap.xml (só landing e eventos publicados), robots.txt, favicon e imagem OG padrão.
```

---

## Fase 7 — Deploy na Vercel

```
Prepare o deploy na Vercel:
1. Revise o .env.example com todas as variáveis: MONGODB_URI, AUTH_SECRET, AUTH_GOOGLE_ID, AUTH_GOOGLE_SECRET, BLOB_READ_WRITE_TOKEN, MP_CLIENT_ID, MP_CLIENT_SECRET, MP_REDIRECT_URI, MP_WEBHOOK_SECRET, ENCRYPTION_KEY, TAXA_PLATAFORMA_GRATIS, TAXA_PLATAFORMA_PRO, SITE_URL.
2. Rode `npm run build` e corrija qualquer erro ou warning de tipo.
3. Use a Vercel CLI: `vercel link`, cadastre as variáveis com `vercel env add` (production e preview) e rode `vercel --prod`.
4. Gere um DEPLOY.md com o passo a passo manual: criar cluster no MongoDB Atlas (liberar 0.0.0.0/0), criar Blob store na Vercel, criar aplicação no Mercado Pago Developers (Checkout Pro, redirect URI e URL de webhook apontando para o domínio), credenciais do Google OAuth, domínio próprio.
5. Depois do deploy, teste o fluxo completo com credenciais de teste do Mercado Pago (usuários de teste vendedor e comprador) e me passe um checklist do que validar em produção.
```
