// La página de un enlace compartido: los datos para la vista previa y el salto a la web con el texto detrás de #.
import { escribe, lee, recorta } from '../servidor/texto.js'

const WEB = 'https://ojalatipografia.es/'
const html = t => t.replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`)

export default function enlace(req, res) {
  const c = String(req.query.c)
  let t
  try { t = lee(c) } catch { return res.redirect(302, WEB) }
  const anfitrion = /^[a-z0-9.-]+\.(vercel\.app|ojalatipografia\.es)$/.test(req.headers.host) ? req.headers.host : 'texto.ojalatipografia.es'
  const aqui = `https://${anfitrion}/`
  const liso = t.replace(/\s+/g, ' ').trim(), corto = recorta(liso, 160)
  const descripcion = html(corto + (corto.length < liso.length ? '…' : ''))
  // En la imagen caben unos 260 caracteres. Con más, su dirección crecería sin motivo.
  const imagen = `${aqui}i/${escribe(recorta(t, 400))}.png`
  res.setHeader('Content-Type', 'text/html; charset=utf-8')
  res.setHeader('Cache-Control', 'public, max-age=300, s-maxage=86400')
  res.setHeader('X-Robots-Tag', 'noindex')
  res.send(`<!doctype html><html lang="es"><head><meta charset="utf-8"><title>Escrito con Ojalá</title>
<meta name="viewport" content="width=device-width,initial-scale=1">
<meta name="description" content="${descripcion}">
<meta property="og:title" content="Escrito con Ojalá">
<meta property="og:description" content="${descripcion}">
<meta property="og:type" content="website">
<meta property="og:url" content="${aqui}${c}">
<meta property="og:image" content="${imagen}">
<meta property="og:image:type" content="image/png">
<meta property="og:image:width" content="1200">
<meta property="og:image:height" content="630">
<meta property="og:image:alt" content="${descripcion}">
<meta name="twitter:card" content="summary_large_image">
<style>:root{color-scheme:light dark}body{font:16px/1.5 monospace;padding:5vw}</style>
<script>location.replace('${WEB}#z=${c}')</script>
</head><body><noscript><p>${html(t).replace(/\n/g, '<br>')}</p></noscript><p><a href="${WEB}#z=${c}">Ver este texto en Ojalá</a></p></body></html>`)
}
