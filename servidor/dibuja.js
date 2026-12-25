// Dibuja la imagen de un enlace: la cabecera de la web y el principio del texto, compuesto con Ojalá.
import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import * as hb from 'harfbuzzjs'
import { Resvg } from '@resvg/resvg-js'

const ANCHO = 1200, ALTO = 630, MARGEN = 61, CABECERA = 96
const PAPEL = '#1b1a17', TINTA = '#f1eee7', COLORES = ['#ff8f6b', '#e6bb4a']
// Del mayor al menor: gana el primero en el que cabe todo. El último es el tamaño de la web, y ahí el texto se corta.
const TAMAÑOS = [104, 88, 74, 62, 53]
const INTERLINEA = 1.32

const archivo = readFileSync(join(process.cwd(), 'fuente/Ojala.ttf'))
const cabecera = readFileSync(join(process.cwd(), 'servidor/cabecera.png')).toString('base64')
const letra = new hb.Font(new hb.Face(new hb.Blob(archivo.buffer.slice(archivo.byteOffset, archivo.byteOffset + archivo.length))))

// Tablas que harfbuzzjs no expone: COLR dice qué glifos llevan color y head y hhea, las medidas.
const tabla = nombre => {
  for (let i = 0; i < archivo.readUInt16BE(4); i++) {
    const p = 12 + i * 16
    if (archivo.toString('latin1', p, p + 4) === nombre) return archivo.subarray(archivo.readUInt32BE(p + 8))
  }
}
const EM = tabla('head').readUInt16BE(18), SUBE = tabla('hhea').readInt16BE(4), BAJA = -tabla('hhea').readInt16BE(6)
const capas = new Map()
{
  const c = tabla('COLR'), bases = c.readUInt32BE(4), lista = c.readUInt32BE(8)
  for (let i = 0; i < c.readUInt16BE(2); i++) {
    const b = bases + i * 6, primera = c.readUInt16BE(b + 2)
    capas.set(c.readUInt16BE(b), Array.from({ length: c.readUInt16BE(b + 4) }, (_, j) => {
      const l = lista + (primera + j) * 4
      return [c.readUInt16BE(l), COLORES[c.readUInt16BE(l + 2)] || TINTA]
    }))
  }
}

function compon(t) {
  const b = new hb.Buffer()
  b.addText(t)
  b.guessSegmentProperties()
  hb.shape(letra, b)
  const donde = b.getGlyphPositions()
  let x = 0
  const glifos = b.getGlyphInfos().map((g, i) => {
    // El glifo 0 es el de «no la tengo»: emojis y otros alfabetos no se dibujan
    if (!g.codepoint) return null
    const p = donde[i], r = { id: g.codepoint, x: x + p.xOffset, y: p.yOffset }
    x += p.xAdvance
    return r
  }).filter(Boolean)
  return { glifos, ancho: x }
}

// Cada línea se compone entera, porque el color y el espacio dependen de las letras vecinas.
function lineas(t, tam, max) {
  const cabe = (ANCHO - 2 * MARGEN) * EM / tam, r = []
  for (const parrafo of t.split('\n')) {
    let linea = ''
    for (let trozo of parrafo.match(/\s*[^\s-]*-?/g).filter(Boolean)) {
      if (compon((linea + trozo).trimEnd()).ancho <= cabe) { linea += trozo; continue }
      if (linea) r.push(linea.trimEnd())
      if (r.length > max) return r
      trozo = trozo.trimStart()
      while (compon(trozo).ancho > cabe) {
        let n = trozo.length - 1
        while (n > 1 && compon(trozo.slice(0, n)).ancho > cabe) n--
        r.push(trozo.slice(0, n)); trozo = trozo.slice(n)
        if (r.length > max) return r
      }
      linea = trozo
    }
    r.push(linea.trimEnd())
    if (r.length > max) return r
  }
  return r
}

export function dibuja(texto) {
  const hueco = ALTO - CABECERA - 44
  let tam, ll
  for (tam of TAMAÑOS) {
    const max = Math.floor((hueco - 30) / (tam * INTERLINEA))
    ll = lineas(texto, tam, max)
    if (ll.length <= max) break
  }
  const escala = tam / EM, alto = tam * INTERLINEA
  const base = CABECERA + 44 + (alto - (SUBE + BAJA) * escala) / 2 + SUBE * escala
  const trazos = ll.flatMap((l, i) => compon(l).glifos.flatMap(g => (capas.get(g.id) || [[g.id, TINTA]]).map(([id, color]) => {
    const d = letra.glyphToPath(id)
    return d && `<path fill="${color}" transform="translate(${MARGEN + g.x * escala} ${base + i * alto - g.y * escala}) scale(${escala} ${-escala})" d="${d}"/>`
  })))
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" xmlns:xlink="http://www.w3.org/1999/xlink" width="${ANCHO}" height="${ALTO}"><path fill="${PAPEL}" d="M0 0h${ANCHO}v${ALTO}H0z"/><image width="${ANCHO}" height="${CABECERA}" xlink:href="data:image/png;base64,${cabecera}"/>${trazos.join('')}</svg>`
  return new Resvg(svg, { font: { loadSystemFonts: false } }).render().asPng()
}
