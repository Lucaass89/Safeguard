import { useEffect, useRef, useState } from 'react'
import { Link, useNavigate, useSearchParams } from 'react-router'
import ElegirPersonas from '../components/ElegirPersonas.jsx'
import FormEmpresa from '../components/FormEmpresa.jsx'
import { CabeceraPublica, PiePublico } from '../components/Publico.jsx'
import { EMPRESA_VACIA, empresaDesdeOrganizacion, guardarBorrador, leerBorrador, validarEmpresa } from '../lib/datosEmpresa.js'
import { cargarEmpresaGuardada } from '../lib/empresaGuardada.js'
import { personasRecordadas, recordarPersonas } from '../lib/planRecordado.js'
import { formatoPesos, leerPersonas, PERSONAS_POR_DEFECTO, precioPhishguard } from '../lib/precioPhishguard.js'
import { supabase } from '../lib/supabase.js'
import { useSesion } from '../lib/useSesion.js'
import { olvidarAcceso, verificarPagoPhishguard } from '../lib/verificarPago.js'
import './Adquirir.css'

function esCheckoutReal(valor) {
  try {
    const url = new URL(valor)
    return (
      url.protocol === 'https:' &&
      (url.hostname === 'www.mercadopago.com.ar' || url.hostname === 'www.mercadopago.com')
    )
  } catch {
    return false
  }
}

async function mensajeDe(error, data) {
  if (data?.error) return data.error
  if (error?.context && typeof error.context.json === 'function') {
    try {
      const cuerpo = await error.context.json()
      if (cuerpo?.error) return cuerpo.error
    } catch {
      void 0
    }
  }
  return 'No se pudo abrir Mercado Pago.'
}

function Adquirir() {
  const { sesion, cargando } = useSesion()
  const [params] = useSearchParams()
  const [personas, setPersonas] = useState(
    () => String(leerPersonas(params.get('personas')) ?? PERSONAS_POR_DEFECTO),
  )
  const [error, setError] = useState(null)
  const [enviando, setEnviando] = useState(false)
  const [acepta, setAcepta] = useState(false)
  const [empresa, setEmpresa] = useState(() => leerBorrador() ?? EMPRESA_VACIA)
  const [erroresEmpresa, setErroresEmpresa] = useState({})
  const formulario = useRef(null)
  const usuarioId = sesion?.user?.id ?? null
  const correo = sesion?.user?.email ?? ''

  const navegar = useNavigate()

  useEffect(() => {
    guardarBorrador(empresa)
  }, [empresa])

  useEffect(() => {
    if (!usuarioId) return undefined
    let activo = true
    verificarPagoPhishguard(supabase, usuarioId, personasRecordadas(usuarioId)).then((aprobado) => {
      if (!activo || !aprobado) return
      olvidarAcceso(usuarioId)
      navegar('/panel?app=phishguard', { replace: true })
    })
    return () => {
      activo = false
    }
  }, [usuarioId, navegar])

  useEffect(() => {
    if (!usuarioId) return undefined
    let activo = true
    cargarEmpresaGuardada().then(({ organizacion, areas }) => {
      if (!activo) return
      setEmpresa((actual) => {
        const guardada = empresaDesdeOrganizacion(organizacion, areas, correo)
        const completa = Object.fromEntries(
          Object.keys(EMPRESA_VACIA).map((clave) => [clave, actual[clave] || guardada[clave] || '']),
        )
        return completa
      })
    })
    return () => {
      activo = false
    }
  }, [usuarioId, correo])
  const precio = precioPhishguard(personas)
  const volver = `/adquirir?personas=${precio ? precio.personas : PERSONAS_POR_DEFECTO}`

  async function pagar() {
    setError(null)
    if (!precio) {
      setError('Elegí cuántas personas va a cubrir el plan, de 1 a 10.000.')
      return
    }
    const revision = validarEmpresa(empresa)
    setErroresEmpresa(revision.errores)
    if (!revision.valido) {
      setError('Revisá los datos de la empresa marcados en rojo.')
      formulario.current?.querySelector('[aria-invalid="true"]')?.focus()
      return
    }
    if (!acepta) {
      setError('Para pagar tenés que aceptar los términos y condiciones de servicio.')
      return
    }
    setEnviando(true)
    recordarPersonas(sesion.user.id, precio.personas)
    const { data, error: fallo } = await supabase.functions.invoke('phishguard-mercadopago', {
      body: { accion: 'crear', personas: precio.personas, empresa: revision.datos },
    })
    setEnviando(false)

    if (fallo || !esCheckoutReal(data?.url)) {
      setError(await mensajeDe(fallo, data))
      return
    }

    window.location.assign(data.url)
  }

  return (
    <div className="pub aq">
      <CabeceraPublica />
      <main className="pub-ancho aq-cuerpo">
        <header className="aq-cabeza">
          <Link className="aq-volver" to="/empresas">
            ← Volver a PhishGuard
          </Link>
          <h1>Elegí tu plan</h1>
          <p className="pub-entrada">
            Dos pasos: cuántas personas querés cubrir y los datos de la empresa. Después pagás con Mercado Pago.
          </p>
        </header>

        <div className="aq-grilla">
          <div className="aq-pasos">
            <section className="aq-paso" aria-labelledby="aq-paso-1">
              <h2 id="aq-paso-1">
                <span className="aq-numero">1</span>Cuántas personas
              </h2>
              <ElegirPersonas valor={personas} onCambiar={setPersonas} mostrarPesos={false} />
            </section>
            <section className="aq-paso" aria-labelledby="aq-paso-2">
              <h2 id="aq-paso-2">
                <span className="aq-numero">2</span>Datos de la empresa
              </h2>
              <div ref={formulario}>
                <FormEmpresa valor={empresa} onCambiar={setEmpresa} errores={erroresEmpresa} />
              </div>
            </section>
          </div>

          <aside className="aq-resumen" aria-labelledby="aq-resumen-titulo">
            <h2 id="aq-resumen-titulo" className="pub-rotulo">
              Pagás hoy
            </h2>
            <p className="aq-monto">{precio ? formatoPesos(precio.totalPesos) : '—'}</p>
            <p>
              Es un pago único en pesos por el primer mes del plan que elegiste, y desbloquea PhishGuard en esta cuenta.
              No hay suscripción automática.
            </p>
            <p>
              El botón abre Mercado Pago. Si tenés abierta la sesión de la cuenta que cobra, cerrala antes y pagá como
              invitado con una tarjeta. Cuando el pago queda aprobado, se desbloquea PhishGuard.
            </p>
            <label className="aq-acepto">
              <input type="checkbox" checked={acepta} onChange={(evento) => setAcepta(evento.target.checked)} />
              <span>
                Acepto los <Link to="/terminos">términos y condiciones de servicio</Link>. PhishGuard es un ejercicio de
                capacitación: los resultados no se usan para sancionar.
              </span>
            </label>
            {cargando ? (
              <p>Verificando tu sesión…</p>
            ) : sesion ? (
              <button type="button" className="pub-boton aq-pagar" onClick={pagar} disabled={enviando || !acepta || !precio}>
                {enviando ? 'Abriendo Mercado Pago…' : 'Pagar con Mercado Pago'}
              </button>
            ) : (
              <Link className="pub-boton aq-pagar" to={`/ingresar?volver=${encodeURIComponent(volver)}`}>
                Entrá para pagar
              </Link>
            )}
            {error ? (
              <p className="aq-error" role="alert">
                {error}
              </p>
            ) : null}
          </aside>
        </div>
      </main>
      <PiePublico />
    </div>
  )
}

export default Adquirir
