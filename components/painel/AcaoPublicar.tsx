// Atalho para a tela de publicação, no topo do editor.
// Fica sempre no mesmo lugar: o anfitrião nunca precisa procurar onde publica.
// Publicar é pago por festa, então não é mais um botão que liga/desliga — o
// que o botão faz depende da situação do pedido (ver lib/publicacao.ts).
import Link from "next/link";
import Icone from "@/components/plataforma/Icone";
import type { StatusPublicacao } from "@/lib/publicacao";
import s from "./painel.module.css";

const ROTULO: Record<StatusPublicacao, string> = {
  rascunho: "Publicar convite",
  aguardando_pagamento: "Finalizar pagamento",
  publicado: "Publicação",
  expirado: "Renovar convite",
};

export default function AcaoPublicar({
  eventoId,
  status,
}: {
  eventoId: string;
  status: StatusPublicacao;
}) {
  const discreto = status === "publicado";

  return (
    <Link
      href={`/painel/eventos/${eventoId}/publicar`}
      className={`${s.botao} ${s.pequeno} ${discreto ? s.secundario : ""}`}
    >
      {!discreto && <Icone nome="raio" />}
      {ROTULO[status]}
    </Link>
  );
}
