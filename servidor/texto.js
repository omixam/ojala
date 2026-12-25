// El mismo formato que usa «Compartir» en app.js: deflate-raw en base64url, con un 0 al final.
import { deflateRawSync, inflateRawSync } from 'node:zlib'

export const VALIDO = /^[A-Za-z0-9_-]{3,16000}0$/

export function lee(codigo) {
  if (!VALIDO.test(codigo)) throw new Error('enlace no válido')
  // maxOutputLength corta los enlaces que esconden un texto enorme
  const t = inflateRawSync(Buffer.from(codigo.slice(0, -1), 'base64url'), { maxOutputLength: 48000 }).toString('utf8')
  return t.replace(/\r\n?/g, '\n').normalize('NFC')
}

export const escribe = t => deflateRawSync(Buffer.from(t, 'utf8')).toString('base64url') + '0'

// Corta por el final de una palabra
export function recorta(t, n) {
  if (t.length <= n) return t
  const c = t.slice(0, n + 1), i = c.search(/\s\S*$/)
  return (i > n / 2 ? c.slice(0, i) : t.slice(0, n)).trimEnd()
}
