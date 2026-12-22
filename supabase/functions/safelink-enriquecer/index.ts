import 'jsr:@supabase/functions-js/edge-runtime.d.ts'
import { createClient } from 'jsr:@supabase/supabase-js@2'
import { parse as partirDominio } from 'npm:tldts@7.4.18'
import { conCors, demasiados, ipDe, pasaLimite } from '../_shared/seguridad.ts'
import { esArchivoPeligroso, leerPagina, PAGINA_VACIA } from './pagina.js'
import { esIpv4, ipInterna, nombreInterno, sinCorchetes } from './red.js'

const corsHeaders = {
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
}

const MAX_SALTOS = 5
const TIEMPO_SALTO_MS = 4000
const TIEMPO_TOTAL_MS = 12_000
const MAX_PAGINA = 262_144
const MAX_RDAP = 200_000
const MAX_CRT = 200_000
const AGENTE = 'SafeGuard-SafeLink/1.0 (+https://safeguard-ar.vercel.app)'
const AGENTE_CELULAR = 'Mozilla/5.0 (Linux; Android 10; K) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/146.0.0.0 Mobile Safari/537.36'

const LISTA_POPULARES = 'https://safeguard-ar.vercel.app/datos/populares.txt'
const REINTENTO_POPULARES_MS = 10 * 60 * 1000

let populares: Promise<Map<string, number> | null> | null = null
let fallaPopulares = 0

async function bajarPopulares(): Promise<Map<string, number> | null> {
  try {
    const res = await fetch(LISTA_POPULARES, { signal: AbortSignal.timeout(TIEMPO_SALTO_MS) })
    const tipo = res.headers.get('content-type') ?? ''
    if (!res.ok || !tipo.startsWith('text/plain')) throw new Error('lista no disponible')
    const mapa = new Map<string, number>()
    for (const [indice, linea] of (await res.text()).split('\n').entries()) {
      const dominio = linea.trim().toLowerCase()
      if (dominio && !mapa.has(dominio)) mapa.set(dominio, indice + 1)
    }
    if (mapa.size < 1000) throw new Error('lista incompleta')
    return mapa
  } catch {
    populares = null
    fallaPopulares = Date.now()
    return null
  }
}

async function puestoPopular(dominio: string): Promise<number | null> {
  if (!populares) {
    if (Date.now() - fallaPopulares < REINTENTO_POPULARES_MS) return null
    populares = bajarPopulares()
  }
  return (await populares)?.get(dominio) ?? null
}

type Fallo = 'no_resuelve' | 'dns' | 'bloqueado' | 'protocolo' | 'tls' | 'tiempo' | 'conexion' | 'saltos'

const ERRORES: Record<Fallo, string> = {
  no_resuelve: 'El dominio no existe o no tiene servidor',
  dns: 'No se pudo resolver el dominio',
  bloqueado: 'La dirección apunta a una red interna',
  protocolo: 'La redirección sale de http o https',
  tls: 'La conexión segura falló',
  tiempo: 'El sitio tardó demasiado',
  conexion: 'El sitio no aceptó la conexión',
  saltos: 'Demasiadas redirecciones',
}

function json(cuerpo: unknown, status = 200) {
  return new Response(JSON.stringify(cuerpo), {
    status,
    headers: { ...corsHeaders, 'Content-Type': 'application/json' },
  })
}

function dominioRegistrable(host: string) {
  const limpio = sinCorchetes(host).replace(/\.$/, '')
  if (esIpv4(limpio) || limpio.includes(':')) return limpio
  return partirDominio(limpio, { allowPrivateDomains: true }).domain ?? limpio
}

type Resolucion = { estado: 'ok'; ips: string[] } | { estado: 'no_resuelve' } | { estado: 'fallo' }

async function resolverConDeno(host: string): Promise<Resolucion | null> {
  if (typeof Deno.resolveDns !== 'function') return null
  const opciones = { signal: AbortSignal.timeout(3000) }
  const [a, aaaa] = await Promise.allSettled([
    Deno.resolveDns(host, 'A', opciones),
    Deno.resolveDns(host, 'AAAA', opciones),
  ])
  const ips = [a, aaaa].flatMap((r) => (r.status === 'fulfilled' ? r.value : []))
  if (ips.length) return { estado: 'ok', ips }
  const noEncontrado = (r: PromiseSettledResult<string[]>) =>
    r.status === 'rejected' && r.reason instanceof Deno.errors.NotFound
  if (noEncontrado(a) && noEncontrado(aaaa)) return { estado: 'no_resuelve' }
  return null
}

async function resolverConDoh(host: string): Promise<Resolucion> {
  const consultas = await Promise.all(
    ['A', 'AAAA'].map(async (tipo) => {
      try {
        const res = await fetch(
          `https://cloudflare-dns.com/dns-query?name=${encodeURIComponent(host)}&type=${tipo}`,
          { headers: { accept: 'application/dns-json' }, signal: AbortSignal.timeout(3000) },
        )
        if (!res.ok) return null
        const texto = await leerAcotado(res, 20_000)
        return texto ? (JSON.parse(texto) as { Status?: number; Answer?: { type: number; data: string }[] }) : null
      } catch {
        return null
      }
    }),
  )
  if (consultas.some((c) => !c)) return { estado: 'fallo' }
  if (consultas.some((c) => c!.Status === 3)) return { estado: 'no_resuelve' }
  if (consultas.some((c) => c!.Status !== 0)) return { estado: 'fallo' }
  const ips = consultas.flatMap((c) => (c!.Answer ?? []).filter((r) => r.type === 1 || r.type === 28).map((r) => r.data))
  return ips.length ? { estado: 'ok', ips } : { estado: 'no_resuelve' }
}

async function revisarHost(hostname: string): Promise<Fallo | null> {
  const host = sinCorchetes(hostname).replace(/\.$/, '')
  if (esIpv4(host) || host.includes(':')) return ipInterna(host) ? 'bloqueado' : null
  if (nombreInterno(host)) return 'bloqueado'

  let resolucion: Resolucion | null = null
  try {
    resolucion = await resolverConDeno(host)
  } catch {
    resolucion = null
  }
  if (!resolucion || resolucion.estado === 'no_resuelve') resolucion = await resolverConDoh(host)

  if (resolucion.estado === 'no_resuelve') return 'no_resuelve'
  if (resolucion.estado === 'fallo') return 'dns'
  return resolucion.ips.some(ipInterna) ? 'bloqueado' : null
}

function clasificarError(error: unknown): Fallo {
  const nombre = error instanceof Error ? error.name : ''
  const partes: string[] = []
  for (let actual: unknown = error; actual && partes.length < 4; actual = (actual as { cause?: unknown }).cause) {
    partes.push(actual instanceof Error ? actual.message : String(actual))
  }
  const mensaje = partes.join(' ').toLowerCase()
  if (nombre === 'TimeoutError' || nombre === 'AbortError' || mensaje.includes('timed out')) return 'tiempo'
  if (/certificate|tls|ssl|handshake/.test(mensaje)) return 'tls'
  if (/dns error|failed to lookup|name or service not known|no such host/.test(mensaje)) return 'dns'
  return 'conexion'
}

async function cerrar(res: Response) {
  try {
    await res.body?.cancel()
  } catch {
    /* el cuerpo ya estaba cerrado */
  }
}

async function leerAcotado(res: Response, maximo: number, cortar = false) {
  const reader = res.body?.getReader()
  if (!reader) return ''
  const partes: Uint8Array[] = []
  let total = 0
  try {
    while (total < maximo) {
      const { done, value } = await reader.read()
      if (done || !value) break
      partes.push(value)
      total += value.byteLength
    }
  } finally {
    await reader.cancel().catch(() => {})
  }
  if (total > maximo && !cortar) return null
  return new TextDecoder('utf-8', { fatal: false }).decode(unir(partes).slice(0, maximo))
}

function unir(partes: Uint8Array[]) {
  const total = partes.reduce((suma, parte) => suma + parte.byteLength, 0)
  const salida = new Uint8Array(total)
  let offset = 0
  for (const parte of partes) {
    salida.set(parte, offset)
    offset += parte.byteLength
  }
  return salida
}

type Recorrido = { cadena: string[]; fallo: Fallo | null; res: Response | null }

async function seguir(urlInicial: string): Promise<Recorrido> {
  const cadena: string[] = []
  const limite = Date.now() + TIEMPO_TOTAL_MS
  let actual: URL
  try {
    actual = new URL(urlInicial)
  } catch {
    return { cadena, fallo: 'protocolo', res: null }
  }

  for (let salto = 0; ; salto++) {
    actual.hash = ''
    actual.username = ''
    actual.password = ''
    cadena.push(actual.href)
    if (actual.protocol !== 'http:' && actual.protocol !== 'https:') {
      return { cadena, fallo: 'protocolo', res: null }
    }

    const prohibido = await revisarHost(actual.hostname)
    if (prohibido) return { cadena, fallo: prohibido, res: null }

    const restante = limite - Date.now()
    if (restante <= 0) return { cadena, fallo: 'tiempo', res: null }

    let res: Response
    try {
      res = await fetch(actual.href, {
        method: 'GET',
        redirect: 'manual',
        credentials: 'omit',
        signal: AbortSignal.timeout(Math.min(TIEMPO_SALTO_MS, restante)),
        headers: {
          'User-Agent': AGENTE_CELULAR,
          'Accept-Language': 'es-AR,es;q=0.9,en;q=0.6',
          Accept: 'text/html,application/xhtml+xml;q=0.9,*/*;q=0.1',
        },
      })
    } catch (error) {
      return { cadena, fallo: clasificarError(error), res: null }
    }

    const loc = res.status >= 300 && res.status < 400 ? res.headers.get('location') : null
    if (!loc) return { cadena, fallo: null, res }

    await cerrar(res)
    if (salto >= MAX_SALTOS) return { cadena, fallo: 'saltos', res: null }
    try {
      actual = new URL(loc, actual)
    } catch {
      return { cadena, fallo: 'protocolo', res: null }
    }
  }
}

async function mirarPagina(res: Response, url: string) {
  try {
    const tipo = (res.headers.get('content-type') ?? '').toLowerCase()
    const disposicion = res.headers.get('content-disposition') ?? ''
    const archivo = esArchivoPeligroso(tipo, disposicion, url)
    const esHtml = tipo.includes('html') || tipo.includes('text/plain')
    if (archivo || !esHtml) {
      await cerrar(res)
      return { ...PAGINA_VACIA, archivo_peligroso: archivo }
    }
    return leerPagina((await leerAcotado(res, MAX_PAGINA, true)) ?? '', url)
  } catch {
    await cerrar(res)
    return PAGINA_VACIA
  }
}

function fraseEdad(dias: number | null) {
  if (dias == null) return null
  if (dias < 1) return 'Este sitio se registró hoy.'
  if (dias === 1) return 'Este sitio se registró ayer.'
  if (dias < 7) return `Este sitio se registró hace ${dias} días.`
  if (dias < 30) return `Este dominio tiene menos de un mes (${dias} días).`
  const meses = Math.round(dias / 30)
  if (dias < 365) return `Este dominio se registró hace ${meses} mes${meses === 1 ? '' : 'es'}.`
  const anios = Math.round(dias / 365)
  if (anios === 1) return 'Este dominio tiene alrededor de un año: es un dato a favor.'
  return `Este dominio lleva ${anios} años registrado: es un dato a favor.`
}

function fraseCert(dias: number | null) {
  if (dias == null) return null
  if (dias < 2) return 'El primer certificado se emitió hace muy poco, casi no tuvo tiempo de ser un sitio real.'
  if (dias < 14) return `El primer certificado se emitió hace ${dias} días.`
  return null
}

async function edadDominio(dominio: string) {
  try {
    const res = await fetch(`https://rdap.org/domain/${encodeURIComponent(dominio)}`, {
      signal: AbortSignal.timeout(6000),
      headers: { Accept: 'application/rdap+json, application/json', 'User-Agent': AGENTE },
    })
    if (!res.ok) {
      await cerrar(res)
      return { edad_dias: null, registrado_en: null }
    }
    const texto = await leerAcotado(res, MAX_RDAP)
    if (!texto) return { edad_dias: null, registrado_en: null }
    const data = JSON.parse(texto)
    const eventos = Array.isArray(data.events) ? data.events : []
    const alta = eventos.find((e: { eventAction?: string }) => e.eventAction === 'registration')
    if (!alta?.eventDate) return { edad_dias: null, registrado_en: null }
    const fecha = new Date(alta.eventDate)
    const dias = Math.max(0, Math.floor((Date.now() - fecha.getTime()) / 86_400_000))
    return { edad_dias: dias, registrado_en: fecha.toISOString() }
  } catch {
    return { edad_dias: null, registrado_en: null }
  }
}

async function edadCertificado(dominio: string) {
  try {
    const res = await fetch(`https://crt.sh/?q=${encodeURIComponent(dominio)}&output=json`, {
      signal: AbortSignal.timeout(4000),
      headers: { 'User-Agent': AGENTE },
    })
    if (!res.ok) {
      await cerrar(res)
      return { cert_dias: null }
    }
    const texto = await leerAcotado(res, MAX_CRT)
    if (!texto) return { cert_dias: null }
    const filas = JSON.parse(texto) as { not_before?: string }[]
    if (!Array.isArray(filas) || filas.length === 0) return { cert_dias: null }
    const fechas = filas
      .map((f) => (f.not_before ? new Date(f.not_before.replace(' ', 'T') + 'Z') : null))
      .filter((d): d is Date => d instanceof Date && !Number.isNaN(d.getTime()))
    if (fechas.length === 0) return { cert_dias: null }
    const primera = fechas.reduce((a, b) => (a < b ? a : b))
    const dias = Math.max(0, Math.floor((Date.now() - primera.getTime()) / 86_400_000))
    return { cert_dias: dias }
  } catch {
    return { cert_dias: null }
  }
}

Deno.serve(conCors(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response('ok', { headers: corsHeaders })
  }

  const ip = ipDe(req)
  if (ip) {
    const servicio = createClient(Deno.env.get('SUPABASE_URL') ?? '', Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') ?? '')
    if (!(await pasaLimite(servicio, `enriquecer:${ip}`, 120, 600))) return demasiados()
  }

  try {
    const { url } = await req.json()
    if (!url || typeof url !== 'string' || url.length > 2048) {
      return json({ error: 'Falta la dirección' }, 400)
    }

    const partida = url.includes('://') ? url : `https://${url}`
    const { cadena, fallo, res } = await seguir(partida)
    const destino = cadena.at(-1) ?? null
    const dominio = (destino && dominioRegistrable(new URL(destino).hostname)) || null

    if (fallo || !res || !destino || !dominio) {
      if (res) await cerrar(res)
      const motivo = fallo ?? 'conexion'
      return json({ error: ERRORES[motivo], fallo: motivo, cadena, destino, dominio })
    }

    const juzgable = !esIpv4(dominio) && !dominio.includes(':')
    const [rdap, cert, pagina, puesto] = await Promise.all([
      juzgable ? edadDominio(dominio) : { edad_dias: null, registrado_en: null },
      juzgable ? edadCertificado(dominio) : { cert_dias: null },
      mirarPagina(res, destino),
      juzgable ? puestoPopular(dominio) : null,
    ])

    return json({
      destino,
      cadena,
      estado: res.status,
      acortado: cadena.length > 1,
      dominio,
      registrado_en: rdap.registrado_en,
      edad_dias: rdap.edad_dias,
      cert_dias: cert.cert_dias,
      frase_edad: fraseEdad(rdap.edad_dias),
      frase_certificado: fraseCert(cert.cert_dias),
      ...pagina,
      puesto_popular: puesto,
    })
  } catch (error) {
    return json({ error: error instanceof Error ? error.message : 'No se pudo enriquecer' }, 400)
  }
}))
