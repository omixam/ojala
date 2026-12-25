"""Prepara lo que necesita el servicio de los enlaces cuando cambia la tipografía.

    pip install fonttools freetype-py pillow
    python3 enlaces/prepara.py

letra.bin    la redonda, solo con las tablas que hacen falta para componer
glifos.bin   cada glifo ya dibujado en los cinco tamaños de la imagen
cabecera.bin la cabecera de la web, con su paleta

Cloudflare da 10 ms por petición en el plan gratuito: dibujar las curvas en cada una no cabría.
"""
import io, struct
from pathlib import Path

import freetype
from fontTools.ttLib import TTFont
from PIL import Image

AQUI = Path(__file__).parent
FUENTE = AQUI.parent / "fuente/Ojala.ttf"
TAMAÑOS = [104, 88, 74, 62, 53]
FASES = 2        # posiciones por píxel en horizontal
NIVELES = 15
PAPEL, TINTAS = (27, 26, 23), [(241, 238, 231), (255, 143, 107), (230, 187, 74)]   # tinta, seguras, dudosas

letra = TTFont(FUENTE)
nombres = letra.getGlyphOrder()
capas = {k: v[0] for k, v in letra["COLR"].ColorLayers.items()}
assert all(len(v) == 1 for v in letra["COLR"].ColorLayers.values())

datos, fichas = bytearray(), bytearray()
cara = freetype.Face(str(FUENTE))
for tam in TAMAÑOS:
    cara.set_pixel_sizes(0, tam)
    for fase in range(FASES):
        cara.set_transform(freetype.Matrix(0x10000, 0, 0, 0x10000), freetype.Vector(round(64 * fase / FASES), 0))
        for n in nombres:
            capa = capas.get(n)
            color = 0 if capa is None or capa.colorID == 0xFFFF else capa.colorID + 1
            # Versalitas y colas no salen nunca en la imagen, y el primer glifo es el de «no la tengo»
            if n == ".notdef" or ".sc" in n or ".cola" in n:
                fichas += struct.pack("<IhhHH", 0, 0, 0, 0, color); continue
            cara.load_glyph(letra.getGlyphID(capa.name if capa else n), freetype.FT_LOAD_NO_HINTING | freetype.FT_LOAD_NO_BITMAP)
            cara.glyph.render(freetype.FT_RENDER_MODE_NORMAL)
            b = cara.glyph.bitmap
            puntos = b.buffer   # cada lectura copia el dibujo entero
            assert b.width < 4096 and b.rows < 4096
            fichas += struct.pack("<IhhHH", len(datos), cara.glyph.bitmap_left, cara.glyph.bitmap_top, b.width, b.rows << 2 | color)
            for y in range(b.rows):
                f = [round(v * NIVELES / 255) for v in puntos[y * b.pitch:y * b.pitch + b.width]] + [0]
                datos += bytes(f[i] << 4 | f[i + 1] for i in range(0, b.width, 2))
cab = struct.pack("<4H", len(nombres), FASES, len(TAMAÑOS), letra["head"].unitsPerEm)
cab += struct.pack("<2h", letra["hhea"].ascent, -letra["hhea"].descent) + struct.pack("<6H", *TAMAÑOS, 0)
(AQUI / "servidor/glifos.bin").write_bytes(cab + fichas + datos)

paleta = [PAPEL] + [tuple(round(p + (t - p) * n / NIVELES) for p, t in zip(PAPEL, tinta)) for tinta in TINTAS for n in range(1, NIVELES + 1)]
im = Image.open(AQUI / "cabecera.png").convert("RGB")
reducida = im.quantize(256 - len(paleta), dither=Image.Dither.NONE)
colores = reducida.getpalette()[:3 * (256 - len(paleta))]
paleta_bytes = bytes(v for c in paleta for v in c) + bytes(colores)
paleta_bytes += bytes(768 - len(paleta_bytes))
indices = bytes(0 if p == PAPEL else i + len(paleta) for p, i in zip(im.get_flattened_data(), reducida.get_flattened_data()))
(AQUI / "servidor/cabecera.bin").write_bytes(paleta_bytes + indices)

for t in ("glyf", "loca", "COLR", "CPAL", "name", "post", "prep", "gasp"):
    if t in letra: del letra[t]
s = io.BytesIO(); letra.save(s)
(AQUI / "servidor/letra.bin").write_bytes(s.getvalue())
print({p.name: p.stat().st_size for p in (AQUI / "servidor").glob("*.bin")})
