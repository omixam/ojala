// El mismo formato que usa «Compartir» en app.js: deflate-raw en base64url, con un 0 al final.
export const VALIDO = /^[A-Za-z0-9_-]{3,16000}0$/
const MAXIMO = 48000   // corta los enlaces que esconden un texto enorme

export async function lee(codigo) {
  if (!VALIDO.test(codigo)) throw new Error('enlace no válido')
  const b = Uint8Array.from(atob(codigo.slice(0, -1).replace(/-/g, '+').replace(/_/g, '/')), c => c.charCodeAt(0))
  const partes = [], lector = new Blob([b]).stream().pipeThrough(new DecompressionStream('deflate-raw')).getReader()
  let n = 0
  for (let r; !(r = await lector.read()).done;) {
    partes.push(r.value)
    if ((n += r.value.length) > MAXIMO) { lector.cancel().catch(() => {}); throw new Error('texto demasiado largo') }
  }
  return (await new Blob(partes).text()).replace(/\r\n?/g, '\n').normalize('NFC')
}

export async function escribe(t) {
  const b = new Uint8Array(await new Response(new Blob([t]).stream().pipeThrough(new CompressionStream('deflate-raw'))).arrayBuffer())
  return btoa(String.fromCharCode(...b)).replace(/\+/g, '-').replace(/\//g, '_').replace(/=/g, '') + '0'
}

// Corta por el final de una palabra
export function recorta(t, n) {
  if (t.length <= n) return t
  const c = t.slice(0, n + 1), i = c.search(/\s\S*$/)
  return (i > n / 2 ? c.slice(0, i) : t.slice(0, n)).trimEnd()
}
