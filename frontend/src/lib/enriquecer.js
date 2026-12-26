import {
  amenazaCreible,
  combinarConAmenaza,
  combinarConEnriquecimiento,
  marcarSinAbrir,
  marcarSinVerificar,
  motivosLimpios,
} from './analisis.js'
import { conYSinWww, dominiosDelRecorrido, sinFragmento } from './enlace.js'
import { guardarFragmento } from './fragmentos.js'
import { prepararArchivo, prepararCorreo, prepararEnlace, prepararMensaje } from './lecturaLocal.js'
import { supabase } from './supabase.js'
import { SIN_ABRIR, SIN_BASE } from './veredicto.js'

export async function enriquecer(url) {
  if (!url) return null

  try {
    const { data, error } = await supabase.functions.invoke('safelink-enriquecer', {
      body: { url: sinFragmento(url) },
    })

    if (error) return null
    if (data?.fallo) return data
    if (data?.error) return null
    return data
  } catch {
    return null
  }
}

export async function consultarAmenaza(dominio) {
  if (!dominio || !dominio.includes('.')) return { amenaza: null, fallo: null }

  const { data, error } = await supabase
    .from('amenazas')
    .select('nivel, motivo, veces_reportado, origen')
    .eq('dominio', dominio)
    .maybeSingle()

  return { amenaza: amenazaCreible(data, dominio), fallo: error }
}

function peso(nivel) {
  if (nivel === 'rojo') return 2
  if (nivel === 'amarillo') return 1
  return 0
}

export async function consultarPeorAmenaza(dominios) {
  const unicos = [...new Set(conYSinWww(dominios).filter((dominio) => dominio.includes('.')))]
  if (unicos.length === 0) return { amenaza: null, fallo: null }

  const resultados = await Promise.all(unicos.map((dominio) => consultarAmenaza(dominio)))
  const amenazas = resultados.map((resultado) => resultado.amenaza).filter(Boolean)
  amenazas.sort((a, b) => peso(b.nivel) - peso(a.nivel))
  const fallo = resultados.every((resultado) => resultado.fallo) ? resultados[0].fallo : null
  return { amenaza: amenazas[0] ?? null, fallo: amenazas.length ? null : fallo }
}

export function marcarLoQueFalto(final, { abrio, fallo }) {
  let salida = final
  if (!abrio) salida = marcarSinAbrir(salida, SIN_ABRIR)
  if (fallo) salida = marcarSinVerificar(salida, SIN_BASE)
  return salida
}

export function abiertoDe(url, extra) {
  if (!url || !extra) return null
  return { de: url, destino: extra.destino ?? null, puesto_popular: extra.puesto_popular ?? null, fallo: extra.fallo ?? null }
}

export async function cerrarRevisionConDetalle(local, urlEnlace, dominios, releer = null, remitente = null) {
  if (local.sinSitio) return { final: local, extra: null }
  const [extra, propio] = await Promise.all([urlEnlace ? enriquecer(urlEnlace) : null, remitente ? enriquecer(`https://${remitente}/`) : null])
  const { amenaza, fallo } = await consultarPeorAmenaza([...dominios, extra?.dominio, ...dominiosDelRecorrido(extra)])

  const abierto = abiertoDe(urlEnlace, extra)
  const leido = ((abierto || propio) && releer?.(abierto, propio)) || local
  const base = combinarConAmenaza(leido, fallo ? null : amenaza)
  const final = marcarLoQueFalto(combinarConEnriquecimiento(base, extra), { abrio: !urlEnlace || Boolean(extra), fallo })
  return { final: urlEnlace ? { ...final, revision: { url: urlEnlace, base, extra, fallo: Boolean(fallo) } } : final, extra }
}

export async function cerrarRevision(local, urlEnlace, dominios, releer = null, remitente = null) {
  return (await cerrarRevisionConDetalle(local, urlEnlace, dominios, releer, remitente)).final
}

async function cerrarPlan(plan) {
  return plan ? cerrarRevision(plan.local, plan.url, plan.dominios, plan.releer, plan.remitente) : null
}

export async function revisarEnlace(entrada) {
  return cerrarPlan(prepararEnlace(entrada))
}

export async function revisarWhatsapp(texto) {
  return cerrarPlan(prepararMensaje(texto))
}

export async function revisarCorreo(entrada) {
  return cerrarPlan(await prepararCorreo(entrada))
}

export async function revisarArchivo(archivo) {
  return cerrarPlan(await prepararArchivo(archivo))
}

const ENTRADA_DE_RESPALDO = { archivo: 'pdf', qr: 'web' }

export async function guardarAnalisis(sesion, resultado, entrada, texto = null) {
  const guardar = (como) =>
    supabase
      .from('safelink_analisis')
      .insert({
        usuario_id: sesion.user.id,
        url_analizada: resultado.url,
        dominio: resultado.dominioDestino ?? resultado.dominio,
        nivel_riesgo: resultado.nivel,
        explicacion: motivosLimpios(resultado.motivos).join(' '),
        puntuacion_riesgo: resultado.puntuacion,
        entrada: como,
      })
      .select('id')
      .single()
  let respuesta = await guardar(entrada)
  const respaldo = ENTRADA_DE_RESPALDO[entrada]
  if (respaldo && respuesta.error?.message?.includes('safelink_analisis_entrada_check')) respuesta = await guardar(respaldo)
  if (respuesta.error) return respuesta
  if (texto) guardarFragmento(respuesta.data?.id, texto)
  if (resultado.nivel === 'rojo' && respuesta.data?.id) avisarFamilia(respuesta.data.id)
  return respuesta
}

export async function reemplazarAnalisis(anterior, sesion, resultado, entrada, texto = null) {
  const previo = await Promise.resolve(anterior).catch(() => null)
  const nuevo = await guardarAnalisis(sesion, resultado, entrada, texto)
  if (!nuevo.error && previo?.data?.id) await supabase.from('safelink_analisis').delete().eq('id', previo.data.id)
  return nuevo
}

export function avisarFamilia(analisisId) {
  supabase.functions.invoke('familia-avisar', { body: { analisis_id: analisisId } }).then(
    () => {},
    () => {},
  )
}
