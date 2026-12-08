// sitemap.xml — só o que é público: a landing, as páginas legais e os convites
// que estão de verdade no ar (`conviteNoAr`, em lib/publicacao).
//
// Painel, admin, prévia e /[slug]/obrigado ficam fora: são páginas de quem está
// logado ou de quem acabou de pagar, e já respondem com robots noindex.
import type { MetadataRoute } from "next";
import { conectar } from "@/lib/db";
import { conviteNoAr } from "@/lib/publicacao";
import { urlDoSite } from "@/lib/site";
import Evento from "@/models/Evento";

/** O sitemap é gerado a cada pedido: evento publicado hoje entra hoje. */
export const dynamic = "force-dynamic";
export const revalidate = 0;

const LIMITE_EVENTOS = 5000;

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const site = urlDoSite();

  const fixas: MetadataRoute.Sitemap = [
    { url: `${site}/`, changeFrequency: "weekly", priority: 1 },
    { url: `${site}/termos`, changeFrequency: "yearly", priority: 0.3 },
    { url: `${site}/privacidade`, changeFrequency: "yearly", priority: 0.3 },
  ];

  // Banco fora do ar não derruba o sitemap: ele sai só com as páginas fixas.
  try {
    await conectar();
    const eventos = await Evento.find({ publicado: true })
      .select("slug statusPublicacao publicado bloqueado expiraEm updatedAt")
      .sort({ updatedAt: -1 })
      .limit(LIMITE_EVENTOS)
      .lean();

    const convites: MetadataRoute.Sitemap = eventos
      // `publicado` é só o espelho: a palavra final é a mesma regra do link.
      .filter((evento) => conviteNoAr(evento as Record<string, unknown>))
      .flatMap((evento) => {
        const url = `${site}/${String(evento.slug)}`;
        const lastModified = evento.updatedAt ? new Date(evento.updatedAt) : undefined;
        return [
          { url, lastModified, changeFrequency: "daily" as const, priority: 0.8 },
          {
            url: `${url}/presentes`,
            lastModified,
            changeFrequency: "daily" as const,
            priority: 0.6,
          },
        ];
      });

    return [...fixas, ...convites];
  } catch (erro) {
    console.error("Sitemap:", erro);
    return fixas;
  }
}
