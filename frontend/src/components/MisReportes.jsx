import { useEffect, useState } from 'react'
import { leerReportes } from '../lib/reportesPropios.js'
import { supabase } from '../lib/supabase.js'
import { useSesion } from '../lib/useSesion.js'
import '../pages/PerfilApp.css'

function MisReportes() {
  const { sesion } = useSesion()
  const usuarioId = sesion.user.id
  const [leido, setLeido] = useState(null)
  const [intento, setIntento] = useState(0)

  useEffect(() => {
    let activo = true
    leerReportes(supabase, usuarioId).then((respuesta) => {
      if (activo) setLeido(respuesta)
    })
    return () => {
      activo = false
    }
  }, [usuarioId, intento])

  if (!leido) return <p className="pa-estado">Buscando tus reportes…</p>
  if (leido.error) {
    return (
      <p className="pa-estado" role="status">
        No pudimos leer tus reportes.{' '}
        <button type="button" className="pa-reintentar" onClick={() => setIntento((actual) => actual + 1)}>
          Probar de nuevo
        </button>
      </p>
    )
  }
  if (leido.reportes.length === 0) {
    return (
      <p className="pa-estado">
        Todavía no reportaste nada. Si un resultado te parece equivocado, tocá «Reportar» ahí mismo y contanos qué pasó.
      </p>
    )
  }

  return (
    <ul className="pa-reportes">
      {leido.reportes.map((reporte) => (
        <li key={reporte.id} className="pa-reporte">
          <div className="pa-reporte-cabeza">
            <strong>{reporte.titulo}</strong>
            <span className={`pa-reporte-estado pa-reporte-${reporte.estado.nivel}`}>{reporte.estado.etiqueta}</span>
          </div>
          <p className="pa-reporte-fecha">
            {new Date(reporte.fecha).toLocaleDateString('es-AR', { day: 'numeric', month: 'long', year: 'numeric' })}
          </p>
          {reporte.texto ? <p>{reporte.texto}</p> : null}
          {reporte.comentario ? <p className="pa-reporte-comentario">«{reporte.comentario}»</p> : null}
          {reporte.cierre ? <p className="pa-reporte-cierre">{reporte.cierre}</p> : null}
        </li>
      ))}
    </ul>
  )
}

export default MisReportes
