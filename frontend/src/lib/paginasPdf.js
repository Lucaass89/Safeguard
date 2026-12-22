const PAGINAS_LEIDAS = 40
const PAGINAS_CON_TEXTO = 12
const PAGINAS_DIBUJADAS = 3

const entre = (valor) => Math.min(1, Math.max(0, valor))

function caja(vista, x1, y1, x2, y2) {
  const izquierda = entre(Math.min(x1, x2) / vista.width)
  const arriba = entre(Math.min(y1, y2) / vista.height)
  const derecha = entre(Math.max(x1, x2) / vista.width)
  const abajo = entre(Math.max(y1, y2) / vista.height)
  return { x: izquierda, y: arriba, w: derecha - izquierda, h: abajo - arriba }
}

export function textoConLugares(contenido, vista, desde = 0) {
  let texto = ''
  const piezas = []
  const [a, b, c, d, e, f] = vista.transform
  for (const item of contenido.items) {
    if (typeof item.str !== 'string') continue
    if (item.str) {
      const [ta, tb, tc, td, te, tf] = item.transform
      const x = a * te + c * tf + e
      const y = b * te + d * tf + f
      const alto = Math.hypot(a * tc + c * td, b * tc + d * td) || Math.hypot(ta, tb)
      const ancho = (item.width ?? 0) * vista.scale
      if (item.str.trim()) {
        const pareja = contenido.styles?.[item.fontName]?.fontFamily === 'monospace'
        const lugar = caja(vista, x, y - alto, x + ancho, y + alto * 0.22)
        piezas.push({ desde: desde + texto.length, hasta: desde + texto.length + item.str.length, texto: item.str, pareja, ...lugar })
      }
      texto += item.str
    }
    if (item.hasEOL) texto += '\n'
  }
  return { texto, piezas }
}

export function enlacesDeAnotaciones(anotaciones, vista) {
  const enlaces = []
  for (const anotacion of anotaciones ?? []) {
    const url = anotacion.url ?? anotacion.unsafeUrl
    if (!url || !anotacion.rect) continue
    const [x1, y1, x2, y2] = anotacion.rect
    const [ax, ay] = vista.convertToViewportPoint(x1, y1)
    const [bx, by] = vista.convertToViewportPoint(x2, y2)
    enlaces.push({ url: String(url).trim(), ...caja(vista, ax, ay, bx, by) })
  }
  return enlaces
}

function porQueFallo(error) {
  if (error?.name === 'PasswordException') return 'protegido'
  return 'ilegible'
}

export async function leerPaginas(bytes, { pdfjs, dibujar = null, leerQr = null, paginas: hasta = PAGINAS_LEIDAS, dibujadas = PAGINAS_DIBUJADAS, opciones = {} }) {
  const tarea = pdfjs.getDocument({ data: bytes.slice(), verbosity: 0, stopAtErrors: false, ...opciones })
  let documento
  try {
    documento = await tarea.promise
  } catch (error) {
    await Promise.resolve(tarea.destroy?.()).catch(() => {})
    return { paginas: [], total: 0, texto: '', fallo: porQueFallo(error) }
  }
  const paginas = []
  let texto = ''
  try {
    for (let numero = 1; numero <= Math.min(documento.numPages, hasta); numero += 1) {
      const leida = { numero, ancho: 0, alto: 0, piezas: [], enlaces: [], codigos: [], imagen: null, letras: 0 }
      paginas.push(leida)
      try {
        const pagina = await documento.getPage(numero)
        const vista = pagina.getViewport({ scale: 1 })
        leida.ancho = vista.width
        leida.alto = vista.height
        leida.enlaces = enlacesDeAnotaciones(await pagina.getAnnotations(), vista)
        if (numero <= PAGINAS_CON_TEXTO) {
          if (texto) texto += '\n\n'
          const deTexto = textoConLugares(await pagina.getTextContent(), vista, texto.length)
          texto += deTexto.texto
          leida.letras = deTexto.texto.replace(/[^\p{L}]/gu, '').length
          if (numero <= dibujadas) leida.piezas = deTexto.piezas
        }
        if (dibujar && numero <= dibujadas) {
          const dibujo = await dibujar(pagina)
          leida.imagen = dibujo?.imagen ?? null
          if (leerQr && dibujo?.pixeles) leida.codigos = await leerQr(dibujo.pixeles).catch(() => [])
        }
        pagina.cleanup?.()
      } catch {
        leida.fallo = true
      }
    }
    return { paginas, total: documento.numPages, texto, fallo: null }
  } finally {
    await Promise.resolve(tarea.destroy?.()).catch(() => {})
  }
}
