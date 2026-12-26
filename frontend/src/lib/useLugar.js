import { useEffectEvent, useLayoutEffect, useRef } from 'react'
import { useLocation, useNavigationType } from 'react-router'
import { idDelAncla } from './ancla.js'
import { irAlLugar } from './irAlLugar.js'
import { claveDelHistorial, queHacerAlLlegar } from './llegada.js'

const lugares = new Map()

export function useLugar() {
  const { key, pathname, search, hash } = useLocation()
  const alVolver = useNavigationType() === 'POP'
  const previa = useRef(null)
  const entrada = `${key}|${pathname}|${hash}`

  const acomodar = useEffectEvent(() => {
    const actual = { pathname, search, hash }
    const guardado = lugares.get(entrada)
    const ancla = document.getElementById(idDelAncla(hash))
    const sinEstado = window.history.state === null
    const accion = queHacerAlLlegar({ previa: previa.current, actual, alVolver, sinEstado, guardado, hayAncla: Boolean(ancla) })
    previa.current = actual
    if (accion === 'lugar') return irAlLugar(window, guardado)
    if (accion === 'ancla') ancla.scrollIntoView()
    if (accion === 'arriba') {
      window.scrollTo(0, 0)
      lugares.set(entrada, 0)
    }
    return undefined
  })

  const anotar = useEffectEvent(() => {
    if (claveDelHistorial(window.history) === key && window.location.hash === hash) lugares.set(entrada, window.scrollY)
  })

  useLayoutEffect(() => {
    const parar = acomodar()
    const alMover = () => anotar()
    window.addEventListener('scroll', alMover, { passive: true })
    return () => {
      parar?.()
      window.removeEventListener('scroll', alMover)
    }
  }, [entrada])
}
