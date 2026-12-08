// Arte de convite desenhada pela plataforma (nenhuma foto necessária).
// Serve aos cartões de evento, à escolha do tipo de festa no assistente e às
// telas de entrar/cadastrar. Não é o convite de verdade: o convite real mora
// em app/(convite)/ com o CSS do tema e nunca é importado aqui.
import type { TipoEvento } from "@/lib/tiposEvento";
import s from "./arteConvite.module.css";

export type Paleta = "creme" | "rosa" | "salvia" | "noite" | "confete" | "minimal";

/** O papel da miniatura, por tema do convite. Mantém o painel e o convite
 *  de verdade falando a mesma língua: o cartão mostra o tema escolhido. */
export const PALETA_DO_TEMA: Record<string, Paleta> = {
  "classico-rosa": "rosa",
  "creme-sereno": "creme",
  salvia: "salvia",
  confete: "confete",
  noite: "noite",
  minimal: "minimal",
};

/** Cada tipo de festa tem um papel que combina com ele, quando ainda não há tema. */
export const PALETA_DO_TIPO: Record<TipoEvento, Paleta> = {
  casamento: "rosa",
  aniversario: "confete",
  "cha-de-bebe": "salvia",
  "cha-de-panela": "creme",
  formatura: "noite",
  festa: "minimal",
};

type MiniProps = {
  paleta: Paleta;
  /** Linha de cima, em caixa alta espaçada. Ex: "Vamos casar" */
  topo?: string;
  nome: string;
  data?: string;
  /** Nome em manuscrita (casamento, chá) ou na serifada (formatura, festa). */
  script?: boolean;
  /** Papel em pé, para a capa 16/9 do cartão de evento. */
  retrato?: boolean;
  /** Tipografia maior, para o palco de escolha de tema no assistente. */
  grande?: boolean;
};

export function MiniConvite({ paleta, topo, nome, data, script, retrato, grande }: MiniProps) {
  return (
    <span
      className={`${s.cena} ${s[paleta]} ${retrato ? s.retrato : ""} ${grande ? s.grande : ""}`}
      aria-hidden="true"
    >
      <span className={s.papel}>
        {topo && <span className={s.topo}>{topo}</span>}
        <span className={`${s.nome} ${script ? s.script : ""}`}>{nome}</span>
        <span className={s.regua} />
        {data && <span className={s.data}>{data}</span>}
      </span>
    </span>
  );
}

/** Folha de convite em tamanho grande, para as telas de entrada. */
export function FolhaConvite({
  topo,
  nome,
  frase,
  dia,
  mes,
  diaSemana,
}: {
  topo: string;
  nome: string;
  frase: string;
  diaSemana: string;
  dia: string;
  mes: string;
}) {
  return (
    <div className={s.folha} aria-hidden="true">
      <span className={s.folhaTopo}>{topo}</span>
      <span className={s.folhaNome}>{nome}</span>
      <span className={s.folhaFrase}>{frase}</span>
      <span className={s.folhaData}>
        {diaSemana} <b>{dia}</b> {mes}
      </span>
    </div>
  );
}
