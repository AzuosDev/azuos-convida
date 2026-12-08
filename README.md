# Azuos Convida

SaaS de convites digitais com lista de presentes paga (Pix/cartão) para qualquer evento:
casamento, aniversário, chá de bebê, chá de panela, formatura e festa.

Cada evento tem o próprio endereço: `azuosconvida.com.br/{slug}`.
O dinheiro dos presentes vai **direto para o anfitrião**: Pix na chave dele, sem gateway
e sem taxa. Cartão é opcional, pelo link de pagamento que ele mesmo criar.

Produto da **Azuos Dev**.

## Stack
Next.js 14 (App Router) + TypeScript · MongoDB Atlas + Mongoose · Auth.js (NextAuth v5) ·
Vercel Blob · Vercel · Pix BR Code próprio (`lib/pix.ts`) · CSS puro (globals.css + CSS Modules)

## Rodar local
```bash
npm install
cp .env.example .env.local   # MONGODB_URI e AUTH_SECRET (`npx auth secret`) são obrigatórios
npm run seed                 # cria o evento de exemplo "talita-e-kel"
npm run dev
```
Abra <http://localhost:3000/talita-e-kel> (convite) ou <http://localhost:3000/cadastrar> (painel).

Opcionais: `AUTH_GOOGLE_ID`/`AUTH_GOOGLE_SECRET` para o login com Google (sem eles o botão
não aparece) e `BLOB_READ_WRITE_TOKEN` para o upload de fotos.

O recebimento é por evento, configurado no painel (aba **Recebimento**): a chave Pix do
anfitrião, um link de pagamento dele ou a conta Mercado Pago dele. O seed já vem com uma
chave Pix aleatória de exemplo, então `/talita-e-kel/presentes` gera um QR code válido em
desenvolvimento — a chave, claro, não existe em banco nenhum.

Para o modo Mercado Pago em desenvolvimento, preencha `MP_CLIENT_ID`, `MP_CLIENT_SECRET`,
`MP_REDIRECT_URI` e `ENCRYPTION_KEY`. Sem elas o modo aparece como indisponível no painel
e o Pix direto e o link seguem funcionando.

```bash
npm test                     # Pix (BR Code e chave), recebimento e Mercado Pago
npm run conferir:recebimento # lista festas sem Pix nem cartão (sem escrever no banco)
```

> Convites publicados antes da Fase 2.5 estão no ar sem chave Pix: o convidado vê a lista
> e não consegue presentear. A chave é do anfitrião, então nenhum script resolve — rode
> `npm run conferir:recebimento` para saber com quem falar.

Fotos locais: `public/fotos/foto1.jpg`, `foto2.jpg`, `foto3.jpg` (sem elas aparece um placeholder).

## Rotas
| Rota | O que é |
|---|---|
| `/` | Início: o que é, como funciona, planos lidos do banco e perguntas frequentes |
| `/termos`, `/privacidade` | Páginas legais (rascunho em revisão jurídica) |
| `/sitemap.xml`, `/robots.txt` | SEO: landing, páginas legais e convites no ar |
| `/{slug}` | Convite do evento |
| `/{slug}/presentes` | Lista de presentes |
| `/{slug}/obrigado` | Retorno do pagamento |
| `/entrar`, `/cadastrar` | Conta do anfitrião (Google ou e-mail/senha) |
| `/painel` | Lista dos eventos do usuário |
| `/painel/eventos/novo` | Assistente: tipo → dados → fotos → presentes → publicar |
| `/painel/eventos/{id}` | Abas Dados, Fotos, Presentes, Recebimento, Recebidos, Convidados, Compartilhar |
| `/api/presentear` | Registra o presente e devolve o Pix (ou o endereço do cartão) |
| `/api/mp/conectar`, `/api/mp/callback` | OAuth do Mercado Pago do anfitrião |
| `/api/mp/desconectar` | Desliga a conta Mercado Pago da conta Azuos |
| `/api/mp/webhook` | Notificação do Mercado Pago: confirma o presente |
| `/api/auth/*` | Auth.js |
| `/api/cadastrar` | Criação de conta |
| `/api/painel/*` | Rotas do painel (todas conferem o dono do evento) |

Evento inexistente ou não publicado responde **404**. O `middleware.ts` protege `/painel/*`.

## Como o presente chega ao anfitrião
O dinheiro do presente nunca passa pela Azuos. Na aba **Recebimento** o anfitrião escolhe
por onde recebe — e pode ter Pix e cartão ao mesmo tempo. Sem nenhum dos dois o convite
não pode ser publicado.

**Pix direto (ou link de cartão) — conferência manual**
1. O anfitrião salva a chave Pix (validada com dígito verificador, ver `lib/chavePix.ts`)
   e, se quiser, um link de pagamento dele.
2. O convidado escolhe o presente, se identifica e escolhe o método. `POST /api/presentear`
   resolve o valor no banco, reserva a cota, grava o `Pagamento` como **informado** e
   devolve o BR Code montado em `lib/pix.ts` (o `txid` é o id curto do registro).
3. O convidado paga no app do banco e toca em "Já fiz o Pix". Pode avisar no WhatsApp
   do anfitrião com a mensagem pronta.
4. Na aba **Recebidos** o anfitrião acha a linha no extrato pelo valor, pelo nome ou pelo
   `txid` e **confirma** (ou cancela, devolvendo a cota). Totais e CSV na mesma tela.

**Mercado Pago do anfitrião — confirmação automática**
1. O anfitrião conecta a conta dele por OAuth (`/api/mp/conectar`). Os tokens ficam
   criptografados no `Usuario` (AES-256-GCM, `lib/cripto.ts`) e são renovados sozinhos.
2. `POST /api/presentear` cria a cobrança com o token **dele** (Checkout Pro, cartão e
   Pix na mesma tela), grava o `Pagamento` como **pendente** e manda o convidado para lá.
   O `external_reference` é o id do registro.
3. `/api/mp/webhook` recebe a notificação, confere a assinatura (`MP_WEBHOOK_SECRET`),
   relê o pagamento na API com o token do anfitrião e muda o status para **confirmado** —
   ou cancelado, devolvendo a cota. É idempotente: o `mpPaymentId` é único.
4. `/{slug}/obrigado` mostra a situação de verdade, lida do registro.

A comissão da Azuos sobre o presente vai no `marketplace_fee` e sai do plano da festa
(editável em `/admin/planos`) — hoje 0% em todos, ou seja o anfitrião recebe o valor
inteiro. Sem comissão, o campo nem é enviado.

## Estrutura
```
app/            rotas (App Router)
lib/            db, formatação, tipos de evento, leitura dos eventos
lib/pix.ts      BR Code do Pix (EMV + CRC16), sem dependência externa
lib/chavePix.ts validação da chave Pix por tipo (CPF/CNPJ/e-mail/telefone/UUID)
lib/recebimento.ts  configuração de Pix e cartão do evento (sem banco)
lib/pagamentos.ts   cotas e registro do presente (com banco)
lib/recebidos.ts    formatos da aba Recebidos (sem banco)
lib/cartao.ts   `ProvedorCartao`: contrato do cartão (sem banco, lido pelas telas)
lib/provedorCartao.ts  lado servidor do cartão: link ou Checkout Pro do anfitrião
lib/mercadopago.ts     API do Mercado Pago: OAuth, Checkout Pro, webhook (sem banco)
lib/contaMercadoPago.ts  tokens do anfitrião no banco, criptografados e renovados
lib/pagamentoMercadoPago.ts  grava o que o MP respondeu (webhook e reconciliação)
lib/cripto.ts   AES-256-GCM com ENCRYPTION_KEY (os tokens do Mercado Pago)
models/         schemas do Mongoose (Usuario, Evento, Presente, Pagamento)
testes/         testes unitários (node:test + tsx)
auth.ts         Auth.js: Google + e-mail/senha, sessão em JWT
components/painel/  painel do anfitrião (formulários, fotos, presentes, compartilhar)
temas/base/     estrutura das páginas do convidado, dirigida pela paleta do tema
temas/<slug>/   um tema: paleta, fontes, estilo do nome e ornamento
components/     peças compartilhadas entre temas (ícones)
scripts/seed.ts evento de exemplo
```

## Temas
São seis: `classico-rosa` (o visual original do convite de casamento),
`creme-sereno`, `salvia`, `confete`, `noite` e `minimal`. Todos usam a mesma
estrutura, em `temas/base/` — é ela que garante que um convite **sem foto
nenhuma** já pareça um convite: capa desenhada, ornamento no lugar da foto do
meio e contagem regressiva.

Um tema é só uma definição: paleta, fontes, estilo do nome e ornamento
(`temas/tipos.ts`). Para criar outro, escreva `temas/<slug>/index.ts` chamando
`criarTema` e registre em `temas/index.ts` — a ordem da lista importa, porque o
plano grátis libera os primeiros (`temasPermitidos` em `lib/planos.ts`).

O anfitrião escolhe na seção **Aparência** do editor e no passo **O convite** do
assistente, com a prévia ao vivo ao lado.

## Planos, preços e limites
O catálogo mora no banco (`ConfigPlano`) e se edita em `/admin/planos`. `lib/planos.ts`
é a única porta: a landing, as rotas do painel e o admin leem de lá.

O **preço não nasce no código**. Enquanto a Azuos não digitar o valor de um plano, ele
fica `null`: a landing escreve *"Preço a definir"* e a tela de publicação não deixa
abrir pedido para aquele tipo de festa, em vez de inventar um número ou publicar de
graça. Preço `0` é publicação grátis de verdade.

Os limites são aplicados **no servidor**, e a mensagem aparece onde o anfitrião está:

| Limite | Onde é imposto | O que o anfitrião vê |
|---|---|---|
| Festas publicadas por vez | `POST /api/painel/eventos/[id]/publicacao` | aviso na tela de publicação |
| Presentes na lista | `POST /api/painel/eventos/[id]/presentes` | contador e aviso na seção Presentes |
| Temas liberados | `POST /api/painel/eventos` e `PATCH .../eventos/[id]` | cadeado no cartão do tema, na seção Aparência |
| Cotas por presente | rotas de presentes | campo ignorado quando o plano não tem |

O tema que a festa já usa continua escolhível mesmo fora do limite: foi a plataforma
que o deu como padrão do tipo de festa (`temasPermitidos`).

## Variáveis de ambiente
Veja o `.env.example` — o cabeçalho dele diz quais são obrigatórias e o que cada
opcional desliga. Nunca commite `.env*`.

## Deploy
O passo a passo está no [DEPLOY.md](DEPLOY.md): cluster no MongoDB Atlas, Blob store,
variáveis na Vercel, domínio próprio, aplicação no Mercado Pago Developers, credenciais do
Google OAuth, primeiro admin — e o checklist de conferência em produção.

## Roteiro
O desenvolvimento segue as fases do `PROMPTS.md`. Concluídas: 0, 1, 2, 2.5, 3, 4
(temas do convite), 5 (confirmação de presença), 6 (planos, limites, páginas legais
e SEO) e 7 (deploy: `DEPLOY.md` e o checklist de produção).

As páginas `/termos` e `/privacidade` estão marcadas como **rascunho** na própria tela:
o texto descreve o que o produto faz hoje e ainda precisa de revisão jurídica.
