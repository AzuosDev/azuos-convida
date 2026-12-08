# -*- coding: utf-8 -*-
"""Gera public/og-plataforma.png — a imagem de compartilhamento da PLATAFORMA.

Desenha o selo do Azuos Convida (envelope + coração) e o nome na fonte Outfit,
com as cores de styles/plataforma.css. Os convites NAO usam esta imagem: cada
evento monta a propria OG em lib/metadata.ts a partir das fotos do convite.

Rodar quando a logo ou a paleta mudarem:
    python scripts/gerar-og.py
Precisa apenas de Pillow. As fontes saem de node_modules/@fontsource.
"""
import math
import os
from PIL import Image, ImageDraw, ImageFont

RAIZ = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
SAIDA = os.path.join(RAIZ, "public", "og-plataforma.png")

L, A = 1200, 630          # tamanho final da OG
S = 3                     # supersampling, para as bordas sairem lisas

# Paleta (espelha styles/plataforma.css, modo claro)
CENA = (236, 228, 255)
PAPEL = (248, 246, 252)
BRANCO = (255, 255, 255)
PRIMARIA = (109, 40, 217)
DESTAQUE = (139, 92, 246)
DESTAQUE_CLARO = (167, 139, 250)
TEXTO = (22, 14, 38)
CORPO = (72, 63, 94)
BORDA_FORTE = (212, 198, 250)


def fonte(familia, peso, tamanho):
    caminho = os.path.join(
        RAIZ, "node_modules", "@fontsource", familia, "files",
        "%s-latin-%d-normal.woff" % (familia, peso),
    )
    return ImageFont.truetype(caminho, tamanho * S)


def fundo():
    """Degrade diagonal cena -> papel -> branco, com brilho roxo no topo."""
    base = Image.new("RGB", (L * S, A * S), BRANCO)
    px = Image.new("RGB", (L, A))
    d = ImageDraw.Draw(px)
    for y in range(A):
        for_x = y / A
        for x in range(0, L, 8):
            t = min(1.0, (for_x * 0.75) + (x / L) * 0.25)
            if t < 0.55:
                k = t / 0.55
                cor = tuple(round(CENA[i] + (PAPEL[i] - CENA[i]) * k) for i in range(3))
            else:
                k = (t - 0.55) / 0.45
                cor = tuple(round(PAPEL[i] + (BRANCO[i] - PAPEL[i]) * k) for i in range(3))
            d.rectangle([x, y, x + 8, y], fill=cor)
    base.paste(px.resize((L * S, A * S), Image.BICUBIC), (0, 0))

    # brilho radial roxo, suave, atras do selo
    mascara = Image.radial_gradient("L").resize((L * S, int(A * S * 0.9)), Image.BICUBIC)
    mascara = Image.eval(mascara, lambda v: max(0, 52 - v * 52 // 255))
    brilho = Image.new("RGB", mascara.size, DESTAQUE)
    base.paste(brilho, (0, -int(A * S * 0.45)), mascara)
    return base


def coracao(pontos_x, pontos_y, largura, topo):
    """Curva classica do coracao, normalizada para a largura/topo pedidos."""
    pts = []
    for i in range(241):
        t = i * 2 * math.pi / 240
        x = 16 * math.sin(t) ** 3
        y = -(13 * math.cos(t) - 5 * math.cos(2 * t)
              - 2 * math.cos(3 * t) - math.cos(4 * t))
        pts.append((x, y))
    xs = [p[0] for p in pts]
    ys = [p[1] for p in pts]
    k = largura / (max(xs) - min(xs))
    cx = (max(xs) + min(xs)) / 2
    return [(pontos_x + (x - cx) * k, pontos_y + topo + (y - min(ys)) * k) for x, y in pts]


def selo(d, cx, topo, altura):
    """Envelope com coracao. Coordenadas na viewBox 44x40 da logo."""
    k = altura / 40.0
    x0 = cx - 22 * k

    def P(x, y):
        return (x0 + x * k, topo + y * k)

    def R(r):
        return r * k

    # confete
    for (ex, ey, er) in ((6.5, 6, 1.8), (38, 8.5, 1.3)):
        c = P(ex, ey)
        d.ellipse([c[0] - R(er), c[1] - R(er), c[0] + R(er), c[1] + R(er)], fill=DESTAQUE_CLARO)
    d.line([P(34.5, 2.2), P(36.3, 4.0)], fill=DESTAQUE_CLARO, width=max(1, int(R(2))))

    # corpo do envelope
    d.rounded_rectangle([P(3, 10), P(41, 37)], radius=R(7.5),
                        fill=CENA, outline=PRIMARIA, width=max(1, int(R(2.1))))

    # aba fechada
    d.line([P(4.4, 12.1), P(22, 24.2), P(39.6, 12.1)],
           fill=PRIMARIA, width=max(1, int(R(2.1))), joint="curve")

    # coracao: halo no tom do papel e depois o preenchimento
    pts = coracao(cx, topo, 13.5 * k, 2.2 * k)
    d.line(pts + [pts[0]], fill=CENA, width=max(1, int(R(4.5))), joint="curve")
    d.polygon(pts, fill=DESTAQUE)


def centrado(d, texto, fnt, y, cor):
    larg = d.textlength(texto, font=fnt)
    d.text(((L * S - larg) / 2, y * S), texto, font=fnt, fill=cor)
    return larg


def main():
    img = fundo()
    d = ImageDraw.Draw(img)

    selo(d, L * S / 2, 72 * S, 128 * S)

    # nome da marca: "Azuos" medio + "Convida" forte em roxo
    f_az = fonte("outfit", 500, 76)
    f_cv = fonte("outfit", 700, 76)
    l_az = d.textlength("Azuos ", font=f_az)
    l_cv = d.textlength("Convida", font=f_cv)
    x = (L * S - (l_az + l_cv)) / 2
    d.text((x, 252 * S), "Azuos ", font=f_az, fill=TEXTO)
    d.text((x + l_az, 252 * S), "Convida", font=f_cv, fill=PRIMARIA)

    f_sub = fonte("poppins", 400, 34)
    centrado(d, "Convite digital com lista de presentes", f_sub, 380, CORPO)
    centrado(d, "paga por Pix ou cartão", f_sub, 428, CORPO)

    # pilula com o endereco
    f_url = fonte("poppins", 500, 27)
    texto = "azuosconvida.com.br/seu-evento"
    lu = d.textlength(texto, font=f_url)
    pad_x, pad_y, y = 34 * S, 15 * S, 508 * S
    alt = 27 * S + pad_y * 2
    px0 = (L * S - (lu + pad_x * 2)) / 2
    d.rounded_rectangle([px0, y, px0 + lu + pad_x * 2, y + alt], radius=alt / 2,
                        fill=BRANCO, outline=BORDA_FORTE, width=2 * S)
    d.text((px0 + pad_x, y + pad_y - 3 * S), texto, font=f_url, fill=PRIMARIA)

    img.resize((L, A), Image.LANCZOS).save(SAIDA, "PNG", optimize=True)
    print("gerado:", SAIDA)


if __name__ == "__main__":
    main()
