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

function margenesDe(elemento, ventana) {
  const estilo = ventana.getComputedStyle(elemento)
  return {
    arriba: Number.parseFloat(estilo.scrollMarginTop) || 0,
    abajo: Number.parseFloat(estilo.scrollMarginBottom) || 0,
  }
}

export function verDesdeArriba(elemento, ventana) {
  if (elemento.getBoundingClientRect().top < margenesDe(elemento, ventana).arriba) elemento.scrollIntoView({ block: 'start' })
}

export function mostrarEntero(elemento, ventana, behavior = 'auto') {
  const { arriba, abajo } = margenesDe(elemento, ventana)
  const entra = elemento.offsetHeight + arriba + abajo <= ventana.innerHeight
  elemento.scrollIntoView({ block: entra ? 'nearest' : 'start', behavior })
}

export function asomar(elemento, lugar, ventana) {
  const { abajo } = margenesDe(elemento, ventana)
  const { top, height } = elemento.getBoundingClientRect()
  const falta = top + Math.min(height, lugar) - (ventana.innerHeight - abajo)
  if (falta > 0) ventana.scrollBy({ top: falta })
}

export function sinMoverse(elemento, cambiar, ventana) {
  const antes = elemento.getBoundingClientRect().top
  cambiar()
  const corrido = elemento.getBoundingClientRect().top - antes
  if (corrido) ventana.scrollBy({ top: corrido })
}

export function dejarLugarAbajo(elemento, lugar, ventana) {
  const { arriba, abajo } = margenesDe(elemento, ventana)
  const { top, bottom } = elemento.getBoundingClientRect()
  if (top >= arriba && bottom + lugar <= ventana.innerHeight - abajo) return
  elemento.scrollIntoView({ block: 'start' })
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
