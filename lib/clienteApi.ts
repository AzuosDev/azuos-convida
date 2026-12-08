// Chamadas do painel às rotas de API, com mensagem de erro legível.
export async function pedirJson<T = unknown>(
  url: string,
  metodo: "POST" | "PATCH" | "PUT" | "DELETE" | "GET" = "POST",
  corpo?: unknown
): Promise<T> {
  const resposta = await fetch(url, {
    method: metodo,
    headers: corpo === undefined ? undefined : { "Content-Type": "application/json" },
    body: corpo === undefined ? undefined : JSON.stringify(corpo),
  });
  const dados = (await resposta.json().catch(() => ({}))) as Record<string, unknown>;
  if (!resposta.ok) throw new Error(String(dados.erro || "Não foi possível concluir. Tente de novo."));
  return dados as T;
}

export const mensagemErro = (e: unknown) =>
  e instanceof Error ? e.message : "Erro inesperado. Tente de novo.";
