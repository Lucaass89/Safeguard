export const RUTA_FOTO = '/api/vista-previa'

const ESPERA = 32_000
const GUARDADAS = 12
const IMAGEN = /^data:image\/(?:webp|jpeg|png);base64,[a-z0-9+/]+=*$/i

const guardadas = new Map()

function texto(valor, largo) {
  return typeof valor === 'string' ? valor.slice(0, largo) : ''
}

const entreCeroYUno = (valor) => Number.isFinite(valor) && valor >= 0 && valor <= 1

function zonasValidas(zonas) {
  return (Array.isArray(zonas) ? zonas : [])
    .filter((zona) => ['clave', 'tarjeta', 'codigo', 'datos'].includes(zona?.que) && [zona.y, zona.w, zona.h].every(entreCeroYUno) && Math.abs(zona.x) <= 1)
    .slice(0, 4)
    .map(({ que, x, y, w, h }) => ({ que, x: Math.max(0, x), y, w: Math.min(w, 1 - Math.max(0, x)), h }))
}

export function fotoValida(datos) {
  if (!datos || typeof datos !== 'object') return null
  if (typeof datos.fallo === 'string') return { fallo: datos.fallo }
  const imagen = typeof datos.imagen === 'string' && IMAGEN.test(datos.imagen) ? datos.imagen : null
  const descarga = texto(datos.descarga, 120)
  if (!imagen && !descarga) return null
  const pide = datos.pide && typeof datos.pide === 'object' ? datos.pide : {}
  return {
    imagen,
    ancho: Number(datos.ancho) > 0 ? Number(datos.ancho) : 412,
    alto: Number(datos.alto) > 0 ? Number(datos.alto) : 820,
    url: /^https?:\/\//i.test(datos.url ?? '') ? datos.url.slice(0, 2048) : '',
    estado: Number.isInteger(datos.estado) ? datos.estado : null,
    titulo: texto(datos.titulo, 140),
    encabezado: texto(datos.encabezado, 300),
    logo: texto(datos.logo, 80),
    vacia: datos.vacia === true,
    control: datos.control === true,
    orden: datos.orden === true,
    descarga,
    pide: { clave: pide.clave === true, tarjeta: pide.tarjeta === true, codigo: pide.codigo === true, datos: pide.datos === true },
    zonas: zonasValidas(datos.zonas),
  }
}

async function traer(url, ficha, pedir, espera) {
  try {
    const respuesta = await pedir(RUTA_FOTO, {
      method: 'POST',
      headers: { 'content-type': 'application/json', authorization: `Bearer ${ficha}` },
      body: JSON.stringify({ url }),
      signal: AbortSignal.timeout(espera),
    })
    if (!/json/i.test(respuesta.headers.get('content-type') ?? '')) return { fallo: 'sin_funcion' }
    return fotoValida(await respuesta.json()) ?? { fallo: 'conexion' }
  } catch (error) {
    return { fallo: error?.name === 'TimeoutError' ? 'tiempo' : 'conexion' }
  }
}

export async function pedirFoto(url, { ficha = null, pedir = fetch, espera = ESPERA } = {}) {
  if (!ficha) return { fallo: 'sesion' }
  if (!guardadas.has(url)) {
    if (guardadas.size >= GUARDADAS) guardadas.delete(guardadas.keys().next().value)
    guardadas.set(url, traer(url, ficha, pedir, espera))
  }
  const foto = await guardadas.get(url)
  if (foto.fallo) guardadas.delete(url)
  return foto
}

export function olvidarFotos() {
  guardadas.clear()
}

const FALLOS = {
  sesion: 'Entrá con tu cuenta para ver una foto del sitio.',
  limite: 'Pediste muchas fotos seguidas. Probá de nuevo en unos minutos.',
  completo: 'Por hoy no podemos sacar más fotos. El resultado vale igual.',
  ocupado: 'Hay muchas fotos en camino. Probá de nuevo en un ratito.',
  tiempo: 'El sitio tardó demasiado en cargar y no llegamos a sacarle la foto.',
  no_resuelve: 'No hay ningún sitio en esa dirección, así que no hay nada para mostrar.',
  dns: 'No pudimos encontrar el servidor del sitio.',
  bloqueado: 'La dirección apunta a una red interna, así que por seguridad no la abrimos.',
  tls: 'La conexión segura del sitio está rota, así que no lo abrimos.',
  saltos: 'El sitio te manda de una dirección a otra sin terminar nunca.',
}

const SE_PUEDE_REPETIR = new Set(['limite', 'ocupado', 'tiempo', 'conexion', 'permiso'])

export function textoDeFallo(fallo) {
  return FALLOS[fallo] ?? 'No pudimos sacarle una foto al sitio.'
}

export function convieneRepetir(fallo) {
  return SE_PUEDE_REPETIR.has(fallo)
}
