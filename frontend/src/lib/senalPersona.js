export const MOVIMIENTOS = 3
export const ESPERA_CELULAR = 5000
export const AUSENCIA = 10000

const PULSO = 500
const PANTALLA_TACTIL = '(hover: none) and (pointer: coarse)'
const PROGRAMAS =
  /headless|phantomjs|(^|[^u])bot\b|crawler|spider|slurp|preview|scanner|curl\/|wget|python|okhttp|axios|node-fetch/i
const GESTOS = ['pointerdown', 'touchstart', 'keydown', 'wheel']

export function pareceAutomatico(navegador) {
  if (!navegador || navegador.webdriver === true) return true
  if (Array.isArray(navegador.languages) && navegador.languages.length === 0) return true
  return PROGRAMAS.test(String(navegador.userAgent ?? ''))
}

export function vigilarPersona(ventana, alVerla) {
  const { document: documento, navigator: navegador } = ventana
  if (pareceAutomatico(navegador)) return () => {}

  let vigilando = true
  let movimientos = 0
  let ultimoLugar = ''
  let aLaVista = 0
  let reloj = null

  function dejar() {
    if (!vigilando) return
    vigilando = false
    GESTOS.forEach((gesto) => ventana.removeEventListener(gesto, alTocar))
    ventana.removeEventListener('pointermove', alMover)
    if (reloj !== null) ventana.clearInterval(reloj)
  }

  function confirmar() {
    if (!vigilando) return
    dejar()
    alVerla()
  }

  function alTocar(evento) {
    if (evento.isTrusted) confirmar()
  }

  function alMover(evento) {
    if (!evento.isTrusted) return
    const lugar = `${evento.clientX},${evento.clientY}`
    if (lugar === ultimoLugar) return
    ultimoLugar = lugar
    movimientos += 1
    if (movimientos >= MOVIMIENTOS) confirmar()
  }

  GESTOS.forEach((gesto) => ventana.addEventListener(gesto, alTocar, { passive: true }))
  ventana.addEventListener('pointermove', alMover, { passive: true })

  if (ventana.matchMedia(PANTALLA_TACTIL).matches) {
    reloj = ventana.setInterval(() => {
      if (documento.visibilityState !== 'visible' || !documento.hasFocus()) return
      aLaVista += PULSO
      if (aLaVista >= ESPERA_CELULAR) confirmar()
    }, PULSO)
  }

  return dejar
}

export function vigilarVuelta(ventana, alVolver, ahora = () => Date.now()) {
  const { document: documento } = ventana
  let seFue = null

  function alCambiar() {
    if (documento.visibilityState !== 'visible') {
      seFue ??= ahora()
      return
    }
    const ausente = seFue === null ? 0 : ahora() - seFue
    seFue = null
    if (ausente >= AUSENCIA) alVolver()
  }

  documento.addEventListener('visibilitychange', alCambiar)
  return () => documento.removeEventListener('visibilitychange', alCambiar)
}
