import Link from "next/link";
import { evento } from "@/config/evento";

export default function Obrigado({ searchParams }: { searchParams: { status?: string } }) {
  const pendente = searchParams.status === "pendente";
  return (
    <main className="convite" style={{ display: "flex", flexDirection: "column", justifyContent: "center", padding: 32 }}>
      <h1 className="nomes" style={{ fontSize: 64 }}>Obrigado!</h1>
      <p className="caps" style={{ marginTop: 18 }}>
        {pendente
          ? "Seu pagamento está sendo processado. Assim que for aprovado, o presente chega aos noivos."
          : "Seu presente foi recebido com muito carinho."}
      </p>
      <p className="assinatura" style={{ marginTop: 26, fontSize: 44 }}>{evento.noiva} e {evento.noivo}</p>
      <div className="botoes" style={{ marginTop: 30 }}>
        <Link href="/" className="botao cheio">Voltar ao convite</Link>
      </div>
    </main>
  );
}
