import { useLayoutEffect } from 'react'
import { useLocation } from 'react-router'
import { esAppNativa } from '../lib/esAppNativa.js'
import { demoraEscalonada, revelarEnRuta, SELECTORES_REVELAR } from '../lib/revelar.js'

const SELECTOR = SELECTORES_REVELAR.join(', ')

function sinMovimiento() {
  return Boolean(window.matchMedia?.('(prefers-reduced-motion: reduce)').matches)
}

function Revelar() {
  const { pathname } = useLocation()

  useLayoutEffect(() => {
    if (!revelarEnRuta(pathname, esAppNativa())) return undefined
    if (typeof IntersectionObserver !== 'function' || typeof MutationObserver !== 'function') return undefined
    if (sinMovimiento()) return undefined

    const marcados = new Set()
    const observador = new IntersectionObserver(
      (entradas) => {
        let orden = 0
        for (const entrada of entradas) {
          if (!entrada.isIntersecting) continue
          const elemento = entrada.target
          elemento.style.setProperty('--sg-revelar-demora', `${demoraEscalonada(orden)}ms`)
          elemento.classList.add('sg-revelado')
          observador.unobserve(elemento)
          orden += 1
        }
      },
      { rootMargin: '0px 0px -8% 0px', threshold: 0 },
    )

    const preparar = (raiz) => {
      const candidatos = [...(raiz.matches(SELECTOR) ? [raiz] : []), ...raiz.querySelectorAll(SELECTOR)]
      for (const elemento of candidatos) {
        if (elemento.classList.contains('sg-revelar')) continue
        if (elemento.parentElement?.closest('.sg-revelar')) continue
        elemento.classList.add('sg-revelar')
        marcados.add(elemento)
        observador.observe(elemento)
      }
    }

    const raiz = document.getElementById('root') ?? document.body
    preparar(raiz)
    const cambios = new MutationObserver((registros) => {
      for (const registro of registros) {
        for (const nodo of registro.addedNodes) {
          if (nodo.nodeType === Node.ELEMENT_NODE && nodo.isConnected) preparar(nodo)
        }
      }
    })
    cambios.observe(raiz, { childList: true, subtree: true })

    return () => {
      cambios.disconnect()
      observador.disconnect()
      for (const elemento of marcados) {
        if (!elemento.classList.contains('sg-revelado')) elemento.classList.remove('sg-revelar')
      }
    }
  }, [pathname])

  return null
}

export default Revelar
