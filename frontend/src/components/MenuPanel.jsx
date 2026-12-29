import { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react'
import { Link, useLocation } from 'react-router'
import { corrimientoPara, gruposDelMenu, seccionActual } from '../lib/menuPanel.js'
import { esAdministrador, useMembresia } from '../lib/useMembresia.js'
import './MenuPanel.css'

function MenuPanel() {
  const { pathname, search, state } = useLocation()
  const { rol, cargando, fallo } = useMembresia()
  const acceso = cargando || fallo ? null : esAdministrador(rol)
  const grupos = cargando ? [] : gruposDelMenu(acceso)
  const actual = seccionActual({ pathname, search, elegir: state?.elegir === true }, acceso)
  const tira = useRef(null)
  const [bordes, setBordes] = useState({ antes: false, despues: false })

  const medir = useCallback(() => {
    if (!tira.current) return
    const { scrollLeft, clientWidth, scrollWidth } = tira.current
    const antes = scrollLeft > 4
    const despues = scrollLeft + clientWidth < scrollWidth - 4
    setBordes((previos) => (previos.antes === antes && previos.despues === despues ? previos : { antes, despues }))
  }, [])

  useLayoutEffect(() => {
    const caja = tira.current
    const enlace = caja.querySelector('[aria-current]')
    if (enlace) {
      const izquierda = enlace.getBoundingClientRect().left - caja.getBoundingClientRect().left + caja.scrollLeft
      caja.scrollLeft = corrimientoPara({ izquierda, ancho: enlace.offsetWidth, visible: caja.clientWidth, total: caja.scrollWidth })
    }
    medir()
  }, [actual, cargando, acceso, medir])

  useEffect(() => {
    window.addEventListener('resize', medir)
    return () => window.removeEventListener('resize', medir)
  }, [medir])

  const clases = ['mp', bordes.antes ? 'mp-antes' : '', bordes.despues ? 'mp-despues' : ''].filter(Boolean).join(' ')

  return (
    <nav className={clases} aria-label="Secciones del panel">
      <div className="mp-tira" ref={tira} onScroll={medir}>
        {grupos.map((grupo) => (
          <div key={grupo.id} className={`mp-grupo mp-grupo-${grupo.id}`} role="group" aria-label={grupo.nombre}>
            <span className="mp-nombre" aria-hidden="true">
              {grupo.nombre}
            </span>
            {grupo.secciones.map((seccion) => (
              <Link key={seccion.id} className="mp-enlace" to={seccion.to} aria-current={seccion.id === actual ? 'page' : undefined}>
                {seccion.texto}
              </Link>
            ))}
          </div>
        ))}
      </div>
    </nav>
  )
}

export default MenuPanel
