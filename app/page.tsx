import Link from "next/link";
import Foto from "@/components/Foto";
import { IconeCheck, IconeLocal, IconePresente } from "@/components/Icones";
import { evento } from "@/config/evento";

export default function Convite() {
  const rsvp = `https://wa.me/${evento.whatsapp}?text=${encodeURIComponent(evento.mensagemRsvp)}`;

  return (
    <main className="convite">
      <Foto src={evento.fotos.topo} fade="baixo">
        <div className="monograma">
          <span style={{ marginRight: -22 }}>{evento.iniciais[0]}</span>
          {evento.iniciais.slice(1)}
        </div>
      </Foto>

      <section className="secao">
        <p className="caps versiculo">{evento.versiculo}</p>
        <p className="caps">{evento.versiculoRef}</p>

        <p className="caps" style={{ marginTop: 36 }}>{evento.bencao}</p>
        <div className="pais caps">
          <div>{evento.paisNoiva.map((p) => <div key={p}>{p}</div>)}</div>
          <div>{evento.paisNoivo.map((p) => <div key={p}>{p}</div>)}</div>
        </div>
      </section>

      <section className="secao" style={{ paddingTop: 8 }}>
        <h1 className="nomes">
          {evento.noiva}
          <span className="e">e</span>
          {evento.noivo}
        </h1>
        <p className="caps" style={{ marginTop: 14 }}>Convidam para o seu casamento</p>
      </section>

      <Foto src={evento.fotos.meio} fade="ambos" />

      <section className="secao">
        <p className="caps">A realizar-se no dia</p>
        <p className="data">{evento.data}</p>
        <p className="caps">
          {evento.diaSemana}, <span className="hora">{evento.hora}</span> horas
        </p>
        <p className="caps" style={{ marginTop: 26, fontSize: 17 }}>
          {evento.cerimonia.nome}
          <br />
          Recepção - {evento.recepcao.nome}
        </p>
      </section>

      <section className="secao">
        <p className="caps" style={{ fontSize: 13 }}>Clique nos botões abaixo:</p>
        <div className="botoes">
          <a className="botao" href={evento.cerimonia.mapa} target="_blank" rel="noopener">
            <IconeLocal /><span>Localização cerimônia</span>
          </a>
          <a className="botao" href={evento.recepcao.mapa} target="_blank" rel="noopener">
            <IconeLocal /><span>Localização recepção</span>
          </a>
          <a className="botao" href={rsvp} target="_blank" rel="noopener">
            <IconeCheck /><span>Confirmação de presença</span>
          </a>
          <Link className="botao" href="/presentes">
            <IconePresente /><span>Lista de presentes</span>
          </Link>
        </div>
      </section>

      <section className="secao" style={{ paddingBottom: 0 }}>
        <p className="caps" style={{ fontSize: 13 }}>Com carinho,</p>
        <p className="assinatura">{evento.noiva} e {evento.noivo}</p>
      </section>

      <Foto src={evento.fotos.final} fade="cima" />
    </main>
  );
}
