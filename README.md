# Convite de casamento + Lista de presentes (Pix/Cartão)

Next.js 14. O convidado abre o link, vê o convite, escolhe o presente e paga por **Pix ou cartão** no Mercado Pago. O dinheiro cai **direto na conta Mercado Pago dos noivos**.

## Para cada casal
1. Editar `config/evento.ts` (nomes, pais, data, locais, WhatsApp, presentes e valores).
2. Colocar as fotos em `public/fotos/` (`foto1.jpg`, `foto2.jpg`, `foto3.jpg`). Fotos dos presentes em `public/presentes/` (opcional).
3. Noivos criam/usam conta Mercado Pago **com chave Pix cadastrada** e pegam o **Access Token de produção**:
   mercadopago.com.br/developers/panel → Criar aplicação (Checkout Pro) → Credenciais de produção.
4. Na Vercel, variáveis de ambiente:
   - `MP_ACCESS_TOKEN` = token dos noivos
   - `SITE_URL` = URL final (ex: `https://talitaekel.vercel.app`)
5. Deploy. Link a enviar: a URL do site.

## Rodar local
```
npm install
cp .env.example .env.local   # pode usar token TEST- para testar
npm run dev
```

## Onde os noivos veem os presentes
No app/site do Mercado Pago: cada pagamento mostra o presente, o nome do convidado e o recado.

## Taxas
Cobradas pelo Mercado Pago na conta dos noivos. Para repassar ao convidado, use `acrescimoPercentual` no config.
