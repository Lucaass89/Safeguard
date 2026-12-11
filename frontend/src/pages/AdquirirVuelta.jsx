import { useEffect, useState } from 'react'
import { Link, useSearchParams } from 'react-router'
import { CabeceraPublica, PiePublico } from '../components/Publico.jsx'
import { personasRecordadas } from '../lib/planRecordado.js'
import { supabase } from '../lib/supabase.js'
import { useSesion } from '../lib/useSesion.js'
import './Adquirir.css'

function AdquirirVuelta() {
  const { sesion, cargando } = useSesion()
  const [params] = useSearchParams()
  const [estado, setEstado] = useState('esperando')
  const [error, setError] = useState(null)
  const pagoId = params.get('payment_id') || params.get('collection_id') || ''
  const volver = `/adquirir/vuelta${pagoId ? `?payment_id=${encodeURIComponent(pagoId)}` : ''}`

  useEffect(() => {
    if (cargando || !sesion) return

    let activo = true
    const pedido = /^\d{1,20}$/.test(pagoId)
      ? { accion: 'confirmar', pago_id: pagoId }
      : { accion: 'verificar', personas: personasRecordadas(sesion.user.id) }
    supabase.functions
      .invoke('phishguard-mercadopago', { body: pedido })
      .then(({ data, error: fallo }) => {
        if (!activo) return
        if (fallo || data?.error) {
          setError(data?.error || 'No pude confirmar el pago en Mercado Pago.')
          setEstado('error')
          return
        }
        if (data?.estado === 'aprobado') {
          sessionStorage.removeItem(`sg-acceso:${sesion.user.id}`)
        }
        setEstado(data?.estado || 'error')
      })

    return () => {
      activo = false
    }
  }, [cargando, sesion, pagoId])

  let texto = 'Confirmando el pago con Mercado Pago…'
  if (!cargando && !sesion) {
    texto = 'Entrá con la misma cuenta para terminar de abrir PhishGuard.'
  } else if (estado === 'sin_pago') {
    texto = 'No encontramos un pago aprobado para esta cuenta en Mercado Pago.'
  } else if (estado === 'aprobado') {
    texto = 'El pago quedó aprobado. PhishGuard está desbloqueado.'
  } else if (estado === 'pendiente') {
    texto = 'Mercado Pago todavía está procesando el pago.'
  } else if (estado === 'rechazado') {
    texto = 'Mercado Pago no aprobó el pago. PhishGuard sigue cerrado.'
  } else if (estado === 'error') {
    texto = error || 'No pude confirmar el pago.'
  }

  return (
    <div className="pub aq">
      <CabeceraPublica />
      <main className="pub-ancho aq-cuerpo aq-vuelta">
        <Link className="aq-volver" to="/adquirir">
          ← Volver al plan
        </Link>
        <h1>Tu pago</h1>
        <p className="pub-entrada" role="status">
          {texto}
        </p>
        <div className="pub-botones">
          {!cargando && !sesion ? (
            <Link className="pub-boton" to={`/ingresar?volver=${encodeURIComponent(volver)}`}>
              Entrá para terminar
            </Link>
          ) : null}
          {estado === 'aprobado' ? (
            <Link className="pub-boton" to="/panel?app=phishguard">
              Ir a PhishGuard
            </Link>
          ) : null}
          {estado === 'rechazado' || estado === 'sin_pago' || estado === 'error' ? (
            <Link className="pub-boton-sec" to="/contacto">
              Escribinos
            </Link>
          ) : null}
        </div>
      </main>
      <PiePublico />
    </div>
  )
}

export default AdquirirVuelta
