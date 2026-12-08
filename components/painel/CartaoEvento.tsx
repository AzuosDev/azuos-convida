/* eslint-disable @next/next/no-img-element */
// Cartão de uma festa na lista do painel.
// A capa mostra a foto do topo quando existe; enquanto não existe, a plataforma
// desenha uma miniatura de convite no papel do tema escolhido — o cartão já
// parece um convite desde o primeiro minuto, sem retângulo cinza.
import Link from "next/link";
import { MiniConvite, PALETA_DO_TEMA, PALETA_DO_TIPO } from "@/components/plataforma/ArteConvite";
import Icone from "@/components/plataforma/Icone";
import type { EventoResumo } from "@/lib/tipos";
import { TIPOS } from "@/lib/tiposEvento";
import s from "./painel.module.css";

export default function CartaoEvento({ evento }: { evento: EventoResumo }) {
  const tipo = TIPOS[evento.tipo];

  return (
    <Link href={`/painel/eventos/${evento.id}`} className={s.cartaoEvento}>
      <span className={s.capaEvento}>
        {evento.fotoTopo ? (
          <img src={evento.fotoTopo} alt="" />
        ) : (
          <MiniConvite
            retrato
            paleta={PALETA_DO_TEMA[evento.tema] ?? PALETA_DO_TIPO[evento.tipo]}
            topo={evento.rotuloTipo}
            nome={evento.nomesAnfitrioes}
            data={evento.dataCurta}
            script={tipo.exemplo.script}
          />
        )}
        <span className={`${s.etiqueta} ${evento.publicado ? s.publicado : ""}`}>
          {evento.publicado && <Icone nome="check" />}
          {evento.status === "aguardando_pagamento" && <Icone nome="relogio" />}
          {evento.rotuloStatus}
        </span>
      </span>

      <span className={s.corpoEvento}>
        <span className={s.nomeEvento}>{evento.nomesAnfitrioes}</span>
        <span className={s.metaEvento}>
          {evento.rotuloTipo}
          {evento.dataLonga ? ` · ${evento.dataLonga}` : " · sem data ainda"}
          <br />
          azuosconvida.com.br/{evento.slug}
        </span>

        <span className={s.numerosEvento}>
          <span>
            <span>Presentes</span>
            <b>{evento.totalPresentes || "—"}</b>
          </span>
          <span>
            <span>Fotos</span>
            <b>{evento.totalFotos ? `${evento.totalFotos} de 3` : "—"}</b>
          </span>
          <span>
            <span>Quando</span>
            <b>{evento.contagem || "—"}</b>
          </span>
        </span>
      </span>
    </Link>
  );
}
