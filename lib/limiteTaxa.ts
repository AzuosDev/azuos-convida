// Limite de requisições por IP nas rotas públicas.
//
// Conta em memória do processo. Na Vercel cada instância tem a sua contagem, e
// instância nova começa do zero — então isto NÃO é uma trava de segurança: é
// um freio contra repetição acidental e contra o script bobo que tenta esgotar
// as cotas dos presentes. A trava de verdade continua sendo a validação no
// servidor (valor, cota, dono do evento).
import { ErroHttp } from "./erro";

type Janela = { contagem: number; expiraEm: number };

const janelas = new Map<string, Janela>();

/** Tira do mapa o que já venceu, para a memória não crescer sem fim. */
function limpar(agora: number) {
  if (janelas.size < 500) return;
  for (const [chave, janela] of janelas) if (janela.expiraEm <= agora) janelas.delete(chave);
}

/** IP de quem chamou, atrás do proxy da Vercel. */
export function ipDaRequisicao(req: Request) {
  const encaminhado = req.headers.get("x-forwarded-for") ?? "";
  const primeiro = encaminhado.split(",")[0]?.trim();
  return primeiro || req.headers.get("x-real-ip")?.trim() || "desconhecido";
}

/**
 * Deixa passar `maximo` chamadas por `segundos` para cada (rota, IP).
 * Lança ErroHttp 429 quando estoura.
 */
export function limitarPorIp(
  req: Request,
  rota: string,
  { maximo, segundos }: { maximo: number; segundos: number }
) {
  const agora = Date.now();
  limpar(agora);

  const chave = `${rota}:${ipDaRequisicao(req)}`;
  const janela = janelas.get(chave);

  if (!janela || janela.expiraEm <= agora) {
    janelas.set(chave, { contagem: 1, expiraEm: agora + segundos * 1000 });
    return;
  }

  janela.contagem += 1;
  if (janela.contagem > maximo)
    throw new ErroHttp(429, "Muitas tentativas seguidas. Espere um minutinho e tente de novo.");
}
