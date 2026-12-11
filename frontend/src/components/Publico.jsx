import { useEffect, useRef, useState } from 'react'
import { Link, useLocation } from 'react-router'
import Logo from './Logo.jsx'
import TemaControl from './TemaControl.jsx'
import { useSesion } from '../lib/useSesion.js'
import './Publico.css'

const SECCIONES = [
  ['/personas', 'SafeLink'],
  ['/empresas', 'PhishGuard'],
  ['/empresas#precios', 'Precios'],
  ['/contacto', 'Contacto'],
]

function Marca({ className = 'pub-marca' }) {
  return (
    <Link className={className} to="/" aria-label="SafeGuard, ir al inicio">
      <Logo className="pub-escudo" />
      <span>
        Safe<span>Guard</span>
      </span>
    </Link>
  )
}

function useColorDelNavegador() {
  useEffect(() => {
    const meta = document.querySelector('meta[name="theme-color"]')
    const previo = meta?.getAttribute('content')
    function pintar() {
      meta?.setAttribute('content', document.documentElement.dataset.tema === 'oscuro' ? '#0b1220' : '#f0dfcc')
    }
    pintar()
    window.addEventListener('sg-tema', pintar)
    return () => {
      window.removeEventListener('sg-tema', pintar)
      if (previo) meta?.setAttribute('content', previo)
    }
  }, [])
}

export function CabeceraPublica() {
  const { sesion } = useSesion()
  const { pathname, hash } = useLocation()
  const cabecera = useRef(null)
  const ruta = pathname + hash
  const [menuEn, setMenuEn] = useState(null)
  const menu = menuEn === ruta
  const [baja, setBaja] = useState(false)
  const destino = sesion ? '/panel' : '/ingresar'
  const etiqueta = sesion ? 'Mi panel' : 'Ingresar'
  useColorDelNavegador()

  useEffect(() => {
    const id = hash.startsWith('#') ? decodeURIComponent(hash.slice(1)) : ''
    const destino = id ? document.getElementById(id) : null
    if (destino) {
      destino.scrollIntoView()
      return
    }
    window.scrollTo(0, 0)
  }, [pathname, hash])

  useEffect(() => {
    function alBajar() {
      setBaja(window.scrollY > 8)
    }
    alBajar()
    window.addEventListener('scroll', alBajar, { passive: true })
    return () => window.removeEventListener('scroll', alBajar)
  }, [])

  useEffect(() => {
    if (!menu) return undefined
    function afuera(evento) {
      if (!cabecera.current?.contains(evento.target)) setMenuEn(null)
    }
    function alTecla(evento) {
      if (evento.key === 'Escape') setMenuEn(null)
    }
    document.addEventListener('mousedown', afuera)
    window.addEventListener('keydown', alTecla)
    return () => {
      document.removeEventListener('mousedown', afuera)
      window.removeEventListener('keydown', alTecla)
    }
  }, [menu])

  function actual(ruta) {
    const [camino, ancla] = ruta.split('#')
    if (ancla) return pathname === camino && hash === `#${ancla}`
    return pathname === camino && !hash
  }

  return (
    <header ref={cabecera} className={baja ? 'pub-cabecera pub-cabecera-baja' : 'pub-cabecera'}>
      <div className="pub-ancho pub-cabecera-fila">
        <Marca />
        <nav className={menu ? 'pub-nav pub-nav-abierta' : 'pub-nav'} id="pub-nav" aria-label="Secciones">
          {SECCIONES.map(([ruta, nombre]) => (
            <Link key={ruta} to={ruta} aria-current={actual(ruta) ? 'page' : undefined}>
              {nombre}
            </Link>
          ))}
          <Link className="pub-boton pub-boton-menu" to={destino}>
            {etiqueta}
          </Link>
        </nav>
        <div className="pub-acciones">
          <Link className="pub-boton pub-boton-ingresar" to={destino}>
            {etiqueta}
          </Link>
          <TemaControl icono />
          <button
            type="button"
            className="pub-hamburguesa"
            aria-label={menu ? 'Cerrar menú' : 'Abrir menú'}
            aria-expanded={menu}
            aria-controls="pub-nav"
            onClick={() => setMenuEn(menu ? null : ruta)}
          >
            <span />
            <span />
          </button>
        </div>
      </div>
    </header>
  )
}

export function PiePublico() {
  const { sesion } = useSesion()
  return (
    <footer className="pub-pie">
      <div className="pub-ancho pub-pie-grilla">
        <div className="pub-pie-marca">
          <Marca />
          <p>Herramientas para reconocer estafas por internet. Hechas en Argentina.</p>
        </div>
        <nav aria-label="Productos">
          <h2>Productos</h2>
          <Link to="/personas">SafeLink</Link>
          <Link to="/empresas">PhishGuard</Link>
          <Link to="/personas#instalar">Extensión de Chrome</Link>
        </nav>
        <nav aria-label="Ayuda">
          <h2>Ayuda</h2>
          <Link to="/empresas#precios">Precios</Link>
          <Link to="/contacto">Contacto</Link>
          <Link to={sesion ? '/panel' : '/ingresar'}>{sesion ? 'Mi panel' : 'Ingresar'}</Link>
        </nav>
        <nav aria-label="Legales">
          <h2>Legales</h2>
          <Link to="/terminos">Términos y condiciones</Link>
          <Link to="/privacidad">Privacidad</Link>
        </nav>
      </div>
      <div className="pub-ancho pub-pie-final">
        <small>© 2026 SafeGuard</small>
      </div>
    </footer>
  )
}
