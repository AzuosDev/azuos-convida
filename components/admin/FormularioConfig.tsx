"use client";
// Ajustes gerais da Azuos: WhatsApp, Pix e prazos.
// O que é salvo aqui aparece na tela de publicação do anfitrião — o Pix e o
// nome do recebedor entram direto no BR Code do QR code.
import { useRouter } from "next/navigation";
import { useState } from "react";
import pa from "@/components/painel/painel.module.css";
import { mensagemErro, pedirJson } from "@/lib/clienteApi";
import s from "./admin.module.css";

export type ConfigForm = {
  whatsappAzuos: string;
  chavePixAzuos: string;
  nomeRecebedor: string;
  cidade: string;
  prazoPublicacaoHoras: number;
  diasAposEvento: number;
};

export default function FormularioConfig({ inicial }: { inicial: ConfigForm }) {
  const router = useRouter();
  const [dados, setDados] = useState<ConfigForm>(inicial);
  const [ocupado, setOcupado] = useState(false);
  const [erro, setErro] = useState("");
  const [salvo, setSalvo] = useState(false);

  const mudar = <C extends keyof ConfigForm>(campo: C, valor: ConfigForm[C]) =>
    setDados((antes) => ({ ...antes, [campo]: valor }));

  async function enviar(evento: React.FormEvent) {
    evento.preventDefault();
    setOcupado(true);
    setErro("");
    setSalvo(false);
    try {
      await pedirJson("/api/admin/config", "PATCH", dados);
      setSalvo(true);
      router.refresh();
    } catch (e) {
      setErro(mensagemErro(e));
    } finally {
      setOcupado(false);
    }
  }

  return (
    <form className={s.formPlano} onSubmit={enviar}>
      <label className={pa.campo}>
        <span className={pa.rotulo}>WhatsApp da Azuos</span>
        <input
          type="tel"
          inputMode="tel"
          value={dados.whatsappAzuos}
          onChange={(e) => mudar("whatsappAzuos", e.target.value)}
          placeholder="5588996406673"
        />
        <span className={s.ajudaCampo}>
          É para onde vai o botão "Enviar comprovante no WhatsApp".
        </span>
      </label>

      <label className={pa.campo}>
        <span className={pa.rotulo}>Chave Pix da Azuos</span>
        <input
          value={dados.chavePixAzuos}
          onChange={(e) => mudar("chavePixAzuos", e.target.value)}
          placeholder="e-mail, telefone, CNPJ ou chave aleatória"
        />
        <span className={s.ajudaCampo}>
          Sem chave, o anfitrião não vê o QR code — só o WhatsApp.
        </span>
      </label>

      <div className={s.dupla}>
        <label className={pa.campo}>
          <span className={pa.rotulo}>Nome do recebedor</span>
          <input
            value={dados.nomeRecebedor}
            onChange={(e) => mudar("nomeRecebedor", e.target.value)}
            maxLength={25}
          />
          <span className={s.ajudaCampo}>Até 25 caracteres, como no Pix.</span>
        </label>

        <label className={pa.campo}>
          <span className={pa.rotulo}>Cidade do recebedor</span>
          <input
            value={dados.cidade}
            onChange={(e) => mudar("cidade", e.target.value)}
            maxLength={15}
          />
          <span className={s.ajudaCampo}>Até 15 caracteres.</span>
        </label>
      </div>

      <div className={s.dupla}>
        <label className={pa.campo}>
          <span className={pa.rotulo}>Prazo para publicar (horas)</span>
          <input
            type="number"
            min={1}
            max={240}
            value={dados.prazoPublicacaoHoras}
            onChange={(e) => mudar("prazoPublicacaoHoras", Number(e.target.value))}
          />
          <span className={s.ajudaCampo}>
            O que o anfitrião lê: "publicamos em até X horas após a confirmação".
          </span>
        </label>

        <label className={pa.campo}>
          <span className={pa.rotulo}>Validade depois da festa (dias)</span>
          <input
            type="number"
            min={1}
            max={730}
            value={dados.diasAposEvento}
            onChange={(e) => mudar("diasAposEvento", Number(e.target.value))}
          />
          <span className={s.ajudaCampo}>
            Quanto tempo o convite fica no ar depois da data do evento.
          </span>
        </label>
      </div>

      {erro && <p className={pa.erro}>{erro}</p>}
      {salvo && <p className={pa.sucesso}>Ajustes salvos.</p>}

      <button className={`${pa.botao} ${pa.pequeno}`} disabled={ocupado}>
        {ocupado ? "Salvando..." : "Salvar ajustes"}
      </button>
    </form>
  );
}
