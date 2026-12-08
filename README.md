# Azuos Convida

SaaS de convites digitais com lista de presentes paga (Pix/cartão) para qualquer evento:
casamento, aniversário, chá de bebê, chá de panela, formatura e festa.

Cada evento tem o próprio endereço: `azuosconvida.com.br/{slug}`.
O dinheiro dos presentes cai direto na conta Mercado Pago do anfitrião.

Produto da **Azuos Dev**.

## Stack
Next.js 14 (App Router) + TypeScript · MongoDB Atlas + Mongoose · Vercel ·
Mercado Pago Checkout Pro · CSS puro (globals.css + CSS Modules)

## Rodar local
```bash
npm install
cp .env.example .env.local   # preencha MONGODB_URI (e MP_ACCESS_TOKEN para testar pagamento)
npm run seed                 # cria o evento de exemplo "talita-e-kel"
npm run dev
```
Abra <http://localhost:3000/talita-e-kel>.

Fotos locais: `public/fotos/foto1.jpg`, `foto2.jpg`, `foto3.jpg` (sem elas aparece um placeholder).

## Rotas
| Rota | O que é |
|---|---|
| `/` | Início (landing definitiva chega na Fase 6) |
| `/{slug}` | Convite do evento |
| `/{slug}/presentes` | Lista de presentes |
| `/{slug}/obrigado` | Retorno do pagamento |
| `/api/checkout` | Cria a preferência no Mercado Pago |

Evento inexistente ou não publicado responde **404**.

## Estrutura
```
app/            rotas (App Router)
lib/            db, formatação, tipos de evento, leitura dos eventos
models/         schemas do Mongoose (Evento, Presente)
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
O desenvolvimento segue as fases do `PROMPTS.md`. Fases 0 e 1 concluídas.
