// Rota de apoio do middleware: o que ele reescreve para cá responde 404.
// Usada para esconder /admin/* de quem não é da equipe Azuos.
import { notFound } from "next/navigation";

export default function PaginaNaoEncontrada() {
  notFound();
}
