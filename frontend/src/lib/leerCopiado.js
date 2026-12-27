import { versionApp } from './esAppNativa.js'

export const PREFERENCIA_COPIADO = 'sg-portapapeles'
export const VERSION_QUE_PEGA = 9
const VERSION_CON_ENLACES = 2
const PREFERENCIA_PREVIA = 'sg-portapapeles-previa'
const ESPERA_ENLACE_MS = 1000
const ESPERA_PEGADO_MS = 4000

let pidiendo = false
let enCurso = null

export function pidiendoCopiado() {
  return pidiendo
}

function guardar(almacen, clave, valor) {
  if (valor === null) almacen.removeItem(clave)
  else almacen.setItem(clave, valor)
}

export function devolverPreferencia(ventana = window) {
  try {
    const almacen = ventana.localStorage
    const previa = almacen.getItem(PREFERENCIA_PREVIA)
    if (previa === null) return
    guardar(almacen, PREFERENCIA_COPIADO, previa || null)
    almacen.removeItem(PREFERENCIA_PREVIA)
  } catch {
    void 0
  }
}

async function leerDelNavegador(portapapeles) {
  try {
    return { texto: String((await portapapeles.readText()) ?? ''), leido: true }
  } catch {
    return { texto: '', leido: false }
  }
}

function pedirALaApp(ventana, evento, direccion, espera) {
  return new Promise((listo) => {
    function terminar(texto) {
      ventana.clearTimeout(reloj)
      ventana.removeEventListener(evento, alLlegar)
      listo(texto)
    }
    const alLlegar = ({ detail }) => terminar(String(detail ?? ''))
    const reloj = ventana.setTimeout(() => terminar(null), espera)
    ventana.addEventListener(evento, alLlegar)
    ventana.location.assign(direccion)
  })
}

async function pedirEnlaceCopiado(ventana) {
  try {
    const almacen = ventana.localStorage
    guardar(almacen, PREFERENCIA_PREVIA, almacen.getItem(PREFERENCIA_COPIADO) ?? '')
    guardar(almacen, PREFERENCIA_COPIADO, 'si')
  } catch {
    return null
  }
  pidiendo = true
  try {
    return await pedirALaApp(ventana, 'sg-portapapeles', 'safeguard://portapapeles', ESPERA_ENLACE_MS)
  } finally {
    pidiendo = false
    devolverPreferencia(ventana)
  }
}

async function leer({ version, ventana, portapapeles }) {
  if (version >= VERSION_QUE_PEGA) {
    const texto = await pedirALaApp(ventana, 'sg-pegado', 'safeguard://pegar', ESPERA_PEGADO_MS)
    if (texto !== null) return { texto, leido: true }
  }
  const directo = await leerDelNavegador(portapapeles)
  if (directo.leido || version < VERSION_CON_ENLACES || version >= VERSION_QUE_PEGA) return directo
  const texto = await pedirEnlaceCopiado(ventana)
  return texto ? { texto, leido: true } : directo
}

export function leerCopiado({ version = versionApp(), ventana = window, portapapeles = ventana.navigator?.clipboard } = {}) {
  enCurso ??= leer({ version, ventana, portapapeles }).finally(() => {
    enCurso = null
  })
  return enCurso
}

export function avisoDeCopiado({ leido, tactil }) {
  if (leido) return 'No encontramos nada copiado. Copiá el enlace o el mensaje y volvé a probar.'
  return tactil
    ? 'No pudimos leer lo que copiaste. Mantené apretado el recuadro y tocá Pegar.'
    : 'No pudimos leer lo que copiaste. Hacé clic en el recuadro y apretá Ctrl + V.'
}

export function esTactil(ventana = window) {
  return Boolean(ventana.matchMedia?.('(pointer: coarse)').matches)
}
