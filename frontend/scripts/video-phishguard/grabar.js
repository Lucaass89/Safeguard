import { execFileSync } from 'node:child_process'
import { existsSync, mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { createRequire } from 'node:module'
import { tmpdir } from 'node:os'
import { dirname, join } from 'node:path'
import { Buffer } from 'node:buffer'
import process from 'node:process'
import { fileURLToPath } from 'node:url'
import { rpc, tabla } from './datos.js'

const require = createRequire(import.meta.url)
const { chromium } = require('playwright')

const AQUI = dirname(fileURLToPath(import.meta.url))
const FRONTEND = join(AQUI, '..', '..')
const CAPTURAS = join(FRONTEND, 'public', 'capturas')
const TIEMPOS = join(FRONTEND, 'src', 'data', 'videoPhishguard.json')
const TRABAJO = join(tmpdir(), 'safeguard-video-phishguard')
const BASE = process.env.SG_BASE ?? 'http://localhost:5173'
const TEMAS = (process.env.SG_TEMAS ?? 'claro,oscuro').split(',')
const SITIO = 'https://safeguard-ar.vercel.app'

const entorno = Object.fromEntries(
  readFileSync(join(FRONTEND, '.env.local'), 'utf8')
    .split('\n')
    .filter((linea) => linea.includes('='))
    .map((linea) => [linea.slice(0, linea.indexOf('=')).trim(), linea.slice(linea.indexOf('=') + 1).trim()]),
)
const SUPABASE = entorno.VITE_SUPABASE_URL
const REF = new URL(SUPABASE).hostname.split('.')[0]
const USUARIO = {
  id: 'u1',
  aud: 'authenticated',
  role: 'authenticated',
  email: 'ana.prueba@ejemplo.com',
  app_metadata: { provider: 'email' },
  user_metadata: { nombre: 'Ana Prueba' },
  created_at: '2026-09-01T00:00:00Z',
}

const CAPAS = `
(() => {
  const poner = () => {
    if (document.getElementById('demo-cartel')) return
    const estilo = document.createElement('style')
    estilo.textContent = \`
      #demo-cartel{position:fixed;left:50%;bottom:34px;transform:translate(-50%,12px);z-index:2147483647;max-width:min(880px,86vw);
        padding:14px 26px;border-radius:16px;background:rgb(7 17 32 / 92%);color:#f1f5f9;font:600 21px/1.35 var(--sg-sans,'Inter',system-ui,sans-serif);
        text-align:center;box-shadow:0 0 0 1px rgb(56 189 248 / 18%) inset,0 12px 32px rgb(2 6 23 / 30%);opacity:0;transition:opacity .35s ease,transform .35s ease;pointer-events:none}
      #demo-cartel.ver{opacity:1;transform:translate(-50%,0)}
      html[data-tema='oscuro'] #demo-cartel{background:rgb(241 245 249 / 95%);color:#071120;box-shadow:0 12px 32px rgb(0 0 0 / 45%)}
      #demo-cursor{position:fixed;left:0;top:0;width:22px;height:22px;margin:-11px 0 0 -11px;border-radius:50%;z-index:2147483647;pointer-events:none;
        background:rgb(255 255 255 / 55%);border:2px solid rgb(7 17 32 / 75%);box-shadow:0 2px 8px rgb(0 0 0 / 25%);transition:transform .15s ease;opacity:0}
      #demo-cursor.toca{transform:scale(.7)}
      .lec-administra{display:none!important}
      html{scroll-behavior:auto!important}\`
    document.head.appendChild(estilo)
    const cartel = document.createElement('div')
    cartel.id = 'demo-cartel'
    document.documentElement.appendChild(cartel)
    const cursor = document.createElement('div')
    cursor.id = 'demo-cursor'
    document.documentElement.appendChild(cursor)
    addEventListener('mousemove', (ev) => { cursor.style.opacity = 1; cursor.style.left = ev.clientX + 'px'; cursor.style.top = ev.clientY + 'px' }, true)
    addEventListener('mousedown', () => cursor.classList.add('toca'), true)
    addEventListener('mouseup', () => cursor.classList.remove('toca'), true)
    const limpiar = () => {
      const recorrido = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT)
      let nodo
      while ((nodo = recorrido.nextNode())) if (nodo.nodeValue.includes(location.origin)) nodo.nodeValue = nodo.nodeValue.replaceAll(location.origin, '${SITIO}')
    }
    new MutationObserver(limpiar).observe(document.body, { subtree: true, childList: true, characterData: true })
  }
  if (document.readyState === 'loading') addEventListener('DOMContentLoaded', poner)
  else poner()
})()`

function ffmpeg(...args) {
  execFileSync('ffmpeg', ['-loglevel', 'error', '-y', ...args], { stdio: 'inherit' })
}

function duracion(archivo) {
  const salida = execFileSync('ffprobe', ['-v', 'error', '-show_entries', 'format=duration', '-of', 'csv=p=0', archivo])
  return Number(String(salida).trim())
}

const espera = (ms) => new Promise((resolver) => setTimeout(resolver, ms))

async function contexto(navegador, tema) {
  const sesion = {
    access_token: 'x.y.z',
    refresh_token: 'r',
    token_type: 'bearer',
    expires_in: 360000,
    expires_at: Math.floor(Date.now() / 1000) + 360000,
    user: USUARIO,
  }
  const ctx = await navegador.newContext({ viewport: { width: 1280, height: 720 }, deviceScaleFactor: 1.5 })
  await ctx.addInitScript(
    ([clave, valor, elegido]) => {
      localStorage.setItem(clave, valor)
      localStorage.setItem('sg-tema', elegido)
      localStorage.setItem('sg-ultima-actividad', String(Date.now()))
      localStorage.setItem('sg-dispositivo', 'video-phishguard')
      sessionStorage.setItem('sg-recibido', 'u1')
    },
    [`sb-${REF}-auth-token`, JSON.stringify(sesion), tema],
  )
  await ctx.addInitScript(CAPAS)
  await ctx.route(`${SUPABASE}/**`, async (ruta) => {
    const direccion = new URL(ruta.request().url())
    if (direccion.pathname.startsWith('/auth/v1/user')) return ruta.fulfill({ json: USUARIO })
    if (direccion.pathname.startsWith('/functions/')) return ruta.fulfill({ json: { ok: true } })
    if (direccion.pathname.startsWith('/rest/v1/rpc/')) return ruta.fulfill({ json: rpc(direccion.pathname.split('/').pop()) })
    if (ruta.request().method() !== 'GET') return ruta.fulfill({ status: 201, json: [] })
    const nombre = direccion.pathname.split('/').pop()
    let filas = tabla(nombre)
    if (nombre === 'plantillas_phishing' && direccion.searchParams.get('select') === 'amenaza_dominio') filas = []
    const una = (ruta.request().headers().accept ?? '').includes('vnd.pgrst.object')
    return ruta.fulfill({
      json: una ? (filas[0] ?? null) : filas,
      headers: { 'content-range': `0-${filas.length}/${filas.length}` },
    })
  })
  return ctx
}

async function grabar(navegador, tema) {
  const carpeta = join(TRABAJO, tema)
  rmSync(carpeta, { recursive: true, force: true })
  mkdirSync(carpeta, { recursive: true })
  const ctx = await contexto(navegador, tema)
  const p = await ctx.newPage()
  p.on('pageerror', (error) => console.log(`${tema}: ${error.message}`))

  const cartel = async (texto, ms = 0) => {
    await p.evaluate(async (t) => {
      const caja = document.getElementById('demo-cartel')
      if (caja.classList.contains('ver')) {
        caja.classList.remove('ver')
        await new Promise((resolver) => setTimeout(resolver, 380))
      }
      if (t) {
        caja.textContent = t
        caja.classList.add('ver')
      }
    }, texto)
    if (ms) await espera(ms)
  }
  const tocar = async (elemento, pausa = 350) => {
    await elemento.scrollIntoViewIfNeeded()
    const caja = await elemento.boundingBox()
    await p.mouse.move(caja.x + caja.width / 2, caja.y + caja.height / 2, { steps: 28 })
    await espera(pausa)
    await p.mouse.down()
    await espera(90)
    await p.mouse.up()
  }
  const deslizar = (destino, ms = 1400) =>
    p.evaluate(
      ([y1, largo]) =>
        new Promise((resolver) => {
          const y0 = scrollY
          const t0 = performance.now()
          const paso = (t) => {
            const k = Math.min(1, (t - t0) / largo)
            const suave = k < 0.5 ? 2 * k * k : 1 - Math.pow(-2 * k + 2, 2) / 2
            scrollTo(0, y0 + (y1 - y0) * suave)
            if (k < 1) requestAnimationFrame(paso)
            else resolver()
          }
          requestAnimationFrame(paso)
        }),
      [destino, ms],
    )
  const ir = async (ruta) => {
    await p.evaluate((r) => {
      history.pushState({}, '', r)
      dispatchEvent(new PopStateEvent('popstate'))
      scrollTo(0, 0)
    }, ruta)
    await espera(900)
  }

  await p.goto(`${BASE}/panel`)
  await p.getByText('Para hacer hoy').waitFor()
  await p.mouse.move(900, 300)
  await espera(800)

  const cdp = await ctx.newCDPSession(p)
  const marcas = []
  const inicios = {}
  let grabando = true
  cdp.on('Page.screencastFrame', async (cuadro) => {
    if (grabando) {
      writeFileSync(join(carpeta, `${String(marcas.length).padStart(5, '0')}.jpg`), Buffer.from(cuadro.data, 'base64'))
      marcas.push(cuadro.metadata.timestamp)
    }
    await cdp.send('Page.screencastFrameAck', { sessionId: cuadro.sessionId }).catch(() => {})
  })
  await cdp.send('Page.startScreencast', { format: 'jpeg', quality: 92, maxWidth: 1920, maxHeight: 1080 })
  await espera(400)
  const capitulo = (id) => {
    inicios[id] = Math.max(0, Date.now() / 1000 - (marcas[0] ?? Date.now() / 1000))
  }

  inicios.panel = 0
  await cartel('En tu panel ves cómo viene el equipo y qué conviene hacer hoy.', 3400)
  await deslizar(520, 1600)
  await espera(2400)
  await deslizar(0, 1100)
  await tocar(p.getByRole('link', { name: /Nueva campaña/ }).first())
  await espera(1200)

  capitulo('campana')
  await cartel('Una campaña se arma en cuatro pasos.', 1800)
  await cartel('1 · Por dónde: correo, WhatsApp o SMS.', 600)
  await tocar(p.locator('.nc-canal', { hasText: 'Correo' }))
  await espera(1400)
  await tocar(p.getByRole('button', { name: /Siguiente/ }))
  await espera(700)
  await cartel('2 · Qué mensaje le llega. Si ninguno sirve, Cebo te arma uno a medida.', 900)
  await tocar(p.locator('.nc-plantilla', { hasText: 'Clave vencida' }))
  await espera(2200)
  await tocar(p.getByRole('button', { name: /Siguiente/ }))
  await espera(700)
  await cartel('3 · A quiénes: por área, al azar o de a una persona.', 900)
  await tocar(p.locator('.nc-area', { hasText: 'Depósito' }))
  await espera(700)
  await tocar(p.locator('.nc-area', { hasText: 'Ventas' }))
  await espera(1800)
  await tocar(p.getByRole('button', { name: /Siguiente/ }))
  await espera(700)
  await cartel('4 · Revisás cómo le llega y la creás.', 1500)
  await deslizar(380, 1400)
  await espera(2400)

  await cartel('')
  await ir('/simulacion/tok-c3-4')
  capitulo('empleado')
  await cartel('Si alguien de tu equipo toca el enlace, se abre una página que parece de verdad.', 2600)
  const correo = p.getByLabel('Correo de la empresa')
  await tocar(correo)
  await correo.pressSequentially('lucia.benitez@ejemplo.com', { delay: 45 })
  const clave = p.getByLabel('Contraseña')
  await tocar(clave)
  await clave.pressSequentially('MiClave2026', { delay: 90 })
  await espera(400)
  await tocar(p.getByRole('button', { name: 'Ingresar' }))
  await p.mouse.move(1180, 470, { steps: 30 })
  await espera(400)
  await cartel('Enseguida ve que era una simulación. Sin sanciones.', 2600)
  await deslizar(470, 1400)
  await cartel('Con las pistas del mensaje marcadas, para que la próxima la vea venir.', 3400)

  await cartel('')
  await ir('/panel/tablero')
  capitulo('tablero')
  await cartel('El tablero muestra quién cayó, por área y campaña a campaña.', 3000)
  await deslizar(560, 1600)
  await cartel('Y te dice qué hacer ahora, con tus propios datos.', 3600)
  await deslizar(1050, 1600)
  await cartel('Podés ver a cada persona, filtrar y buscar.', 800)
  await tocar(p.getByRole('button', { name: 'Cayó', exact: true }))
  await espera(2600)

  await cartel('')
  await ir('/panel/informe')
  capitulo('informe')
  await cartel('El informe queda listo para guardar en PDF o imprimir.', 2600)
  await deslizar(700, 2200)
  await espera(1200)
  await deslizar(0, 1200)
  await cartel('PhishGuard · safeguard-ar.vercel.app/empresas', 3600)

  const fin = Date.now() / 1000
  grabando = false
  await cdp.send('Page.stopScreencast')
  await ctx.close()

  let lista = ''
  marcas.forEach((marca, i) => {
    lista += `file '${String(i).padStart(5, '0')}.jpg'\nduration ${((marcas[i + 1] ?? fin) - marca).toFixed(4)}\n`
  })
  lista += `file '${String(marcas.length - 1).padStart(5, '0')}.jpg'\n`
  writeFileSync(join(carpeta, 'lista.txt'), lista)
  const video = join(CAPTURAS, `phishguard-${tema}.mp4`)
  ffmpeg(
    '-f', 'concat', '-safe', '0', '-i', join(carpeta, 'lista.txt'), '-an',
    '-vf', 'scale=1920:1080:flags=lanczos,fps=30,format=yuv420p',
    '-c:v', 'libx264', '-profile:v', 'high', '-crf', '27', '-preset', 'slow', '-g', '60', '-movflags', '+faststart', video,
  )
  const foto = join(carpeta, 'foto.png')
  ffmpeg('-ss', '1.6', '-i', video, '-frames:v', '1', '-update', '1', foto)
  ffmpeg('-i', foto, '-vf', 'scale=1280:-1', '-c:v', 'libwebp', '-quality', '80', join(CAPTURAS, `phishguard-${tema}.webp`))
  const largo = duracion(video)
  console.log(`${tema}: ${largo.toFixed(1)} s`)
  return { largo, inicios }
}

if (!existsSync(join(FRONTEND, '.env.local'))) throw new Error('Falta frontend/.env.local con VITE_SUPABASE_URL.')
const navegador = await chromium.launch()
let referencia = null
for (const tema of TEMAS) {
  const resultado = await grabar(navegador, tema)
  if (!referencia) referencia = resultado
}
await navegador.close()

const redondear = (n) => Math.round(n * 10) / 10
writeFileSync(
  TIEMPOS,
  `${JSON.stringify(
    {
      duracion: redondear(referencia.largo),
      inicios: Object.fromEntries(Object.entries(referencia.inicios).map(([id, inicio]) => [id, redondear(inicio)])),
    },
    null,
    2,
  )}\n`,
)
