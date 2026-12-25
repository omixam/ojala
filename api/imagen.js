import { dibuja } from '../servidor/dibuja.js'
import { lee } from '../servidor/texto.js'

export default function imagen(req, res) {
  let png
  try { png = dibuja(lee(String(req.query.c))) } catch { return res.redirect(302, 'https://ojalatipografia.es/img/compartir.png') }
  res.setHeader('Content-Type', 'image/png')
  res.setHeader('Cache-Control', 'public, max-age=86400, s-maxage=604800')
  res.send(png)
}
