// La web con el texto de un enlace: cambia los datos de la vista previa y deja el código para app.js.
import { recorta } from './texto.js'

export function conTexto(web, { t, codigo, aqui, imagen }) {
  const liso = t.replace(/\s+/g, ' ').trim(), corto = recorta(liso, 160)
  const descripcion = corto + (corto.length < liso.length ? '…' : '')
  const pon = valor => ({ element: e => { e.setAttribute('content', valor) } })
  const r = new HTMLRewriter()
    .on('meta[name="description"]', pon(descripcion))
    .on('meta[property="og:title"]', pon('Escrito con Ojalá'))
    .on('meta[property="og:description"]', pon(descripcion))
    .on('meta[property="og:url"]', pon(aqui))
    .on('meta[property="og:image"]', pon(imagen))
    .on('meta[property="og:image:alt"]', pon(descripcion))
    .on('link[rel="canonical"]', { element: e => { e.remove() } })
    .on('head', { element: e => { e.append(`<meta name="ojala-texto" content="${codigo}">`, { html: true }) } })
    .transform(new Response(web.body, web))
  r.headers.delete('ETag')
  r.headers.set('Cache-Control', 'public, max-age=300')
  r.headers.set('X-Robots-Tag', 'noindex')
  return r
}
