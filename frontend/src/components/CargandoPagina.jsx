import { useState } from 'react'
import { esAppNativa } from '../lib/esAppNativa.js'
import Logo from './Logo.jsx'

function faseDelArranque() {
  const latido = document.querySelector('#root > .sg-arranque .sg-arranque-logo')?.getAnimations?.()[0]
  return typeof latido?.currentTime === 'number' ? { animationDelay: `${-Math.round(latido.currentTime)}ms` } : undefined
}

function CargandoPagina() {
  const [fase] = useState(faseDelArranque)
  if (!esAppNativa()) return null
  return (
    <div className="sg-arranque" aria-hidden="true">
      <Logo className="sg-arranque-fondo" color="#ffffff" />
      <Logo className="sg-arranque-logo" color="#ffffff" style={fase} />
      <span className="sg-arranque-nombre">SafeGuard</span>
    </div>
  )
}

export default CargandoPagina
