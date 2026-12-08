import Link from "next/link";
import s from "./page.module.css";

// Landing page definitiva entra na Fase 6 do PROMPTS.md.
export default function Inicio() {
  return (
    <main className={s.inicio}>
      <h1 className={s.marca}>Azuos Convida</h1>
      <p className={s.texto}>
        Convites digitais com lista de presentes paga por Pix ou cartão, para casamento,
        aniversário, chá de bebê, chá de panela, formatura e festa.
      </p>
      <p className={s.texto}>
        Cada convite tem o seu próprio endereço: <b>azuosconvida.com.br/seu-evento</b>
      </p>
      <p className={s.texto}>
        <Link href="/cadastrar">
          <b>Criar meu convite</b>
        </Link>{" "}
        · <Link href="/entrar">Entrar</Link>
      </p>
      <p className={s.rodape}>Feito por Azuos Dev</p>
    </main>
  );
}
