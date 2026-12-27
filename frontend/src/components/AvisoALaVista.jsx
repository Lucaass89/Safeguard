import { useEffect, useRef } from 'react'

function AvisoALaVista({ className, role = 'status', children }) {
  const aviso = useRef(null)

  useEffect(() => {
    aviso.current.scrollIntoView({ block: 'nearest' })
  }, [children])

  return (
    <p ref={aviso} className={`a-la-vista ${className}`} role={role}>
      {children}
    </p>
  )
}

export default AvisoALaVista
