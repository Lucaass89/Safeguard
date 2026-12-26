import { useEffect, useRef } from 'react'
import { abrirCapa } from './atras.js'
import { esAppNativa } from './esAppNativa.js'

export function useAtras(abierto, cerrar) {
  const ultimo = useRef(cerrar)
  useEffect(() => {
    ultimo.current = cerrar
  })
  useEffect(() => {
    if (!abierto || !esAppNativa()) return undefined
    return abrirCapa(() => ultimo.current())
  }, [abierto])
}
