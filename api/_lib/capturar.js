import { cuantoHay, leerLoQueSeVe } from './leerPagina.js'

export const ANCHO = 412
export const ALTO = 820
const ESCALA = 1.6
const CALIDAD = 68
const ESPERA_ABRIR = 11_000
const ESPERA_CALMA = 3000
const ESPERA_CONTENIDO = 3500
const ESPERA_FOTO = 6000
const ESPERA_LECTURA = 2500
const QUIETO = 500
const MARCOS_LEIDOS = 6
const AGENTE =
  'Mozilla/5.0 (Linux; Android 10; K) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/{version} Mobile Safari/537.36'

export const OPCIONES_DEL_NAVEGADOR = [
  '--headless=shell',
  '--no-sandbox',
  '--disable-setuid-sandbox',
  '--no-zygote',
  '--disable-quic',
  '--force-webrtc-ip-handling-policy=disable_non_proxied_udp',
  '--host-resolver-rules=MAP * ~NOTFOUND , EXCLUDE 127.0.0.1',
  '--disable-extensions',
  '--disable-background-networking',
  '--disable-component-update',
  '--disable-domain-reliability',
  '--disable-default-apps',
  '--disable-sync',
  '--disable-webgl',
  '--disable-features=Translate,MediaRouter,OptimizationHints,AutofillServerCommunication,DialMediaRouteProvider',
  '--deny-permission-prompts',
  '--mute-audio',
  '--no-first-run',
  '--no-pings',
  '--font-render-hinting=none',
  '--hide-scrollbars',
  '--disk-cache-size=33554432',
]

export class CapturaFallida extends Error {
  constructor(motivo) {
    super(motivo)
    this.name = 'CapturaFallida'
    this.motivo = motivo
  }
}

const esperar = (milisegundos) => new Promise((listo) => setTimeout(listo, milisegundos).unref())

const como = (promesa, milisegundos, si) => Promise.race([promesa, esperar(milisegundos).then(si)])

function motivoDe(error, bloqueados) {
  const bloqueado = bloqueados.at(-1)?.motivo
  if (['bloqueado', 'no_resuelve', 'dns', 'puerto'].includes(bloqueado)) return bloqueado === 'puerto' ? 'bloqueado' : bloqueado
  const mensaje = String(error?.message ?? '')
  if (/timeout/i.test(mensaje) || error?.name === 'TimeoutError') return 'tiempo'
  if (/ERR_CERT|ERR_SSL/i.test(mensaje)) return 'tls'
  if (/ERR_TOO_MANY_REDIRECTS/i.test(mensaje)) return 'saltos'
  return 'conexion'
}

async function evaluarAparte(cliente, frameId, funcion) {
  const { executionContextId } = await cliente.send('Page.createIsolatedWorld', { frameId, worldName: 'safelink' })
  const { result, exceptionDetails } = await cliente.send('Runtime.evaluate', {
    expression: `(${funcion.toString()})()`,
    contextId: executionContextId,
    returnByValue: true,
    timeout: 1500,
  })
  return exceptionDetails ? null : (result?.value ?? null)
}

const leerMarco = (marco, funcion) => evaluarAparte(marco.client, marco._id, funcion).catch(() => null)

async function leerTodo(pagina) {
  const [principal, ...otros] = await Promise.all(pagina.frames().slice(0, MARCOS_LEIDOS).map((marco) => leerMarco(marco, leerLoQueSeVe)))
  if (!principal) return null
  const pide = { ...principal.pide }
  for (const otro of otros) {
    for (const [clave, valor] of Object.entries(otro?.pide ?? {})) pide[clave] ||= valor
  }
  return { ...principal, pide }
}

async function esperarContenido(pagina) {
  const limite = Date.now() + ESPERA_CONTENIDO
  let antes = null
  while (Date.now() < limite) {
    const ahora = await como(leerMarco(pagina.mainFrame(), cuantoHay), 1200, () => null)
    if (ahora && ahora === antes) return
    antes = ahora
    await esperar(350)
  }
}

export async function sacarFoto(navegador, url, { bloqueados = [], esperaAbrir = ESPERA_ABRIR } = {}) {
  const contexto = await navegador.createBrowserContext()
  let descarga = null
  try {
    const pagina = await contexto.newPage()
    const control = await navegador.target().createCDPSession()
    await control.send('Browser.setDownloadBehavior', { behavior: 'deny', browserContextId: contexto.id, eventsEnabled: true })
    control.on('Browser.downloadWillBegin', ({ suggestedFilename }) => {
      descarga ??= String(suggestedFilename ?? '').slice(0, 120) || 'archivo'
    })
    pagina.on('dialog', (dialogo) => dialogo.dismiss().catch(() => {}))
    contexto.on('targetcreated', async (nuevo) => {
      const otra = nuevo.type() === 'page' ? await nuevo.page().catch(() => null) : null
      if (otra && otra !== pagina) otra.close().catch(() => {})
    })
    const version = (await navegador.version()).match(/\/(\d+)/)?.[1] ?? '140'
    await Promise.all([
      pagina.setViewport({ width: ANCHO, height: ALTO, deviceScaleFactor: ESCALA, isMobile: true, hasTouch: true }),
      pagina.setUserAgent({ userAgent: AGENTE.replace('{version}', `${version}.0.0.0`), platform: 'Linux armv8l' }),
      pagina.setExtraHTTPHeaders({ 'accept-language': 'es-AR,es;q=0.9,en;q=0.6' }),
      pagina.emulateTimezone('America/Argentina/Buenos_Aires').catch(() => {}),
    ])

    let error = null
    const respuesta = await pagina.goto(url, { waitUntil: 'domcontentloaded', timeout: esperaAbrir }).catch((fallo) => {
      error = fallo
      return null
    })
    if (error && /ERR_ABORTED/.test(error.message)) await esperar(250)
    const abrio = /^https?:/i.test(pagina.url())
    if (descarga && !abrio) return { descarga, imagen: null, url, titulo: '', encabezado: '', logo: '', pide: {}, zonas: [] }
    if (error && (!abrio || error.name !== 'TimeoutError')) throw new CapturaFallida(motivoDe(error, bloqueados))
    await como(pagina.waitForNetworkIdle({ idleTime: QUIETO, concurrency: 1, timeout: ESPERA_CALMA }).catch(() => {}), ESPERA_CALMA + 200)
    await esperarContenido(pagina)

    const imagen = await como(pagina.screenshot({ type: 'webp', quality: CALIDAD, encoding: 'base64', captureBeyondViewport: false }), ESPERA_FOTO, () => {
      throw new CapturaFallida('tiempo')
    })
    const visto = await como(leerTodo(pagina).catch(() => null), ESPERA_LECTURA, () => null)
    return {
      imagen: `data:image/webp;base64,${imagen}`,
      ancho: ANCHO,
      alto: ALTO,
      url: pagina.url().slice(0, 2048),
      estado: respuesta?.status() ?? null,
      titulo: visto?.titulo ?? '',
      encabezado: visto?.encabezado ?? '',
      logo: visto?.logo ?? '',
      vacia: visto?.vacia ?? false,
      control: visto?.control ?? false,
      orden: visto?.orden ?? false,
      pide: visto?.pide ?? {},
      zonas: visto?.zonas ?? [],
      descarga,
    }
  } finally {
    await contexto.close().catch(() => {})
  }
}
