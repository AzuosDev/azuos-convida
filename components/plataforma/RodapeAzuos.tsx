// Rodapé discreto da plataforma. Só nas telas de app/(plataforma)/ —
// os convites não mostram nada da marca da plataforma.
import LogoAzuosConvida from "./LogoAzuosConvida";
import s from "./logo.module.css";

export default function RodapeAzuos() {
  return (
    <footer className={s.rodape}>
      <LogoAzuosConvida variante="selo" tamanho={20} className={s.rodapeSelo} />
      <p className={s.rodapeTexto}>
        um produto{" "}
        <a href="https://azuosdev.com.br" target="_blank" rel="noopener noreferrer">
          Azuos Dev
        </a>
      </p>
    </footer>
  );
}
