import type { Metadata } from "next";
import { urlDoSite } from "@/lib/site";
import "./globals.css";

// Layout raiz: só o documento e o reset. Nenhuma cor, fonte ou marca aqui —
// a plataforma se veste em app/(plataforma)/layout.tsx e cada convite se veste
// com o CSS do seu tema em app/(convite)/.
export const metadata: Metadata = {
  metadataBase: new URL(urlDoSite()),
  title: { default: "Azuos Convida", template: "%s" },
  description:
    "Convites digitais com lista de presentes paga por Pix ou cartão, para qualquer evento.",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  // suppressHydrationWarning: o script da plataforma marca data-tema no <html>
  // antes da hidratação, para a tela não piscar na troca claro/escuro.
  return (
    <html lang="pt-BR" suppressHydrationWarning>
      <body>{children}</body>
    </html>
  );
}
