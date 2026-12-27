import { useLayoutEffect, useRef } from 'react'
import { achicarEtiquetas } from './etiquetasBarra.js'

const VARIABLE = '--app-nav-letra'

export function useEtiquetasBarra(nombres) {
  const barra = useRef(null)

  useLayoutEffect(() => {
    const raiz = barra.current
    if (!raiz) return undefined
    const etiquetas = [...raiz.querySelectorAll('.app-nav-etiqueta')]

    function acomodar() {
      const actual = Number(raiz.style.getPropertyValue(VARIABLE)) || 1
      const marco = raiz.getBoundingClientRect()
      const medidas = etiquetas.map((etiqueta) => {
        const caja = etiqueta.getBoundingClientRect()
        return { centro: caja.left + caja.width / 2 - marco.left, ancho: caja.width / actual }
      })
      const letra = etiquetas.length ? parseFloat(getComputedStyle(etiquetas[0]).fontSize) / actual : 0
      const nuevo = achicarEtiquetas(medidas, marco.width, letra)
      if (Math.abs(nuevo - actual) > 0.01) raiz.style.setProperty(VARIABLE, nuevo.toFixed(3))
    }

    acomodar()
    if (typeof ResizeObserver !== 'function') return undefined
    const observador = new ResizeObserver(acomodar)
    observador.observe(raiz)
    for (const etiqueta of etiquetas) observador.observe(etiqueta)
    return () => observador.disconnect()
  }, [nombres])

  return barra
}
