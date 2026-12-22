import { combinarConAmenaza, combinarConEnriquecimiento, dominioBase, marcarSinVerificar } from './analisis.js'
import { sinFragmento } from './enlace.js'
import { numeroDe } from './marcasVista.js'
import { SIN_BASE, VISTO_A_MEDIAS } from './veredicto.js'

const SIN_SITIO = new Set(['no_resuelve', 'dns', 'bloqueado', 'protocolo'])
const ORDEN = { verde: 0, gris: 1, amarillo: 2, rojo: 3 }
const BAJA_PROGRAMA =
  /\.(?:apk|xapk|apks|exe|scr|pif|bat|cmd|msi|msix|appx|dll|hta|lnk|iso|img|vhdx?|dmg|pkg|js|jse|vbs|vbe|wsf|ps1|jar|reg|mobileconfig|docm|xlsm|pptm|one)$/i

function hostDe(direccion) {
  try {
    return new URL(direccion).hostname.toLowerCase()
  } catch {
    return ''
  }
}

const sinWww = (host) => host.replace(/^www\./, '')

export function direccionParaFoto(resultado) {
  if (!resultado || resultado.sinSitio || resultado.demasiadoLarga || SIN_SITIO.has(resultado.falloAlSeguir)) return null
  const direccion = resultado.revision?.url ?? (resultado.contenido ? null : resultado.url)
  if (!/^https?:\/\/[^\s/]+/i.test(direccion ?? '') || direccion.length > 2048) return null
  return sinFragmento(direccion)
}

export function dominioDeLaFoto(foto) {
  const host = hostDe(foto?.url)
  return host ? dominioBase(host) : null
}

export function datosConFoto(extra, foto, revisada) {
  const previo = { ...extra }
  delete previo.fallo
  delete previo.error
  const { pide = {} } = foto
  const donde = dominioDeLaFoto(foto)
  const antes = dominioBase(hostDe(previo.destino ?? revisada))
  const visto = {
    formulario_clave: Boolean(pide.clave),
    formulario_tarjeta: Boolean(pide.tarjeta),
    pide_codigo: Boolean(pide.codigo),
    pide_documento: Boolean(pide.datos),
    archivo_peligroso: BAJA_PROGRAMA.test(foto.descarga ?? ''),
  }
  if (donde && donde !== antes) {
    return {
      ...visto,
      destino: foto.url,
      dominio: donde,
      cadena: [...(Array.isArray(previo.cadena) ? previo.cadena : [revisada]), foto.url],
      titulo: foto.titulo || null,
      encabezado: foto.encabezado || null,
      logo: foto.logo || null,
    }
  }
  return {
    ...previo,
    ...Object.fromEntries(Object.entries(visto).map(([clave, valor]) => [clave, Boolean(previo[clave] || valor)])),
    titulo: foto.titulo || previo.titulo || null,
    encabezado: [previo.encabezado, foto.encabezado].filter(Boolean).join(' · ') || null,
    logo: previo.logo || foto.logo || null,
  }
}

export function resultadoConFoto(resultado, foto, amenaza = null) {
  const { revision } = resultado ?? {}
  if (!revision?.base || !foto || foto.fallo) return { resultado, subio: false }
  const extra = datosConFoto(revision.extra, foto, revision.url)
  const seAbrioAhora = !revision.extra || Boolean(revision.extra.fallo)
  let nuevo = combinarConEnriquecimiento(combinarConAmenaza(revision.base, amenaza), extra)
  if (seAbrioAhora) nuevo = marcarSinVerificar(nuevo, VISTO_A_MEDIAS)
  if (revision.fallo && !amenaza) nuevo = marcarSinVerificar(nuevo, SIN_BASE)
  const diferencia = ORDEN[nuevo.nivel] - ORDEN[resultado.nivel] || (nuevo.nivel === 'verde' ? 0 : nuevo.puntuacion - resultado.puntuacion)
  const subio = diferencia > 0
  return subio || (seAbrioAhora && diferencia === 0) ? { resultado: { ...nuevo, revision: { ...revision, extra } }, subio } : { resultado, subio }
}

const CAMPO = {
  clave: { senal: /^(?:pide_clave|pide_en_pagina_gratis|manda_a_un_chat)/, texto: 'Acá pide tu clave' },
  tarjeta: { senal: /^(?:pide_tarjeta|pide_en_pagina_gratis|manda_a_un_chat)/, texto: 'Acá pide tu tarjeta' },
  codigo: { senal: /^pide_codigo/, texto: 'Acá pide un código' },
  datos: { senal: /^pide_datos/, texto: 'Acá pide tus datos' },
}

export function zonasDeLaFoto(resultado, foto, numeros) {
  if (!foto?.zonas?.length || resultado?.nivel === 'verde') return []
  const usados = new Set()
  return foto.zonas.map((zona) => {
    const { senal, texto } = CAMPO[zona.que]
    const motivo = (resultado.senales ?? []).find((una) => senal.test(una.id))
    const numero = motivo ? numeroDe(numeros, motivo.texto) : null
    const repetido = usados.has(numero)
    usados.add(numero)
    return { ...zona, texto, numero: repetido ? null : numero }
  })
}

export function hace(dias) {
  if (!Number.isFinite(dias) || dias < 0) return ''
  if (dias < 1) return 'hoy'
  if (dias < 2) return 'ayer'
  if (dias < 60) return `hace ${Math.floor(dias)} días`
  if (dias < 365) return `hace ${Math.floor(dias / 30)} meses`
  const anios = Math.floor(dias / 365)
  return anios === 1 ? 'hace más de un año' : `hace ${anios} años`
}

export function respuestaDe(estado) {
  if (estado === 404 || estado === 410) return `La página no existe (error ${estado})`
  if (estado === 401 || estado === 403 || estado === 429 || estado === 451) return `No dejó entrar a nuestro navegador (error ${estado})`
  return estado >= 500 ? `El sitio está fallando (error ${estado})` : `Dio un error (${estado})`
}

const conMayuscula = (frase) => frase.charAt(0).toUpperCase() + frase.slice(1)

const MILES = new Intl.NumberFormat('es-AR')

export function loQuePide(extra) {
  return [
    extra?.formulario_clave && 'tu clave',
    extra?.formulario_tarjeta && 'los datos de tu tarjeta',
    extra?.pide_codigo && 'un código',
    extra?.pide_documento && 'tu DNI, CUIL o CBU',
  ].filter(Boolean)
}

export function enLista(partes) {
  if (partes.length < 2) return partes[0] ?? ''
  return `${partes.slice(0, -1).join(', ')} y ${partes.at(-1)}`
}

export function fichaDelSitio(resultado, foto = null) {
  const guardado = resultado?.revision?.extra ?? null
  const extra = foto && !foto.fallo ? datosConFoto(guardado, foto, resultado?.revision?.url ?? resultado?.url) : guardado
  if (!extra || (extra.fallo && !foto)) return []
  const dudoso = resultado.nivel === 'rojo' || resultado.nivel === 'amarillo'
  const inicial = sinWww(hostDe(resultado.revision?.url ?? resultado.url))
  const final = sinWww(hostDe(extra.meta_destino || extra.destino || ''))
  const pide = loQuePide(extra)
  const dias = Number.isFinite(extra.edad_dias) ? extra.edad_dias : null
  const filas = [
    extra.titulo && { id: 'titulo', rotulo: 'Título de la página', valor: extra.titulo },
    foto?.estado >= 400 && { id: 'estado', rotulo: 'Qué contestó', valor: respuestaDe(foto.estado) },
    final && inicial && final !== inicial && { id: 'destino', rotulo: 'El enlace decía', valor: inicial, sitio: true, tono: dudoso ? 'mal' : null },
    { id: 'pide', rotulo: 'Qué te pide', valor: pide.length ? conMayuscula(enLista(pide)) : 'No vimos que pida claves ni tarjetas', tono: pide.length && dudoso ? 'mal' : null },
    dias !== null && { id: 'edad', rotulo: 'El sitio se registró', valor: conMayuscula(hace(dias)), tono: dias < 30 ? 'mal' : dias >= 365 ? 'bien' : null },
    (foto?.descarga || extra.archivo_peligroso) && { id: 'descarga', rotulo: 'Baja un archivo', valor: foto?.descarga || 'Un programa o una app para instalar', tono: 'mal' },
    resultado.puestoPopular && { id: 'popular', rotulo: 'Visitas', valor: `Puesto ${MILES.format(resultado.puestoPopular)} entre los sitios más visitados del mundo`, tono: 'bien' },
  ]
  return filas.filter(Boolean)
}

const COLOR = { rojo: 'rojo', amarillo: 'amarillo', gris: 'gris', verde: 'verde' }

export function avisoDeCambio(antes, despues) {
  const pide = loQuePide(despues.revision?.extra)
  const que = pide.length ? `vimos que pide ${enLista(pide)}` : 'vimos algo más'
  return antes.nivel === despues.nivel ? `Al abrir la página ${que}.` : `Al abrir la página ${que}, así que el resultado pasó a ${COLOR[despues.nivel]}.`
}
