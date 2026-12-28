import { amenazaCreible, motivosLimpios } from './analisis.js'
import { gruposDeNombres, sinFragmento } from './enlace.js'
import { guardarFragmento } from './fragmentos.js'
import { prepararArchivo, prepararCorreo, prepararEnlace, prepararMensaje } from './lecturaLocal.js'
import { supabase } from './supabase.js'
import { cerrarPlan, peorAmenaza } from './variosEnlaces.js'

const ESPERA_MAXIMA = 30_000

export async function enriquecer(url) {
  if (!url) return null

  try {
    const { data, error } = await supabase.functions.invoke('safelink-enriquecer', {
      body: { url: sinFragmento(url) },
      timeout: ESPERA_MAXIMA,
    })

    if (error) return null
    if (data?.fallo) return data
    if (data?.error) return null
    return data
  } catch {
    return null
  }
}

function cortarDespuesDe(espera) {
  const control = new AbortController()
  setTimeout(() => control.abort(), espera)
  return control.signal
}

async function buscarAmenazas(nombres) {
  const { data, error } = await supabase
    .from('amenazas')
    .select('dominio, nivel, motivo, veces_reportado, origen')
    .in('dominio', nombres)
    .abortSignal(cortarDespuesDe(ESPERA_MAXIMA))
  return { filas: (data ?? []).filter((fila) => amenazaCreible(fila, fila.dominio)), fallo: error }
}

export async function consultarAmenazas(nombres) {
  const respuestas = await Promise.all(gruposDeNombres(nombres).map(buscarAmenazas))
  return {
    amenazas: new Map(respuestas.flatMap(({ filas }) => filas).map((fila) => [fila.dominio, fila])),
    fallo: respuestas.find((respuesta) => respuesta.fallo)?.fallo ?? null,
  }
}

export async function consultarPeorAmenaza(nombres) {
  const { amenazas, fallo } = await consultarAmenazas(nombres)
  const amenaza = peorAmenaza(amenazas)
  return { amenaza, fallo: amenaza ? null : fallo }
}

const cerrar = (plan) => cerrarPlan(plan, { abrir: enriquecer, consultar: consultarAmenazas })

export async function revisarEnlace(entrada) {
  return cerrar(prepararEnlace(entrada))
}

export async function revisarWhatsapp(texto) {
  return cerrar(prepararMensaje(texto))
}

export async function revisarCorreo(entrada) {
  return cerrar(await prepararCorreo(entrada))
}

export async function revisarArchivo(archivo) {
  return cerrar(await prepararArchivo(archivo))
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
