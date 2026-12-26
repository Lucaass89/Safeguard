import { esAppNativa } from './esAppNativa.js'

export function crearAtras(ventana) {
  const capas = []
  let volviendo = false

  function alVolver(evento) {
    if (volviendo) {
      volviendo = false
      evento.stopImmediatePropagation()
      return
    }
    const cerrar = capas.at(-1)
    if (!cerrar) return
    evento.stopImmediatePropagation()
    volviendo = true
    ventana.history.go(1)
    cerrar()
  }

  ventana?.addEventListener('popstate', alVolver, true)

  return function abrirCapa(cerrar) {
    capas.push(cerrar)
    return () => {
      const lugar = capas.lastIndexOf(cerrar)
      if (lugar !== -1) capas.splice(lugar, 1)
    }
  }
}

export function cuidarElLugar(ventana, enApp) {
  if (enApp && ventana?.history && 'scrollRestoration' in ventana.history) ventana.history.scrollRestoration = 'manual'
}

export const abrirCapa = crearAtras(globalThis.window)
if (globalThis.window) cuidarElLugar(globalThis.window, esAppNativa())
