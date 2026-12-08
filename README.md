# Azuos Convida

SaaS de convites digitais com lista de presentes paga (Pix/cartão) para qualquer evento:
casamento, aniversário, chá de bebê, chá de panela, formatura e festa.

Cada evento tem o próprio endereço: `azuosconvida.com.br/{slug}`.
O dinheiro dos presentes cai direto na conta Mercado Pago do anfitrião.

Produto da **Azuos Dev**.

## Stack
Next.js 14 (App Router) + TypeScript · MongoDB Atlas + Mongoose · Auth.js (NextAuth v5) ·
Vercel Blob · Vercel · Mercado Pago Checkout Pro · CSS puro (globals.css + CSS Modules)

## Rodar local
```bash
npm install
cp .env.example .env.local   # MONGODB_URI e AUTH_SECRET (`npx auth secret`) são obrigatórios
npm run seed                 # cria o evento de exemplo "talita-e-kel"
npm run dev
```
Abra <http://localhost:3000/talita-e-kel> (convite) ou <http://localhost:3000/cadastrar> (painel).

Opcionais: `AUTH_GOOGLE_ID`/`AUTH_GOOGLE_SECRET` para o login com Google (sem eles o botão
não aparece), `BLOB_READ_WRITE_TOKEN` para o upload de fotos e `MP_ACCESS_TOKEN` para o pagamento.

Fotos locais: `public/fotos/foto1.jpg`, `foto2.jpg`, `foto3.jpg` (sem elas aparece um placeholder).

## Rotas
| Rota | O que é |
|---|---|
| `/` | Início (landing definitiva chega na Fase 6) |
| `/{slug}` | Convite do evento |
| `/{slug}/presentes` | Lista de presentes |
| `/{slug}/obrigado` | Retorno do pagamento |
| `/entrar`, `/cadastrar` | Conta do anfitrião (Google ou e-mail/senha) |
| `/painel` | Lista dos eventos do usuário |
| `/painel/eventos/novo` | Assistente: tipo → dados → fotos → presentes → publicar |
| `/painel/eventos/{id}` | Abas Dados, Fotos, Presentes, Recebidos, Convidados, Compartilhar |
| `/api/checkout` | Cria a preferência no Mercado Pago |
| `/api/auth/*` | Auth.js |
| `/api/cadastrar` | Criação de conta |
| `/api/painel/*` | Rotas do painel (todas conferem o dono do evento) |

Evento inexistente ou não publicado responde **404**. O `middleware.ts` protege `/painel/*`.

## Estrutura
```
app/            rotas (App Router)
lib/            db, formatação, tipos de evento, leitura dos eventos
models/         schemas do Mongoose (Usuario, Evento, Presente)
auth.ts         Auth.js: Google + e-mail/senha, sessão em JWT
components/painel/  painel do anfitrião (formulários, fotos, presentes, compartilhar)
temas/          temas visuais — cada um exporta Convite, ListaPresentes, Obrigado e paleta
components/     peças compartilhadas entre temas (ícones)
scripts/seed.ts evento de exemplo
```

## Temas
Hoje existe o `classico-rosa` (visual original do convite de casamento).
Para criar outro: copiar a pasta em `temas/`, seguir o contrato de `temas/tipos.ts`
e registrar em `temas/index.ts`.

## Variáveis de ambiente
Veja o `.env.example`. Nunca commite `.env*`.

## Roteiro
O desenvolvimento segue as fases do `PROMPTS.md`. Fases 0, 1 e 2 concluídas.

As abas **Recebidos** e **Convidados** ficam com texto de espera: elas dependem do
Mercado Pago por anfitrião (Fase 3) e da confirmação de presença própria (Fase 4).
