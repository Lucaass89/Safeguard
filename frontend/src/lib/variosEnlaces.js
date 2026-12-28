import { combinarConAmenaza, combinarConEnriquecimiento, marcarSinAbrir, marcarSinVerificar } from './analisis.js'
import { hostsDelRecorrido, nombresParaBuscar } from './enlace.js'
import { enlaceConfiable, enlaceDeContacto } from './lecturaMensaje.js'
import { nuevaSenal } from './puntaje.js'
import { SIN_ABRIR, SIN_BASE } from './veredicto.js'

export const ENLACES_QUE_SE_ABREN = 5

const GRAVEDAD = { verde: 0, gris: 1, amarillo: 2, rojo: 3 }
const SIN_CONTESTAR = 'sin_abrir'
const LARGO_DEL_NOMBRE = 40

const sinWww = (host) => String(host ?? '').replace(/^www\./, '')
const sePuedeAbrir = (enlace) => !enlace.sinSitio && !enlace.demasiadoLarga
const sitioDe = (enlace) => (enlace.plataforma ? enlace.url : enlace.dominio)

export function enlacesParaAbrir(enlaces, { denunciado = () => false } = {}) {
  const abribles = (enlaces ?? []).filter(sePuedeAbrir)
  const dudosos = abribles.filter((enlace) => !enlaceDeContacto(enlace) && !enlaceConfiable(enlace))
  if (!dudosos.length) return { abren: abribles.slice(0, 1), completo: true, quedan: false }
  const comunes = dudosos.filter((enlace) => !enlace.deBaja)
  const candidatos = comunes.length ? comunes : dudosos
  const urgencia = (enlace) => (denunciado(enlace) ? 0 : enlace.plataforma?.tipo === 'acortador' ? 1 : 2)
  const enOrden = candidatos.map((enlace) => ({ enlace, lugar: urgencia(enlace) })).sort((a, b) => a.lugar - b.lugar).map(({ enlace }) => enlace)
  const vistos = new Set()
  const deCadaSitio = enOrden.filter((enlace) => !vistos.has(sitioDe(enlace)) && vistos.add(sitioDe(enlace)))
  const abren = candidatos.length <= ENLACES_QUE_SE_ABREN ? candidatos : deCadaSitio.slice(0, ENLACES_QUE_SE_ABREN)
  const abiertos = new Set(abren.map(sitioDe))
  return { abren, completo: deCadaSitio.length <= ENLACES_QUE_SE_ABREN, quedan: dudosos.some((enlace) => !abiertos.has(sitioDe(enlace))) }
}

export function peorAmenaza(amenazas, nombres = amenazas.keys()) {
  let peor = null
  for (const nombre of nombres) {
    const amenaza = amenazas.get(nombre)
    if (amenaza && (GRAVEDAD[amenaza.nivel] ?? 0) > (peor ? (GRAVEDAD[peor.nivel] ?? 0) : -1)) peor = amenaza
  }
  return peor
}

const nombresDe = (enlace, extra = null) => nombresParaBuscar([enlace.host || enlace.dominio, ...hostsDelRecorrido(extra)])

function cerrarEnlace(enlace, { respuestas, amenazas, perdonable }) {
  const abierto = respuestas.has(enlace.url)
  const extra = respuestas.get(enlace.url) ?? null
  const amenaza = peorAmenaza(amenazas, nombresDe(enlace, extra))
  if (!amenaza && !abierto) return { enlace, cerrado: enlace, extra: null, fallo: false }
  const conAmenaza = combinarConAmenaza(enlace, amenaza, { conNombre: true })
  if (!abierto) return { enlace, cerrado: conAmenaza, extra: null, fallo: false }
  const cerrado = extra ? combinarConEnriquecimiento(conAmenaza, extra) : marcarSinAbrir(conAmenaza, SIN_ABRIR)
  const noSeVio = !extra || Boolean(extra.fallo)
  if (noSeVio && cerrado.nivel === 'gris' && !conAmenaza.sinVerificar && perdonable(enlace)) return { enlace, cerrado: conAmenaza, extra: null, fallo: false }
  return { enlace, cerrado, extra, fallo: !extra }
}

function masGrave(cierres, respuestas) {
  const orden = ({ cerrado }) => [
    enlaceDeContacto(cerrado) && !cerrado.puntuacion ? 0 : GRAVEDAD[cerrado.nivel] + 1,
    cerrado.puntuacion,
    respuestas.has(cerrado.url) ? 1 : 0,
  ]
  return cierres.reduce((peor, cierre) => {
    if (!peor) return cierre
    const [suyo, delPeor] = [orden(cierre), orden(peor)]
    const distinto = suyo.findIndex((valor, indice) => valor !== delPeor[indice])
    return distinto >= 0 && suyo[distinto] > delPeor[distinto] ? cierre : peor
  }, null)
}

export function nombreDelEnlace(enlace) {
  const host = sinWww(enlace.host)
  if (enlace.plataforma?.tipo !== 'acortador') return enlace.plataforma ? host : enlace.dominio
  const camino = enlace.url.split('/').slice(3).join('/')
  const entero = camino ? `${host}/${camino}` : host
  return entero.length > LARGO_DEL_NOMBRE ? `${entero.slice(0, LARGO_DEL_NOMBRE)}…` : entero
}

function loQueQueda(cierres, principal) {
  const { nivel } = principal.cerrado
  if (nivel === 'verde') return null
  const nombre = nombreDelEnlace(principal.enlace)
  if (nivel !== 'gris') return `el que más dudas da es ${nombre}.`
  const sinVer = new Set(cierres.filter(({ cerrado }) => cerrado.nivel === 'gris' && !enlaceDeContacto(cerrado)).map(({ enlace }) => nombreDelEnlace(enlace)))
  return sinVer.size > 1 ? `no pudimos verificar ${sinVer.size}, como ${nombre}.` : `no pudimos verificar ${nombre}.`
}

function notaDeVarios({ cierres, principal, abren, quedan }) {
  const sitios = new Set(cierres.map(({ enlace }) => enlace).filter((enlace) => sePuedeAbrir(enlace) && !enlaceDeContacto(enlace)).map(sitioDe)).size
  const queda = loQueQueda(cierres, principal)
  if (sitios < 2 || (!quedan && !queda)) return []
  const trae = `Trae enlaces a ${sitios} sitios`
  if (!quedan) return [{ id: 'varios_enlaces', texto: `${trae}: ${queda}` }]
  const final = queda ? ` ${queda.charAt(0).toUpperCase()}${queda.slice(1)}` : ''
  return [{ id: 'varios_enlaces', texto: `${trae}: abrimos ${abren.length} y de los demás miramos la dirección.${final}` }]
}

function conNotas(resultado, notas) {
  if (!notas.length) return resultado
  return {
    ...resultado,
    motivos: [...resultado.motivos, ...notas.map((nota) => nota.texto)],
    senales: [...(resultado.senales ?? []), ...notas.map((nota) => nuevaSenal({ grupo: 'nota', peso: 0, fuerza: null, ...nota }))],
  }
}

export function marcarLoQueFalto(final, { abrio, fallo }) {
  let salida = final
  if (!abrio) salida = marcarSinAbrir(salida, SIN_ABRIR)
  if (fallo) salida = marcarSinVerificar(salida, SIN_BASE)
  return salida
}

const aperturaCon = ({ extra, cerrado }) => ({
  destino: extra?.destino ?? null,
  puesto_popular: extra?.puesto_popular ?? null,
  fallo: extra ? (extra.fallo ?? null) : SIN_CONTESTAR,
  cerrado,
})

async function preguntarTodo({ enlaces, nombres, remitente }, { abrir, consultar }) {
  const primera = consultar(nombres)
  let eleccion = enlacesParaAbrir(enlaces)
  if (!eleccion.completo) {
    const { amenazas } = await primera
    eleccion = enlacesParaAbrir(enlaces, { denunciado: (enlace) => Boolean(peorAmenaza(amenazas, nombresDe(enlace))) })
  }
  const [contestaron, propio, deEntrada] = await Promise.all([
    Promise.all(eleccion.abren.map(async (enlace) => [enlace.url, await abrir(enlace.url)])),
    remitente ? abrir(`https://${remitente}/`) : null,
    primera,
  ])
  const preguntados = new Set(nombres)
  const nuevos = nombresParaBuscar(contestaron.flatMap(([, extra]) => hostsDelRecorrido(extra))).filter((nombre) => !preguntados.has(nombre))
  const delCamino = nuevos.length ? await consultar(nuevos) : { amenazas: new Map(), fallo: null }
  const amenazas = new Map([...deEntrada.amenazas, ...delCamino.amenazas])
  return { ...eleccion, respuestas: new Map(contestaron), propio, amenazas, fallo: amenazas.size ? null : (deEntrada.fallo ?? delCamino.fallo) }
}

const enlacesDe = ({ local, releer }) => (releer ? (local.enlaces ?? []) : [local])

export function cerrarConRespuestas(plan, { abren, completo, quedan, respuestas, propio = null, amenazas = new Map(), fallo = null }) {
  const { local, releer } = plan
  const enlaces = enlacesDe(plan)
  const perdonable = (enlace) => !completo && enlace !== abren[0]
  const cierres = enlaces.map((enlace) => cerrarEnlace(enlace, { respuestas, amenazas, perdonable }))
  const principal = masGrave(cierres, respuestas)
  let leido = local
  if (releer && (principal || propio)) {
    const otros = new Map(cierres.filter((cierre) => cierre !== principal && cierre.cerrado !== cierre.enlace).map((cierre) => [cierre.enlace.url, aperturaCon(cierre)]))
    const abierto = principal ? { ...aperturaCon(principal), cerrado: null, de: principal.enlace.url, otros } : null
    leido = releer(abierto, propio) ?? local
  }
  const notas = releer && principal ? notaDeVarios({ cierres, principal, abren, quedan }) : []
  const base = combinarConAmenaza(conNotas(leido, notas), fallo ? null : peorAmenaza(amenazas), { conNombre: Boolean(releer) })
  const final = marcarLoQueFalto(combinarConEnriquecimiento(base, principal?.extra, { de: principal?.enlace.url }), { abrio: !principal?.fallo, fallo })
  if (!abren.length) return final
  const visto = respuestas.has(principal.enlace.url) ? principal.enlace : abren[0]
  return { ...final, revision: { url: visto.url, base, extra: respuestas.get(visto.url) ?? null, fallo: Boolean(fallo) } }
}

export async function cerrarPlan(plan, herramientas) {
  if (!plan) return null
  if (plan.local.sinSitio) return plan.local
  return cerrarConRespuestas(plan, await preguntarTodo({ ...plan, enlaces: enlacesDe(plan) }, herramientas))
}
