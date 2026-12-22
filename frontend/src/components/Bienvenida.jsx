import { useEffect, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import { cifraPhishGuard, cifraSafeLink } from '../lib/elegirApp.js'
import { momentoDelDia, saludoPara } from '../lib/saludo.js'
import { useTotalesPropios } from '../lib/useAnalisisPropios.js'
import { useSesion } from '../lib/useSesion.js'
import Logo from './Logo.jsx'
import { Paisaje } from './Paisaje.jsx'
import './Bienvenida.css'

function Flecha() {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true">
      <path d="M5 12h14M13 6l6 6-6 6" />
    </svg>
  )
}

function Cifra({ datos, cargando }) {
  if (cargando) return <span className="bienvenida-app-detalle">Contando…</span>
  if (!datos) return null
  return (
    <>
      {datos.cifra ? (
        <span className="bienvenida-app-cifra">
          <strong>{datos.cifra}</strong> {datos.unidad}
        </span>
      ) : null}
      <span className="bienvenida-app-detalle">
        {datos.detalle}
        {datos.diferencia ? (
          <span className={`bienvenida-app-diferencia bienvenida-app-diferencia-${datos.diferencia.tono}`}>
            {datos.diferencia.texto}
          </span>
        ) : null}
      </span>
    </>
  )
}

function Contenido({ usuario, onElegir, tablero, continuar }) {
  const primero = useRef(null)
  const totales = useTotalesPropios()
  const hora = new Date().getHours()
  const momento = momentoDelDia(hora)
  const safelink = cifraSafeLink(totales)
  const phishguard = cifraPhishGuard(tablero)

  useEffect(() => {
    primero.current?.focus({ preventScroll: true })
  }, [])

  return (
    <>
      <header className={`bienvenida-cielo bienvenida-cielo-${momento}`}>
        <Paisaje momento={momento} />
        <p className="bienvenida-marca">
          <Logo className="bienvenida-logo" />
          SafeGuard
        </p>
        <div className="bienvenida-saludo">
          <h1 id="bienvenida-titulo">{saludoPara(usuario, hora)}</h1>
          <p>{onElegir ? '¿Por dónde arrancamos hoy?' : 'Qué bueno tenerte en SafeGuard.'}</p>
        </div>
      </header>
      {onElegir ? (
        <div className="bienvenida-cuerpo">
          <div className="bienvenida-apps">
            <button
              type="button"
              ref={primero}
              className="bienvenida-app bienvenida-app-safelink"
              onClick={() => continuar('safelink')}
            >
              <span className="bienvenida-app-etiqueta">Para vos</span>
              <span className="bienvenida-app-nombre">SafeLink</span>
              <span className="bienvenida-app-texto">Revisá un enlace, un mensaje o un archivo antes de abrirlo.</span>
              <span className="bienvenida-app-dato">
                <Cifra datos={safelink} cargando={totales.cargando} />
              </span>
              <span className="bienvenida-app-ir">
                Entrar a SafeLink <Flecha />
              </span>
            </button>
            <button
              type="button"
              className="bienvenida-app bienvenida-app-phishguard"
              onClick={() => continuar('phishguard')}
            >
              <span className="bienvenida-app-etiqueta">Para tu equipo</span>
              <span className="bienvenida-app-nombre">PhishGuard</span>
              <span className="bienvenida-app-texto">Mirá cómo viene tu equipo y armá la próxima simulación.</span>
              <span className="bienvenida-app-dato">
                <Cifra datos={phishguard} cargando={!tablero} />
              </span>
              <span className="bienvenida-app-ir">
                Entrar a PhishGuard <Flecha />
              </span>
            </button>
          </div>
        </div>
      ) : (
        <div className="bienvenida-cuerpo bienvenida-cuerpo-solo">
          <p className="bienvenida-texto">
            Todo lo que revisás queda en tu cuenta, para que lo encuentres cuando lo necesites.
          </p>
          {!totales.cargando && safelink.cifra ? (
            <p className="bienvenida-dato">
              <strong>{safelink.cifra}</strong> {safelink.unidad} en SafeLink · {safelink.detalle}
            </p>
          ) : null}
          <button ref={primero} type="button" className="bienvenida-seguir" onClick={() => continuar()}>
            Continuar
          </button>
        </div>
      )}
    </>
  )
}

function Bienvenida({ onElegir = null, tablero = null }) {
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
      <Contenido usuario={usuario} onElegir={onElegir} tablero={tablero} continuar={continuar} />
    </div>,
    document.body,
  )
}

export default Bienvenida
