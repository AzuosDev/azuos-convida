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

Não existe variável de gateway: o recebimento é por evento, configurado no painel
(aba **Recebimento**). O seed já vem com uma chave Pix aleatória de exemplo, então
`/talita-e-kel/presentes` gera um QR code válido em desenvolvimento — a chave, claro,
não existe em banco nenhum.

```bash
npm test                     # testes do BR Code do Pix e da validação da chave
npm run conferir:recebimento # lista festas sem Pix nem cartão (sem escrever no banco)
```

> Convites publicados antes da Fase 2.5 estão no ar sem chave Pix: o convidado vê a lista
> e não consegue presentear. A chave é do anfitrião, então nenhum script resolve — rode
> `npm run conferir:recebimento` para saber com quem falar.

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
| `/painel/eventos/{id}` | Abas Dados, Fotos, Presentes, Recebimento, Recebidos, Convidados, Compartilhar |
| `/api/presentear` | Registra o presente e devolve o Pix (ou o link do cartão) |
| `/api/auth/*` | Auth.js |
| `/api/cadastrar` | Criação de conta |
| `/api/painel/*` | Rotas do painel (todas conferem o dono do evento) |

Evento inexistente ou não publicado responde **404**. O `middleware.ts` protege `/painel/*`.

## Como o presente chega ao anfitrião
1. Na aba **Recebimento** o anfitrião salva a chave Pix (validada com dígito
   verificador, ver `lib/chavePix.ts`) e, se quiser, um link de cartão. Sem Pix nem
   cartão o convite não pode ser publicado.
2. O convidado escolhe o presente, se identifica e escolhe o método. `POST /api/presentear`
   resolve o valor no banco, reserva a cota, grava o `Pagamento` como **informado** e
   devolve o BR Code montado em `lib/pix.ts` (o `txid` é o id curto do registro).
3. O convidado paga no app do banco e toca em "Já fiz o Pix". Pode avisar no WhatsApp
   do anfitrião com a mensagem pronta.
4. Na aba **Recebidos** o anfitrião acha a linha no extrato pelo valor, pelo nome ou pelo
   `txid` e **confirma** (ou cancela, devolvendo a cota). Totais e CSV na mesma tela.

A Azuos não vê esse dinheiro: não há gateway, nem taxa, nem webhook nesta fase. O cartão
pela Azuos (OAuth + Checkout Pro na conta do anfitrião) tem o ponto de integração pronto
em `lib/cartao.ts` (`ProvedorCartao`) e entra na Fase 3.

## Estrutura
```
app/            rotas (App Router)
lib/            db, formatação, tipos de evento, leitura dos eventos
lib/pix.ts      BR Code do Pix (EMV + CRC16), sem dependência externa
lib/chavePix.ts validação da chave Pix por tipo (CPF/CNPJ/e-mail/telefone/UUID)
lib/recebimento.ts  configuração de Pix e cartão do evento (sem banco)
lib/pagamentos.ts   cotas e registro do presente (com banco)
lib/recebidos.ts    formatos da aba Recebidos (sem banco)
lib/cartao.ts   `ProvedorCartao`: link do anfitrião hoje, Mercado Pago na Fase 3
models/         schemas do Mongoose (Usuario, Evento, Presente, Pagamento)
testes/         testes unitários (node:test + tsx)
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
O desenvolvimento segue as fases do `PROMPTS.md`. Fases 0, 1, 2 e 2.5 concluídas.

A aba **Convidados** ainda fica com texto de espera: a confirmação de presença dentro do
site é a Fase 4. Hoje o RSVP vai pelo WhatsApp que o anfitrião cadastrou — quando a rota
de RSVP existir, ela entra no mesmo `limitarPorIp` de `lib/limiteTaxa.ts` já usado em
`/api/presentear` e `/api/cadastrar`.
