const ESPERA_MS = 1200
const MARGEN = 2
const GESTOS = ['wheel', 'touchstart', 'pointerdown', 'keydown']

export function irAlLugar(ventana, destino) {
  ventana.scrollTo(0, destino)
  if (ventana.scrollY >= destino - MARGEN) return () => {}

  const limite = ventana.performance.now() + ESPERA_MS
  let cuadro = 0

  function parar() {
    ventana.cancelAnimationFrame(cuadro)
    for (const gesto of GESTOS) ventana.removeEventListener(gesto, parar)
  }

  function seguir() {
    ventana.scrollTo(0, destino)
    if (ventana.scrollY >= destino - MARGEN || ventana.performance.now() > limite) parar()
    else cuadro = ventana.requestAnimationFrame(seguir)
  }

  for (const gesto of GESTOS) ventana.addEventListener(gesto, parar, { passive: true })
  cuadro = ventana.requestAnimationFrame(seguir)
  return parar
}

export function crearLugar(ventana) {
  let guardado = 0
  return {
    guardar() {
      guardado = ventana.scrollY
    },
    tomar() {
      const destino = guardado
      guardado = 0
      return destino
    },
  }
}
