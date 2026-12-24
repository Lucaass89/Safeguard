export const SITIO = 'https://safeguard-ar.vercel.app'

const GENERAL = {
  titulo: 'SafeGuard — Protegé el clic. Enseñá en el momento.',
  descripcion:
    'SafeGuard protege a las personas frente a enlaces y códigos QR, y entrena a los equipos con simulaciones de phishing reales de la región.',
}

export const PAGINAS = {
  '/': GENERAL,
  '/personas': {
    titulo: 'SafeLink gratis: revisá un enlace antes de abrirlo — SafeGuard',
    descripcion:
      'Pegá un enlace, un QR, un mensaje de WhatsApp, un correo o un archivo y SafeLink te dice con un color si conviene abrirlo y por qué. Gratis y sin cuenta.',
  },
  '/revisar': {
    titulo: 'Revisá un enlace, un WhatsApp o un correo gratis — SafeGuard',
    descripcion:
      'Pegá lo que te llegó y SafeLink te dice con un color si parece un engaño, por qué y qué te conviene hacer. Sin cuenta y sin guardar lo que revisás.',
  },
  '/revisar/qr': {
    titulo: 'Leer un código QR y saber a dónde lleva — SafeGuard',
    descripcion:
      'Apuntá la cámara o subí la foto de un código QR y SafeLink te dice qué trae y si conviene abrirlo, antes de entrar. Gratis y sin cuenta.',
  },
  '/empresas': {
    titulo: 'PhishGuard: simulaciones de phishing para tu equipo — SafeGuard',
    descripcion:
      'Campañas de phishing simulado para PyMEs e instituciones educativas, con explicación en el momento, tablero e informe. Sin sanciones y sin instalar nada.',
  },
  '/piloto': {
    titulo: 'Pedí un piloto gratis de PhishGuard — SafeGuard',
    descripcion:
      'Probá PhishGuard gratis durante 60 días con hasta 50 personas de tu empresa, colegio u organización. Pedilo desde acá y te respondemos por correo.',
  },
  '/contacto': {
    titulo: 'Contacto — SafeGuard',
    descripcion: 'Escribinos por correo o WhatsApp sobre PhishGuard, SafeLink o algo sospechoso que te llegó.',
  },
  '/guia': {
    titulo: 'Guía de PhishGuard: cómo usarlo paso a paso — SafeGuard',
    descripcion:
      'Cómo empezar con un piloto de PhishGuard, cargar a tu equipo, armar una campaña, leer el tablero y guardar el informe, paso a paso.',
  },
  '/terminos': {
    titulo: 'Términos y condiciones — SafeGuard',
    descripcion: 'Las condiciones de uso de SafeLink y PhishGuard contadas en palabras de todos los días.',
  },
  '/privacidad': {
    titulo: 'Privacidad: qué hacemos con los datos — SafeGuard',
    descripcion: 'Qué analiza SafeLink, qué sale de tu navegador, qué se guarda con cuenta y sin cuenta, y qué registra PhishGuard.',
  },
}

export const PRIVADAS = ['/panel', '/perfil', '/phishguard', '/safelink', '/simulacion', '/bien', '/c', '/ingresar', '/adquirir']

const ABIERTAS = ['/funcion']

const NO_ENCONTRADA = {
  titulo: 'Página no encontrada — SafeGuard',
  descripcion: 'Esta dirección no existe en SafeGuard. Volvé al inicio o revisá algo que te llegó con SafeLink.',
}

export function normalizarRuta(ruta) {
  const limpia = String(ruta ?? '/').split(/[?#]/)[0].replace(/\/+$/, '')
  return limpia === '' ? '/' : limpia
}

export function esPrivada(ruta) {
  const limpia = normalizarRuta(ruta)
  return PRIVADAS.some((base) => limpia === base || limpia.startsWith(`${base}/`))
}

export function existeRuta(ruta) {
  const limpia = normalizarRuta(ruta)
  return Boolean(PAGINAS[limpia]) || esPrivada(limpia) || ABIERTAS.some((base) => limpia.startsWith(`${base}/`))
}

export function metaDe(ruta) {
  const limpia = normalizarRuta(ruta)
  const existe = existeRuta(limpia)
  const pagina = PAGINAS[limpia] ?? (existe ? GENERAL : NO_ENCONTRADA)
  return {
    ...pagina,
    canonica: `${SITIO}${PAGINAS[limpia] ? (limpia === '/' ? '/' : limpia) : '/'}`,
    indexar: existe && !esPrivada(limpia),
  }
}

export function sitemap(fecha) {
  const filas = Object.keys(PAGINAS).map(
    (ruta) =>
      `  <url>\n    <loc>${SITIO}${ruta}</loc>\n    <lastmod>${fecha}</lastmod>\n    <priority>${ruta === '/' ? '1.0' : '0.8'}</priority>\n  </url>`,
  )
  return `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${filas.join('\n')}\n</urlset>\n`
}

function escaparAtributo(texto) {
  return String(texto).replaceAll('&', '&amp;').replaceAll('"', '&quot;').replaceAll('<', '&lt;').replaceAll('>', '&gt;')
}

function reemplazar(html, patron, nuevo) {
  if (!patron.test(html)) throw new Error(`No encontré ${patron} en index.html`)
  return html.replace(patron, nuevo)
}

export function htmlDePagina(html, ruta) {
  const datos = metaDe(ruta)
  const titulo = escaparAtributo(datos.titulo)
  const descripcion = escaparAtributo(datos.descripcion)
  let salida = html
  salida = reemplazar(salida, /<title>[^<]*<\/title>/, `<title>${titulo}</title>`)
  salida = reemplazar(salida, /(<meta\s+name="description"\s+content=")[^"]*(")/, `$1${descripcion}$2`)
  salida = reemplazar(salida, /(<link rel="canonical" href=")[^"]*(")/, `$1${datos.canonica}$2`)
  salida = reemplazar(salida, /(<meta property="og:url" content=")[^"]*(")/, `$1${datos.canonica}$2`)
  salida = reemplazar(salida, /(<meta property="og:title" content=")[^"]*(")/, `$1${titulo}$2`)
  salida = reemplazar(salida, /(<meta\s+property="og:description"\s+content=")[^"]*(")/, `$1${descripcion}$2`)
  salida = reemplazar(salida, /(<meta name="twitter:title" content=")[^"]*(")/, `$1${titulo}$2`)
  salida = reemplazar(salida, /(<meta\s+name="twitter:description"\s+content=")[^"]*(")/, `$1${descripcion}$2`)
  return salida
}

export function robots() {
  const reglas = PRIVADAS.flatMap((ruta) => [`Disallow: ${ruta}$`, `Disallow: ${ruta}/`])
  return ['User-agent: *', 'Allow: /', ...reglas, '', `Sitemap: ${SITIO}/sitemap.xml`, ''].join('\n')
}
