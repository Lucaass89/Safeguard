import { useState } from 'react'
import { useNavigate } from 'react-router'
import { rutaEnApp } from '../lib/esAppNativa.js'
import { dejarParaRevisar, RUTA_REVISAR } from '../lib/revisionPendiente.js'
import CajaRevisar from './CajaRevisar.jsx'

function traerLaRevision() {
  import('../pages/Revisar.jsx').catch(() => {})
}

function CajaPublica({ pregunta, texto, onTexto, children }) {
  const [propio, setPropio] = useState('')
  const [aviso, setAviso] = useState('')
  const [yendo, setYendo] = useState(false)
  const navegar = useNavigate()

  function revisar(pedido) {
    dejarParaRevisar(pedido)
    setYendo(true)
    navegar(rutaEnApp(RUTA_REVISAR))
  }

  return (
    <CajaRevisar
      pregunta={pregunta}
      texto={texto ?? propio}
      onTexto={onTexto ?? setPropio}
      onRevisar={revisar}
      ocupada={yendo}
      aviso={aviso}
      onAviso={setAviso}
      onFocus={traerLaRevision}
    >
      {children}
    </CajaRevisar>
  )
}

export default CajaPublica
