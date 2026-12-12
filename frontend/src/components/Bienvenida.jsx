import { useEffect, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import Logo from './Logo.jsx'
import { saludoPara } from '../lib/saludo.js'
import { useSesion } from '../lib/useSesion.js'
import './Bienvenida.css'

const APPS = [
  {
    id: 'safelink',
    nombre: 'SafeLink',
    texto: 'Revisá un enlace, un mensaje o un PDF antes de abrirlo.',
  },
  {
    id: 'phishguard',
    nombre: 'PhishGuard',
    texto: 'Mirá cómo viene tu equipo y armá la próxima simulación.',
  },
]

function Flecha() {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true">
      <path d="M5 12h14M13 6l6 6-6 6" />
    </svg>
  )
}

function Bienvenida({ onElegir = null }) {
  const { sesion, cargando } = useSesion()
  const capa = useRef(null)
  const elegida = useRef(null)
  const [sale, setSale] = useState(false)
  const [cerrada, setCerrada] = useState(false)
  const usuario = sesion?.user
  const id = usuario?.id
  const yaVista = Boolean(id) && sessionStorage.getItem('sg-recibido') === id

  useEffect(() => {
    if (cargando || !id || cerrada || yaVista) return undefined
    const raiz = document.getElementById('root')
    raiz?.setAttribute('inert', '')
    return () => raiz?.removeAttribute('inert')
  }, [cargando, id, cerrada, yaVista])

  if (cargando || !id || cerrada || yaVista) return null

  const saludo = saludoPara(usuario)

  function guardar() {
    sessionStorage.setItem('sg-recibido', id)
    window.dispatchEvent(new Event('sg-recibido'))
    setCerrada(true)
    if (elegida.current && onElegir) onElegir(elegida.current)
  }

  function continuar(app = null) {
    if (sale) return
    elegida.current = app
    const quieto = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    if (quieto) {
      guardar()
      return
    }
    setSale(true)
  }

  function alAnimar(evento) {
    if (evento.target !== capa.current || evento.animationName !== 'bienvenida-sale') return
    guardar()
  }

  return createPortal(
    <div
      ref={capa}
      className={sale ? 'bienvenida bienvenida-sale' : 'bienvenida'}
      role="dialog"
      aria-modal="true"
      aria-labelledby="bienvenida-titulo"
      onAnimationEnd={alAnimar}
    >
      <div className={onElegir ? 'bienvenida-caja bienvenida-caja-ancha' : 'bienvenida-caja'}>
        <div className="bienvenida-marca">
          <Logo className="bienvenida-logo" />
        </div>
        <p className="bienvenida-hola">{saludo}</p>
        <h1 id="bienvenida-titulo">{onElegir ? '¿Por dónde arrancamos hoy?' : 'Qué bueno tenerte en SafeGuard.'}</h1>
        {onElegir ? (
          <div className="bienvenida-apps">
            {APPS.map((app, posicion) => (
              <button
                key={app.id}
                type="button"
                className={`bienvenida-app bienvenida-app-${app.id}`}
                onClick={() => continuar(app.id)}
                autoFocus={posicion === 0}
              >
                <span className="bienvenida-app-nombre">{app.nombre}</span>
                <span className="bienvenida-app-texto">{app.texto}</span>
                <span className="bienvenida-app-ir">
                  Entrar <Flecha />
                </span>
              </button>
            ))}
          </div>
        ) : (
          <>
            <p className="bienvenida-texto">Todo lo que revisás queda en tu cuenta, para que lo encuentres cuando lo necesites.</p>
            <button type="button" className="bienvenida-seguir" onClick={() => continuar()} autoFocus>
              Continuar
            </button>
          </>
        )}
      </div>
    </div>,
    document.body,
  )
}

export default Bienvenida
