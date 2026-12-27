import { useEffect, useRef } from 'react'

function AvisoALaVista({ como: Etiqueta = 'p', className, role = 'status', children }) {
  const aviso = useRef(null)

  useEffect(() => {
    aviso.current.scrollIntoView({ block: 'nearest' })
  }, [children])

  return (
    <Etiqueta ref={aviso} className={`a-la-vista ${className}`} role={role}>
      {children}
    </Etiqueta>
  )
}

export default AvisoALaVista
