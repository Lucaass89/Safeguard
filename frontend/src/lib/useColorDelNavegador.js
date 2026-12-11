import { useEffect } from 'react'

export const COLOR_NAVEGADOR = { claro: '#f0dfcc', oscuro: '#0b1220' }

export function colorDelNavegador(tema) {
  return tema === 'oscuro' ? COLOR_NAVEGADOR.oscuro : COLOR_NAVEGADOR.claro
}

export function useColorDelNavegador() {
  useEffect(() => {
    const meta = document.querySelector('meta[name="theme-color"]')
    const previo = meta?.getAttribute('content')
    function pintar() {
      meta?.setAttribute('content', colorDelNavegador(document.documentElement.dataset.tema))
    }
    pintar()
    window.addEventListener('sg-tema', pintar)
    return () => {
      window.removeEventListener('sg-tema', pintar)
      if (previo) meta?.setAttribute('content', previo)
    }
  }, [])
}
