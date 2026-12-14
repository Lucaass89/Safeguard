import { useEffect, useId, useRef, useState } from 'react'
import { flushSync } from 'react-dom'
import { Link, useNavigate, useSearchParams } from 'react-router'
import { ArrowLeft } from '@phosphor-icons/react/dist/csr/ArrowLeft'
import { Check } from '@phosphor-icons/react/dist/csr/Check'
import { LockSimple } from '@phosphor-icons/react/dist/csr/LockSimple'
import { ElegirCantidad } from '../components/CalculadoraPrecio.jsx'
import FormEmpresa from '../components/FormEmpresa.jsx'
import IconoDuo from '../components/IconoDuo.jsx'
import Marco from '../components/Marco.jsx'
import { EMPRESA_VACIA, empresaDesdeOrganizacion, guardarBorrador, leerBorrador, validarEmpresa } from '../lib/datosEmpresa.js'
import { cantidadDePersonas, detalleDelPrecio } from '../lib/deslizadorPrecio.js'
import { cargarEmpresaGuardada } from '../lib/empresaGuardada.js'
import { personasRecordadas, recordarPersonas } from '../lib/planRecordado.js'
import {
  formatoPesos,
  formatoUsd,
  leerPersonas,
  MARGEN_PORCENTAJE,
  PERSONAS_POR_DEFECTO,
  PESOS_POR_DOLAR,
  precioPhishguard,
} from '../lib/precioPhishguard.js'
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
  const id = useId()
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
    flushSync(() => setErroresEmpresa(revision.errores))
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

  const idTotal = `${id}-total`
  const pesos = precio ? formatoPesos(precio.totalPesos) : null

  return (
    <Marco interior>
      <div className="adq">
        <header className="adq-cabeza">
          <Link className="adq-volver" to="/empresas">
            <ArrowLeft weight="bold" aria-hidden="true" />
            PhishGuard
          </Link>
          <h1>Contratá PhishGuard</h1>
          <p>Tres pasos: cuántas personas, los datos de tu empresa y el pago.</p>
        </header>

        <div className="adq-cuerpo">
          <ol className="adq-pasos">
            <li className="adq-paso">
              <span className="adq-paso-num" aria-hidden="true">
                1
              </span>
              <section className="adq-paso-caja" aria-labelledby={`${id}-paso-1`}>
                <h2 id={`${id}-paso-1`}>Tu plan</h2>
                <ElegirCantidad valor={personas} onCambiar={setPersonas} describe={idTotal} suelto />
              </section>
            </li>
            <li className="adq-paso">
              <span className="adq-paso-num" aria-hidden="true">
                2
              </span>
              <section className="adq-paso-caja" aria-labelledby={`${id}-paso-2`}>
                <h2 id={`${id}-paso-2`}>Tu empresa</h2>
                <p className="adq-paso-texto">
                  Quedan en tu organización cuando se aprueba el pago, y los podés cambiar después desde el panel.
                </p>
                <div ref={formulario}>
                  <FormEmpresa valor={empresa} onCambiar={setEmpresa} errores={erroresEmpresa} />
                </div>
              </section>
            </li>
            <li className="adq-paso">
              <span className="adq-paso-num" aria-hidden="true">
                3
              </span>
              <section className="adq-paso-caja" aria-labelledby={`${id}-paso-3`}>
                <h2 id={`${id}-paso-3`}>Pagar</h2>
                <label className="adq-acepto">
                  <input
                    type="checkbox"
                    checked={acepta}
                    onChange={(evento) => setAcepta(evento.target.checked)}
                  />
                  <span>
                    Acepto los <Link to="/terminos">términos y condiciones de servicio</Link>. PhishGuard es un
                    ejercicio de capacitación: los resultados no se usan para sancionar.
                  </span>
                </label>
                {cargando ? (
                  <p className="adq-estado">Verificando tu sesión…</p>
                ) : sesion ? (
                  <button
                    type="button"
                    className="sg-boton sg-boton-pg adq-pagar"
                    onClick={pagar}
                    disabled={enviando || !acepta || !precio}
                    aria-busy={enviando || undefined}
                  >
                    <LockSimple weight="bold" aria-hidden="true" />
                    {enviando
                      ? 'Abriendo Mercado Pago…'
                      : pesos
                        ? `Pagar ${pesos} con Mercado Pago`
                        : 'Pagar con Mercado Pago'}
                  </button>
                ) : (
                  <Link
                    className="sg-boton sg-boton-pg adq-pagar"
                    to={`/ingresar?volver=${encodeURIComponent(volver)}`}
                  >
                    Entrá para pagar
                  </Link>
                )}
                {error ? (
                  <p className="adq-error" role="alert">
                    {error}
                  </p>
                ) : null}
                <p className="adq-nota">
                  El botón abre el checkout de Mercado Pago. Cerrá antes la sesión de la cuenta que cobra y pagá como
                  invitado con una tarjeta. Cuando el pago queda aprobado, se desbloquea PhishGuard.
                </p>
              </section>
            </li>
          </ol>

          <aside className="adq-resumen" aria-labelledby={`${id}-resumen`}>
            <div className="adq-resumen-caja">
              <div className="adq-resumen-cabeza">
                <h2 id={`${id}-resumen`}>Tu pago</h2>
                <p className="sg-chip sg-chip-pg">Pago único · sin suscripción</p>
              </div>
              <div className="adq-total" id={idTotal} aria-live="polite">
                {precio ? (
                  <>
                    <p className="adq-total-plan">PhishGuard para {cantidadDePersonas(precio.personas)}</p>
                    <p className="adq-total-cifra">
                      <small>Pagás hoy</small>
                      <strong>{pesos}</strong>
                    </p>
                    <p className="adq-total-usd">
                      Es el primer mes: {formatoUsd(precio.totalUsd)}, con USD 1 ={' '}
                      {formatoPesos(PESOS_POR_DOLAR)}.
                    </p>
                    <p className="adq-total-detalle">{detalleDelPrecio(precio)}</p>
                  </>
                ) : (
                  <p className="adq-total-error">Escribí un número entero de 1 a 10.000.</p>
                )}
              </div>
              <ul className="adq-incluye">
                <li>
                  <Check weight="bold" aria-hidden="true" />
                  PhishGuard se desbloquea en esta cuenta cuando se aprueba el pago.
                </li>
                <li>
                  <Check weight="bold" aria-hidden="true" />
                  No se renueva solo: no hay suscripción ni pago anual.
                </li>
                <li>
                  <Check weight="bold" aria-hidden="true" />
                  Margen del {MARGEN_PORCENTAJE} % para sumar a alguien de último momento.
                </li>
              </ul>
              <div className="adq-sello">
                <IconoDuo icono={LockSimple} tono="verde" tamano="chico" />
                <p>
                  <strong>Pagás en Mercado Pago</strong>
                  La tarjeta la cargás en Mercado Pago: SafeGuard no ve sus datos.
                </p>
              </div>
            </div>
          </aside>
        </div>
      </div>
    </Marco>
  )
}

export default Adquirir
