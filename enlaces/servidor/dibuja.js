// Dibuja la imagen de un enlace: la cabecera de la web y el principio del texto, compuesto con Ojalá.
// Los glifos vienen ya dibujados de prepara.py; aquí solo se colocan.
import cabecera from './cabecera.bin'
import dibujos from './glifos.bin'
import { compon } from './compon.js'

const ANCHO = 1200, ALTO = 630, MARGEN = 61, CABECERA = 96, INTERLINEA = 1.32, NIVELES = 15
const d = new DataView(dibujos), puntos = new Uint8Array(dibujos)
const [GLIFOS, FASES, N, EM] = [0, 2, 4, 6].map(p => d.getUint16(p, true))
const SUBE = d.getInt16(8, true), BAJA = d.getInt16(10, true)
// Del mayor al menor: gana el primero en el que cabe todo. El último es el tamaño de la web, y ahí el texto se corta.
const TAMAÑOS = Array.from({ length: N }, (_, i) => d.getUint16(12 + i * 2, true))
const FICHAS = 24, DATOS = FICHAS + N * FASES * GLIFOS * 12

const paleta = new Uint8Array(cabecera, 0, 768)
const lienzo = new Uint8Array((ANCHO + 1) * ALTO)
for (let y = 0; y < CABECERA; y++) lienzo.set(new Uint8Array(cabecera, 768 + y * ANCHO, ANCHO), y * (ANCHO + 1) + 1)

// Reparte en líneas unos glifos ya compuestos, sin volver a componer cada línea.
function lineas(parrafos, cabe, max) {
  const r = []
  for (const { t, g } of parrafos) {
    let desde = 0, corte = 0, x = 0, xCorte = 0
    for (let i = 0; i < g.length; i++) {
      const espacio = /\s/.test(t[g[i].en])
      if (!espacio && x + g[i].av > cabe && i > desde) {
        // Una palabra más larga que la línea se parte donde llegue
        if (corte <= desde) { corte = i; xCorte = x }
        r.push(g.slice(desde, corte))
        if (r.length > max) return r
        desde = corte; x -= xCorte
      }
      x += g[i].av
      if (espacio || t[g[i].en] === '-') { corte = i + 1; xCorte = x }
      if (espacio && desde === i && r.length && i) { desde = i + 1; x = 0; xCorte = 0 }
    }
    r.push(g.slice(desde))
    if (r.length > max) return r
  }
  return r
}

function estampa(l, talla, id, x, y) {
  const fx = Math.round(x * FASES), px = Math.floor(fx / FASES)
  const f = FICHAS + ((talla * FASES + fx - px * FASES) * GLIFOS + id) * 12
  const ancho = d.getUint16(f + 8, true), resto = d.getUint16(f + 10, true), alto = resto >> 2, base = (resto & 3) * NIVELES
  const x0 = px + d.getInt16(f + 4, true), y0 = Math.round(y) - d.getInt16(f + 6, true), paso = (ancho + 1) >> 1
  let p = DATOS + d.getUint32(f, true)
  for (let j = 0; j < alto; j++, p += paso) {
    const yy = y0 + j
    if (yy < 0 || yy >= ALTO) continue
    const fila = yy * (ANCHO + 1) + 1 + x0
    for (let i = 0; i < ancho; i++) {
      const v = i & 1 ? puntos[p + (i >> 1)] & 15 : puntos[p + (i >> 1)] >> 4
      if (!v || x0 + i < 0 || x0 + i >= ANCHO) continue
      // Donde dos letras se tocan, sus bordes se suman
      const habia = l[fila + i], antes = habia ? (habia - 1) % NIVELES + 1 : 0
      l[fila + i] = (v >= antes ? base : habia - antes) + Math.min(NIVELES, v + antes)
    }
  }
}

// Compresión propia: casi toda la imagen son tramos del mismo color, y así tarda una quinta parte que
// CompressionStream. Es un único bloque deflate con los códigos fijos, y cada tramo repite el byte anterior.
const alReves = (v, n) => { let r = 0; while (n--) { r = r << 1 | v & 1; v >>= 1 } return r }
// Para cada byte, y detrás para cada largo de tramo: sus bits y cuántos son
const VALOR = new Uint32Array(256 + 259), BITS = new Uint8Array(256 + 259)
for (let v = 0; v < 256; v++) {
  BITS[v] = v < 144 ? 8 : 9
  VALOR[v] = v < 144 ? alReves(0x30 + v, 8) : alReves(0x190 + v - 144, 9)
}
for (let c = 257, largo = 3; c <= 285; c++) {
  const extra = c < 265 || c === 285 ? 0 : (c - 261) >> 2, n = c < 280 ? 7 : 8
  const v = c < 280 ? alReves(c - 256, 7) : alReves(0xc0 + c - 280, 8)
  if (c === 285) largo = 258
  // Detrás van los cinco ceros de «distancia 1»
  for (let e = 0; e < 1 << extra; e++, largo++) { VALOR[256 + largo] = v | e << n; BITS[256 + largo] = n + extra + 5 }
}
const salida = new Uint8Array(ANCHO * ALTO * 1.2)
function comprime(l) {
  // Principio del zlib y del bloque: último y de códigos fijos
  salida[0] = 0x78; salida[1] = 1
  let n = 2, bits = 3, cuantos = 3, s1 = 1, s2 = 0
  const fin = l.length
  for (let i = 0; i < fin;) {
    const v = l[i]
    let j = i + 1
    while (j < fin && l[j] === v) j++
    let k = j - i
    // Adler-32 del tramo entero de una vez
    s2 = (s2 + k * s1 + v * (k * (k + 1) / 2)) % 65521
    s1 = (s1 + k * v) % 65521
    for (let c = v, m = 1; k > 0; k -= m, m = k > 2 ? Math.min(k, 258) : 1, c = m > 1 ? 256 + m : v) {
      bits |= VALOR[c] << cuantos
      for (cuantos += BITS[c]; cuantos >= 8; cuantos -= 8) { salida[n++] = bits; bits >>>= 8 }
    }
    i = j
  }
  // El cierre del bloque son siete ceros
  salida[n++] = bits
  if (cuantos > 1) salida[n++] = 0
  for (const b of [s2 >> 8, s2, s1 >> 8, s1]) salida[n++] = b
  return salida.subarray(0, n)
}

const CRC = Uint32Array.from({ length: 256 }, (_, n) => { for (let k = 0; k < 8; k++) n = n & 1 ? n >>> 1 ^ 0xedb88320 : n >>> 1; return n })
function trozo(tipo, datos) {
  const r = new Uint8Array(datos.length + 12), v = new DataView(r.buffer)
  v.setUint32(0, datos.length)
  for (let i = 0; i < 4; i++) r[4 + i] = tipo.charCodeAt(i)
  r.set(datos, 8)
  let c = -1
  for (let i = 4; i < datos.length + 8; i++) c = CRC[(c ^ r[i]) & 255] ^ c >>> 8
  v.setUint32(datos.length + 8, ~c)
  return r
}
const medidas = new Uint8Array(13)
new DataView(medidas.buffer).setUint32(0, ANCHO)
new DataView(medidas.buffer).setUint32(4, ALTO)
medidas.set([8, 3], 8)
const PRINCIPIO = [Uint8Array.of(137, 80, 78, 71, 13, 10, 26, 10), trozo('IHDR', medidas), trozo('PLTE', paleta)]
const FINAL = trozo('IEND', new Uint8Array(0))

export function dibuja(texto) {
  const parrafos = texto.split('\n').map(t => ({ t, g: compon(t) }))
  const hueco = ALTO - CABECERA - 44
  let talla = 0, tam, ll
  for (; ; talla++) {
    tam = TAMAÑOS[talla]
    const max = Math.floor((hueco - 30) / (tam * INTERLINEA))
    ll = lineas(parrafos, (ANCHO - 2 * MARGEN) * EM / tam, max)
    if (ll.length <= max || talla === N - 1) break
  }
  const escala = tam / EM, alto = tam * INTERLINEA
  const base = CABECERA + 44 + (alto - (SUBE + BAJA) * escala) / 2 + SUBE * escala
  const l = lienzo.slice()
  ll.forEach((linea, i) => {
    let x = MARGEN
    for (const g of linea) {
      estampa(l, talla, g.id, x + g.x * escala, base + i * alto - g.y * escala)
      x += g.av * escala
    }
  })
  return new Blob([...PRINCIPIO, trozo('IDAT', comprime(l)), FINAL], { type: 'image/png' })
}

// Deja caliente lo que tarda la primera vez, porque el arranque no cuenta en el tiempo de cada petición
compon('Ojalá haya café con azúcar en los barrios de Madrid, «Sevilla» y ¿Zaragoza?')
