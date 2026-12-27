import { useEffect, useState } from 'react'
import { Link, Outlet, useLocation } from 'react-router'
import { DIAS_DE_PILOTO, PERSONAS_DE_PILOTO } from '../lib/pedidoPiloto.js'
import { personasRecordadas } from '../lib/planRecordado.js'
import { supabase } from '../lib/supabase.js'
import { esAdministrador, useMembresia } from '../lib/useMembresia.js'
import { useSesion } from '../lib/useSesion.js'
import { olvidarAcceso, verificarPagoPhishguard } from '../lib/verificarPago.js'
import NoCargo from './NoCargo.jsx'
import '../pages/PhishGuard.css'

export function PhishGuardPago() {
  const { sesion } = useSesion()
  const { pathname, search, hash } = useLocation()
  const [verificando, setVerificando] = useState(false)
  const usuarioId = sesion?.user?.id ?? null

  useEffect(() => {
    if (!usuarioId) return undefined

    let activo = true
    let enCurso = false

    async function verificar() {
      if (enCurso || document.visibilityState === 'hidden') return
      enCurso = true
      setVerificando(true)
      const { nuevo } = await verificarPagoPhishguard(supabase, usuarioId, personasRecordadas(usuarioId))
      enCurso = false
      if (!activo) return
      setVerificando(false)
      if (!nuevo) return
      olvidarAcceso(usuarioId)
      window.location.reload()
    }

    verificar()
    document.addEventListener('visibilitychange', verificar)
    return () => {
      activo = false
      document.removeEventListener('visibilitychange', verificar)
    }
  }, [usuarioId])

  return (
    <section className="phish-pago" aria-labelledby="phish-pago-titulo">
      <h2 id="phish-pago-titulo">Empezá con un piloto gratis</h2>
      <p>
        PhishGuard entrena a tu equipo con mensajes trampa que no hacen daño. Lo probás {DIAS_DE_PILOTO} días con hasta{' '}
        {PERSONAS_DE_PILOTO} personas, sin pagar.
      </p>
      <p>
        {sesion
          ? 'Lo habilitamos en tu cuenta cuando nos lo pedís. SafeLink lo seguís usando gratis.'
          : 'Si tu organización ya lo tiene, entrá con la cuenta de quien lo administra.'}
      </p>
      <Link className="phish-armar" to="/piloto">
        Pedí un piloto
      </Link>
      <p className="phish-pago-otros">
        <Link to="/empresas">Conocé PhishGuard</Link>
        {sesion ? null : <Link to={`/ingresar?volver=${encodeURIComponent(`${pathname}${search}${hash}`)}`}>Ingresar</Link>}
      </p>
      {verificando ? (
        <p className="phish-pago-revision" aria-live="polite">
          Revisando si ya tenés un pago…
        </p>
      ) : null}
    </section>
  )
}

function PhishGuardAcceso() {
  const { sesion, cargando } = useSesion()
  const membresia = useMembresia()

  if (cargando || membresia.cargando) {
    return <p className="phish-estado">Revisando tu plan…</p>
  }

  if (membresia.fallo) {
    return <NoCargo titulo="No pudimos revisar tu plan" alReintentar={membresia.reintentar} />
  }

  if (sesion && esAdministrador(membresia.rol)) {
    return <Outlet />
  }

  return (
    <div className="phish">
      <h1 className="visualmente-oculto">PhishGuard</h1>
      <PhishGuardPago />
    </div>
  )
}

export default PhishGuardAcceso
