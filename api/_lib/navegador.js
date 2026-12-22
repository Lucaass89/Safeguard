import { mkdtemp, rm } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { OPCIONES_DEL_NAVEGADOR } from './capturar.js'
import { abrirSalida } from './salida.js'

const ENTORNO = ['PATH', 'HOME', 'LD_LIBRARY_PATH', 'FONTCONFIG_PATH', 'TMPDIR', 'LANG', 'TZ']

let desempacado = null

async function desempacar() {
  process.env.AWS_LAMBDA_JS_RUNTIME ??= `nodejs${process.versions.node.split('.')[0]}.x`
  const { default: chromium } = await import('@sparticuz/chromium')
  chromium.setGraphicsMode = false
  return chromium.executablePath()
}

function programaDelNavegador() {
  if (process.env.SAFELINK_NAVEGADOR) return process.env.SAFELINK_NAVEGADOR
  desempacado ??= desempacar().catch((error) => {
    desempacado = null
    throw error
  })
  return desempacado
}

export async function conNavegador(usar, { permitir = null } = {}) {
  const [{ default: puppeteer }, programa] = await Promise.all([import('puppeteer-core'), programaDelNavegador()])
  const salida = await abrirSalida({ permitir })
  const carpeta = await mkdtemp(join(tmpdir(), 'safelink-'))
  let navegador = null
  try {
    navegador = await puppeteer.launch({
      executablePath: programa,
      args: [...OPCIONES_DEL_NAVEGADOR, `--proxy-server=http://127.0.0.1:${salida.puerto}`, '--proxy-bypass-list=<-loopback>'],
      env: Object.fromEntries(ENTORNO.filter((nombre) => process.env[nombre]).map((nombre) => [nombre, process.env[nombre]])),
      ignoreDefaultArgs: ['--enable-automation', '--disable-popup-blocking'],
      headless: 'shell',
      pipe: true,
      userDataDir: carpeta,
      acceptInsecureCerts: false,
      protocolTimeout: 12_000,
      timeout: 15_000,
    })
    return await usar(navegador, salida)
  } finally {
    const proceso = navegador?.process()
    await Promise.race([navegador?.close().catch(() => {}), new Promise((listo) => setTimeout(listo, 1500).unref())])
    if (proceso && proceso.exitCode === null) proceso.kill('SIGKILL')
    salida.cerrar()
    await rm(carpeta, { recursive: true, force: true }).catch(() => {})
  }
}
