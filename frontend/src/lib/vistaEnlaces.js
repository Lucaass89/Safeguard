import { combinarConEnriquecimiento } from './analisis.js'
import { sacarEnvoltorio } from './envoltorios.js'
import { tramosDeEnlace } from './enlacesTexto.js'
import { analizarDireccion } from './lecturaMensaje.js'
import { elegirMarcas, marcasDeEvidencias, numeroDe, partirConMarcas } from './marcasVista.js'
import { PUNTAJE } from './puntaje.js'

const sinWww = (host) => String(host ?? '').replace(/^www\./, '')

export function sitioDeDireccion(direccion, enlaces = []) {
  const leido = analizarDireccion(sacarEnvoltorio(direccion))
  if (!leido || leido.sinSitio) return null
  return enlaces.find((enlace) => enlace.url === leido.url) ?? leido
}

export function puntosAlAbrir(host, resultado) {
  const { url, extra } = resultado?.revision ?? {}
  const leido = url && extra && !extra.fallo ? analizarDireccion(url) : null
  return leido && sinWww(leido.host) === sinWww(host) ? combinarConEnriquecimiento(leido, extra).puntuacion : 0
}

export function numeroDelEnlace(sitio, numeros) {
  for (const motivo of sitio.motivos ?? []) {
    const numero = numeroDe(numeros, motivo)
    if (numero) return numero
  }
  for (const [motivo, numero] of numeros ?? []) {
    if (sitio.dominio && motivo.includes(sitio.dominio)) return numero
  }
  return null
}

export function vistaDelEnlace(direccion, resultado, numeros) {
  const sitio = sitioDeDireccion(direccion, resultado?.enlaces)
  if (!sitio) return null
  const numero = numeroDelEnlace(sitio, numeros)
  const { peligroso, precaucion } = PUNTAJE.umbrales
  const senalado = numero !== null && resultado?.nivel !== 'verde'
  const puntos = Math.max(sitio.puntuacion, puntosAlAbrir(sitio.host, resultado))
  const nivel = puntos >= peligroso || (senalado && resultado.nivel === 'rojo') ? 'rojo' : puntos >= precaucion || senalado ? 'amarillo' : 'gris'
  return { host: sinWww(sitio.host || sitio.dominio), url: sitio.url, nivel, numero }
}

function sinPisarEnlaces(marcas, enlaces) {
  return marcas.flatMap((marca) => {
    let libres = [{ ...marca }]
    for (const enlace of enlaces) {
      libres = libres.flatMap((libre) => {
        if (libre.hasta <= enlace.desde || libre.desde >= enlace.hasta) return [libre]
        return [
          { ...libre, hasta: enlace.desde },
          { ...libre, desde: enlace.hasta },
        ].filter((parte) => parte.hasta > parte.desde)
      })
    }
    return libres.map((libre, indice) => ({ ...libre, numero: indice === libres.length - 1 ? libre.numero : null, seguido: indice < libres.length - 1 }))
  })
}

export function tramosConPistas(texto, resultado, numeros, { completos = false } = {}) {
  const fuente = String(texto ?? '')
  const deTexto = marcasDeEvidencias(resultado?.evidencias, numeros, { hasta: fuente.length })
  const enlaces = tramosDeEnlace(fuente, { completos }).flatMap((tramo) => {
    const vista = vistaDelEnlace(tramo.texto, resultado, numeros)
    if (!vista) return []
    const cubre = deTexto.find((marca) => marca.desde <= tramo.desde && marca.hasta >= tramo.hasta)
    return [{ desde: tramo.desde, hasta: tramo.hasta, enlace: vista, numero: vista.numero ?? cubre?.numero ?? null, texto: '' }]
  })
  const limpias = sinPisarEnlaces(deTexto, enlaces).filter((marca) => fuente.slice(marca.desde, marca.hasta).trim().length > 1)
  return partirConMarcas(fuente, elegirMarcas([...enlaces, ...limpias]))
}
