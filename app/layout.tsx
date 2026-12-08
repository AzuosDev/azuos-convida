import type { Metadata } from "next";
import { urlDoSite } from "@/lib/site";
import "./globals.css";

export const metadata: Metadata = {
  metadataBase: new URL(urlDoSite()),
  title: { default: "Azuos Convida", template: "%s" },
  description:
    "Convites digitais com lista de presentes paga por Pix ou cartão, para qualquer evento.",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="pt-BR">
      <body>{children}</body>
    </html>
  );
}
