"use client";
// Campos do evento. Quais aparecem depende do tipo — a regra está em lib/tiposEvento.ts.
import { MODOS_RSVP, ROTULO_MODO_RSVP } from "@/lib/rsvp";
import type { FormularioEvento, GrupoFamiliaForm } from "@/lib/tipos";
import { rotuloCampo, temCampo, TIPOS, type CampoExtra } from "@/lib/tiposEvento";
import s from "./painel.module.css";

type Props = {
  valor: FormularioEvento;
  onChange: (valor: FormularioEvento) => void;
  /** O assistente cuida dos presentes em outro passo. */
  mostrarPagamento?: boolean;
};

export default function CamposEvento({ valor, onChange, mostrarPagamento = true }: Props) {
  const definicao = TIPOS[valor.tipo];
  const usa = (campo: CampoExtra) => temCampo(valor.tipo, campo);
  const rotulo = (campo: CampoExtra) => rotuloCampo(valor.tipo, campo);
  const mudar = (parcial: Partial<FormularioEvento>) => onChange({ ...valor, ...parcial });

  const mudarNome = (indice: number, texto: string) => {
    const nomes = [...valor.anfitrioes];
    while (nomes.length <= indice) nomes.push("");
    nomes[indice] = texto;
    mudar({ anfitrioes: nomes });
  };

  const mudarGrupo = (chave: "grupo1" | "grupo2", parcial: Partial<GrupoFamiliaForm>) =>
    mudar({
      familia: { ...valor.familia, [chave]: { ...valor.familia[chave], ...parcial } },
    });

  const temTextos = usa("versiculo") || usa("bencao") || usa("familia");

  return (
    <div className={s.campos}>
      <fieldset className={s.grupo}>
        <legend>Quem convida</legend>

        <div className={s.campo}>
          <label>{definicao.rotuloAnfitrioes}</label>
          {Array.from({ length: definicao.maxAnfitrioes }).map((_, i) => (
            <input
              key={i}
              value={valor.anfitrioes[i] ?? ""}
              placeholder={i === 0 ? "Primeiro nome" : "Segundo nome (opcional)"}
              onChange={(e) => mudarNome(i, e.target.value)}
            />
          ))}
          <p className={s.ajuda}>{definicao.ajudaAnfitrioes}</p>
        </div>

        {usa("iniciais") && (
          <div className={s.campo}>
            <label>{rotulo("iniciais")}</label>
            <input
              maxLength={4}
              value={valor.iniciais}
              placeholder="Ex: TK"
              onChange={(e) => mudar({ iniciais: e.target.value.toUpperCase() })}
            />
            <p className={s.ajuda}>Aparece sobre a primeira foto do convite.</p>
          </div>
        )}

        {usa("idade") && (
          <div className={s.campo}>
            <label>{rotulo("idade")}</label>
            <input
              inputMode="numeric"
              value={valor.idade}
              placeholder="Ex: 30"
              onChange={(e) => mudar({ idade: e.target.value.replace(/\D/g, "").slice(0, 3) })}
            />
          </div>
        )}

        {usa("homenageado") && (
          <div className={s.campo}>
            <label>{rotulo("homenageado")}</label>
            <input
              value={valor.homenageado}
              placeholder="Ex: Lia"
              onChange={(e) => mudar({ homenageado: e.target.value })}
            />
          </div>
        )}

        {usa("instituicao") && (
          <div className={s.campo}>
            <label>{rotulo("instituicao")}</label>
            <input
              value={valor.instituicao}
              placeholder="Ex: Engenharia Civil — UFC"
              onChange={(e) => mudar({ instituicao: e.target.value })}
            />
          </div>
        )}

        <div className={s.campo}>
          <label>Título do convite (opcional)</label>
          <input
            value={valor.titulo}
            placeholder={`Ex: ${definicao.rotulo} ${valor.anfitrioes.filter(Boolean).join(" e ") || "..."}`}
            onChange={(e) => mudar({ titulo: e.target.value })}
          />
          <p className={s.ajuda}>É o texto que aparece ao compartilhar o link no WhatsApp.</p>
        </div>
      </fieldset>

      <fieldset className={s.grupo}>
        <legend>Quando e onde</legend>

        <div className={s.campo}>
          <label>Data e hora</label>
          <input
            type="datetime-local"
            value={valor.data}
            onChange={(e) => mudar({ data: e.target.value })}
          />
          <p className={s.ajuda}>Horário de Brasília.</p>
        </div>

        <div className={s.campo}>
          <label>Local principal</label>
          <input
            value={valor.localPrincipal.nome}
            placeholder="Ex: Capela São José"
            onChange={(e) =>
              mudar({ localPrincipal: { ...valor.localPrincipal, nome: e.target.value } })
            }
          />
        </div>

        <div className={s.campo}>
          <label>Link do mapa (opcional)</label>
          <input
            value={valor.localPrincipal.mapa}
            placeholder="https://maps.app.goo.gl/..."
            onChange={(e) =>
              mudar({ localPrincipal: { ...valor.localPrincipal, mapa: e.target.value } })
            }
          />
        </div>

        {usa("localSecundario") && (
          <>
            <div className={s.campo}>
              <label>{rotulo("localSecundario")}</label>
              <input
                value={valor.localSecundario.nome}
                placeholder="Ex: Santa Rosa Clube"
                onChange={(e) =>
                  mudar({ localSecundario: { ...valor.localSecundario, nome: e.target.value } })
                }
              />
            </div>
            <div className={s.campo}>
              <label>Link do mapa da recepção (opcional)</label>
              <input
                value={valor.localSecundario.mapa}
                placeholder="https://maps.app.goo.gl/..."
                onChange={(e) =>
                  mudar({ localSecundario: { ...valor.localSecundario, mapa: e.target.value } })
                }
              />
            </div>
          </>
        )}
      </fieldset>

      <fieldset className={s.grupo}>
        <legend>Confirmação de presença</legend>
        <p className={s.ajuda}>
          O convite pode receber a confirmação num formulário dentro dele, levar o convidado para
          a sua conversa no WhatsApp, ou os dois. Quem responde pelo formulário aparece na seção
          Confirmações.
        </p>

        <div className={s.duas}>
          <div className={s.campo}>
            <label htmlFor="modo-rsvp">Como o convidado confirma</label>
            <select
              id="modo-rsvp"
              value={valor.modoRsvp}
              onChange={(e) =>
                mudar({ modoRsvp: e.target.value as FormularioEvento["modoRsvp"] })
              }
            >
              {MODOS_RSVP.map((modo) => (
                <option key={modo} value={modo}>
                  {ROTULO_MODO_RSVP[modo]}
                </option>
              ))}
            </select>
          </div>

          <div className={s.campo}>
            <label htmlFor="prazo-rsvp">Confirmar até (opcional)</label>
            <input
              id="prazo-rsvp"
              type="date"
              value={valor.rsvpPrazo}
              onChange={(e) => mudar({ rsvpPrazo: e.target.value })}
            />
            <p className={s.ajuda}>Passada essa data, o convite para de aceitar confirmação.</p>
          </div>
        </div>

        {valor.modoRsvp !== "formulario" && (
          <>
            <div className={s.campo}>
              <label htmlFor="whatsapp-rsvp">Seu WhatsApp para confirmar</label>
              <input
                id="whatsapp-rsvp"
                inputMode="numeric"
                value={valor.whatsappRsvp}
                placeholder="5588999999999"
                onChange={(e) => mudar({ whatsappRsvp: e.target.value.replace(/\D/g, "") })}
              />
              <p className={s.ajuda}>
                DDI + DDD + número, só dígitos. Vazio esconde o botão do WhatsApp.
              </p>
            </div>
            <div className={s.campo}>
              <label htmlFor="mensagem-rsvp">Mensagem pronta do convidado</label>
              <textarea
                id="mensagem-rsvp"
                rows={3}
                maxLength={240}
                value={valor.mensagemRsvp}
                placeholder="Olá! Quero confirmar presença..."
                onChange={(e) => mudar({ mensagemRsvp: e.target.value })}
              />
            </div>
          </>
        )}
      </fieldset>

      {temTextos && (
        <fieldset className={s.grupo}>
          <legend>Textos do convite</legend>
          <p className={s.ajuda}>Cada seção só aparece no convite se estiver preenchida.</p>

          {usa("versiculo") && (
            <>
              <div className={s.campo}>
                <label>{rotulo("versiculo")}</label>
                <textarea
                  rows={3}
                  value={valor.versiculo}
                  onChange={(e) => mudar({ versiculo: e.target.value })}
                />
              </div>
              <div className={s.campo}>
                <label>Referência</label>
                <input
                  value={valor.versiculoRef}
                  placeholder="Ex: Mateus 19:6"
                  onChange={(e) => mudar({ versiculoRef: e.target.value })}
                />
              </div>
            </>
          )}

          {usa("bencao") && (
            <div className={s.campo}>
              <label>{rotulo("bencao")}</label>
              <input
                value={valor.bencao}
                placeholder="Ex: Com a bênção de Deus e de seus pais"
                onChange={(e) => mudar({ bencao: e.target.value })}
              />
            </div>
          )}

          {usa("familia") &&
            (["grupo1", "grupo2"] as const).map((chave, i) => (
              <div className={s.campo} key={chave}>
                <label>{definicao.rotulosFamilia[i]}</label>
                <input
                  value={valor.familia[chave].titulo}
                  placeholder={`Título (ex: ${definicao.rotulosFamilia[i]})`}
                  onChange={(e) => mudarGrupo(chave, { titulo: e.target.value })}
                />
                <textarea
                  rows={2}
                  value={valor.familia[chave].nomes.join("\n")}
                  placeholder="Um nome por linha"
                  onChange={(e) => mudarGrupo(chave, { nomes: e.target.value.split("\n") })}
                />
              </div>
            ))}
        </fieldset>
      )}

      {mostrarPagamento && (
        <fieldset className={s.grupo}>
          <legend>Presentes e pagamento</legend>

          <label className={s.marcavel}>
            <input
              type="checkbox"
              checked={valor.valorLivre.ativo}
              onChange={(e) =>
                mudar({ valorLivre: { ...valor.valorLivre, ativo: e.target.checked } })
              }
            />
            <span>Deixar o convidado escolher o valor</span>
          </label>

          {valor.valorLivre.ativo && (
            <div className={s.campo}>
              <label>Valor mínimo (R$)</label>
              <input
                inputMode="numeric"
                value={String(valor.valorLivre.minimo)}
                onChange={(e) =>
                  mudar({
                    valorLivre: {
                      ...valor.valorLivre,
                      minimo: Number(e.target.value.replace(/\D/g, "")) || 0,
                    },
                  })
                }
              />
            </div>
          )}

          <div className={s.campo}>
            <label>Acréscimo repassado ao convidado (%)</label>
            <input
              inputMode="numeric"
              value={String(valor.acrescimoPercentual)}
              onChange={(e) =>
                mudar({
                  acrescimoPercentual: Math.min(
                    30,
                    Number(e.target.value.replace(/\D/g, "")) || 0
                  ),
                })
              }
            />
            <p className={s.ajuda}>
              Cobre a taxa do Mercado Pago. Com 0%, a taxa sai do valor que você recebe.
            </p>
          </div>
        </fieldset>
      )}
    </div>
  );
}
