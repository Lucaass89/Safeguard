const aLaVista = new Set()
const oyentes = new Set()

function anotar(caja, seVe) {
  const habia = aLaVista.size > 0
  if (seVe) aLaVista.add(caja)
  else aLaVista.delete(caja)
  if (habia !== aLaVista.size > 0) oyentes.forEach((fn) => fn())
}

export function estaEnPantalla({ top, bottom }, alto) {
  return bottom > 0 && top < alto
}

export function hayCajaALaVista() {
  return aLaVista.size > 0
}

export function escucharCaja(fn) {
  oyentes.add(fn)
  return () => oyentes.delete(fn)
}

export function vigilarCaja(caja, { alto = globalThis.innerHeight, Observador = globalThis.IntersectionObserver } = {}) {
  if (!caja || !Observador) return () => {}
  anotar(caja, estaEnPantalla(caja.getBoundingClientRect(), alto))
  const observador = new Observador((entradas) => anotar(caja, entradas.at(-1).isIntersecting))
  observador.observe(caja)
  return () => {
    observador.disconnect()
    anotar(caja, false)
  }
}
