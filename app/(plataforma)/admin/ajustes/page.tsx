// Ajustes gerais da plataforma: WhatsApp e Pix da Azuos, prazo e validade.
import type { Metadata } from "next";
import BarraTopoAdmin from "@/components/admin/BarraTopoAdmin";
import FormularioConfig from "@/components/admin/FormularioConfig";
import s from "@/components/admin/admin.module.css";
import pa from "@/components/painel/painel.module.css";
import RodapeAzuos from "@/components/plataforma/RodapeAzuos";
import { exigirAdmin } from "@/lib/admin";
import { lerConfigGeral } from "@/lib/configGeral";

export const metadata: Metadata = { title: "Ajustes — Admin", robots: { index: false } };
export const dynamic = "force-dynamic";

export default async function PaginaAjustes() {
  const admin = await exigirAdmin();
  const config = await lerConfigGeral();

  return (
    <>
      <BarraTopoAdmin secao="ajustes" nome={(admin.nome || admin.email).split(" ")[0]} />

      <main className={pa.folha}>
        <div className={pa.cabecalhoPagina}>
          <div>
            <h1 className={`${pa.titulo} ${pa.tituloMedio}`}>Ajustes da plataforma</h1>
            <p className={pa.subtitulo}>
              O anfitrião vê estes dados na hora de publicar: o Pix para pagar, o WhatsApp para
              mandar o comprovante e o prazo que a Azuos promete.
            </p>
          </div>
        </div>

        <div className={s.secao}>
          <FormularioConfig inicial={config} />
        </div>

        <p className={pa.notaRoxa}>
          Mudar a validade <b>não</b> mexe nos convites já publicados: cada um guarda a data que
          valia quando entrou no ar. Para esticar um convite específico, use o botão{" "}
          <b>Estender validade</b> na lista de eventos.
        </p>
      </main>

      <RodapeAzuos />
    </>
  );
}
