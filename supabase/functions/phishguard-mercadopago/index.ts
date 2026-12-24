import 'jsr:@supabase/functions-js/edge-runtime.d.ts'
import { createClient } from 'jsr:@supabase/supabase-js@2'
import postgres from 'npm:postgres@3.4.9'
import {
  leerPersonas,
  limitePersonas,
  personasDeReferencia,
  PRECIO_ANTERIOR,
  montosAceptados,
  precioPesos,
  referencia,
} from './precio.ts'
import { conCors, pasaLimite } from '../_shared/seguridad.ts'

const MONEDA = 'ARS'
const SITIO = 'https://safeguard-ar.vercel.app'

const corsHeaders = {
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
}

function json(cuerpo: unknown, status = 200) {
  return new Response(JSON.stringify(cuerpo), {
    status,
    headers: { ...corsHeaders, 'Content-Type': 'application/json' },
  })
}

async function tokenDelVault() {
  const dbUrl = Deno.env.get('SUPABASE_DB_URL')
  if (!dbUrl) return ''

  const sql = postgres(dbUrl, { prepare: false, max: 1, connect_timeout: 10 })
  try {
    const filas = await sql<{ decrypted_secret: string }[]>`
      select decrypted_secret
      from vault.decrypted_secrets
      where name = 'mercado_pago_access_token'
      limit 1
    `
    return (filas[0]?.decrypted_secret ?? '').trim()
  } catch {
    return ''
  } finally {
    await sql.end({ timeout: 2 })
  }
}

async function tokenMercadoPago() {
  const delVault = await tokenDelVault()
  if (delVault) return delVault
  return (Deno.env.get('MERCADO_PAGO_ACCESS_TOKEN') ?? Deno.env.get('MP_ACCESS_TOKEN') ?? '').trim()
}

function esCheckoutReal(valor: string) {
  try {
    const url = new URL(valor)
    return (
      url.protocol === 'https:' &&
      (url.hostname === 'www.mercadopago.com.ar' || url.hostname === 'www.mercadopago.com')
    )
  } catch {
    return false
  }
}

async function usuarioDe(autorizacion: string) {
  const url = Deno.env.get('SUPABASE_URL')
  const anon = Deno.env.get('SUPABASE_ANON_KEY')
  if (!url || !anon) return null

  const cliente = createClient(url, anon, {
    global: { headers: { Authorization: autorizacion } },
  })
  const { data, error } = await cliente.auth.getUser()
  if (error || !data.user) return null
  return data.user
}

function clienteAdmin() {
  const url = Deno.env.get('SUPABASE_URL')
  const servicio = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')
  if (!url || !servicio) return null
  return createClient(url, servicio)
}

async function guardarSolicitud(usuarioId: string, empresa: unknown) {
  const admin = clienteAdmin()
  if (!admin) return { error: 'No se pudieron guardar los datos de la empresa.' }
  const { data, error } = await admin.rpc('phishguard_empresa_normalizada', { p_datos: empresa })
  if (error) return { error: error.message || 'Los datos de la empresa no son válidos.' }
  const { error: errorGuardar } = await admin
    .from('phishguard_solicitudes')
    .upsert({ auth_user_id: usuarioId, datos: data, actualizado_en: new Date().toISOString() })
  if (errorGuardar) return { error: 'No se pudieron guardar los datos de la empresa.' }
  return { error: null }
}

async function crearCobro(usuarioId: string, token: string, personas: number, ref: string) {
  const vuelta = `${SITIO}/adquirir/vuelta`
  const monto = precioPesos(personas)
  const respuesta = await fetch('https://api.mercadopago.com/checkout/preferences', {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${token}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      items: [
        {
          title: `PhishGuard para ${personas} ${personas === 1 ? 'persona' : 'personas'}`,
          description: 'Un solo cobro en pesos por 30 días de PhishGuard. No se renueva solo.',
          quantity: 1,
          currency_id: MONEDA,
          unit_price: monto,
        },
      ],
      external_reference: ref,
      back_urls: {
        success: vuelta,
        pending: vuelta,
        failure: vuelta,
      },
      auto_return: 'approved',
    }),
  })

  if (respuesta.status === 401 || respuesta.status === 403) {
    return json({ error: 'La credencial de Mercado Pago no sirve para cobrar.' }, 502)
  }

  if (!respuesta.ok) {
    return json({ error: 'Mercado Pago no pudo armar el cobro.' }, 502)
  }

  const preferencia = await respuesta.json()
  const destino = typeof preferencia.init_point === 'string' ? preferencia.init_point : ''
  if (!esCheckoutReal(destino)) {
    return json({ error: 'Mercado Pago no devolvió el checkout real.' }, 502)
  }

  return json({ url: destino })
}

async function leerPago(pagoId: string, token: string) {
  const respuesta = await fetch(`https://api.mercadopago.com/v1/payments/${pagoId}`, {
    headers: { Authorization: `Bearer ${token}` },
  })
  if (!respuesta.ok) return null
  return await respuesta.json()
}

function personasPagadas(pago: Record<string, unknown>, usuarioId: string): number | null {
  if (pago.status !== 'approved' || pago.currency_id !== MONEDA) return null
  const personas = personasDeReferencia(pago.external_reference, usuarioId)
  if (personas === null) return null
  const aceptados = pago.external_reference === usuarioId ? [PRECIO_ANTERIOR] : montosAceptados(personas)
  return aceptados.includes(Number(pago.transaction_amount)) ? personas : null
}

async function buscarPagosAprobados(usuarioId: string, token: string, personas: number | null) {
  const filtros: Record<string, string>[] = [
    { external_reference: usuarioId },
    { range: 'date_created', begin_date: 'NOW-60DAYS', end_date: 'NOW' },
  ]
  if (personas) filtros.unshift({ external_reference: referencia(usuarioId, personas) })
  const tandas = await Promise.all(filtros.map((filtro) => buscarPagos(token, usuarioId, filtro)))
  const pagos = new Map(tandas.flat().map((pago) => [String(pago.id), pago]))
  return [...pagos.values()].sort((a, b) => String(a.date_created ?? '').localeCompare(String(b.date_created ?? '')))
}

async function buscarPagos(token: string, usuarioId: string, filtros: Record<string, string>) {
  const busqueda = new URL('https://api.mercadopago.com/v1/payments/search')
  for (const [clave, valor] of Object.entries(filtros)) busqueda.searchParams.set(clave, valor)
  busqueda.searchParams.set('status', 'approved')
  busqueda.searchParams.set('sort', 'date_created')
  busqueda.searchParams.set('criteria', 'desc')
  busqueda.searchParams.set('limit', '50')

  const respuesta = await fetch(busqueda, {
    headers: { Authorization: `Bearer ${token}` },
  })
  if (!respuesta.ok) {
    console.log(JSON.stringify({ busqueda: Object.keys(filtros).join(','), estado: respuesta.status }))
    return []
  }

  const cuerpo = await respuesta.json()
  const pagos: Record<string, unknown>[] = Array.isArray(cuerpo?.results) ? cuerpo.results : []
  const aprobados = pagos.filter((p) => personasPagadas(p, usuarioId) !== null)
  const propio = pagos.find((p) => String(p.external_reference ?? '').startsWith(usuarioId))
  console.log(JSON.stringify({
    busqueda: Object.keys(filtros).join(','),
    resultados: pagos.length,
    encontrados: aprobados.length,
    propio: propio
      ? { monto: propio.transaction_amount, moneda: propio.currency_id, estado: propio.status, referencia: String(propio.external_reference).slice(usuarioId.length) }
      : null,
  }))
  return aprobados
}

async function organizacionQueAdministra(usuarioId: string): Promise<string | null> {
  const admin = clienteAdmin()
  if (!admin) return null
  const { data } = await admin
    .from('usuarios_admin')
    .select('rol, organizacion_id')
    .eq('auth_user_id', usuarioId)
    .maybeSingle()
  return String(data?.rol ?? '').toLowerCase().startsWith('admin') ? data?.organizacion_id ?? null : null
}

async function personasActivas(organizacionId: string) {
  const { count } = await clienteAdmin()!
    .from('empleados')
    .select('id', { count: 'exact', head: true })
    .eq('organizacion_id', organizacionId)
    .eq('estado', 'activo')
  return count ?? 0
}

async function acreditar(usuarioId: string, pagoMp: string, personas: number, monto: number) {
  const admin = clienteAdmin()
  if (!admin) throw new Error('No se pudo guardar el pago.')
  const { data, error } = await admin.rpc('phishguard_acreditar_pago', {
    p_usuario: usuarioId,
    p_pago: pagoMp,
    p_monto: monto,
    p_personas: personas,
  })
  if (error) {
    console.log(JSON.stringify({ pago: pagoMp, acreditado: false, motivo: error.message }))
    throw new Error('El pago está aprobado, pero no lo pudimos registrar. Probá de nuevo en un rato o escribinos.')
  }
  return data as { nuevo: boolean; plan_hasta: string | null }
}

Deno.serve(conCors(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response('ok', { headers: corsHeaders })
  }

  if (req.method !== 'POST') {
    return json({ error: 'Método no permitido' }, 405)
  }

  const autorizacion = req.headers.get('Authorization')
  if (!autorizacion) {
    return json({ error: 'Tenés que entrar para pagar.' }, 401)
  }

  const usuario = await usuarioDe(autorizacion)
  if (!usuario) {
    return json({ error: 'Tenés que entrar para pagar.' }, 401)
  }

  const token = await tokenMercadoPago()
  if (!token) {
    return json(
      { error: 'Falta la credencial de Mercado Pago para armar el cobro.' },
      503,
    )
  }

  let cuerpo: { accion?: string; pago_id?: string; personas?: unknown; empresa?: unknown } = {}
  try {
    cuerpo = await req.json()
  } catch {
    return json({ error: 'No entendí el pedido.' }, 400)
  }

  const servicio = createClient(Deno.env.get('SUPABASE_URL') ?? '', Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') ?? '')
  const limite = cuerpo.accion === 'crear' ? 10 : 120
  if (!(await pasaLimite(servicio, `mercadopago:${String(cuerpo.accion ?? 'otra').slice(0, 20)}:${usuario.id}`, limite, 3600))) {
    return json({ error: 'Hiciste muchos intentos seguidos. Esperá un rato y volvé a probar.' }, 429)
  }

  if (cuerpo.accion === 'crear') {
    const organizacionId = await organizacionQueAdministra(usuario.id)
    if (!organizacionId) {
      return json({
        error: 'PhishGuard empieza con un piloto gratis. Pedilo desde la página y, si querés seguir, lo pagás desde tu panel.',
        motivo: 'sin_organizacion',
      }, 403)
    }
    const personas = leerPersonas(cuerpo.personas)
    if (personas === null) {
      return json({ error: 'Elegí cuántas personas va a cubrir el plan, de 1 a 10.000.' }, 400)
    }
    const activas = await personasActivas(organizacionId)
    if (activas > limitePersonas(personas)) {
      return json({
        error: `Tenés ${activas} personas activas y un plan de ${personas} cubre hasta ${limitePersonas(personas)}. Elegí más personas o sacá del equipo a quienes ya no están.`,
        motivo: 'pocas_personas',
      }, 400)
    }
    if (cuerpo.empresa !== undefined) {
      const { error } = await guardarSolicitud(usuario.id, cuerpo.empresa)
      if (error) return json({ error }, 400)
    }
    return await crearCobro(usuario.id, token, personas, referencia(usuario.id, personas))
  }

  if (cuerpo.accion === 'confirmar') {
    const pagoId = typeof cuerpo.pago_id === 'string' ? cuerpo.pago_id : ''
    if (!/^\d{1,20}$/.test(pagoId)) {
      return json({ error: 'Mercado Pago no informó un pago.' }, 400)
    }

    const pago = await leerPago(pagoId, token)
    if (!pago) {
      return json({ error: 'No pude confirmar el pago en Mercado Pago.' }, 502)
    }

    if (pago.status === 'pending' || pago.status === 'in_process') {
      return json({ estado: 'pendiente' })
    }

    const personas = personasPagadas(pago, usuario.id)
    if (personas === null) {
      return json({ estado: 'rechazado' })
    }

    try {
      const registro = await acreditar(usuario.id, pagoId, personas, Number(pago.transaction_amount))
      return json({ estado: 'aprobado', ...registro })
    } catch (error) {
      const mensaje = error instanceof Error ? error.message : 'No se pudo guardar el pago.'
      return json({ error: mensaje }, 500)
    }
  }

  if (cuerpo.accion === 'verificar') {
    const pagos = await buscarPagosAprobados(usuario.id, token, leerPersonas(cuerpo.personas))
    if (pagos.length === 0) return json({ estado: 'sin_pago' })

    try {
      let nuevo = false
      let planHasta: string | null = null
      for (const pago of pagos) {
        const registro = await acreditar(
          usuario.id,
          String(pago.id),
          personasPagadas(pago, usuario.id) as number,
          Number(pago.transaction_amount),
        )
        nuevo = nuevo || registro.nuevo
        planHasta = registro.plan_hasta
      }
      return json({ estado: 'aprobado', nuevo, plan_hasta: planHasta })
    } catch (error) {
      const mensaje = error instanceof Error ? error.message : 'No se pudo guardar el pago.'
      return json({ error: mensaje }, 500)
    }
  }

  return json({ error: 'No entendí el pedido.' }, 400)
}))
