import { useEffect, useState } from 'react'
import { Navigate, Outlet, useLocation } from 'react-router'
import { destinoTrasIngreso } from '../lib/esAppNativa.js'
import { useColorDelNavegador } from '../lib/useColorDelNavegador.js'
import { CabeceraPanel, PiePanel } from './Publico.jsx'
import '../pages/Landing.css'
import './PanelShell.css'
import './PanelWeb.css'

function useNoche() {
  const [noche, setNoche] = useState(() => document.documentElement.dataset.tema === 'oscuro')
  useEffect(() => {
    function alCambiar() {
      setNoche(document.documentElement.dataset.tema === 'oscuro')
    }
    window.addEventListener('sg-tema', alCambiar)
    return () => window.removeEventListener('sg-tema', alCambiar)
  }, [])
  return noche
}

function PanelShell() {
  const { pathname, search, hash } = useLocation()
  const noche = useNoche()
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

  const actual = `${pathname}${search}${hash}`
  const destino = destinoTrasIngreso(actual)
  if (destino !== actual) return <Navigate to={destino} replace />

  return (
    <div className={noche ? 'sg-landing sg-noche panel-web' : 'sg-landing panel-web'}>
      <CabeceraPanel />
      <div className="pagina-interior">
        <div className="panel-lienzo container">
          <div className="panel-contenido">
            <Outlet />
          </div>
        </div>
      </div>
      <PiePanel />
    </div>
  )
}

export default PanelShell
