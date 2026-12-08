# Deploy — Azuos Convida

Passo a passo para pôr a plataforma no ar na Vercel, do zero. É manual de
propósito: cada serviço (banco, fotos, Mercado Pago, Google, domínio) pede uma
conta e uma chave que só o dono da Azuos pode criar.

Ordem: **banco → chaves → Vercel → domínio → Mercado Pago/Google com o domínio
final → primeiro admin → conferência**. As duas últimas voltas existem porque
Mercado Pago e Google exigem o endereço definitivo nos callbacks.

Ao fim tem o [checklist de produção](#8-checklist-de-produção) para rodar na mão.

---

## 1. Antes de começar

```bash
npm install
npm run build   # tem que passar sem erro antes de qualquer deploy
npm test
```

Instale a CLI da Vercel e entre na conta da Azuos:

```bash
npm i -g vercel
vercel login
```

---

## 2. Banco de dados — MongoDB Atlas

1. <https://cloud.mongodb.com> → **Create** → cluster na região mais perto do
   público (São Paulo, `sa-east-1`, se estiver disponível no tipo escolhido).
2. **Database Access** → **Add New Database User**: usuário e senha fortes,
   papel `readWrite` no banco `azuos-convida`. Guarde a senha — o Atlas não
   mostra de novo.
3. **Network Access** → **Add IP Address** → `0.0.0.0/0` ("allow access from
   anywhere"). As funções da Vercel não têm IP fixo, então o controle de acesso
   fica por usuário e senha. Se um dia o projeto usar IPs dedicados da Vercel,
   troque por eles.
4. **Connect** → **Drivers** → copie a string e troque `<password>` pela senha.
   Acrescente o nome do banco antes da `?`:

   ```
   mongodb+srv://usuario:SENHA@cluster.xxxxx.mongodb.net/azuos-convida?retryWrites=true&w=majority
   ```

   Essa string é o `MONGODB_URI`.

Os índices (slug único, `mpPaymentId` único etc.) são criados pelo Mongoose na
primeira vez que cada coleção é usada — não há migração a rodar.

---

## 3. Fotos — Vercel Blob

O upload de fotos do painel usa Vercel Blob. Sem o token, a rota
`/api/painel/upload` responde erro e o resto do site continua de pé.

1. Painel da Vercel → **Storage** → **Create Database** → **Blob**.
2. Conecte o store ao projeto `azuos-convida`.
3. A Vercel grava `BLOB_READ_WRITE_TOKEN` no projeto sozinha. Se você for
   preencher na mão (ou rodar local), copie o token em **Storage → Blob →
   Tokens**.

---

## 4. Chaves que você mesmo gera

```bash
npx auth secret            # AUTH_SECRET  (assina a sessão)
openssl rand -hex 32       # ENCRYPTION_KEY (32 bytes, criptografa os tokens do MP)
```

> Trocar a `ENCRYPTION_KEY` depois **desconecta todos os anfitriões** do Mercado
> Pago: os tokens guardados deixam de abrir e cada um precisa reconectar no
> painel. Gere uma vez e guarde.

`SITE_URL` é o endereço público, sem barra no fim — no primeiro deploy pode ser
o domínio `*.vercel.app`; depois do domínio próprio, troque e faça um redeploy.

---

## 5. Vercel: projeto e variáveis

```bash
vercel link                      # escolhe (ou cria) o projeto azuos-convida
```

Cada variável entra em **Production** e em **Preview**:

```bash
vercel env add MONGODB_URI production
vercel env add MONGODB_URI preview
# … e assim para cada chave da tabela abaixo
```

| Variável | Para quê | Sem ela |
|---|---|---|
| `MONGODB_URI` | banco | o site não sobe |
| `AUTH_SECRET` | assina a sessão | o site não sobe |
| `SITE_URL` | monta links, OG, sitemap, callbacks | cai no `VERCEL_URL`, que muda a cada deploy |
| `BLOB_READ_WRITE_TOKEN` | upload de fotos | o anfitrião não consegue subir foto |
| `AUTH_GOOGLE_ID` / `AUTH_GOOGLE_SECRET` | login com Google | o botão do Google não aparece; e-mail/senha segue |
| `MP_CLIENT_ID` / `MP_CLIENT_SECRET` | OAuth do Mercado Pago | o modo Mercado Pago aparece indisponível; Pix direto e link seguem |
| `MP_REDIRECT_URI` | volta do OAuth | usa `${SITE_URL}/api/mp/callback` |
| `MP_WEBHOOK_SECRET` | confere a assinatura da notificação | a notificação não é conferida — **obrigatória em produção** |
| `ENCRYPTION_KEY` | criptografa os tokens do MP | o modo Mercado Pago não funciona |
| `WHATSAPP_AZUOS`, `PIX_AZUOS`, `PIX_NOME_RECEBEDOR`, `PIX_CIDADE` | semente dos Ajustes (cobrança da publicação) | o pedido de publicação fica sem Pix nem WhatsApp até alguém preencher em `/admin/ajustes` |
| `EMAIL_REMETENTE`, `EMAIL_API_KEY` | aviso de "convite no ar" | o aviso só vai para o log do servidor |

`AUTH_URL` e `AUTH_TRUST_HOST` não são necessárias: na Vercel o Auth.js
descobre o endereço sozinho.

Depois de conferir a lista:

```bash
vercel env ls                    # confira o que está em Production e Preview
vercel --prod                    # primeiro deploy de produção
```

Os valores de produção também servem para rodar os scripts contra o banco real:

```bash
vercel env pull .env.local --environment=production
```

> O `.env.local` passa a ter os segredos de produção. Ele está no `.gitignore` —
> confirme com `git status` que não aparece, e apague quando terminar.

---

## 6. Domínio próprio

1. Vercel → projeto → **Settings → Domains** → **Add** → `azuosconvida.com.br`
   (e `www.azuosconvida.com.br`, que a Vercel redireciona para o principal).
2. No registrador (Registro.br), aponte como a Vercel pedir na tela: ou os
   nameservers dela, ou um `A` na raiz e um `CNAME` em `www`. A Vercel emite o
   certificado sozinha quando o DNS propaga.
3. Troque `SITE_URL` para `https://azuosconvida.com.br` em Production e redeploy:

   ```bash
   vercel env rm SITE_URL production
   vercel env add SITE_URL production
   vercel --prod
   ```

4. Conferir: `https://azuosconvida.com.br/robots.txt` e `/sitemap.xml` têm que
   citar o domínio novo, não o `*.vercel.app`.

---

## 7. Serviços que precisam do endereço final

### 7.1 Mercado Pago Developers

<https://www.mercadopago.com.br/developers> → **Suas aplicações** → **Criar
aplicação**, com a conta da **Azuos** (não a de um anfitrião: é a aplicação que
pede acesso às contas deles).

1. Produto: **Checkout Pro**. Marque **OAuth**.
2. **Redirect URI** (idêntica à variável, sem barra no fim):

   ```
   https://azuosconvida.com.br/api/mp/callback
   ```

3. **Webhooks** → URL de produção:

   ```
   https://azuosconvida.com.br/api/mp/webhook
   ```

   Evento: **Pagamentos**. Salve e copie a **assinatura secreta** →
   `MP_WEBHOOK_SECRET`.
4. Copie **Client ID** e **Client Secret** → `MP_CLIENT_ID`, `MP_CLIENT_SECRET`.
5. Preencha `MP_REDIRECT_URI` com a mesma URI do passo 2.

> Credenciais de **teste** e de **produção** são diferentes. Para ensaiar o
> fluxo, use as de teste com contas de teste do MP, no ambiente de Preview.

### 7.2 Google OAuth

<https://console.cloud.google.com> → **APIs e Serviços → Credenciais** → **Criar
credenciais → ID do cliente OAuth** → tipo **Aplicativo da Web**.

- **Origens JavaScript autorizadas:** `https://azuosconvida.com.br`
- **URIs de redirecionamento autorizados:**

  ```
  https://azuosconvida.com.br/api/auth/callback/google
  http://localhost:3000/api/auth/callback/google
  ```

Em **Tela de permissão OAuth**, preencha nome do app, e-mail de suporte, logo e
os links de `/termos` e `/privacidade`. Enquanto o app estiver em **Testing**, só
os e-mails da lista de testadores entram — publique a tela antes de abrir para o
público.

Client ID e Client Secret → `AUTH_GOOGLE_ID`, `AUTH_GOOGLE_SECRET`.

### 7.3 Primeiro admin e dados iniciais

Com o `.env.local` apontando para o banco de produção (seção 5):

```bash
npm run usuario -- azuos.org@gmail.com "SENHA" "Felipe"   # ou cadastre-se pelo site
npm run admin   -- azuos.org@gmail.com                    # vira admin da Azuos
```

Depois entre em `/admin`:

- **`/admin/planos`** — digite o preço de cada plano. Enquanto o valor é `null`,
  a landing escreve "Preço a definir" e a tela de publicação não abre pedido
  para aquele tipo de festa. Preço `0` é publicação grátis de verdade.
- **`/admin/ajustes`** — Pix e WhatsApp que recebem o pagamento da publicação. O
  que está no banco manda; as variáveis só semeiam.

O `npm run seed` cria o evento de exemplo `talita-e-kel` — **não rode em
produção**, a menos que você queira esse convite no ar e no sitemap.

Banco que já tinha eventos de antes da publicação paga: rode uma vez
`npm run migrar:publicacao` (idempotente, não tira ninguém do ar).

---

## 8. Checklist de produção

Para rodar na mão depois do `vercel --prod`. Marque de cima para baixo: cada
bloco depende do anterior.

### Infraestrutura
- [ ] `https://azuosconvida.com.br` abre com HTTPS e sem aviso de certificado
- [ ] `www.azuosconvida.com.br` redireciona para o domínio sem `www`
- [ ] `/robots.txt` cita o domínio próprio e bloqueia `/api/`, `/painel/`, `/admin/`, `/previa/`
- [ ] `/sitemap.xml` tem a landing, `/termos`, `/privacidade` e os convites no ar
- [ ] `vercel env ls` não tem nenhuma variável só em Preview que devia estar em Production
- [ ] `git status` limpo: nenhum `.env*` (fora do `.env.example`) e nenhum `.vercel/` commitado
- [ ] Logs da Vercel (**Deployments → Runtime Logs**) sem erro de conexão com o Mongo

### Aparência — igual ao protótipo aprovado
- [ ] `/` com as seções, os planos lidos do banco e o FAQ; nenhum preço inventado
- [ ] `/entrar` e `/cadastrar`: folha estreita, botão Google aparecendo (ou ausente, se as chaves não foram postas)
- [ ] `/painel` com a grade de festas e o botão "Nova festa"
- [ ] `/painel/eventos/novo`: os passos do assistente, rodapé fixo, prévia ao lado
- [ ] Editor `/painel/eventos/{id}`: as seções na lateral, barra inferior no celular
- [ ] `/termos` e `/privacidade` na mesma folha estreita, com o aviso de rascunho
- [ ] Nenhuma caixa com `border: 1px solid` no lugar da superfície com sombra + anel

### Conta e painel
- [ ] Cadastro com e-mail/senha: cria a conta e entra
- [ ] Login com Google: entra e cai no painel
- [ ] Sair e abrir `/painel` direto manda para `/entrar` (middleware)
- [ ] `/admin` responde **404** para uma conta comum (não 403)
- [ ] `/admin` abre para a conta que recebeu `npm run admin`

### Criar e publicar uma festa de verdade
- [ ] Assistente completo: tipo → dados → fotos → presentes → publicar
- [ ] Upload de foto: a imagem sobe para o Blob e aparece na prévia
- [ ] Slug repetido é recusado com mensagem na tela
- [ ] Aba **Recebimento**: salvar a chave Pix (chave inválida é recusada)
- [ ] Sem Pix e sem cartão, a publicação é barrada
- [ ] Pedido de publicação mostra o Pix e o WhatsApp dos Ajustes
- [ ] Admin aprova em `/admin/pedidos` e o convite entra no ar
- [ ] Limite do plano: ao estourar festas publicadas ou presentes, o aviso aparece onde o anfitrião está
- [ ] Tema fora do plano aparece com cadeado e a API recusa a troca

### O convite, no celular de verdade
Abra o link no celular, não só no simulador do navegador.

- [ ] `/{slug}` abre no celular com a largura máxima de 480px, sem rolagem lateral
- [ ] A aparência é a mesma do tema escolhido no editor (capa, fontes, ornamento, contagem regressiva)
- [ ] Convite **sem foto** continua parecendo um convite (capa desenhada e ornamento no lugar da foto)
- [ ] Compartilhar o link no WhatsApp mostra título e imagem do evento (OG)
- [ ] Convite não publicado ou slug inexistente responde 404
- [ ] Confirmação de presença: enviar e ver a resposta na aba **Convidados** do painel
- [ ] CSV de convidados baixa com as respostas

### Presente — Pix direto
- [ ] `/{slug}/presentes` lista os presentes ativos, com os valores do banco
- [ ] Escolher um presente, identificar-se e gerar o QR code
- [ ] **Pagar de verdade um valor baixo** e conferir que caiu na conta do anfitrião
- [ ] "Já fiz o Pix" leva para `/{slug}/obrigado` com a situação certa
- [ ] A linha aparece na aba **Recebidos** como *informado*, com o `txid` do extrato
- [ ] Confirmar na aba Recebidos muda o status e soma nos totais; cancelar devolve a cota
- [ ] Presente com cota esgotada não aceita novo presente

### Presente — Mercado Pago do anfitrião
- [ ] "Conectar Mercado Pago" no painel vai para o MP e volta conectado (OAuth)
- [ ] Um presente pago no Checkout Pro **de verdade**, com valor baixo
- [ ] O dinheiro cai na conta do **anfitrião**, não da Azuos
- [ ] O webhook chega: o `Pagamento` vira *confirmado* sem ninguém mexer
- [ ] `/{slug}/obrigado` mostra confirmado
- [ ] Notificação repetida não duplica o presente (idempotência pelo `mpPaymentId`)
- [ ] Nos logs, nenhuma notificação recusada por assinatura — se recusar, confira `MP_WEBHOOK_SECRET`
- [ ] Desconectar a conta no painel e conferir que o modo volta a indisponível

### Depois do primeiro dia
- [ ] Runtime Logs sem erro recorrente
- [ ] Convite com prazo vencido sai do ar como esperado
- [ ] `npm run conferir:recebimento` não lista festa publicada sem jeito de receber
- [ ] Backup do Atlas ligado (**Database → Backup**)
