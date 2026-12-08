// Shell do admin. O middleware já responde 404 para quem não é admin;
// aqui é a segunda trava, feita no servidor contra o banco.
import { notFound } from "next/navigation";
import pa from "@/components/painel/painel.module.css";
import { adminDaSessao } from "@/lib/admin";

export const metadata = { robots: { index: false, follow: false } };

export default async function LayoutAdmin({ children }: { children: React.ReactNode }) {
  if (!(await adminDaSessao())) notFound();
  return <div className={pa.appPagina}>{children}</div>;
}
