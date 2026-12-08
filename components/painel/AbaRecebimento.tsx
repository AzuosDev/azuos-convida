"use client";
// Seção "Recebimento": onde o dinheiro do presente cai.
//
// O Azuos Convida não fica no meio do caminho: o Pix vai direto para a chave
// do anfitrião, sem taxa, e o cartão é um link de pagamento dele. Por isso a
// chave é validada no servidor (ver lib/chavePix.ts) — chave errada não dá
// erro em lugar nenhum, o convidado só paga para outra pessoa.
import { useRouter } from "next/navigation";
import { useState } from "react";
import Icone from "@/components/plataforma/Icone";
import { mensagemErro, pedirJson } from "@/lib/clienteApi";
import {
  EXEMPLO_CHAVE_PIX,
  ROTULO_CHAVE_PIX,
  TIPOS_CHAVE_PIX,
  type TipoChavePix,
} from "@/lib/chavePix";
import type { FormularioRecebimento } from "@/lib/tipos";
import type { ModoCartao } from "@/lib/cartao";
import s from "./painel.module.css";

const MODOS: { modo: ModoCartao; rotulo: string }[] = [
  { modo: "nenhum", rotulo: "Não aceitar cartão (só Pix)" },
  { modo: "link", rotulo: "Meu link de pagamento" },
  { modo: "mercadopago", rotulo: "Mercado Pago pela Azuos (em breve)" },
];

export default function AbaRecebimento({
  eventoId,
  recebimento: iniciais,
}: {
  eventoId: string;
  recebimento: FormularioRecebimento;
}) {
  const router = useRouter();
  const [valor, setValor] = useState(iniciais);
  const [ocupado, setOcupado] = useState(false);
  const [erro, setErro] = useState("");
  const [salvo, setSalvo] = useState(false);

  const mudarPix = (parcial: Partial<FormularioRecebimento["pix"]>) => {
    setValor({ ...valor, pix: { ...valor.pix, ...parcial } });
    setSalvo(false);
  };

  const mudarCartao = (parcial: Partial<FormularioRecebimento["cartao"]>) => {
    setValor({ ...valor, cartao: { ...valor.cartao, ...parcial } });
    setSalvo(false);
  };

  const pixPronto = Boolean(valor.pix.chave && valor.pix.nomeRecebedor && valor.pix.cidade);
  const cartaoPronto = valor.cartao.modo === "link" && /^https:\/\//i.test(valor.cartao.link);

  async function salvar() {
    setOcupado(true);
    setErro("");
    setSalvo(false);
    try {
      await pedirJson(`/api/painel/eventos/${eventoId}`, "PATCH", { recebimento: valor });
      setSalvo(true);
      router.refresh();
    } catch (e) {
      setErro(mensagemErro(e));
    } finally {
      setOcupado(false);
    }
  }

  return (
    <div className={s.campos}>
      {erro && (
        <p className={s.erro} role="alert">
          {erro}
        </p>
      )}
      {salvo && <p className={s.sucesso}>Recebimento salvo.</p>}

      {!pixPronto && !cartaoPronto && (
        <p className={s.aviso}>
          Configure o Pix (ou um link de cartão) para publicar o convite. Sem isso o convidado vê
          a lista, mas não tem como presentear.
        </p>
      )}

      <fieldset className={s.grupo}>
        <legend>Pix — o dinheiro cai na sua conta, sem taxa</legend>

        <div className={s.campo}>
          <label htmlFor="tipo-chave">Tipo da chave Pix</label>
          <select
            id="tipo-chave"
            value={valor.pix.tipoChave}
            onChange={(e) => mudarPix({ tipoChave: e.target.value as TipoChavePix, chave: "" })}
          >
            {TIPOS_CHAVE_PIX.map((tipo) => (
              <option key={tipo} value={tipo}>
                {ROTULO_CHAVE_PIX[tipo]}
              </option>
            ))}
          </select>
        </div>

        <div className={s.campo}>
          <label htmlFor="chave-pix">Chave Pix</label>
          <input
            id="chave-pix"
            value={valor.pix.chave}
            placeholder={EXEMPLO_CHAVE_PIX[valor.pix.tipoChave]}
            onChange={(e) => mudarPix({ chave: e.target.value })}
          />
          <p className={s.ajuda}>
            Copie do app do seu banco. Confira com calma: o convidado paga exatamente para esta
            chave, e o dinheiro não passa pela Azuos.
          </p>
        </div>

        <div className={s.duas}>
          <div className={s.campo}>
            <label htmlFor="nome-recebedor">Nome de quem recebe</label>
            <input
              id="nome-recebedor"
              maxLength={60}
              value={valor.pix.nomeRecebedor}
              placeholder="Ex: Talita Souza"
              onChange={(e) => mudarPix({ nomeRecebedor: e.target.value })}
            />
          </div>

          <div className={s.campo}>
            <label htmlFor="cidade-recebedor">Cidade</label>
            <input
              id="cidade-recebedor"
              maxLength={40}
              value={valor.pix.cidade}
              placeholder="Ex: Fortaleza"
              onChange={(e) => mudarPix({ cidade: e.target.value })}
            />
          </div>
        </div>

        <p className={s.ajuda}>
          Nome e cidade aparecem no app do banco do convidado quando ele lê o QR code — é assim
          que ele confere que está pagando para a pessoa certa. No QR cabem 25 letras no nome e 15
          na cidade.
        </p>

        {pixPronto && (
          <p className={s.sucesso}>
            <Icone nome="pix" /> Pix pronto para receber.
          </p>
        )}
      </fieldset>

      <fieldset className={s.grupo}>
        <legend>Cartão (opcional)</legend>

        <div className={s.campo}>
          <label htmlFor="modo-cartao">Como você aceita cartão</label>
          <select
            id="modo-cartao"
            value={valor.cartao.modo}
            onChange={(e) => mudarCartao({ modo: e.target.value as ModoCartao })}
          >
            {MODOS.map(({ modo, rotulo }) => (
              <option key={modo} value={modo}>
                {rotulo}
              </option>
            ))}
          </select>
        </div>

        {valor.cartao.modo === "link" && (
          <div className={s.campo}>
            <label htmlFor="link-cartao">Link de pagamento</label>
            <input
              id="link-cartao"
              type="url"
              inputMode="url"
              value={valor.cartao.link}
              placeholder="https://mpago.la/..."
              onChange={(e) => mudarCartao({ link: e.target.value })}
            />
            <p className={s.ajuda}>
              Crie um link de pagamento no Mercado Pago, InfinitePay, PagBank ou no seu banco e
              cole aqui. O convidado abre esse link e digita o valor do presente, que a gente
              mostra na tela.
            </p>
          </div>
        )}

        {valor.cartao.modo === "mercadopago" && (
          <p className={s.aviso}>
            Receber no cartão pela Azuos (sua conta Mercado Pago conectada) é a próxima etapa do
            produto. Enquanto isso, use o seu próprio link de pagamento ou deixe só o Pix.
          </p>
        )}

        {valor.cartao.modo !== "nenhum" && (
          <>
            <label className={s.marcavel}>
              <input
                type="checkbox"
                checked={valor.cartao.repassarTaxa}
                onChange={(e) => mudarCartao({ repassarTaxa: e.target.checked })}
              />
              <span>Somar a taxa do cartão ao valor do presente</span>
            </label>

            {valor.cartao.repassarTaxa && (
              <div className={s.campo}>
                <label htmlFor="taxa-cartao">Taxa do cartão (%)</label>
                <input
                  id="taxa-cartao"
                  inputMode="numeric"
                  value={String(valor.cartao.taxaPercentual)}
                  onChange={(e) =>
                    mudarCartao({
                      taxaPercentual: Math.min(30, Number(e.target.value.replace(/\D/g, "")) || 0),
                    })
                  }
                />
                <p className={s.ajuda}>
                  O acréscimo aparece só no cartão. Quem paga no Pix continua pagando o valor
                  cheio do presente, sem nada em cima.
                </p>
              </div>
            )}
          </>
        )}
      </fieldset>

      <div className={s.acoes}>
        <button type="button" className={s.botao} disabled={ocupado} onClick={salvar}>
          {ocupado ? "Salvando..." : "Salvar recebimento"}
        </button>
      </div>
    </div>
  );
}
