import { useEffect, useRef, useState } from 'react'
import { Link, useLocation } from 'react-router'
import { enlacesCabecera } from '../lib/cabecera.js'
import { esAppNativa } from '../lib/esAppNativa.js'
import { ingresoDesde, RUTA_REVISAR } from '../lib/revisionPendiente.js'
import Logo from './Logo.jsx'
import TemaControl from './TemaControl.jsx'
import './Cabecera.css'

function Cabecera({ fija = false, conSesion = false, cuenta = null, cargando = false, publico = false, menu = null }) {
  const { pathname, hash } = useLocation()
  const [abierto, setAbierto] = useState(false)
  const [baja, setBaja] = useState(false)
  const caja = useRef(null)
  const hamburguesa = useRef(null)
  const enIngreso = pathname === '/ingresar'
  const enPanel = pathname.startsWith('/panel')
  const conMenu = publico || (!conSesion && !cargando)
  const conIngresar = !conSesion && !cargando && !enIngreso
  const ingreso = pathname.startsWith(RUTA_REVISAR) ? ingresoDesde({ pathname }) : '/ingresar'

  useEffect(() => {
    function alBajar() {
      setBaja(window.scrollY > 8)
    }
    alBajar()
    window.addEventListener('scroll', alBajar, { passive: true })
    return () => window.removeEventListener('scroll', alBajar)
  }, [])

  useEffect(() => {
    if (!abierto) return undefined

    function alClick(evento) {
      if (caja.current?.contains(evento.target)) return
      setAbierto(false)
    }

    function alTecla(evento) {
      if (evento.key !== 'Escape') return
      setAbierto(false)
      hamburguesa.current?.focus()
    }

    document.addEventListener('mousedown', alClick)
    document.addEventListener('keydown', alTecla)
    return () => {
      document.removeEventListener('mousedown', alClick)
      document.removeEventListener('keydown', alTecla)
    }
  }, [abierto])

  function cerrar() {
    setAbierto(false)
  }

  const clases = ['cab', fija ? 'cab-fija' : 'cab-pegada', baja ? 'cab-baja' : ''].filter(Boolean).join(' ')

  return (
    <header ref={caja} className={clases}>
      <div className="cab-fila">
        <div className="cab-inicio">
          <Link className="cab-marca" to="/" aria-label="SafeGuard, ir al inicio" onClick={cerrar}>
            <Logo className="cab-escudo" />
            <span>SafeGuard</span>
          </Link>
          {conSesion && !publico && !menu && (
            <Link className={enPanel ? 'cab-panel cab-activa' : 'cab-panel'} to="/panel" state={{ elegir: true }} aria-current={enPanel ? 'page' : undefined}>
              Panel
            </Link>
          )}
        </div>

        {conMenu && (
          <nav className={abierto ? 'cab-nav cab-nav-abierta' : 'cab-nav'} id="cab-nav" aria-label="Secciones">
            {enlacesCabecera(esAppNativa()).map(({ destino, texto, activo }) => {
              const actual = activo(pathname, hash)
              return (
                <Link
                  key={destino}
                  className={actual ? 'cab-activa' : undefined}
                  to={destino}
                  aria-current={actual ? 'page' : undefined}
                  onClick={cerrar}
                >
                  {texto}
                </Link>
              )
            })}
            {conIngresar && (
              <Link className="sg-boton cab-nav-ingresar" to={ingreso} onClick={cerrar}>
                Ingresar
              </Link>
            )}
          </nav>
        )}

        <div className="cab-acciones">
          <TemaControl icono />
          {conIngresar && (
            <Link className="sg-boton sg-boton-chico cab-ingresar" to={ingreso}>
              Ingresar
            </Link>
          )}
          {cuenta}
          {conMenu && (
            <button
              ref={hamburguesa}
              type="button"
              className="cab-hamburguesa"
              aria-label={abierto ? 'Cerrar menú' : 'Abrir menú'}
              aria-expanded={abierto}
              aria-controls="cab-nav"
              onClick={() => setAbierto((valor) => !valor)}
            >
              <span />
              <span />
              <span />
            </button>
          )}
        </div>
      </div>
      {menu}
    </header>
  )
}

export default Cabecera
