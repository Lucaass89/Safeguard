import 'jsr:@supabase/functions-js/edge-runtime.d.ts'
import { createClient } from 'npm:@supabase/supabase-js@2'
import { configCorreo, errorCorreo, FALTA_CORREO, mandarCorreo } from '../_shared/correo.ts'
import { armarKit, leerCampana, mandarPendientes, origenDeEnlaces } from '../_shared/envios.ts'
import { nombreDelCanal } from '../_shared/mensajeCampana.js'
import { conCors, pasaLimite } from '../_shared/seguridad.ts'

const MILISEGUNDOS = 25_000
const MAXIMO = 40
const OCUPADOS = 'Se están mandando desde otra pestaña, o el envío se cortó recién: en ese caso, esperá 5 minutos.'

const corsHeaders = {
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
}

function json(cuerpo: unknown) {
  return new Response(JSON.stringify(cuerpo), {
    status: 200,
    headers: { ...corsHeaders, 'Content-Type': 'application/json' },
  })
}

function clavePublica() {
  const directa =
    Deno.env.get('SUPABASE_ANON_KEY') ?? Deno.env.get('SUPABASE_PUBLISHABLE_KEY') ?? ''
  if (directa) return directa
  try {
    const keys = JSON.parse(Deno.env.get('SUPABASE_PUBLISHABLE_KEYS') ?? '{}') as Record<
      string,
      string
    >
    return keys.default ?? Object.values(keys)[0] ?? ''
  } catch {
    return ''
  }
}

function personas(cantidad: number) {
  return cantidad === 1 ? '1 persona' : `${cantidad} personas`
}

Deno.serve(conCors(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response('ok', { headers: corsHeaders })
  }

  try {
    const authHeader = req.headers.get('Authorization')
    if (!authHeader) return json({ ok: false, error: 'Tenés que entrar' })

    const supabase = createClient(Deno.env.get('SUPABASE_URL') ?? '', clavePublica(), {
      global: { headers: { Authorization: authHeader } },
    })

    const {
      data: { user },
      error: falloUser,
    } = await supabase.auth.getUser()

    if (falloUser || !user?.email) {
      return json({ ok: false, error: 'No hay sesión para saber a quién mandar el correo' })
    }

    const servicio = createClient(Deno.env.get('SUPABASE_URL') ?? '', Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') ?? '')
    if (!(await pasaLimite(servicio, `avisar-campana:${user.id}`, 120, 3600))) {
      return json({ ok: false, error: 'Mandaste muchas campañas seguidas. Esperá un rato y volvé a probar.' })
    }

    const cuerpoReq = await req.json().catch(() => ({}))
    const campanaId = typeof cuerpoReq?.campana_id === 'string' ? cuerpoReq.campana_id : ''
    const origen = origenDeEnlaces(cuerpoReq?.origen)

    if (!campanaId) return json({ ok: false, error: 'Falta la campaña' })

    const { data: propia, error: falloCampana } = await supabase
      .from('campanas')
      .select('id')
      .eq('id', campanaId)
      .maybeSingle()
    const campana = propia ? await leerCampana(servicio, campanaId) : null

    if (falloCampana || !campana) {
      return json({ ok: false, error: falloCampana?.message ?? 'No se encontró la campaña' })
    }

    const { data: vigente } = await servicio.rpc('phishguard_plan_vigente', { p_org: campana.organizacionId })
    if (vigente === false) {
      return json({
        ok: false,
        motivo: 'plan',
        error: 'Tu plan terminó y las campañas están en pausa. Para mandar otra, pagá un mes desde Tu empresa.',
      })
    }

    const correo = configCorreo()
    if (!correo) return json({ ok: false, error: FALTA_CORREO })

    if (campana.canal === 'email') {
      if (cuerpoReq?.reintentar === true) {
        await servicio.rpc('phishguard_reintentar_envios', { p_campana: campanaId })
      }
      const envio = await mandarPendientes(servicio, correo, campana, origen, {
        milisegundos: MILISEGUNDOS,
        maximo: MAXIMO,
      })
      const { enviados, rechazados, faltan, error } = envio
      if (enviados === 0 && faltan > 0) {
        return json({ ok: false, canal: 'email', ...envio, error: error || OCUPADOS })
      }
      if (enviados === 0 && rechazados > 0) {
        return json({ ok: false, canal: 'email', ...envio, error: 'El servidor de correo rechazó las direcciones.' })
      }
      const partes = [enviados > 0 ? `El correo salió a ${personas(enviados)}.` : 'No quedaba ningún correo por mandar.']
      if (rechazados > 0) partes.push(`${personas(rechazados)} con una dirección que no existe.`)
      if (faltan > 0) partes.push(`Faltan ${faltan}. ${error}`.trim())
      return json({ ok: true, canal: 'email', ...envio, aviso: partes.join(' ') })
    }

    const kit = await armarKit(servicio, campana, origen)
    try {
      await mandarCorreo(correo, {
        nombre: 'PhishGuard',
        para: user.email,
        asunto: `Kit de campaña: ${campana.nombre}`,
        html: kit.html,
        texto: kit.texto,
      })
    } catch (error) {
      console.log(JSON.stringify({ campana: campanaId, kit: true, ok: false }))
      return json({ ok: false, error: errorCorreo(error, correo) })
    }

    console.log(JSON.stringify({ campana: campanaId, kit: true, ok: true }))
    return json({
      ok: true,
      canal: campana.canal,
      destino: user.email,
      aviso: `Te mandamos el kit a ${user.email} para enviar por ${nombreDelCanal(campana.canal)}.`,
    })
  } catch (error) {
    console.error(error)
    return json({
      ok: false,
      error: error instanceof Error ? error.message : 'No se pudo avisar',
    })
  }
}))
