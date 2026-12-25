// Atiende las direcciones de la web que no son archivos (_routes.json dice cuáles).
// /<código> es la propia web con el texto de un enlace y con sus datos para la vista previa; /i/<código>.png, su imagen.
import { dibuja } from '../servidor/dibuja.js'
import { FIJOS } from '../servidor/fijos.js'
import { conTexto } from '../servidor/pagina.js'
import { escribe, lee, recorta } from '../servidor/texto.js'

const WEB = 'https://ojalatipografia.es/'
const a = (destino, estado = 302) => new Response(null, { status: estado, headers: { Location: destino, 'Cache-Control': estado === 301 ? 'public, max-age=86400' : 'no-store' } })

export async function onRequestGet({ request, env, waitUntil, next }) {
  const url = new URL(request.url), ruta = url.pathname.slice(1)
  // www y texto. son direcciones antiguas
  if (/^(www|texto)\./.test(url.hostname)) return a(WEB + ruta + url.search, 301)
  if (!ruta) return next()

  const imagen = ruta.match(/^i\/([\w-]+)\.png$/), pedido = imagen ? imagen[1] : ruta, fijo = FIJOS.get(pedido)
  if (imagen) {
    // Lo que venga detrás de ? no cambia nada: así no obliga a dibujar otra vez
    const clave = url.origin + url.pathname, guardada = await caches.default.match(clave)
    if (guardada) return guardada
    try {
      const r = new Response(dibuja(recorta(await lee(fijo || pedido), 345)), { headers: { 'Content-Type': 'image/png', 'Cache-Control': 'public, max-age=604800' } })
      waitUntil(caches.default.put(clave, r.clone()))
      return r
    } catch { return a(WEB + 'img/compartir.png') }
  }

  const codigo = fijo || pedido
  let t
  try { t = await lee(codigo) } catch {
    // Si parece un enlace cortado, la web lo explica
    return a(url.origin + (/^[\w-]{20,}$/.test(ruta) ? '/#z=' + ruta : '/'))
  }
  // En la imagen caben unos 300 caracteres. Con más, su dirección crecería sin motivo.
  const dibujo = fijo ? pedido : await escribe(recorta(t, 345))
  const web = await env.ASSETS.fetch(new URL('/', url))
  return conTexto(web, { t, codigo, aqui: `${url.origin}/${pedido}`, imagen: `${url.origin}/i/${dibujo}.png` })
}
