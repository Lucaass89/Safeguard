import { useEffect } from 'react'
import { seguirEnElVisible } from './reproduccion.js'

export function useVideoSegunTema(videos) {
  useEffect(() => {
    const alCambiar = () => seguirEnElVisible(Object.values(videos.current))
    window.addEventListener('sg-tema', alCambiar)
    return () => window.removeEventListener('sg-tema', alCambiar)
  }, [videos])
}
