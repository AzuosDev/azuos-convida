import type { Metadata } from "next";
import "@fontsource/cormorant-garamond/400.css";
import "@fontsource/cormorant-garamond/500.css";
import "@fontsource/cormorant-garamond/600.css";
import "@fontsource/great-vibes/400.css";
import { evento, nomesCasal } from "@/config/evento";
import "./globals.css";

export const metadata: Metadata = {
  title: `Casamento ${nomesCasal}`,
  description: `${nomesCasal} convidam para o seu casamento — ${evento.data.replace(/ \| /g, "/")}`,
  openGraph: {
    title: `Casamento ${nomesCasal}`,
    description: "Você é nosso convidado especial 💕",
    images: evento.fotos.topo ? [evento.fotos.topo] : [],
  },
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="pt-BR">
      <body>{children}</body>
    </html>
  );
}
