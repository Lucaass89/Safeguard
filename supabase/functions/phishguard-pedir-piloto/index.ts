import 'jsr:@supabase/functions-js/edge-runtime.d.ts'
import { createClient } from 'npm:@supabase/supabase-js@2'
import { configCorreo, mandarCorreo } from '../_shared/correo.ts'
import { esc } from '../_shared/mensajeCampana.js'
import { conCors, demasiados, ipDe, pasaLimite } from '../_shared/seguridad.ts'
import { leerPedido, lineasDelPedido, textoDelPedido } from './pedido.js'

const EQUIPO = 'saafeguardd@gmail.com'

const cors = {
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
}

function json(cuerpo: unknown, status = 200) {
  return new Response(JSON.stringify(cuerpo), {
    status,
    headers: { ...cors, 'Content-Type': 'application/json' },
  })
}

Deno.serve(conCors(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: cors })
  if (req.method !== 'POST') return json({ error: 'Método no permitido' }, 405)

  const servicio = createClient(Deno.env.get('SUPABASE_URL') ?? '', Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') ?? '')
  const ip = ipDe(req)
  if (ip && !(await pasaLimite(servicio, `piloto:${ip}`, 5, 3600))) return demasiados()

  const entrada = await req.json().catch(() => null)
  if (entrada?.sitio) return json({ ok: true })

  const { datos, errores, valido } = leerPedido(entrada)
  if (!valido) return json({ error: 'Revisá los datos del pedido.', errores }, 400)
  if (!(await pasaLimite(servicio, 'piloto:todos', 40, 86400))) return demasiados()

  const correo = configCorreo()
  if (!correo) return json({ error: 'No pudimos mandar el pedido.' }, 503)

  const habilitar = `select phishguard_habilitar_piloto('${datos.correo}');`
  const entradaTexto = 'Pidieron un piloto de PhishGuard desde la web. Si respondés este correo, le llega a quien lo pidió.'
  const cierre =
    'Cuando esté firmado el convenio y esa persona tenga su cuenta de SafeGuard con el mismo correo, lo habilitás en Supabase, en SQL Editor, con esta línea:'
  const filas = lineasDelPedido(datos)
    .map(([rotulo, valor]) => `<p style="margin:0 0 6px"><strong>${esc(rotulo)}:</strong> ${esc(valor)}</p>`)
    .join('')

  try {
    await mandarCorreo(correo, {
      nombre: 'SafeGuard',
      para: EQUIPO,
      responderA: datos.correo,
      asunto: `Piloto de PhishGuard: ${datos.organizacion}`,
      texto: [entradaTexto, textoDelPedido(datos), cierre, habilitar].join('\n\n'),
      html: `<div style="font-family:sans-serif;font-size:15px;line-height:1.6;color:#1f2937"><p>${esc(entradaTexto)}</p>${filas}<p>${esc(cierre)}</p><p><code>${esc(habilitar)}</code></p></div>`,
    })
  } catch (error) {
    console.log(JSON.stringify({ pedido: false, motivo: error instanceof Error ? error.message : String(error) }))
    return json({ error: 'No pudimos mandar el pedido.' }, 502)
  }

  console.log(JSON.stringify({ pedido: true }))
  return json({ ok: true })
}))
