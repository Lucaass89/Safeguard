import { Navigate, Outlet, useLocation } from 'react-router'
import { destinoTrasIngreso } from '../lib/esAppNativa.js'
import { empiezaDeNuevo } from '../lib/menuPanel.js'
import Marco from './Marco.jsx'
import MenuPanel from './MenuPanel.jsx'
import './PanelShell.css'

function PanelShell() {
  const { pathname, search, hash, key } = useLocation()
  const actual = `${pathname}${search}${hash}`
  const destino = destinoTrasIngreso(actual)
  if (destino !== actual) return <Navigate to={destino} replace />

  return (
    <Marco interior menu={<MenuPanel />}>
      <div className="panel-lienzo container">
        <div className="panel-contenido">
          <Outlet key={empiezaDeNuevo(pathname) ? key : 'panel'} />
        </div>
      </div>
    </Marco>
  )
}

export default PanelShell
