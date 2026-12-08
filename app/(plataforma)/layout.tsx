// Layout de TODA a plataforma: landing, /entrar, /cadastrar e /painel/*.
// É o único lugar que carrega styles/plataforma.css e as fontes da marca.
// As páginas do convidado, em app/(convite)/, não passam por aqui.
import "@/components/plataforma/fontes";
import "@/styles/plataforma.css";

// Aplica o tema salvo antes da primeira pintura, para a tela não piscar.
// O padrão é claro: só entra no escuro quem escolheu.
const SCRIPT_TEMA = `
try {
  var e = document.documentElement;
  e.dataset.plataforma = "";
  e.dataset.tema = localStorage.getItem("az-tema") === "escuro" ? "escuro" : "claro";
} catch (_) {
  document.documentElement.dataset.tema = "claro";
}
`;

export default function LayoutPlataforma({ children }: { children: React.ReactNode }) {
  return (
    <>
      <script dangerouslySetInnerHTML={{ __html: SCRIPT_TEMA }} />
      <div className="azPlataforma">{children}</div>
    </>
  );
}
