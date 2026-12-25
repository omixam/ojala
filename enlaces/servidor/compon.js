// Compone una línea con HarfBuzz, llamando al WebAssembly directamente: la biblioteca de JavaScript
// que lo acompaña genera código al arrancar y Cloudflare no lo permite.
import modulo from './harfbuzz.wasm'
import fuente from './letra.bin'

let hb
const nada = () => 0
hb = new WebAssembly.Instance(modulo, {
  wasi_snapshot_preview1: { proc_exit: nada },
  env: {
    _emscripten_runtime_keepalive_clear: nada,
    _setitimer_js: nada,
    _abort_js() { throw new Error('HarfBuzz se ha parado') },
    emscripten_resize_heap(pedido) {
      const falta = Math.ceil((pedido - hb.memory.buffer.byteLength) / 65536)
      try { if (falta > 0) hb.memory.grow(falta); return 1 } catch { return 0 }
    },
  },
}).exports
hb._initialize?.()

const donde = hb.malloc(fuente.byteLength)
new Uint8Array(hb.memory.buffer).set(new Uint8Array(fuente), donde)
const cara = hb.hb_face_create(hb.hb_blob_create(donde, fuente.byteLength, 1, 0, 0), 0)
const letra = hb.hb_font_create(cara)
const buf = hb.hb_buffer_create()

// Devuelve los glifos en orden: id, posición en el texto, avance y desplazamiento
export function compon(t) {
  hb.hb_buffer_clear_contents(buf)
  const p = hb.malloc(t.length * 2 + 8)
  const u = new Uint16Array(hb.memory.buffer, p, t.length)
  for (let i = 0; i < t.length; i++) u[i] = t.charCodeAt(i)
  hb.hb_buffer_add_utf16(buf, p, t.length, 0, t.length)
  hb.hb_buffer_guess_segment_properties(buf)
  hb.hb_shape(letra, buf, 0, 0)
  hb.free(p)
  const n = hb.hb_buffer_get_length(buf)
  const g = new Uint32Array(hb.memory.buffer, hb.hb_buffer_get_glyph_infos(buf, 0), n * 5)
  const q = new Int32Array(hb.memory.buffer, hb.hb_buffer_get_glyph_positions(buf, 0), n * 5)
  const r = []
  // El glifo 0 es el de «no la tengo»: emojis y otros alfabetos no se dibujan ni ocupan
  for (let i = 0; i < n * 5; i += 5) if (g[i]) r.push({ id: g[i], en: g[i + 2], av: q[i], x: q[i + 2], y: q[i + 3] })
  return r
}
