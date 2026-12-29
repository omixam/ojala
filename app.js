{
const $ = s => document.querySelector(s)
const raiz = document.documentElement
const calma = matchMedia('(prefers-reduced-motion:reduce)')
const suave = 'cubic-bezier(.23,1,.32,1)'
const miles = n => String(n).replace(/\B(?=(\d{3})+$)/g, '.')

/* ---- Textos y memoria ---- */
const TEXTOS = [
  { id: 'propio', nombre: 'Tu texto', texto: 'Ojalá te animes a escribir. Hasta la frase más sencilla esconde una hazaña.' },
  { id: 'barrio', nombre: 'En el barrio', texto: 'El alcalde salió de la aldea hasta llegar al barrio, con su guitarra y una alfombra azul bajo el brazo. En la azotea, el albañil arreglaba los azulejos. Un gandul dormía en el rincón, sobre dos almohadas. Qué locura de sitio.' },
  { id: 'cocina', nombre: 'En la cocina', texto: 'Pon aceite en la sartén y echa la berenjena, la zanahoria y las alcachofas. Añade azafrán, una taza de arroz y un poco de azúcar. De postre, naranjas, sandía y café. Ojalá sobre algo para el almuerzo.' },
  { id: 'mapa', nombre: 'En el mapa', texto: 'El Guadalquivir nace en Jaén y pasa por Córdoba y Sevilla. La Alhambra está en Granada, frente al Albaicín. De Gibraltar a Zaragoza hay un buen trecho, con Madrid y Guadalajara casi de paso.' },
]
// Un enlace compartido es ojalatipografia.es/<código>, y la página trae ese código en un meta. Los primeros llevaban el
// texto detrás de #: z es el mismo código y t, el texto tal cual. Se guardan todos con esa forma.
const ENLACE = /^#[zt]=./
const traido = $('meta[name="ojala-texto"]')?.content
const recibido = ENLACE.test(location.hash) ? location.hash : traido ? '#z=' + traido : ''
if (recibido) TEXTOS.unshift({ id: 'compartido', nombre: 'Compartido', texto: '' })
const CLAVE = 'ojala-web'
const leido = (() => { try { return JSON.parse(localStorage.getItem(CLAVE)) || null } catch { return null } })()
const est = { textos: {}, sel: 'propio', tam: innerWidth < 760 ? 30 : 44, du: true, color: true, corte: 'redonda', smcp: false, colas: false, ...leido }
if (!TEXTOS.some(t => t.id === est.sel)) est.sel = 'propio'
// El texto compartido no se mezcla con los propios: solo dura lo que la pestaña, para que recargar no borre los cambios.
const selPropia = est.sel
if (recibido) {
  est.sel = 'compartido'
  try { const c = JSON.parse(sessionStorage.getItem(CLAVE)); if (c?.enlace === recibido) est.textos.compartido = c.texto } catch {}
}
const guarda = () => {
  const { compartido, ...textos } = est.textos
  try {
    localStorage.setItem(CLAVE, JSON.stringify({ ...est, textos, sel: est.sel === 'compartido' ? selPropia : est.sel }))
    if (compartido !== undefined) sessionStorage.setItem(CLAVE, JSON.stringify({ enlace: recibido, texto: compartido }))
  } catch {}
}
const textoDe = id => est.textos[id] || TEXTOS.find(t => t.id === id).texto
const ed = $('#ed')

/* ---- Micromovimientos de Animacedario ---- */
// Una capa recortada lleva los rótulos claros allí donde viaja la pastilla.
function indice(grupo, botones, inicial) {
  if (!CSS.supports('clip-path', 'inset(0 round 20px)')) return () => {}
  const capa = document.createElement('div')
  capa.className = 'indice'
  capa.setAttribute('aria-hidden', 'true')
  const rotulos = botones.map(b => {
    const r = document.createElement('span')
    r.textContent = b.textContent
    capa.append(r)
    return r
  })
  let sel = inicial, anim
  grupo.append(capa)
  grupo.classList.add('con-indice')
  function pon(anima) {
    if (!grupo.offsetWidth) return
    capa.style.width = grupo.scrollWidth + 'px'
    const W = grupo.scrollWidth, H = grupo.offsetHeight
    botones.forEach((b, i) => Object.assign(rotulos[i].style, { left: b.offsetLeft + 'px', top: b.offsetTop + 'px', width: b.offsetWidth + 'px', height: b.offsetHeight + 'px' }))
    const b = botones[sel]
    const meta = `inset(${b.offsetTop}px ${W - b.offsetLeft - b.offsetWidth}px ${H - b.offsetTop - b.offsetHeight}px ${b.offsetLeft}px round 30px)`
    const desde = getComputedStyle(capa).clipPath
    anim?.cancel()
    capa.style.clipPath = meta
    if (anima && !calma.matches && desde !== meta) anim = capa.animate([{ clipPath: desde }, { clipPath: meta }], { duration: 340, easing: 'cubic-bezier(.25,.8,.25,1)' })
  }
  pon()
  const ro = new ResizeObserver(() => pon())
  ro.observe(grupo); botones.forEach(b => ro.observe(b))
  document.fonts.ready.then(() => pon())
  return i => { if (i !== sel) { sel = i; pon(true) } }
}

// El rótulo saliente sube, el entrante llega desde abajo y el visto se dibuja.
const VISTO = '<svg aria-hidden="true" width="14" height="14" viewBox="0 0 24 24"><path pathLength="1" d="M5 12l4 4 10-10"/></svg>'
const ico = d => `<svg class="ico" width="16" height="16" viewBox="0 0 24 24" aria-hidden="true">${d}</svg>`
const ICONOS = {
  Copiar: ico('<path d="M5 15H4a1 1 0 0 1-1-1V4a1 1 0 0 1 1-1h10a1 1 0 0 1 1 1v1"/><g class="hoja"><rect x="9" y="9" width="12" height="12" rx="1.5"/></g>'),
  Vaciar: ico('<g class="tapa"><path d="M4 7h16M9 7V4h6v3"/></g><path d="M6 11l1 10h10l1-10"/>'),
  Compartir: ico('<g class="esl1"><path d="M10 13a5 5 0 0 0 7.5.5l3-3a5 5 0 0 0-7-7l-1.7 1.7"/></g><g class="esl2"><path d="M14 11a5 5 0 0 0-7.5-.5l-3 3a5 5 0 0 0 7 7l1.7-1.7"/></g>'),
  Deshacer: ico('<g class="vuelve"><path d="M9 4L4 9l5 5M4 9h10a5.5 5.5 0 0 1 0 11h-3"/></g>'),
}
function rotulo(boton, iconos = {}) {
  const caja = document.createElement('span')
  caja.className = 'rotulo'
  let actual = document.createElement('span'), clave = boton.textContent.trim()
  actual.textContent = clave
  actual.insertAdjacentHTML('beforeend', iconos[clave] || '')
  caja.append(actual)
  boton.replaceChildren(caja)
  return (texto, visto = false, sentido = 1) => {
    if (texto === clave) return
    clave = texto
    const ancho = caja.offsetWidth
    const sale = actual
    const pose = { opacity: getComputedStyle(sale).opacity, transform: getComputedStyle(sale).transform }
    ;[...caja.children].forEach(c => c !== sale && c.remove())
    actual = document.createElement('span')
    actual.textContent = texto
    actual.insertAdjacentHTML('beforeend', visto ? VISTO : iconos[texto] || '')
    if (calma.matches || !ancho) { caja.replaceChildren(actual); return }
    sale.setAttribute('aria-hidden', 'true')
    sale.style.position = 'absolute'; sale.style.inset = '0'
    caja.append(actual)
    const nuevo = caja.offsetWidth
    if (nuevo !== ancho) caja.animate([{ width: ancho + 'px' }, { width: nuevo + 'px' }], { duration: 210, easing: suave })
    sale.getAnimations().forEach(a => a.cancel())
    sale.animate([pose, { opacity: 0, transform: `translateY(${sentido * -6}px)` }], { duration: 140, easing: 'ease-out', fill: 'both' }).onfinish = () => sale.remove()
    actual.animate([{ opacity: 0, transform: `translateY(${sentido * 6}px)` }, { opacity: 1, transform: 'none' }], { duration: 210, delay: 45, easing: suave, fill: 'backwards' })
    if (visto) actual.querySelector('path').animate([{ strokeDashoffset: 1 }, { strokeDashoffset: 0 }], { duration: 160, delay: 100, easing: suave, fill: 'backwards' })
  }
}

// Los desplegables miden su altura y se pueden invertir a medio camino.
for (const panel of document.querySelectorAll('details')) {
  const cuerpo = panel.querySelector('.cuerpo'), texto = panel.querySelector('.texto')
  let abierto = false, ma, mt
  const fin = () => { panel.open = abierto; ma?.cancel(); mt?.cancel(); ma = mt = null; delete panel.dataset.mueve }
  panel.querySelector('summary').addEventListener('click', e => {
    e.preventDefault()
    const era = panel.open, desde = era ? cuerpo.getBoundingClientRect().height : 0
    const st = getComputedStyle(texto), o = era ? st.opacity : 0, tr = era ? st.transform : 'translateY(-5px)'
    abierto = !(ma ? abierto : panel.open)
    panel.dataset.abierto = abierto
    if (calma.matches) return fin()
    ma?.cancel(); mt?.cancel()
    panel.open = true; panel.dataset.mueve = ''
    const alto = texto.getBoundingClientRect().height, meta = abierto ? alto : 0
    const t = { duration: Math.max(100, (abierto ? 400 : 300) * Math.min(1, Math.abs(meta - desde) / (alto || 1))), easing: 'cubic-bezier(.3,.1,.2,1)', fill: 'both' }
    mt = texto.animate([{ opacity: o, transform: tr }, { opacity: +abierto, transform: abierto ? 'none' : 'translateY(-5px)' }], t)
    const yo = ma = cuerpo.animate([{ height: desde + 'px' }, { height: meta + 'px' }], t)
    yo.onfinish = () => ma === yo && fin()
  })
  panel.addEventListener('toggle', () => { if (!ma) { abierto = panel.open; panel.dataset.abierto = abierto } })
}

// Menús anclados al botón que los abre.
for (const m of document.querySelectorAll('.flota')) {
  let ancla
  const coloca = () => {
    if (!ancla) return
    const a = ancla.getBoundingClientRect(), w = m.offsetWidth, h = m.offsetHeight
    const x = Math.max(16, Math.min(a.left + w + 16 > innerWidth ? a.right - w : a.left, innerWidth - w - 16))
    const arriba = a.bottom + h + 16 > innerHeight && a.top > h
    m.style.left = x + 'px'
    m.style.top = (arriba ? a.top - h - 8 : a.bottom + 8) + 'px'
    m.style.setProperty('--ox', a.left + a.width / 2 - x + 'px')
    m.style.setProperty('--oy', arriba ? '100%' : '0')
    m.style.setProperty('--dy', arriba ? '6px' : '-6px')
  }
  document.querySelectorAll(`[popovertarget="${m.id}"]`).forEach(b => b.addEventListener('click', () => ancla = b))
  m.addEventListener('beforetoggle', e => {
    if (e.newState !== 'open') return
    if (m.id === 'm-descargar') $('#aviso').hidden = true
    else if (m.classList.contains('lista')) llena(m)
    requestAnimationFrame(coloca)
  })
  addEventListener('resize', () => m.matches(':popover-open') && coloca())
  addEventListener('scroll', () => m.matches(':popover-open') && coloca(), { passive: true })
}

/* ---- Recuento: misma lista y mismas excepciones que la fuente ---- */
let SEG = new Set(), DUD = new Set(), MIN = new Set(), NSEG = new Set(), NDUD = new Set(), lista = { ar: [], du: [] }, listo = false
const PALABRA = /[\p{L}\p{M}]+/gu
// La tilde puede venir como carácter aparte (NFD): se une solo para consultar, sin tocar el texto ni sus posiciones.
const nfc = s => s.normalize('NFC')
function tipo(w, t, i) {
  const m = nfc(w).toLowerCase(), antes = t.slice(Math.max(0, i - 6), i).toLowerCase(), despues = nfc(t.slice(i + w.length, i + w.length + 8))
  if (m === 'he') return /^ (aquí|ahí)(?![\p{L}\p{M}])/iu.test(despues) ? 'ar' : ''
  if (m === 'balde') return /(^|[^\p{L}\p{M}])(en|de) $/u.test(antes) ? 'ar' : ''
  if (m === 'mate') return /(^|[^\p{L}\p{M}])jaque $/u.test(antes) ? 'ar' : ''
  if (nfc(w)[0] !== m[0]) {
    if (NSEG.has(m)) return 'ar'
    if (NDUD.has(m)) return 'du'
    if (MIN.has(m)) return ''
  }
  return SEG.has(m) ? 'ar' : DUD.has(m) ? 'du' : ''
}
function analiza(t) {
  const r = { total: 0, ar: [], du: [] }
  for (const x of t.matchAll(PALABRA)) {
    r.total++
    const k = tipo(x[0], t, x.index)
    if (k) r[k].push([x[0], x.index])
  }
  return r
}
const marcador = (id, n) => {
  const e = $('#n-' + id), v = miles(n)
  if (e.textContent === v) return
  const sube = +e.textContent.replace(/\./g, '') < n
  e.textContent = v
  if (id !== 'total' && !calma.matches) e.animate([{ opacity: 0, transform: `translateY(${sube ? 6 : -6}px)` }, { opacity: 1, transform: 'none' }], { duration: 210, easing: suave })
}
function cuenta() {
  const r = lista = analiza(ed.value)
  marcador('total', r.total); $('#t-total').textContent = r.total === 1 ? 'palabra' : 'palabras'
  $('#vaciar').disabled = !ed.value && !deshacer
  $('#copiar').disabled = $('#compartir').disabled = !ed.value
  if (!escribiendo) prepara()
  if (!listo) return
  marcador('ar', r.ar.length); $('#t-ar').textContent = r.ar.length === 1 ? 'arabismo' : 'arabismos'
  marcador('du', r.du.length); $('#t-du').textContent = r.du.length === 1 ? 'dudosa' : 'dudosas'
  $('#b-ar').disabled = !r.ar.length; $('#b-du').disabled = !r.du.length
}
function llena(m) {
  const g = new Map()
  for (const [x, i] of lista[m.id.slice(2)]) {
    const w = nfc(x), min = w.toLowerCase(), k = NSEG.has(min) || NDUD.has(min) ? w : min, sitio = [i, i + x.length]
    g.has(k) ? g.get(k).push(sitio) : g.set(k, [sitio])
  }
  m.replaceChildren(...[...g].sort((a, b) => a[0].localeCompare(b[0], 'es')).map(([w, ii]) => {
    const b = document.createElement('button')
    b.className = 'ojala'
    // Las que dependen de su vecina se muestran con ella, para que la fuente las marque.
    b.textContent = w === 'he' || w === 'mate' || w === 'balde' ? (w === 'he' ? nfc(ed.value.slice(ii[0][0], ii[0][0] + 9)).slice(0, 7) : ed.value.slice(ii[0][0] - (w === 'mate' ? 6 : 3), ii[0][1])).replace(/\W+$/u, x => /[íÍ]/.test(x) ? x : '') : w
    if (ii.length > 1) { const s = document.createElement('small'); s.textContent = '×' + ii.length; b.append(s) }
    let n = 0
    b.addEventListener('click', () => { enseña(...ii[n++ % ii.length]); if (ii.length === 1) m.hidePopover() })
    return b
  }))
}
// Selecciona la palabra y la trae a la vista.
function enseña(a, b) {
  const todo = ed.value
  ed.focus({ preventScroll: true })
  ed.setSelectionRange(a, b)
  const e = document.createElement('div'), s = getComputedStyle(ed)
  Object.assign(e.style, { position: 'absolute', visibility: 'hidden', whiteSpace: 'pre-wrap', overflowWrap: 'break-word', width: ed.clientWidth + 'px', font: s.font, lineHeight: s.lineHeight })
  e.textContent = todo.slice(0, a)
  const marca = document.createElement('span'); marca.textContent = todo.slice(a, b); e.append(marca)
  document.body.append(e)
  ed.scrollTo({ top: marca.offsetTop - ed.clientHeight / 2, behavior: calma.matches ? 'auto' : 'smooth' })
  e.remove()
}

/* ---- Editor ---- */
let escribiendo, deshacer = null
const ponVaciar = rotulo($('#vaciar'), ICONOS), ponCopiar = rotulo($('#copiar'), ICONOS), ponCompartir = rotulo($('#compartir'), ICONOS), ponCss = rotulo($('#copia-css'))
const cajaTextos = $('#textos')
const botones = TEXTOS.map(t => {
  const b = document.createElement('button')
  b.className = 'chip'; b.textContent = t.nombre
  cajaTextos.append(b)
  return b
})
const marcaChip = (bb, i) => bb.forEach((b, j) => { b.classList.toggle('on', i === j); b.setAttribute('aria-pressed', i === j) })
const iSel = () => TEXTOS.findIndex(t => t.id === est.sel)
marcaChip(botones, iSel())
const mueveTextos = indice(cajaTextos, botones, iSel())

function acabaEscritura() {
  if (!escribiendo) return
  clearInterval(escribiendo.reloj)
  ed.value = escribiendo.texto
  escribiendo = null
  cuenta()
}
function elige(id, enfoca) {
  acabaEscritura()
  const i = TEXTOS.findIndex(t => t.id === id)
  if (id === est.sel) { if (enfoca) ed.focus(); return }
  est.sel = id; deshacer = null; ponVaciar('Vaciar', false, -1)
  marcaChip(botones, i); mueveTextos(i)
  if (cajaTextos.scrollWidth > cajaTextos.clientWidth) cajaTextos.scrollTo({ left: botones[i].offsetLeft - 40, behavior: calma.matches ? 'auto' : 'smooth' })
  ed.value = textoDe(id); ed.scrollTop = 0
  ed.animate(calma.matches ? [{ opacity: 0 }, { opacity: 1 }] : [{ opacity: 0, transform: 'translateY(6px)' }, { opacity: 1, transform: 'none' }], { duration: 220, easing: suave })
  cuenta(); guarda()
  if (enfoca) ed.focus()
}
botones.forEach((b, i) => b.addEventListener('click', () => elige(TEXTOS[i].id, TEXTOS[i].id === 'propio')))

// Con insertText el navegador conserva su propio deshacer (Ctrl o Cmd + Z).
function sustituye(t) {
  ed.focus(); ed.select()
  if (!document.execCommand(t ? 'insertText' : 'delete', false, t)) ed.setRangeText(t, 0, ed.value.length, 'end')
  apunta()
}
let espera
function apunta() {
  est.textos[est.sel] = ed.value
  clearTimeout(espera)
  espera = setTimeout(() => { cuenta(); guarda() }, 90)
}
let porBoton = false
ed.addEventListener('input', () => {
  if (!porBoton && deshacer) { deshacer = null; ponVaciar('Vaciar', false, -1) }
  apunta()
})
for (const e of ['pointerdown', 'keydown', 'focus']) ed.addEventListener(e, acabaEscritura)
// La frase de muestra de «Tu texto» se va al empezar a escribir. Se selecciona antes de que entre la tecla, para que la
// sustituya el navegador: así funcionan las tildes y el deshacer.
const quitaMuestra = () => { if (est.sel === 'propio' && !est.textos.propio) ed.select() }
ed.addEventListener('keydown', e => {
  if (!e.ctrlKey && !e.metaKey && ([...e.key].length === 1 || ['Dead', 'Process', 'Unidentified', 'Enter', 'Backspace', 'Delete'].includes(e.key))) quitaMuestra()
})
ed.addEventListener('paste', quitaMuestra)
addEventListener('pagehide', () => { if (!escribiendo) guarda() })

$('#vaciar').addEventListener('click', () => {
  acabaEscritura()
  porBoton = true
  if (deshacer) { const t = deshacer; deshacer = null; sustituye(t); ponVaciar('Vaciar', false, -1) }
  else if (ed.value) { deshacer = ed.value; sustituye(''); ponVaciar('Deshacer') }
  porBoton = false
})
const copia = (boton, pon, dame) => {
  let t
  boton.addEventListener('click', async () => {
    clearTimeout(t)
    try { await navigator.clipboard.writeText(dame()); pon('Copiado', true) } catch { pon('No se pudo') }
    t = setTimeout(() => pon('Copiar', false, -1), 1600)
  })
}
copia($('#copiar'), ponCopiar, () => { acabaEscritura(); return ed.value })
copia($('#copia-css'), ponCss, () => $('#css').textContent)

/* ---- Compartir: el enlace se prepara al escribir, porque Safari solo deja copiar en el mismo instante del clic ---- */
const LARGO = 12000
const base = window.claude?.use ? 'https://ojalatipografia.es/' : location.origin + (traido ? '/' : location.pathname)
const pasa = (datos, por) => new Response(new Blob([datos]).stream().pipeThrough(por))
async function enlaza(t) {
  if (!window.CompressionStream) return base + '#t=' + encodeURIComponent(t)
  const b = new Uint8Array(await pasa(t, new CompressionStream('deflate-raw')).arrayBuffer())
  // Acaba siempre en 0: muchos chats dejan fuera del enlace un guion final
  let c = ''
  for (const x of b) c += String.fromCharCode(x)
  const codigo = btoa(c).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '') + '0'
  // Con el servicio de enlaces/ el texto va en la dirección, para que la vista previa lo enseñe. No admite direcciones enormes.
  return base === 'https://ojalatipografia.es/' && codigo.length < 15000 ? base + codigo : base + '#z=' + codigo
}
async function lee(h) {
  const v = h.slice(3)
  if (h[1] === 't') return decodeURIComponent(v).slice(0, LARGO)
  if (!v.endsWith('0')) throw new Error('enlace cortado')
  const b = Uint8Array.from(atob(v.slice(0, -1).replace(/-/g, '+').replace(/_/g, '/')), c => c.charCodeAt(0))
  // Se lee por trozos y se corta: un enlace corto podría esconder un texto enorme
  const lector = pasa(b, new DecompressionStream('deflate-raw')).body.pipeThrough(new TextDecoderStream()).getReader()
  let t = ''
  while (t.length < LARGO) { const { done, value } = await lector.read(); if (done) break; t += value }
  return t.slice(0, LARGO)
}
// Los enlaces antiguos pasan a la forma nueva, para que al copiar la dirección del navegador también salga la imagen
if (recibido.startsWith('#z=') && location.hash === recibido && base === 'https://ojalatipografia.es/' && !window.claude?.use && recibido.length < 15000) history.replaceState(null, '', '/' + recibido.slice(3))
let enlace = {}
async function prepara() {
  const texto = ed.value
  if (!texto || texto === enlace.texto || texto.length > LARGO) return
  const url = await enlaza(texto)
  if (texto === ed.value) enlace = { texto, url }
}
let relojCompartir
$('#compartir').addEventListener('click', async () => {
  acabaEscritura(); clearTimeout(relojCompartir)
  if (ed.value.length > LARGO) ponCompartir('Muy largo')
  else try {
    if (enlace.texto !== ed.value) await prepara()
    // En el móvil, el menú de compartir del sistema
    if (navigator.share && matchMedia('(pointer:coarse)').matches) return await navigator.share({ title: 'Ojalá', url: enlace.url })
    await navigator.clipboard.writeText(enlace.url)
    ponCompartir('Copiado', true)
  } catch (e) { if (e?.name === 'AbortError') return; ponCompartir('No se pudo') }
  relojCompartir = setTimeout(() => ponCompartir('Compartir', false, -1), 1800)
})

const abre = async f => { if (!f) return; const t = (await f.text()).replace(/\r\n?/g, '\n').normalize('NFC'); elige('propio'); sustituye(t); ed.setSelectionRange(0, 0); ed.scrollTop = 0 }
$('#subir').addEventListener('click', () => $('#archivo').click())
$('#archivo').addEventListener('change', e => { abre(e.target.files[0]); e.target.value = '' })
const vp = $('#v-probar'), conArchivo = e => e.dataTransfer?.types.includes('Files')
vp.addEventListener('dragover', e => { if (conArchivo(e)) { e.preventDefault(); vp.classList.add('suelta') } })
vp.addEventListener('dragleave', e => { if (!vp.contains(e.relatedTarget)) vp.classList.remove('suelta') })
vp.addEventListener('drop', e => { if (conArchivo(e)) { e.preventDefault(); vp.classList.remove('suelta'); abre(e.dataTransfer.files[0]) } })

/* ---- Mandos ---- */
const tam = $('#tam')
const ponTam = () => { tam.style.setProperty('--p', (est.tam - 16) / 1.04 + '%'); ed.style.setProperty('--tam', est.tam + 'px'); ed.classList.toggle('chica', est.tam < 24); tam.setAttribute('aria-valuetext', est.tam + ' píxeles') }
tam.value = est.tam; ponTam()
tam.addEventListener('input', () => { est.tam = +tam.value; ponTam(); guarda() })

// El color se funde primero. La forma de las dudosas cambia al final, cuando ya no se nota el salto.
let relojDu
function ponMarcas(primera) {
  raiz.classList.toggle('sin-color', !est.color)
  raiz.classList.toggle('sin-dudosas', !est.du)
  clearTimeout(relojDu)
  if (est.du) raiz.classList.remove('ss01')
  else relojDu = setTimeout(() => raiz.classList.add('ss01'), primera || calma.matches ? 0 : 320)
}
$('#c-du').checked = est.du; $('#c-color').checked = est.color
$('#c-du').addEventListener('change', e => { est.du = e.target.checked; ponMarcas(); guarda() })
$('#c-color').addEventListener('change', e => { est.color = e.target.checked; ponMarcas(); guarda() })
ponMarcas(true)

// Corte, versalitas y colas. La fuente se carga antes de aplicarla para que el texto no parpadee.
const CORTES = [['redonda', 'Redonda', '400 20px Ojala'], ['negrita', 'Negrita', '700 20px Ojala'], ['nota', 'Texto pequeño', '20px OjalaNota']]
const bCortes = CORTES.map(([, n]) => { const b = document.createElement('button'); b.className = 'chip'; b.textContent = n; $('#cortes').append(b); return b })
const iCorte = () => Math.max(0, CORTES.findIndex(c => c[0] === est.corte))
marcaChip(bCortes, iCorte())
const mueveCorte = indice($('#cortes'), bCortes, iCorte())
async function ponCorte() {
  const [id, , f] = CORTES[iCorte()]
  await document.fonts.load(f).catch(() => {})
  if (id !== CORTES[iCorte()][0]) return
  raiz.classList.toggle('negrita', id === 'negrita'); raiz.classList.toggle('nota', id === 'nota')
}
bCortes.forEach((b, i) => b.addEventListener('click', () => {
  const antes = est.corte
  est.corte = CORTES[i][0]
  if (antes === est.corte) return
  marcaChip(bCortes, i); mueveCorte(i)
  // El corte pequeño se enseña a su tamaño; al salir vuelve el que había.
  if (est.corte === 'nota' && est.tam > 24) { est.tamAntes = est.tam; est.tam = 18 }
  else if (antes === 'nota' && est.tamAntes) { if (est.tam === 18) est.tam = est.tamAntes; est.tamAntes = 0 }
  tam.value = est.tam; ponTam(); ponCorte(); guarda()
}))
for (const [id, k, clase] of [['#c-smcp', 'smcp', 'versalitas'], ['#c-colas', 'colas', 'colas']]) {
  const c = $(id)
  c.checked = est[k]; raiz.classList.toggle(clase, est[k])
  c.addEventListener('change', () => { est[k] = c.checked; raiz.classList.toggle(clase, est[k]); sinColas(); guarda() })
}
// Las versalitas no llevan cola: el interruptor no haría nada.
function sinColas() { $('#c-colas').disabled = est.smcp }
sinColas()
ponCorte()

/* ---- Claro u oscuro: sigue al sistema hasta que se elige uno ---- */
const sistema = matchMedia('(prefers-color-scheme:dark)')
const esOscuro = () => raiz.dataset.theme ? raiz.dataset.theme === 'dark' : sistema.matches
function ponTema() {
  if (est.tema && raiz.dataset.theme !== est.tema) raiz.dataset.theme = est.tema
  const o = esOscuro()
  raiz.classList.toggle('oscuro', o)
  $('#tema').setAttribute('aria-pressed', o)
}
$('#tema').addEventListener('click', () => {
  est.tema = esOscuro() ? 'light' : 'dark'
  guarda()
  if (document.startViewTransition && !calma.matches) document.startViewTransition(ponTema)
  else ponTema()
})
sistema.addEventListener('change', ponTema)
const vigiaTema = new MutationObserver(ponTema)
vigiaTema.observe(raiz, { attributes: true, attributeFilter: ['data-theme'] })
ponTema()

/* ---- Descarga ---- */
const dentroDeClaude = !!window.claude?.use
const bajadas = dentroDeClaude ? window.claude.use('downloads').catch(() => null) : null
document.querySelectorAll('[data-baja]').forEach(b => b.addEventListener('click', async () => {
  const n = b.dataset.baja, aviso = $('#aviso')
  const di = t => { aviso.textContent = t; aviso.hidden = false }
  if (!dentroDeClaude) {
    const a = document.createElement('a'); a.href = 'fuente/' + n; a.download = n; a.click()
    $('#m-descargar').hidePopover()
    return
  }
  try {
    const d = await Promise.race([bajadas, new Promise(r => setTimeout(r, 4000, null))])
    if (!d) return di('Esta vista no permite descargar.')
    const r = await fetch('fuente/' + n)
    if (!r.ok) throw 0
    await d.save({ filename: n, data: await r.blob() })
    $('#m-descargar').hidePopover()
  } catch (e) { if (e?.code !== 'declined') di('No se ha podido descargar. Prueba otra vez.') }
}))

/* ---- Sobre Ojalá ---- */
const enlaces = [...document.querySelectorAll('.secciones a')], linea = $('.linea')
let vista
function ponLinea(anima) {
  const a = enlaces.find(x => x.hasAttribute('aria-current'))
  const antes = linea.getBoundingClientRect()
  linea.getAnimations().forEach(x => x.cancel())
  linea.style.left = a.offsetLeft + 'px'; linea.style.width = a.offsetWidth + 'px'
  if (!anima || calma.matches) return
  const d = linea.getBoundingClientRect()
  linea.animate([{ transform: `translateX(${antes.left - d.left}px) scaleX(${antes.width / d.width})` }, { transform: 'none' }], { duration: 220, easing: suave })
}
function navega() {
  const v = location.hash === '#sobre' ? 'sobre' : 'probar'
  if (v === vista) return
  const primera = !vista
  vista = v
  if (v === 'sobre') acabaEscritura()
  raiz.classList.toggle('fijo', v === 'probar')
  $('#v-probar').hidden = v !== 'probar'; $('#v-sobre').hidden = v !== 'sobre'
  enlaces.forEach(a => a.hash === '#' + v ? a.setAttribute('aria-current', 'page') : a.removeAttribute('aria-current'))
  ponLinea(!primera)
  if (primera) return
  scrollTo(0, 0)
  $('#v-' + v).animate(calma.matches ? [{ opacity: 0 }, { opacity: 1 }] : [{ opacity: 0, transform: 'translateY(6px)' }, { opacity: 1, transform: 'none' }], { duration: 220, easing: suave })
}
addEventListener('hashchange', () => {
  // Otro enlace compartido en la misma pestaña: se empieza de nuevo con él
  if (ENLACE.test(location.hash) && location.hash !== recibido) return location.reload()
  navega()
})
document.fonts.ready.then(() => ponLinea())
addEventListener('resize', () => ponLinea())

const plumas = [...$('#plumas').querySelectorAll('.chip')], muevePluma = indice($('#plumas'), plumas, 1)
plumas.forEach((b, i) => b.addEventListener('click', () => { marcaChip(plumas, i); muevePluma(i); $('.ficha').classList.toggle('latina', !i) }))

// Cómo funciona: la misma palabra con las dos plumas, una encima de otra. --x es el punto donde acaba la árabe.
const pasos = [...document.querySelectorAll('#pasos button')], como = $('#como'), palabra = como.querySelector('.palabra')
let turno = 0
const pausa = ms => new Promise(r => setTimeout(r, ms))
function cortaEn(n) {
  const t = palabra.querySelector('.ara').firstChild, caja = palabra.getBoundingClientRect()
  if (!n || n === t.length) { palabra.style.setProperty('--x', n ? '110%' : '-10%'); return }
  const r = document.createRange(); r.setStart(t, 0); r.setEnd(t, n)
  palabra.style.setProperty('--x', (r.getBoundingClientRect().right - caja.left) / caja.width * 100 + '%')
}
async function daPaso(i) {
  const mio = ++turno
  pasos.forEach((b, j) => b.setAttribute('aria-pressed', i === j))
  como.className = 'ficha paso' + (i + 1)
  if (i < 2 || calma.matches) return cortaEn([0, 1, 6][i])
  for (let n = 1; n <= 6; n++) { cortaEn(n); await pausa(110); if (mio !== turno) return }
}
pasos.forEach((b, i) => b.addEventListener('click', () => daPaso(i)))
// La primera vez que se ve, recorre los tres pasos
new IntersectionObserver(async ([e], o) => {
  if (!e.isIntersecting) return
  o.disconnect()
  if (calma.matches || turno) return
  for (const i of [0, 1, 2]) { daPaso(i); const mio = turno; await pausa(1100); if (mio !== turno) return }
}, { threshold: .7 }).observe(como)

function reparte(f) {
  const n = ['seguras', 'dudosas', 'fuera'].map(k => f[k])
  document.querySelectorAll('#reparto i').forEach((e, i) => e.style.flexGrow = n[i])
  $('#reparto').setAttribute('aria-label', `De ${miles(f.revisadas)} palabras, ${miles(n[0])} tienen origen árabe seguro, ${miles(n[1])} lo tienen dudoso y ${miles(n[2])} se estudiaron y se descartaron`)
}
// Las cifras y la versión las escribe actualiza.py en el HTML
reparte(Object.fromEntries([...document.querySelectorAll('[data-n]')].map(e => [e.dataset.n, +e.textContent.replace(/\D/g, '')])))

/* ---- Logotipo: el tinte nace donde entra el puntero ---- */
const nombre = $('.nombre'), entre = (v, max) => Math.min(max, Math.max(0, v))
for (const paso of ['pointerenter', 'pointerleave']) $('.marca').addEventListener(paso, e => {
  // Si aún se está tiñendo, el centro no se mueve: daría un salto
  if (nombre.getAnimations().some(a => a.playState === 'running' && a.currentTime > 0)) return
  const c = nombre.getBoundingClientRect()
  nombre.style.setProperty('--px', entre(e.clientX - c.left, c.width) + 'px')
  nombre.style.setProperty('--py', entre(e.clientY - c.top, c.height) + 'px')
})

/* ---- Arranque ---- */
navega()
const inicio = textoDe(est.sel)
if (recibido) {
  ed.value = inicio
  lee(recibido).then(t => {
    TEXTOS[0].texto = t.replace(/\r\n?/g, '\n').normalize('NFC')
    if (est.sel === 'compartido' && est.textos.compartido === undefined) { ed.value = TEXTOS[0].texto; cuenta() }
  }).catch(() => { ed.placeholder = 'Este enlace está incompleto. Pide que te lo envíen otra vez.' })
} else if (leido || calma.matches || vista !== 'probar') ed.value = inicio
else {
  // Solo la primera visita: el texto se escribe solo y se ve a la fuente reconocer cada palabra.
  const t0 = performance.now(), dura = 1800
  escribiendo = { texto: inicio }
  escribiendo.reloj = setInterval(() => {
    const p = Math.min(1, (performance.now() - t0) / dura)
    ed.value = inicio.slice(0, Math.ceil(inicio.length * p))
    cuenta()
    if (p === 1) { acabaEscritura(); guarda() }
  }, 30)
}
cuenta()
fetch('fuente/lexico.json').then(r => r.json()).then(l => {
  SEG = new Set(l.seguras.split(' ')); DUD = new Set(l.dudosas.split(' ')); MIN = new Set(l.minusculas.split(' '))
  NSEG = new Set((l.nombresSeguros || '').split(' ')); NDUD = new Set((l.nombresDudosos || '').split(' '))
  listo = true; cuenta()
}).catch(() => { $('#b-ar').hidden = $('#b-du').hidden = true })
}
