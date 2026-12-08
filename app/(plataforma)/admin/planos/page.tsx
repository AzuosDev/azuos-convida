// Planos e preços. O que é salvo aqui vale na landing e nas regras de limite.
import type { Metadata } from "next";
import BarraTopoAdmin from "@/components/admin/BarraTopoAdmin";
import FormularioPlano from "@/components/admin/FormularioPlano";
import s from "@/components/admin/admin.module.css";
import pa from "@/components/painel/painel.module.css";
import RodapeAzuos from "@/components/plataforma/RodapeAzuos";
import { exigirAdmin } from "@/lib/admin";
import { listarPlanos } from "@/lib/planos";

export const metadata: Metadata = { title: "Planos e preços — Admin", robots: { index: false } };
export const dynamic = "force-dynamic";

export default async function PaginaPlanos() {
  const admin = await exigirAdmin();
  const planos = await listarPlanos();

  return (
    <>
      <BarraTopoAdmin secao="planos" nome={(admin.nome || admin.email).split(" ")[0]} />

      <main className={`${pa.folha} ${pa.folhaLarga}`}>
        <div className={pa.cabecalhoPagina}>
          <div>
            <h1 className={`${pa.titulo} ${pa.tituloMedio}`}>Planos e preços</h1>
            <p className={pa.subtitulo}>
              Estes valores são a fonte única: a landing mostra o que estiver aqui e as rotas do
              painel usam estes limites.
            </p>
          </div>
        </div>

        <div className={s.planos}>
          {planos.map((plano) => (
            <FormularioPlano key={plano.chave} plano={plano} />
          ))}
        </div>

        <p className={pa.notaRoxa}>
          O plano da conta (Grátis ou Pro) fica em cada anfitrião. Enquanto a cobrança por evento
          não entra, uma conta Pro recebe os limites do plano pago mais completo — hoje, Casamento.
        </p>
      </main>

      <RodapeAzuos />
    </>
  );
}
