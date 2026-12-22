import { decodificarTexto, interpretarCorreo, separarCabeceras } from './correoMime.js'
import { leerOle } from './ole.js'

const PROPIEDAD = /^__substg1\.0_([0-9A-F]{4})([0-9A-F]{4})$/i
const ADJUNTO = /^__attach_version1\.0_#[0-9A-F]+$/i

const ASUNTO = '0037'
const CUERPO = '1000'
const CUERPO_HTML = '1013'
const CABECERAS = '007D'
const DE_NOMBRE = ['0C1A', '0042']
const DE_CORREO = ['5D01', '5D02', '0C1F', '0065']
const PARA = '0E04'
const NOMBRE_LARGO = '3707'
const NOMBRE_CORTO = '3704'
const DATOS = '3701'
const TIPO_MIME = '370E'
const CONTENIDO_ID = '3712'

function propiedadesDe(entradas) {
  const propiedades = new Map()
  for (const entrada of entradas) {
    const hallada = entrada.nombre.match(PROPIEDAD)
    if (!hallada) continue
    const [, id, tipo] = hallada
    propiedades.set(id.toUpperCase(), { tipo: tipo.toUpperCase(), leer: entrada.leer })
  }
  return {
    bytes: (id) => propiedades.get(id)?.leer() ?? null,
    texto: (id) => {
      const propiedad = propiedades.get(id)
      if (!propiedad) return ''
      const bytes = propiedad.leer()
      const leido = propiedad.tipo === '001F' ? new TextDecoder('utf-16le').decode(bytes) : decodificarTexto(bytes)
      return leido.replace(/\0+$/, '')
    },
  }
}

function parte(tipo, datos) {
  const { bytes = null, texto = null, ...resto } = datos
  return {
    tipo,
    nombre: '',
    adjunta: false,
    cid: '',
    ...resto,
    get bytes() {
      return bytes ?? new TextEncoder().encode(texto ?? '')
    },
    get texto() {
      return texto ?? decodificarTexto(bytes ?? new Uint8Array())
    },
  }
}

const primera = (lista, leer) => lista.map(leer).find((valor) => valor) ?? ''

export function leerMsg(bytes) {
  const ole = leerOle(bytes)
  if (!ole) return null
  const raiz = propiedadesDe(ole.entradas.filter((entrada) => !entrada.ruta.includes('/')))
  const { cabeceras } = separarCabeceras(raiz.texto(CABECERAS))
  const poner = (clave, valor) => {
    if (!cabeceras.has(clave) && valor) cabeceras.set(clave, [valor])
  }
  const correo = primera(DE_CORREO, (id) => {
    const valor = raiz.texto(id)
    return valor.includes('@') ? valor : ''
  })
  const nombre = primera(DE_NOMBRE, (id) => raiz.texto(id)).replace(/"/g, '')
  poner('from', correo ? `"${nombre}" <${correo}>` : nombre)
  poner('subject', raiz.texto(ASUNTO))
  poner('to', raiz.texto(PARA))

  const partes = []
  const html = raiz.texto(CUERPO_HTML)
  const texto = raiz.texto(CUERPO)
  if (html) partes.push(parte('text/html', { texto: html }))
  if (texto) partes.push(parte('text/plain', { texto }))
  const carpetas = new Map()
  for (const entrada of ole.entradas) {
    const [carpeta, ...resto] = entrada.ruta.split('/')
    if (!ADJUNTO.test(carpeta) || resto.length !== 1) continue
    carpetas.set(carpeta, [...(carpetas.get(carpeta) ?? []), entrada])
  }
  for (const entradas of carpetas.values()) {
    const propias = propiedadesDe(entradas)
    const datos = propias.bytes(DATOS)
    const llamado = propias.texto(NOMBRE_LARGO) || propias.texto(NOMBRE_CORTO)
    if (!datos && !llamado) continue
    partes.push(
      parte(propias.texto(TIPO_MIME).toLowerCase() || 'application/octet-stream', {
        bytes: datos ?? new Uint8Array(),
        nombre: llamado.split(/[/\\]/).pop().trim(),
        adjunta: true,
        cid: propias.texto(CONTENIDO_ID),
      }),
    )
  }
  if (!partes.length && !cabeceras.size) return null
  return interpretarCorreo({ cabeceras, partes })
}
