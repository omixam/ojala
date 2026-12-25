// Atiende texto.ojalatipografia.es: /<código> es la página de un enlace y /i/<código>.png, su imagen.
import { dibuja } from '../servidor/dibuja.js'
import { FIJOS } from '../servidor/fijos.js'
import { pagina } from '../servidor/pagina.js'
import { escribe, lee, recorta } from '../servidor/texto.js'

const WEB = 'https://ojalatipografia.es/'
const a = destino => new Response(null, { status: 302, headers: { Location: destino, 'Cache-Control': 'no-store' } })

export async function onRequestGet({ request, waitUntil }) {
  const url = new URL(request.url), ruta = url.pathname.slice(1)
  if (ruta === 'robots.txt') return new Response('User-agent: *\nAllow: /\n')
  // Lo que venga detrás de ? no cambia nada: así no obliga a dibujar otra vez
  const clave = url.origin + url.pathname, cache = caches.default
  const guardada = await cache.match(clave)
  if (guardada) return guardada

  const imagen = ruta.match(/^i\/([\w-]+)\.png$/), pedido = imagen ? imagen[1] : ruta, fijo = FIJOS.get(pedido)
  let r
  try {
    const codigo = fijo || pedido, t = await lee(codigo)
    if (imagen) {
      r = new Response(dibuja(recorta(t, 345)), { headers: { 'Content-Type': 'image/png', 'Cache-Control': 'public, max-age=604800' } })
    } else {
      // En la imagen caben unos 300 caracteres. Con más, su dirección crecería sin motivo.
      const dibujo = fijo ? pedido : await escribe(recorta(t, 345))
      r = new Response(pagina({ t, codigo, aqui: `${url.origin}/${pedido}`, web: WEB, imagen: `${url.origin}/i/${dibujo}.png` }),
        { headers: { 'Content-Type': 'text/html; charset=utf-8', 'Cache-Control': 'public, max-age=3600', 'X-Robots-Tag': 'noindex' } })
    }
  } catch {
    return a(imagen ? WEB + 'img/compartir.png' : WEB)
  }
  waitUntil(cache.put(clave, r.clone()))
  return r
}
