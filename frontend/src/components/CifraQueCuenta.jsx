import { useEffect, useState } from 'react'
import { valorContado } from '../lib/contar.js'

function movimientoReducido() {
  return typeof window === 'undefined' || Boolean(window.matchMedia?.('(prefers-reduced-motion: reduce)').matches)
}

function CifraQueCuenta({ valor, duracion = 900 }) {
  const [quieto] = useState(movimientoReducido)
  const [mostrado, setMostrado] = useState(0)

  useEffect(() => {
    if (quieto) return undefined
    let inicio = null
    let pedido = 0
    const paso = (ahora) => {
      if (inicio === null) inicio = ahora
      const progreso = (ahora - inicio) / duracion
      setMostrado(valorContado(valor, progreso))
      if (progreso < 1) pedido = requestAnimationFrame(paso)
    }
    pedido = requestAnimationFrame(paso)
    return () => cancelAnimationFrame(pedido)
  }, [valor, duracion, quieto])

  if (quieto) return valor
  return (
    <>
      <span aria-hidden="true">{mostrado}</span>
      <span className="visualmente-oculto">{valor}</span>
    </>
  )
}

export default CifraQueCuenta
