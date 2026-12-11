import 'jsr:@supabase/functions-js/edge-runtime.d.ts'
import { createClient } from 'npm:@supabase/supabase-js@2'
import Anthropic from 'npm:@anthropic-ai/sdk@1.19.0'
import { conCors, demasiados, pasaLimite } from '../_shared/seguridad.ts'

const corsHeaders = {
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
}

const CANALES = ['email', 'whatsapp', 'sms']
const DIFICULTADES = ['bajo', 'medio', 'alto']
const TEMAS: Record<string, string> = {
  BANCO: 'un banco o una tarjeta de crédito',
  PAQUETE: 'una empresa de paquetería o un envío',
  RRHH: 'el área de Recursos Humanos de la propia empresa',
  ORGANISMO: 'un organismo público',
  TIENDA: 'una tienda o compra en línea',
  CEO: 'un pedido urgente de un jefe o director',
}
const MODELO = Deno.env.get('CLAUDE_MODEL')?.trim() || 'claude-haiku-5-5'
const RESPALDO = /^claude-(opus-5|sonnet-5-5|fable-5|mythos-5)/.test(MODELO)
  ? { betas: ['server-side-fallback-2026-07-01'], fallbacks: 'default' as const }
  : {}
const TIEMPO_MODELO_MS = 60000

function json(cuerpo: unknown, status = 200) {
  return new Response(JSON.stringify(cuerpo), {
    status,
    headers: { ...corsHeaders, 'Content-Type': 'application/json' },
  })
}

function administra(rol: string | null) {
  const texto = (rol ?? '').trim().toLowerCase()
  return texto.startsWith('admin') || texto === 'tecnico'
}

function claveClaude() {
  return Deno.env.get('ANTHROPIC_API_KEY')?.trim() ?? ''
}

function soloNombre(valor: unknown) {
  return (typeof valor === 'string' ? valor : '')
    .replace(/<[^>]*>/g, '')
    .replaceAll('"', '')
    .replace(/\s+/g, ' ')
    .trim()
}

function sinEnlacesReales(valor: unknown) {
  return (typeof valor === 'string' ? valor : '')
    .replace(/https?:\/\/\S+/gi, '{link}')
    .replace(/\bwww\.\S+/gi, '{link}')
    .replace(/\{link\}(\s*\{link\})+/g, '{link}')
    .trim()
}

function recortar(valor: unknown, tope: number) {
  const limpio = (typeof valor === 'string' ? valor : '').replace(/[ \t]+/g, ' ').trim()
  return limpio.length <= tope ? limpio : `${limpio.slice(0, tope).trimEnd()}…`
}

function instrucciones(incluirLeccion: boolean) {
  return [
    'Sos un asistente de PhishGuard, una herramienta de concientización contra el phishing.',
    'Generás plantillas de correos o mensajes de phishing SIMULADO para entrenar a los empleados de una organización que contrató el servicio y firmó un convenio. El objetivo es enseñar, nunca estafar.',
    'Reglas que no podés romper:',
    '- Las marcas, remitentes y dominios son SIEMPRE ficticios pero verosímiles (por ejemplo "Banco Ceibo", "Rutamax Envíos"). Nunca uses el nombre, el logo ni el dominio real de una empresa, banco, billetera, red social u organismo público que exista de verdad.',
    '- En el cuerpo poné el texto {link} exactamente una vez, donde iría el enlace trampa. No escribas direcciones web reales ni inventadas.',
    '- No pidas que respondan con contraseñas, códigos ni números de tarjeta dentro del texto: el señuelo solo invita a tocar el enlace.',
    '- Español rioplatense, con "vos", simple y breve.',
    'Dificultad del señuelo:',
    '- bajo: señales de estafa evidentes (apuro exagerado, errores, remitente raro).',
    '- medio: creíble, con alguna señal sutil.',
    '- alto: muy pulido, casi sin señales obvias.',
    incluirLeccion
      ? 'Incluí además una lección breve (titulo y cuerpo) que explique, a quien caiga, cómo se podía detectar este engaño.'
      : 'No incluyas lección.',
    'Respondé solo con el JSON pedido, sin texto adicional.',
  ].join('\n')
}

function prompt(tema: string, dificultad: string, canal: string, area: string) {
  const canalTexto = canal === 'email' ? 'un correo' : canal === 'sms' ? 'un SMS' : 'un mensaje de WhatsApp'
  const partes = [
    `Generá ${canalTexto} de phishing simulado sobre ${TEMAS[tema]}.`,
    `Dificultad: ${dificultad}.`,
  ]
  if (area) partes.push(`Pensalo para el área "${area}" de la empresa.`)
  if (canal !== 'email') partes.push('Es un mensaje corto; el asunto puede ser una frase breve.')
  return partes.join(' ')
}

function esquema(incluirLeccion: boolean) {
  const propiedades: Record<string, unknown> = {
    titulo: { type: 'string' },
    asunto_mail: { type: 'string' },
    remitente_falso: { type: 'string' },
    cuerpo_html: { type: 'string' },
    nivel_dificultad: { type: 'string', enum: DIFICULTADES },
    categoria: { type: 'string', enum: Object.keys(TEMAS) },
  }
  const requeridos = ['titulo', 'asunto_mail', 'remitente_falso', 'cuerpo_html']
  if (incluirLeccion) {
    propiedades.lesson = {
      type: 'object',
      properties: { titulo: { type: 'string' }, cuerpo: { type: 'string' } },
      required: ['titulo', 'cuerpo'],
      additionalProperties: false,
    }
    requeridos.push('lesson')
  }
  return { type: 'object', properties: propiedades, required: requeridos, additionalProperties: false }
}

async function pedirClaude(sistema: string, pedido: string, schema: Record<string, unknown>) {
  const clave = claveClaude()
  if (!clave) {
    console.log('cebo-sin-clave')
    return null
  }
  const cliente = new Anthropic({ apiKey: clave, timeout: TIEMPO_MODELO_MS, maxRetries: 1 })
  let res: Anthropic.Beta.BetaMessage
  try {
    res = await cliente.beta.messages.create({
      model: MODELO,
      max_tokens: 16000,
      ...RESPALDO,
      output_config: { effort: 'medium', format: { type: 'json_schema', schema } },
      system: sistema,
      messages: [{ role: 'user', content: pedido }],
    })
  } catch (error) {
    if (error instanceof Anthropic.RateLimitError) console.log('cebo-modelo', 429)
    else if (error instanceof Anthropic.AuthenticationError) console.log('cebo-modelo', 401)
    else if (error instanceof Anthropic.APIError) console.log('cebo-modelo', error.status ?? 'error')
    else console.log('cebo-modelo', error instanceof Error ? error.name : 'error')
    return null
  }
  if (res.stop_reason === 'refusal') {
    console.log('cebo-rechazo', res.stop_details?.category ?? 'sin-categoria')
    return null
  }
  if (res.stop_reason === 'max_tokens') return null
  const texto = res.content
    .filter((bloque): bloque is Anthropic.Beta.BetaTextBlock => bloque.type === 'text')
    .map((bloque) => bloque.text)
    .join('')
  return texto || null
}

function sanear(crudo: Record<string, unknown>, incluirLeccion: boolean) {
  const cuerpoBase = sinEnlacesReales(recortar(crudo.cuerpo_html, 1400))
  const cuerpo = cuerpoBase.includes('{link}') ? cuerpoBase : `${cuerpoBase} {link}`.trim()
  const titulo = recortar(crudo.titulo, 80)
  if (!titulo || cuerpo === '{link}') return null
  const nivel = DIFICULTADES.includes(crudo.nivel_dificultad as string)
    ? (crudo.nivel_dificultad as string)
    : 'medio'
  const categoria = Object.keys(TEMAS).includes(crudo.categoria as string)
    ? (crudo.categoria as string)
    : 'BANCO'
  const salida: Record<string, unknown> = {
    titulo,
    asunto_mail: recortar(crudo.asunto_mail, 120) || titulo,
    remitente_falso: soloNombre(crudo.remitente_falso).slice(0, 60) || 'Notificaciones',
    cuerpo_html: cuerpo,
    nivel_dificultad: nivel,
    categoria,
  }
  const lecc = crudo.lesson as { titulo?: unknown; cuerpo?: unknown } | undefined
  const leccTitulo = recortar(lecc?.titulo, 100)
  const leccCuerpo = sinEnlacesReales(recortar(lecc?.cuerpo, 500))
  salida.lesson = incluirLeccion && leccTitulo && leccCuerpo ? { titulo: leccTitulo, cuerpo: leccCuerpo } : null
  return salida
}

Deno.serve(conCors(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: corsHeaders })
  if (req.method !== 'POST') return json({ ok: false }, 405)

  const url = Deno.env.get('SUPABASE_URL') ?? ''
  const anon = Deno.env.get('SUPABASE_ANON_KEY') ?? Deno.env.get('SUPABASE_PUBLISHABLE_KEY') ?? ''
  const autorizacion = req.headers.get('Authorization')
  if (!autorizacion || !url || !anon) return json({ ok: false }, 401)

  const comoUsuario = createClient(url, anon, { global: { headers: { Authorization: autorizacion } } })
  const { data: quien } = await comoUsuario.auth.getUser()
  const usuario = quien?.user
  if (!usuario?.id) return json({ ok: false }, 401)

  const admin = createClient(url, Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') ?? '')
  const { data: membresia } = await admin
    .from('usuarios_admin')
    .select('rol')
    .eq('auth_user_id', usuario.id)
    .maybeSingle()
  if (!administra(membresia?.rol ?? null)) return json({ ok: false, error: 'Solo quien administra puede generar plantillas.' }, 403)

  if (!(await pasaLimite(admin, `generar-plantilla:${usuario.id}`, 30, 86400))) {
    return demasiados('Llegaste al tope de plantillas generadas por hoy. Probá de nuevo mañana.')
  }

  const cuerpoReq = await req.json().catch(() => ({}))
  const canal = CANALES.includes(cuerpoReq?.canal) ? cuerpoReq.canal : ''
  const tema = Object.keys(TEMAS).includes(cuerpoReq?.tema) ? cuerpoReq.tema : ''
  const dificultad = DIFICULTADES.includes(cuerpoReq?.dificultad) ? cuerpoReq.dificultad : 'medio'
  const area = soloNombre(cuerpoReq?.area).slice(0, 40)
  const incluirLeccion = cuerpoReq?.incluir_leccion === true
  if (!canal || !tema) return json({ ok: false, error: 'Elegí un canal y un tema.' }, 400)

  const texto = await pedirClaude(
    instrucciones(incluirLeccion),
    prompt(tema, dificultad, canal, area),
    esquema(incluirLeccion),
  )

  if (!texto) return json({ ok: false, error: 'No se pudo generar la plantilla ahora. Probá de nuevo.' })

  let crudo: Record<string, unknown>
  try {
    crudo = JSON.parse(texto)
  } catch {
    return json({ ok: false, error: 'No se pudo generar la plantilla ahora. Probá de nuevo.' })
  }

  const borrador = sanear(crudo, incluirLeccion)
  if (!borrador) return json({ ok: false, error: 'El modelo no devolvió una plantilla usable. Probá de nuevo.' })

  return json({ ok: true, borrador, canal })
}))
