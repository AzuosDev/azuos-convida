// Envio de e-mail — ponto preparado, sem provedor ainda.
//
// A plataforma não tem serviço de e-mail configurado nesta fase. Em vez de
// espalhar `TODO` pelo código, todo aviso passa por aqui: hoje a mensagem vai
// para o log do servidor; quando o provedor entrar (Resend, SES…), é só
// implementar `enviar` e nada mais muda.
export type Mensagem = {
  para: string;
  assunto: string;
  /** Texto puro — o HTML entra junto com o provedor. */
  texto: string;
};

export const emailAtivo = Boolean(process.env.EMAIL_REMETENTE && process.env.EMAIL_API_KEY);

export async function enviarEmail(mensagem: Mensagem) {
  if (!mensagem.para) return false;

  if (!emailAtivo) {
    console.info(
      `[e-mail não enviado: provedor não configurado] para=${mensagem.para} assunto="${mensagem.assunto}"`
    );
    return false;
  }

  // Aqui entra a chamada ao provedor quando ele for contratado.
  console.info(`[e-mail] para=${mensagem.para} assunto="${mensagem.assunto}"`);
  return true;
}

/** Aviso ao anfitrião de que o convite entrou no ar. */
export function avisoConvitePublicado({
  nome,
  titulo,
  url,
  validade,
}: {
  nome: string;
  titulo: string;
  url: string;
  validade: string;
}): Mensagem["texto"] {
  const primeiro = (nome || "").split(" ")[0];
  return [
    `Oi${primeiro ? `, ${primeiro}` : ""}!`,
    "",
    `O seu convite "${titulo}" está no ar 🎉`,
    url,
    validade ? `Ele fica disponível até ${validade}.` : "",
    "",
    "Agora é só compartilhar o link com os convidados.",
    "— Equipe Azuos Convida",
  ]
    .filter((linha) => linha !== undefined)
    .join("\n");
}
