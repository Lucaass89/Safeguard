import { useEffect, useRef, useState } from 'react'
import { armarCifra, partirCifra } from '../lib/cifras.js'
import { valorContado } from '../lib/contar.js'

function puedeContar() {
  return (
    typeof window !== 'undefined' &&
    typeof IntersectionObserver === 'function' &&
    !window.matchMedia?.('(prefers-reduced-motion: reduce)').matches
  )
}

function CifraAlVerse({ texto, duracion = 1600, demora = 280 }) {
  const caja = useRef(null)
  const [mostrado, setMostrado] = useState(() => {
    const partes = partirCifra(texto)
    return partes && puedeContar() ? armarCifra(partes, 0) : null
  })

  useEffect(() => {
    const partes = partirCifra(texto)
    const elemento = caja.current
    if (!partes || !elemento || !puedeContar()) return undefined
    let pedido = 0
    let espera = 0
    const observador = new IntersectionObserver(
      ([entrada]) => {
        if (!entrada?.isIntersecting) return
        observador.disconnect()
        let inicio = null
        const paso = (ahora) => {
          if (inicio === null) inicio = ahora
          const progreso = (ahora - inicio) / duracion
          setMostrado(armarCifra(partes, valorContado(partes.valor, progreso)))
          if (progreso < 1) pedido = requestAnimationFrame(paso)
        }
        espera = window.setTimeout(() => {
          pedido = requestAnimationFrame(paso)
        }, demora)
      },
      { rootMargin: '0px 0px -10% 0px' },
    )
    observador.observe(elemento)
    return () => {
      observador.disconnect()
      window.clearTimeout(espera)
      cancelAnimationFrame(pedido)
    }
  }, [texto, duracion, demora])

  if (mostrado === null) return texto
  return (
    <span ref={caja}>
      <span aria-hidden="true">{mostrado}</span>
      <span className="visualmente-oculto">{texto}</span>
    </span>
  )
}

export default CifraAlVerse
