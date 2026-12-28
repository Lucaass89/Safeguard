import { abrirCorreo, type ConfigCorreo, errorCorreo } from './correo.ts'
import {
  asuntoCreible,
  correoHtml,
  correoTexto,
  direccionRechazada,
  kitDeCampana,
  remitenteVisible,
} from './mensajeCampana.js'
import { origenPermitido } from './seguridad.ts'

export const SITIO = 'https://safeguard-ar.vercel.app'
const A_LA_VEZ = 3
const FALLOS_SEGUIDOS = 3

type Respuesta = { data: any; error: { message?: string; code?: string } | null }
type Servicio = { rpc: (nombre: string, argumentos?: Record<string, unknown>) => PromiseLike<Respuesta>; from: (tabla: string) => any }

export type Campana = {
  id: string
  nombre: string
  canal: string
  esRefuerzo: boolean
  organizacionId: string
  plantilla: Record<string, string | null> | null
}

export type ResultadoEnvio = { enviados: number; rechazados: number; faltan: number; error: string }

export function origenDeEnlaces(valor: unknown) {
  const permitido = typeof valor === 'string' ? origenPermitido(valor) : null
  return permitido?.startsWith('http') ? permitido : SITIO
}

export async function leerCampana(servicio: Servicio, id: string): Promise<Campana | null> {
  const { data } = await servicio
    .from('campanas')
    .select('id, nombre_campana, canal, es_refuerzo, organizacion_id, plantillas_phishing(asunto_mail, remitente_falso, cuerpo_html)')
    .eq('id', id)
    .maybeSingle()
  if (!data) return null
  const plantilla = Array.isArray(data.plantillas_phishing) ? data.plantillas_phishing[0] : data.plantillas_phishing
  return {
    id: data.id,
    nombre: data.nombre_campana,
    canal: data.canal,
    esRefuerzo: Boolean(data.es_refuerzo),
    organizacionId: data.organizacion_id,
    plantilla: plantilla ?? null,
  }
}

export async function mandarPendientes(
  servicio: Servicio,
  correo: ConfigCorreo,
  campana: Campana,
  origen: string,
  { milisegundos, maximo }: { milisegundos: number; maximo: number },
): Promise<ResultadoEnvio> {
  const hasta = Date.now() + milisegundos
  const nombre = remitenteVisible(campana.plantilla)
  const asunto = asuntoCreible(campana.plantilla)
  const cartero = abrirCorreo(correo, A_LA_VEZ)
  const sinSalir: string[] = []
  let tomados = 0
  let enviados = 0
  let rechazados = 0
  let seguidos = 0
  let ultimoError = ''

  async function anotar(evento: string, motivo: string | null) {
    for (let intento = 0; intento < 3; intento += 1) {
      const { error } = await servicio.rpc('phishguard_anotar_envio', { p_evento: evento, p_error: motivo })
      if (!error) return
    }
  }

  async function trabajar() {
    while (Date.now() < hasta && tomados < maximo && seguidos < FALLOS_SEGUIDOS) {
      tomados += 1
      const { data, error } = await servicio.rpc('phishguard_tomar_envio', { p_campana: campana.id })
      if (error) {
        ultimoError = (/^SG\d{3}$/.test(error.code ?? '') && error.message) || 'No se pudo leer a quién mandarle.'
        return
      }
      const persona = data?.[0]
      if (!persona) return
      const enlace = `${origen}/simulacion/${persona.token}`

      try {
        await cartero.mandar({
          nombre,
          para: persona.correo,
          asunto,
          html: correoHtml(campana.plantilla, enlace),
          texto: correoTexto(campana.plantilla, enlace),
        })
      } catch (fallo) {
        const motivo = direccionRechazada(fallo)
        const crudo = String((fallo as Error)?.message ?? fallo).replace(/[^\s<>]+@[^\s<>]+/g, '(correo)')
        console.log(JSON.stringify({ campana: campana.id, evento: persona.evento_id, ok: false, crudo: crudo.slice(0, 200) }))
        if (motivo) {
          rechazados += 1
          await anotar(persona.evento_id, motivo)
        } else {
          seguidos += 1
          sinSalir.push(persona.evento_id)
          ultimoError = errorCorreo(fallo, correo)
        }
        continue
      }

      enviados += 1
      seguidos = 0
      await anotar(persona.evento_id, null)
    }
  }

  await Promise.all(Array.from({ length: A_LA_VEZ }, trabajar))
  cartero.cerrar()
  if (sinSalir.length > 0) await servicio.rpc('phishguard_soltar_envios', { p_eventos: sinSalir })

  const { data: faltan } = await servicio.rpc('phishguard_sin_mandar', { p_campana: campana.id })
  console.log(JSON.stringify({ campana: campana.id, enviados, rechazados, faltan }))
  return { enviados, rechazados, faltan: Number(faltan ?? 0), error: ultimoError }
}

export async function armarKit(servicio: Servicio, campana: Campana, origen: string) {
  const { data } = await servicio
    .from('eventos_simulacion')
    .select('token_unico, empleados(nombre, email)')
    .eq('campana_id', campana.id)
  const personas = (data ?? []).map((evento: any) => ({
    nombre: evento.empleados?.nombre ?? 'Empleado',
    email: (evento.empleados?.email ?? '').trim(),
    sim: `${origen}/simulacion/${evento.token_unico}`,
    bien: `${origen}/bien/${evento.token_unico}`,
  }))
  return { personas: personas.length, ...kitDeCampana({ nombre: campana.nombre, canal: campana.canal, personas }) }
}
