import { dominioBase } from './analisis.js'

export function tipoDeVista(resultado) {
  const { contenido } = resultado ?? {}
  if (contenido === 'mensaje') return resultado.texto?.trim() ? 'mensaje' : null
  if (contenido === 'correo') return resultado.correo ? 'correo' : null
  if (contenido === 'pdf' && resultado.paginas?.lista?.some((pagina) => pagina.imagen)) return 'pdf'
  return resultado?.archivo ? 'archivo' : null
}

export function partesDelHost(direccion) {
  let host
  try {
    host = new URL(direccion).hostname
  } catch {
    host = String(direccion ?? '')
  }
  const limpio = host.toLowerCase().replace(/^www\./, '')
  const dominio = dominioBase(limpio)
  return dominio && limpio.endsWith(`.${dominio}`) ? { sub: limpio.slice(0, -dominio.length), dominio } : { sub: '', dominio: limpio }
}

export function inicialDe(nombre) {
  return (String(nombre ?? '').match(/[\p{L}\p{N}]/u)?.[0] ?? '?').toUpperCase()
}

const ESPERAS = [
  [0, 'Abriendo el sitio en un navegador aparte…'],
  [3500, 'Esperando a que termine de cargar…'],
  [9000, 'Está tardando más de lo común. Seguimos intentando…'],
]

export function textoDeEspera(milisegundos) {
  return ESPERAS.findLast(([desde]) => milisegundos >= desde)?.[1] ?? ESPERAS[0][1]
}
