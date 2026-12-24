import { useEffect, useState } from 'react'
import { Link, useLocation, useSearchParams } from 'react-router'
import { CheckCircle } from '@phosphor-icons/react/dist/csr/CheckCircle'
import { Hourglass } from '@phosphor-icons/react/dist/csr/Hourglass'
import { SignIn } from '@phosphor-icons/react/dist/csr/SignIn'
import { WarningCircle } from '@phosphor-icons/react/dist/csr/WarningCircle'
import IconoDuo from '../components/IconoDuo.jsx'
import Marco from '../components/Marco.jsx'
import { personasRecordadas } from '../lib/planRecordado.js'
import { supabase } from '../lib/supabase.js'
import { useSesion } from '../lib/useSesion.js'
import { olvidarAcceso } from '../lib/verificarPago.js'
import { vueltaDelPago } from '../lib/vueltaDelPago.js'
import './Adquirir.css'

const ICONOS = {
  bien: { icono: CheckCircle, tono: 'verde' },
  espera: { icono: Hourglass, tono: 'amarillo' },
  mal: { icono: WarningCircle, tono: 'amarillo' },
  entrar: { icono: SignIn, tono: 'pg' },
}

async function errorDe(fallo, datos) {
  if (datos?.error) return datos.error
  try {
    return (await fallo?.context?.json())?.error ?? ''
  } catch {
    return ''
  }
}

function AdquirirVuelta() {
  const { sesion, cargando } = useSesion()
  const [params] = useSearchParams()
  const { state } = useLocation()
  const [respuesta, setRespuesta] = useState(state?.acreditado ? { estado: 'aprobado', nuevo: true, plan_hasta: state.planHasta ?? null } : null)
  const [intento, setIntento] = useState(0)
  const usuarioId = sesion?.user?.id ?? null
  const pagoId = params.get('payment_id') || params.get('collection_id') || ''
  const conPago = /^\d{1,20}$/.test(pagoId)
  const volver = `/adquirir/vuelta${conPago ? `?payment_id=${pagoId}` : ''}`
  const acreditado = Boolean(state?.acreditado) && intento === 0

  useEffect(() => {
    if (!usuarioId || acreditado) return undefined

    let activo = true
    supabase.functions
      .invoke('phishguard-mercadopago', {
        body: conPago
          ? { accion: 'confirmar', pago_id: pagoId }
          : { accion: 'verificar', personas: personasRecordadas(usuarioId) },
      })
      .then(async ({ data, error }) => {
        const leida = error || data?.error ? { error: await errorDe(error, data) } : data
        if (!activo) return
        if (leida?.estado === 'aprobado') olvidarAcceso(usuarioId)
        setRespuesta(leida)
      })

    return () => {
      activo = false
    }
  }, [usuarioId, acreditado, conPago, pagoId, intento])

  const sinSesion = !cargando && !sesion
  const vista = respuesta ? vueltaDelPago(respuesta, { conPago }) : null
  const { icono, tono } = ICONOS[sinSesion ? 'entrar' : (vista?.tono ?? 'espera')]

  function probar() {
    setRespuesta(null)
    setIntento((previo) => previo + 1)
  }

  const botones = {
    entrar: (clase) => (
      <Link key="entrar" className={clase} to="/panel?app=phishguard">
        Ir a PhishGuard
      </Link>
    ),
    probar: (clase) => (
      <button key="probar" type="button" className={clase} onClick={probar}>
        Probar de nuevo
      </button>
    ),
    pagar: (clase) => (
      <Link key="pagar" className={clase} to="/adquirir">
        Volver a pagar
      </Link>
    ),
    escribir: (clase) => (
      <Link key="escribir" className={clase} to="/contacto">
        Escribinos
      </Link>
    ),
  }

  return (
    <Marco interior>
      <div className="adq">
        <section className="adq-aviso" aria-live="polite" aria-busy={!sinSesion && !vista}>
          <IconoDuo icono={icono} tono={tono} tamano="grande" />
          {sinSesion ? (
            <>
              <h1>Entrá para terminar</h1>
              <p>Usá la misma cuenta con la que pagaste, así el mes queda en tu organización.</p>
              <div className="adq-aviso-botones">
                <Link className="sg-boton sg-boton-pg" to={`/ingresar?volver=${encodeURIComponent(volver)}`}>
                  Ingresar
                </Link>
              </div>
            </>
          ) : vista ? (
            <>
              <h1>{vista.titulo}</h1>
              <p>{vista.texto}</p>
              <div className="adq-aviso-botones">
                {vista.acciones.map((accion, indice) =>
                  botones[accion](indice === 0 ? 'sg-boton sg-boton-pg' : 'sg-boton-sec'),
                )}
              </div>
            </>
          ) : (
            <>
              <h1>Revisando tu pago</h1>
              <p>Le estamos preguntando a Mercado Pago. Son unos segundos.</p>
            </>
          )}
        </section>
      </div>
    </Marco>
  )
}

export default AdquirirVuelta
