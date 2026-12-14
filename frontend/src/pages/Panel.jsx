import { useEffect, useMemo, useState } from 'react'
import { Link, useLocation } from 'react-router'
import Bienvenida from '../components/Bienvenida.jsx'
import ElegirApp from '../components/ElegirApp.jsx'
import PhishGuardWeb from '../components/PhishGuardWeb.jsx'
import { HistorialWeb, InicioSafeLinkWeb } from '../components/SafeLinkWeb.jsx'
import { supabase } from '../lib/supabase.js'
import { fasePanel, fasePedida, pendientesPhishguard } from '../lib/inicioPanel.js'
import { estadoPlan } from '../lib/precioPhishguard.js'
import { personasRecordadas } from '../lib/planRecordado.js'
import { esAdministrador, useMembresia } from '../lib/useMembresia.js'
import { olvidarAcceso, verificarPagoPhishguard } from '../lib/verificarPago.js'
import { useSesion } from '../lib/useSesion.js'
import './Panel.css'

function primerNombre(nombre, email) {
  const limpio = (nombre || '').trim()
  if (!limpio || limpio === email) return ''
  return limpio.split(/\s+/)[0]
}

function Panel() {
  const { sesion } = useSesion()
  const { rol, cargando: cargandoMembresia } = useMembresia()
  const [tablero, setTablero] = useState(null)
  const acceso = cargandoMembresia ? null : esAdministrador(rol)
  const [contratados, setContratados] = useState(undefined)
  const location = useLocation()
  const pedida = () => fasePedida({ elegir: location.state?.elegir === true, busqueda: location.search })
  const [faseElegida, setFase] = useState(pedida)
  const [visita, setVisita] = useState(location.key)
  if (visita !== location.key) {
    setVisita(location.key)
    setFase(pedida())
  }
  const fase = fasePanel(faseElegida, acceso)
  const nombre = sesion.user.user_metadata?.full_name ?? sesion.user.user_metadata?.name ?? sesion.user.email
  const saludo = primerNombre(nombre, sesion.user.email)

  function marcarRecibido() {
    sessionStorage.setItem('sg-recibido', sesion.user.id)
  }

  useEffect(() => {
    if (acceso !== false) return undefined
    let activo = true
    const id = sesion.user.id
    verificarPagoPhishguard(supabase, id, personasRecordadas(id)).then((aprobado) => {
      if (!activo || !aprobado) return
      const recargado = `sg-pago-recargado:${id}`
      if (sessionStorage.getItem(recargado) === '1') return
      sessionStorage.setItem(recargado, '1')
      olvidarAcceso(id)
      window.location.reload()
    })
    return () => {
      activo = false
    }
  }, [acceso, sesion.user.id])

  useEffect(() => {
    let activo = true

    supabase.rpc('phishguard_tablero').then(
      ({ data, error }) => {
        if (!activo || error || !data?.organizacion) return
        if (data.organizacion.id) {
          supabase
            .from('organizaciones')
            .select('usuarios_contratados')
            .eq('id', data.organizacion.id)
            .maybeSingle()
            .then(
              ({ data: fila }) => {
                if (activo) setContratados(fila?.usuarios_contratados ?? null)
              },
              () => {},
            )
        }
        setTablero({
          organizacion: data.organizacion,
          empleados: Array.isArray(data.empleados) ? data.empleados : [],
          eventos: Array.isArray(data.eventos) ? data.eventos : [],
          campanas: Array.isArray(data.campanas) ? data.campanas : [],
        })
      },
      () => {},
    )

    return () => {
      activo = false
    }
  }, [sesion.user.id])

  const pendientes = useMemo(() => {
    if (!tablero) return []
    const plan = contratados === undefined
      ? null
      : estadoPlan(contratados, tablero.empleados.map((persona) => ({ ...persona, estado: 'activo' })))
    return pendientesPhishguard(tablero, plan)
  }, [tablero, contratados])

  return (
    <div className="panel mesa">
      <Bienvenida onElegir={acceso && !faseElegida ? setFase : null} tablero={tablero} />
      {fase === 'elegir' && (
        <ElegirApp
          nombre={saludo}
          acceso={acceso}
          tablero={tablero}
          onElegir={(app) => {
            marcarRecibido()
            setFase(app)
          }}
        />
      )}

      {fase === 'safelink' && (
        <InicioSafeLinkWeb
          pie={
            acceso === false ? (
              <p className="slw-pie-phish">
                ¿Sos de sistemas en tu empresa? <Link to="/empresas">Conocé PhishGuard</Link>, para entrenar a tu equipo con simulaciones.
              </p>
            ) : null
          }
        />
      )}

      {fase === 'phishguard' && acceso && (
        <PhishGuardWeb tablero={tablero} pendientes={pendientes} />
      )}
    </div>
  )
}

export function PanelHistorial() {
  return (
    <div className="panel mesa">
      <HistorialWeb />
    </div>
  )
}

export default Panel
