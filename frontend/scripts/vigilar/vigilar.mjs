import process from 'node:process'
import { setTimeout as esperar } from 'node:timers/promises'
import { SUPABASE_PUBLISHABLE_KEY, SUPABASE_URL } from '../../../extension/config.js'
import {
  decidirCaida,
  erroresParaAvisar,
  FUNCIONES,
  funcionArranca,
  guionDe,
  listaAlDia,
  SITIO_VIGILADO,
  textoCaida,
  textoErrores,
} from '../../src/lib/vigilancia.js'

const PRUEBA = process.env.PRUEBA === 'true'
const REPO = process.env.GITHUB_REPOSITORY
const ESPERA = 20_000
const clave = { apikey: SUPABASE_PUBLISHABLE_KEY }

const pedir = (direccion, opciones = {}) => fetch(direccion, { ...opciones, signal: AbortSignal.timeout(ESPERA) })

function exigir(cumple, motivo) {
  if (!cumple) throw new Error(motivo)
}

async function sitio() {
  const portada = await pedir(`${SITIO_VIGILADO}/`)
  exigir(portada.ok, `respondió ${portada.status}`)
  const guion = guionDe(await portada.text())
  exigir(guion, 'la portada no trae la aplicación')
  const codigo = await pedir(SITIO_VIGILADO + guion, { method: 'HEAD' })
  exigir(codigo.ok && /javascript/.test(codigo.headers.get('content-type') ?? ''), 'no se puede bajar el código de la aplicación')
}

async function apk() {
  const version = await pedir(`${SITIO_VIGILADO}/app/version.json`)
  exigir(version.ok, `version.json respondió ${version.status}`)
  const { archivo } = await version.json()
  const respuesta = await pedir(new URL(archivo, SITIO_VIGILADO), { method: 'HEAD' })
  exigir(respuesta.ok && !/html/.test(respuesta.headers.get('content-type') ?? ''), 'el APK no está')
}

async function foto() {
  const respuesta = await pedir(`${SITIO_VIGILADO}/api/vista-previa`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ url: 'https://example.com/' }),
  })
  exigir(respuesta.status === 401, `respondió ${respuesta.status} y se esperaba 401`)
}

async function ingreso() {
  const respuesta = await pedir(`${SUPABASE_URL}/auth/v1/health`, { headers: clave })
  exigir(respuesta.ok, `respondió ${respuesta.status}`)
}

async function base() {
  const respuesta = await pedir(
    `${SUPABASE_URL}/rest/v1/amenazas?select=visto_en&origen=eq.openphish&order=visto_en.desc&limit=1`,
    { headers: clave },
  )
  exigir(respuesta.ok, `respondió ${respuesta.status}`)
  exigir(listaAlDia(await respuesta.json(), Date.now()), 'la lista de OpenPhish no se actualiza hace más de un día')
}

async function funcion(nombre) {
  const respuesta = await pedir(`${SUPABASE_URL}/functions/v1/${nombre}`, {
    method: 'OPTIONS',
    headers: { Origin: SITIO_VIGILADO },
  })
  exigir(funcionArranca(respuesta.status), `respondió ${respuesta.status}`)
}

const REVISIONES = [
  ['El sitio', sitio],
  ['La descarga de la app', apk],
  ['La foto de los sitios', foto],
  ['El ingreso', ingreso],
  ['La base de datos', base],
  ...FUNCIONES.map((nombre) => [`La función ${nombre}`, () => funcion(nombre)]),
]

async function revisar(revisiones) {
  const resultados = await Promise.all(
    revisiones.map(async ([nombre, hacer]) => {
      try {
        await hacer()
        return null
      } catch (error) {
        const motivo = error.name === 'TimeoutError' ? `no respondió en ${ESPERA / 1000} segundos` : error.message
        return { revision: [nombre, hacer], texto: `${nombre}: ${motivo}` }
      }
    }),
  )
  return resultados.filter(Boolean)
}

async function github(ruta, opciones = {}) {
  const respuesta = await pedir(`https://api.github.com/repos/${REPO}/${ruta}`, {
    ...opciones,
    headers: { Authorization: `Bearer ${process.env.GITHUB_TOKEN}`, Accept: 'application/vnd.github+json' },
    body: opciones.body ? JSON.stringify(opciones.body) : undefined,
  })
  if (!respuesta.ok) throw new Error(`GitHub respondió ${respuesta.status} en ${ruta}`)
  return respuesta.json()
}

async function ultimoAviso(etiqueta) {
  const [aviso] = await github(
    `issues?labels=${etiqueta}&creator=${encodeURIComponent('github-actions[bot]')}&state=all&sort=created&direction=desc&per_page=1`,
  )
  return aviso ?? null
}

const abrirAviso = (title, body, etiqueta) =>
  github('issues', { method: 'POST', body: { title, body, labels: [etiqueta], assignees: [REPO.split('/')[0]] } })

const hora = new Date().toLocaleString('es-AR', { timeZone: 'America/Argentina/Buenos_Aires', dateStyle: 'short', timeStyle: 'short' })

let fallas = await revisar(REVISIONES)
if (fallas.length) {
  await esperar(45_000)
  fallas = await revisar(fallas.map((falla) => falla.revision))
}
const textos = fallas.map((falla) => falla.texto)
console.log(textos.length ? textos.join('\n') : `Todo responde (${REVISIONES.length} revisiones).`)

if (!PRUEBA) {
  const caida = await ultimoAviso('caida')
  const accion = decidirCaida(textos, caida?.state === 'open')
  if (accion === 'abrir') await abrirAviso(`Caída: ${textos[0].split(':')[0]}${textos.length > 1 ? ` y ${textos.length - 1} más` : ''}`, textoCaida(textos, hora), 'caida')
  if (accion === 'cerrar') {
    await github(`issues/${caida.number}/comments`, { method: 'POST', body: { body: `Todo volvió a responder (${hora}).` } })
    await github(`issues/${caida.number}`, { method: 'PATCH', body: { state: 'closed' } })
  }
}

const aviso = PRUEBA ? null : await ultimoAviso('errores')
if (aviso?.state !== 'open') {
  const respuesta = await pedir(`${SUPABASE_URL}/rest/v1/rpc/vigilancia_estado`, {
    method: 'POST',
    headers: { ...clave, 'Content-Type': 'application/json' },
    body: JSON.stringify({ p_desde: aviso?.closed_at ?? null }),
  }).catch(() => null)
  if (respuesta?.ok) {
    const estado = await respuesta.json()
    console.log('Errores:', JSON.stringify(estado))
    const errores = erroresParaAvisar(estado)
    if (errores.length && !PRUEBA) await abrirAviso('Hay errores nuevos en SafeGuard', textoErrores(errores), 'errores')
  } else {
    console.log(`No se pudieron leer los errores (${respuesta?.status ?? 'sin respuesta'}).`)
    if (!textos.length) process.exitCode = 1
  }
}
