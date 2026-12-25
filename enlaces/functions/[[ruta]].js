// Atiende texto.ojalatipografia.es: /<código> es la página de un enlace y /i/<código>.png, su imagen.
import { dibuja } from '../servidor/dibuja.js'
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

  const imagen = ruta.match(/^i\/([\w-]+)\.png$/)
  let r
  try {
    if (imagen) {
      r = new Response(dibuja(recorta(await lee(imagen[1]), 345)), { headers: { 'Content-Type': 'image/png', 'Cache-Control': 'public, max-age=604800' } })
    } else {
      const t = await lee(ruta)
      // En la imagen caben unos 300 caracteres. Con más, su dirección crecería sin motivo.
      r = new Response(pagina({ t, codigo: ruta, aqui: url.origin + '/', web: WEB, imagen: `${url.origin}/i/${await escribe(recorta(t, 345))}.png` }),
        { headers: { 'Content-Type': 'text/html; charset=utf-8', 'Cache-Control': 'public, max-age=3600', 'X-Robots-Tag': 'noindex' } })
    }
  } catch {
    return a(imagen ? WEB + 'img/compartir.png' : WEB)
  }
  waitUntil(cache.put(clave, r.clone()))
  return r
}
