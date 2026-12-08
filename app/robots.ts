// robots.txt — o que o buscador pode ler.
//
// Público: a landing, as páginas legais e os convites publicados. Fora:
// painel, admin, API, prévia e a página de obrigado (que é de quem acabou de
// presentear, não de busca).
import type { MetadataRoute } from "next";
import { urlDoSite } from "@/lib/site";

export default function robots(): MetadataRoute.Robots {
  const site = urlDoSite();

  return {
    rules: [
      {
        userAgent: "*",
        allow: "/",
        disallow: ["/api/", "/painel/", "/admin/", "/previa/", "/nao-encontrado"],
      },
    ],
    sitemap: `${site}/sitemap.xml`,
  };
}
