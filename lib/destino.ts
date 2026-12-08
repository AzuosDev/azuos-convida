/** Só aceita caminho interno — evita redirecionar o login para fora do site. */
export function destinoSeguro(valor: string | undefined | null, padrao = "/painel") {
  const bruto = String(valor ?? "");
  if (!bruto.startsWith("/") || bruto.startsWith("//")) return padrao;
  return bruto;
}
