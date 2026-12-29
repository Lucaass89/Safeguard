import 'jsr:@supabase/functions-js/edge-runtime.d.ts'
import { createClient } from 'npm:@supabase/supabase-js@2'
import { configAvisos, type ConfigCorreo, configCorreo, errorCorreo, FALTA_CORREO, mandarCorreo } from '../_shared/correo.ts'
import { armarKit, type Campana, leerCampana, mandarPendientes, SITIO } from '../_shared/envios.ts'
import { esc, nombreDelCanal } from '../_shared/mensajeCampana.js'
import { avisoDeKit, avisoDePlan, avisoDeRefuerzo } from './avisos.js'

const MILISEGUNDOS = 100_000
const MAXIMO = 60

type Aviso = { asunto: string; parrafos: string[]; ruta: string; boton: string }

function json(cuerpo: unknown, status = 200) {
  return new Response(JSON.stringify(cuerpo), {
    status,
    headers: { 'Content-Type': 'application/json' },
  })
}

async function avisar(correo: ConfigCorreo, para: string[], aviso: Aviso) {
  const enlace = `${SITIO}${aviso.ruta}`
  const html = [
    ...aviso.parrafos.map((parrafo) => `<p style="font-family:sans-serif;font-size:15px;line-height:1.6;color:#1f2937">${esc(parrafo)}</p>`),
    `<p style="font-family:sans-serif;font-size:15px"><a href="${enlace}">${esc(aviso.boton)}</a></p>`,
  ].join('')
  const texto = [...aviso.parrafos, `${aviso.boton}: ${enlace}`].join('\n\n')
  for (const destino of para) {
    await mandarCorreo(correo, { nombre: 'PhishGuard', para: destino, asunto: aviso.asunto, texto, html })
  }
}

Deno.serve(async (req) => {
  if (req.method !== 'POST') return json({ error: 'Método no permitido' }, 405)

  const servicio = createClient(Deno.env.get('SUPABASE_URL') ?? '', Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') ?? '')
  const { data: valida } = await servicio.rpc('phishguard_diario_clave_valida', {
    p_clave: req.headers.get('x-sg-diario') ?? '',
  })
  if (valida !== true) return json({ error: 'No autorizado' }, 401)

  const correo = configCorreo()
  if (!correo) return json({ error: FALTA_CORREO }, 503)
  const avisos = configAvisos() ?? correo

  const hasta = Date.now() + MILISEGUNDOS
  const resumen = { refuerzos: 0, correos: 0, kits: 0, planes: 0, errores: [] as string[] }
  let quedan = MAXIMO

  async function administran(organizacionId: string) {
    const { data } = await servicio.from('usuarios_admin').select('email, rol').eq('organizacion_id', organizacionId)
    return [
      ...new Set(
        (data ?? [])
          .filter((fila) => String(fila.rol ?? '').toLowerCase().startsWith('admin'))
          .map((fila) => String(fila.email ?? '').trim().toLowerCase())
          .filter(Boolean),
      ),
    ]
  }

  async function avisarUnaVez(campana: Campana, servidor: ConfigCorreo, mandar: (para: string[]) => Promise<void>) {
    const { data: tomado } = await servicio.rpc('phishguard_marcar_aviso', { p_campana: campana.id })
    if (tomado !== true) return false
    try {
      await mandar(await administran(campana.organizacionId))
      return true
    } catch (error) {
      await servicio.rpc('phishguard_marcar_aviso', { p_campana: campana.id, p_avisado: false })
      resumen.errores.push(errorCorreo(error, servidor))
      return false
    }
  }

  const { data: pendientes, error: falloRefuerzos } = await servicio.rpc('phishguard_refuerzos_por_mandar')
  if (falloRefuerzos) resumen.errores.push(falloRefuerzos.message)

  for (const fila of pendientes ?? []) {
    if (Date.now() >= hasta || quedan <= 0) break
    const campana = await leerCampana(servicio, fila.campana_id)
    if (!campana) continue

    if (campana.canal !== 'email') {
      const canal = nombreDelCanal(campana.canal)
      const kit = await armarKit(servicio, campana, SITIO)
      const { asunto, entrada } = avisoDeKit({ nombre: campana.nombre, canal })
      const listo = await avisarUnaVez(campana, correo, async (para) => {
        for (const destino of para) {
          await mandarCorreo(correo, {
            nombre: 'PhishGuard',
            para: destino,
            asunto,
            texto: `${entrada}\n\n${kit.texto}`,
            html: `<p style="font-family:sans-serif;font-size:15px;line-height:1.6;color:#1f2937">${esc(entrada)}</p>${kit.html}`,
          })
        }
      })
      if (listo) resumen.kits += 1
      continue
    }

    const envio = await mandarPendientes(servicio, correo, campana, SITIO, {
      milisegundos: hasta - Date.now(),
      maximo: quedan,
    })
    quedan -= envio.enviados + envio.rechazados
    resumen.correos += envio.enviados
    if (envio.error) resumen.errores.push(envio.error)
    if (envio.faltan > 0) continue

    const { data: eventos } = await servicio
      .from('eventos_simulacion')
      .select('mail_enviado, envio_error')
      .eq('campana_id', campana.id)
    const listo = await avisarUnaVez(campana, avisos, (para) =>
      avisar(
        avisos,
        para,
        avisoDeRefuerzo({
          nombre: campana.nombre,
          enviados: (eventos ?? []).filter((evento) => evento.mail_enviado).length,
          rechazados: (eventos ?? []).filter((evento) => evento.envio_error).length,
        }),
      ))
    if (listo) resumen.refuerzos += 1
  }

  const { data: planes, error: falloPlanes } = await servicio.rpc('phishguard_avisos_de_plan')
  if (falloPlanes) resumen.errores.push(falloPlanes.message)

  for (const plan of planes ?? []) {
    if (Date.now() >= hasta) break
    try {
      await avisar(avisos, plan.correos ?? [], avisoDePlan(plan))
      await servicio.rpc('phishguard_anotar_aviso_de_plan', { p_org: plan.organizacion_id, p_tipo: plan.tipo })
      resumen.planes += 1
    } catch (error) {
      resumen.errores.push(errorCorreo(error, avisos))
    }
  }

  console.log(JSON.stringify(resumen))
  return json(resumen, resumen.errores.length > 0 ? 502 : 200)
})
