import 'jsr:@supabase/functions-js/edge-runtime.d.ts'
import { createClient } from 'jsr:@supabase/supabase-js@2'
import { parse as partirDominio } from 'npm:tldts@7.4.18'
import plataformasJson from './plataformas.json' with { type: 'json' }
import { armarPlataformas, hostsDeLista, LISTAS } from './listas.js'

const LISTA_POPULARES = 'https://safeguard-ar.vercel.app/datos/populares.txt'
const AGENTE = 'SafeGuard-SafeLink/1.0 (+https://safeguard-ar.vercel.app)'
const TIEMPO_MS = 20_000
const MAX_LISTA = 5_000_000

function json(cuerpo: unknown, status = 200) {
  return new Response(JSON.stringify(cuerpo), {
    status,
    headers: { 'Content-Type': 'application/json' },
  })
}

function registrable(host: string) {
  const partes = partirDominio(host, { allowPrivateDomains: true })
  return partes.isIp ? null : partes.domain ?? null
}

async function bajarTexto(url: string) {
  const res = await fetch(url, {
    headers: { 'User-Agent': AGENTE },
    signal: AbortSignal.timeout(TIEMPO_MS),
  })
  const tipo = res.headers.get('content-type') ?? ''
  if (!res.ok || !tipo.startsWith('text/plain')) throw new Error(`${url} respondió ${res.status}`)
  const texto = await res.text()
  if (texto.length > MAX_LISTA) throw new Error(`${url} es demasiado grande`)
  return texto
}

async function bajarPopulares() {
  const dominios = (await bajarTexto(LISTA_POPULARES)).split('\n').map((linea) => linea.trim().toLowerCase())
  const populares = new Set(dominios.filter(Boolean))
  if (populares.size < 1000) throw new Error('la lista de sitios populares está incompleta')
  return populares
}

Deno.serve(async (req) => {
  if (req.method !== 'POST') return json({ error: 'Método no permitido' }, 405)

  const servicio = createClient(Deno.env.get('SUPABASE_URL') ?? '', Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') ?? '')
  const clave = req.headers.get('x-sg-listas') ?? ''
  const { data: valida } = await servicio.rpc('safelink_listas_clave_valida', { p_clave: clave })
  if (valida !== true) return json({ error: 'No autorizado' }, 401)

  let populares: Set<string>
  try {
    populares = await bajarPopulares()
  } catch (error) {
    return json({ error: `Sin la lista de sitios populares no cargamos nada: ${(error as Error).message}` }, 502)
  }

  const contexto = { registrable, populares, plataformas: armarPlataformas(plataformasJson) }
  const resultados = []

  for (const lista of LISTAS) {
    try {
      const { hosts, descartados } = hostsDeLista(await bajarTexto(lista.url), contexto)
      if (hosts.length < lista.minimo) throw new Error(`trajo ${hosts.length} dominios, menos de ${lista.minimo}`)
      const { data, error } = await servicio.rpc('safelink_cargar_lista', {
        p_origen: lista.origen,
        p_dominios: hosts,
        p_motivo: `Aparece en la lista pública de phishing de ${lista.nombre}.`,
      })
      if (error) throw new Error(error.message)
      resultados.push({ origen: lista.origen, cargados: hosts.length, descartados, ...data })
    } catch (error) {
      resultados.push({ origen: lista.origen, error: (error as Error).message })
    }
  }

  const fallo = resultados.some((resultado) => 'error' in resultado)
  return json({ resultados }, fallo ? 502 : 200)
})
