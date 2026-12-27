import { useEffect, useState } from 'react'

export function useAhora() {
  const [ahora, setAhora] = useState(() => new Date())

  useEffect(() => {
    function alVolver() {
      if (!document.hidden) setAhora(new Date())
    }
    document.addEventListener('visibilitychange', alVolver)
    return () => document.removeEventListener('visibilitychange', alVolver)
  }, [])

  return ahora
}
