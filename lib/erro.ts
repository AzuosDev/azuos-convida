/** Erro com status HTTP, lançado pela validação e traduzido em JSON pelas rotas. */
export class ErroHttp extends Error {
  constructor(
    readonly status: number,
    mensagem: string
  ) {
    super(mensagem);
  }
}
