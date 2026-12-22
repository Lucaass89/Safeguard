import { useRef } from 'react'
import { CON_MOUSE, clasesDelFoco, posicionDelFoco } from '../lib/spotlight.js'
import './SpotlightCard.css'

function SpotlightCard({ as: Etiqueta = 'div', variant = 'dark', className = '', children, ...resto }) {
  const tarjeta = useRef(null)
  const consulta = useRef(null)

  function seguir(evento) {
    if (evento.pointerType !== 'mouse') return
    consulta.current ??= window.matchMedia(CON_MOUSE)
    const nodo = tarjeta.current
    if (!nodo || !consulta.current.matches) return
    const { x, y } = posicionDelFoco(evento, nodo.getBoundingClientRect())
    nodo.style.setProperty('--mouse-x', x)
    nodo.style.setProperty('--mouse-y', y)
    if (!nodo.hasAttribute('data-foco')) nodo.setAttribute('data-foco', '')
  }

  function apagar() {
    tarjeta.current?.removeAttribute('data-foco')
  }

  function tocar(evento) {
    if (evento.pointerType !== 'mouse') apagar()
  }

  return (
    <Etiqueta
      {...resto}
      ref={tarjeta}
      className={clasesDelFoco(variant, className)}
      onPointerEnter={seguir}
      onPointerMove={seguir}
      onPointerLeave={apagar}
      onPointerCancel={apagar}
      onPointerDown={tocar}
    >
      {children}
    </Etiqueta>
  )
}

export default SpotlightCard
