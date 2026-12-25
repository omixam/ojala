// La página de un enlace compartido: los datos para la vista previa y el salto a la web con el texto detrás de #.
import { recorta } from './texto.js'

const html = t => t.replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`)

export function pagina({ t, codigo, aqui, web, imagen }) {
  const liso = t.replace(/\s+/g, ' ').trim(), corto = recorta(liso, 160)
  const descripcion = html(corto + (corto.length < liso.length ? '…' : ''))
  return `<!doctype html><html lang="es"><head><meta charset="utf-8"><title>Escrito con Ojalá</title>
<meta name="viewport" content="width=device-width,initial-scale=1">
<meta name="description" content="${descripcion}">
<meta property="og:title" content="Escrito con Ojalá">
<meta property="og:description" content="${descripcion}">
<meta property="og:type" content="website">
<meta property="og:url" content="${aqui}${codigo}">
<meta property="og:image" content="${imagen}">
<meta property="og:image:type" content="image/png">
<meta property="og:image:width" content="1200">
<meta property="og:image:height" content="630">
<meta property="og:image:alt" content="${descripcion}">
<meta name="twitter:card" content="summary_large_image">
<style>:root{color-scheme:light dark}body{font:16px/1.5 monospace;padding:5vw}</style>
<script>location.replace('${web}#z=${codigo}')</script>
</head><body><noscript><p>${html(t).replace(/\n/g, '<br>')}</p></noscript><p><a href="${web}#z=${codigo}">Ver este texto en Ojalá</a></p></body></html>`
}
