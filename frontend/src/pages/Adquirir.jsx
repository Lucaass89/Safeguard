import { useEffect, useId, useLayoutEffect, useRef, useState } from 'react'
import { flushSync } from 'react-dom'
import { Link, useNavigate, useSearchParams } from 'react-router'
import { ArrowLeft } from '@phosphor-icons/react/dist/csr/ArrowLeft'
import { CalendarCheck } from '@phosphor-icons/react/dist/csr/CalendarCheck'
import { Check } from '@phosphor-icons/react/dist/csr/Check'
import { LockSimple } from '@phosphor-icons/react/dist/csr/LockSimple'
import { RocketLaunch } from '@phosphor-icons/react/dist/csr/RocketLaunch'
import { SignIn } from '@phosphor-icons/react/dist/csr/SignIn'
import { UsersThree } from '@phosphor-icons/react/dist/csr/UsersThree'
import { WifiSlash } from '@phosphor-icons/react/dist/csr/WifiSlash'
import AvisoALaVista from '../components/AvisoALaVista.jsx'
import { ElegirCantidad } from '../components/CalculadoraPrecio.jsx'
import FormEmpresa from '../components/FormEmpresa.jsx'
import IconoDuo from '../components/IconoDuo.jsx'
import Marco from '../components/Marco.jsx'
import { vigilarCaja } from '../lib/cajaALaVista.js'
import { EMPRESA_VACIA, empresaDesdeOrganizacion, guardarBorrador, leerBorrador, validarEmpresa } from '../lib/datosEmpresa.js'
import { cantidadDePersonas, detalleDelPrecio } from '../lib/deslizadorPrecio.js'
import { cargarEmpresaGuardada, contarActivas } from '../lib/empresaGuardada.js'
import { rutaEnApp } from '../lib/esAppNativa.js'
import { mensajeDeFuncion, SIN_CONEXION } from '../lib/mensajeDeError.js'
import { DIAS_DE_PILOTO, PERSONAS_DE_PILOTO } from '../lib/pedidoPiloto.js'
import { faltanLugares, personasSugeridas, resumenDelPlan, vigenciaConPago, vigenciaDelPlan } from '../lib/planPhishguard.js'
import { personasRecordadas, recordarPersonas } from '../lib/planRecordado.js'
import { formatoPesos, formatoUsd, leerPersonas, MARGEN_PORCENTAJE, PESOS_POR_DOLAR, precioPhishguard } from '../lib/precioPhishguard.js'
import { supabase } from '../lib/supabase.js'
import { esAdministrador, useMembresia } from '../lib/useMembresia.js'
import { useSesion } from '../lib/useSesion.js'
import { olvidarAcceso, verificarPagoPhishguard } from '../lib/verificarPago.js'
import './Adquirir.css'

const ESPERA_FECHA_MS = 250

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

function empresaInicial(organizacion, areas, correo) {
  const borrador = leerBorrador() ?? EMPRESA_VACIA
  const guardada = empresaDesdeOrganizacion(organizacion, areas, correo)
  return Object.fromEntries(Object.keys(EMPRESA_VACIA).map((clave) => [clave, borrador[clave] || guardada[clave] || '']))
}

function Aviso({ icono, titulo, texto, children }) {
  return (
    <section className="adq-aviso">
      <IconoDuo icono={icono} tono="pg" tamano="grande" />
      <h1>{titulo}</h1>
      <p>{texto}</p>
      <div className="adq-aviso-botones">{children}</div>
    </section>
  )
}

function PagarUnMes({ usuarioId, plan, correo, pedidas }) {
  const id = useId()
  const { organizacion, areas, activas } = plan
  const contratadas = organizacion?.usuarios_contratados ?? null
  const vigencia = vigenciaDelPlan(organizacion)
  const [personas, setPersonas] = useState(() =>
    String(pedidas ?? personasSugeridas({ contratadas, activas, piloto: vigencia?.piloto })),
  )
  const [empresa, setEmpresa] = useState(() => empresaInicial(organizacion, areas, correo))
  const [erroresEmpresa, setErroresEmpresa] = useState({})
  const [acepta, setAcepta] = useState(false)
  const [error, setError] = useState(null)
  const [enviando, setEnviando] = useState(false)
  const [conPago, setConPago] = useState(null)
  const pasos = useRef(null)
  const formulario = useRef(null)
  const cantidad = useRef(null)
  const precio = precioPhishguard(personas)
  const elegidas = precio?.personas ?? null
  const falta = faltanLugares(elegidas, activas)
  const queda = conPago && conPago.personas === elegidas ? vigenciaConPago(conPago.ver, { contratadas, personas: elegidas }) : null

  useLayoutEffect(() => vigilarCaja(pasos.current), [])

  useEffect(() => {
    guardarBorrador(empresa)
  }, [empresa])

  useEffect(() => {
    if (!elegidas) return undefined
    let activo = true
    const espera = setTimeout(() => {
      supabase.rpc('phishguard_ver_pago', { p_personas: elegidas }).then(({ data, error: fallo }) => {
        if (activo) setConPago(fallo ? null : { personas: elegidas, ver: data })
      })
    }, ESPERA_FECHA_MS)
    return () => {
      activo = false
      clearTimeout(espera)
    }
  }, [elegidas])

  function llevarACantidad(mensaje) {
    flushSync(() => setError(mensaje))
    cantidad.current?.querySelector('input')?.focus()
  }

  async function pagar() {
    setError(null)
    if (!precio) {
      llevarACantidad('Elegí cuántas personas va a cubrir el plan, de 1 a 10.000.')
      return
    }
    if (falta) {
      llevarACantidad(falta.texto)
      return
    }
    const revision = validarEmpresa(empresa)
    flushSync(() => {
      setErroresEmpresa(revision.errores)
      setError(revision.valido ? null : 'Revisá los datos de la empresa marcados en rojo.')
    })
    if (!revision.valido) {
      formulario.current?.querySelector('[aria-invalid="true"]')?.focus()
      return
    }
    if (!acepta) {
      setError('Para pagar tenés que aceptar los términos y condiciones de servicio.')
      return
    }
    setEnviando(true)
    recordarPersonas(usuarioId, precio.personas)
    const { data, error: fallo } = await supabase.functions.invoke('phishguard-mercadopago', {
      body: { accion: 'crear', personas: precio.personas, empresa: revision.datos },
    })
    setEnviando(false)

    if (fallo || !esCheckoutReal(data?.url)) {
      setError(await mensajeDeFuncion({ data, error: fallo }, 'No se pudo abrir Mercado Pago. Probá de nuevo en un rato.'))
      return
    }

    window.location.assign(data.url)
  }

  const idTotal = `${id}-total`
  const pesos = precio ? formatoPesos(precio.totalPesos) : null

  return (
    <>
      <header className="adq-cabeza">
        <Link className="adq-volver" to={rutaEnApp('/panel/empresa')}>
          <ArrowLeft weight="bold" aria-hidden="true" />
          Tu empresa
        </Link>
        <h1>Pagá un mes de PhishGuard</h1>
        <p>Tres pasos: cuántas personas, los datos de tu empresa y el pago.</p>
      </header>

      <div className="adq-cuerpo">
        <ol className="adq-pasos" ref={pasos}>
          <li className="adq-paso">
            <span className="adq-paso-num" aria-hidden="true">
              1
            </span>
            <section className="adq-paso-caja" aria-labelledby={`${id}-paso-1`} ref={cantidad}>
              <h2 id={`${id}-paso-1`}>Tu plan</h2>
              <p className="adq-paso-texto">{resumenDelPlan(vigencia, { contratadas, activas })}</p>
              <ElegirCantidad valor={personas} onCambiar={setPersonas} describe={idTotal} suelto />
              {falta ? (
                <div className="adq-falta" role="status">
                  <p>{falta.texto}</p>
                  <button type="button" className="sg-boton-sec sg-boton-chico" onClick={() => setPersonas(String(falta.sugerido))}>
                    Elegir {falta.sugerido}
                  </button>
                </div>
              ) : null}
            </section>
          </li>
          <li className="adq-paso">
            <span className="adq-paso-num" aria-hidden="true">
              2
            </span>
            <section className="adq-paso-caja" aria-labelledby={`${id}-paso-2`}>
              <h2 id={`${id}-paso-2`}>Tu empresa</h2>
              <p className="adq-paso-texto">
                Se actualizan en tu organización cuando se aprueba el pago. También los podés cambiar desde el panel.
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
              {error ? (
                <AvisoALaVista className="adq-error" role="alert">
                  {error}
                </AvisoALaVista>
              ) : null}
              <p className="adq-nota">
                Pagás en el sitio de Mercado Pago. Cuando el pago queda aprobado, el mes se suma a tu plan. Si no se
                sumó, volvé a entrar a PhishGuard: el sitio revisa el pago.
              </p>
            </section>
          </li>
        </ol>

        <aside className="adq-resumen" aria-labelledby={`${id}-resumen`}>
          <div className="adq-resumen-caja">
            <div className="adq-resumen-cabeza">
              <h2 id={`${id}-resumen`}>Tu pago</h2>
              <p className="sg-chip sg-chip-pg">Un mes, sin suscripción</p>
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
                    Es un mes: {formatoUsd(precio.totalUsd)}, con USD 1 = {formatoPesos(PESOS_POR_DOLAR)}.
                  </p>
                  <p className="adq-total-detalle">{detalleDelPrecio(precio)}</p>
                </>
              ) : (
                <p className="adq-total-error">Escribí un número entero de 1 a 10.000.</p>
              )}
            </div>
            {queda ? (
              <div className="adq-hasta" aria-live="polite">
                <CalendarCheck weight="duotone" aria-hidden="true" />
                <p>
                  <strong>{queda.titulo}</strong>
                  {queda.texto}
                </p>
              </div>
            ) : null}
            <ul className="adq-incluye">
              <li>
                <Check weight="bold" aria-hidden="true" />
                No se renueva solo: no hay suscripción ni pago anual.
              </li>
              <li>
                <Check weight="bold" aria-hidden="true" />
                Si después no pagás otro mes, las campañas quedan en pausa y no se borra nada.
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
    </>
  )
}

function Adquirir() {
  const { sesion, cargando } = useSesion()
  const membresia = useMembresia()
  const navegar = useNavigate()
  const [params] = useSearchParams()
  const [plan, setPlan] = useState(null)
  const [falloPlan, setFalloPlan] = useState(false)
  const [intento, setIntento] = useState(0)
  const pedidas = leerPersonas(params.get('personas'))
  const usuarioId = sesion?.user?.id ?? null
  const administra = !membresia.cargando && esAdministrador(membresia.rol)
  const organizacionId = administra ? membresia.organizacionId : null
  const conPersonas = pedidas ? `?personas=${pedidas}` : ''

  useEffect(() => {
    if (!usuarioId) return undefined
    let activo = true
    verificarPagoPhishguard(supabase, usuarioId, personasRecordadas(usuarioId)).then(({ nuevo, planHasta }) => {
      if (!activo || !nuevo) return
      olvidarAcceso(usuarioId)
      navegar('/adquirir/vuelta', { replace: true, state: { acreditado: true, planHasta } })
    })
    return () => {
      activo = false
    }
  }, [usuarioId, navegar])

  useEffect(() => {
    if (!organizacionId) return undefined
    let activo = true
    Promise.all([cargarEmpresaGuardada(), contarActivas(organizacionId)]).then(([empresa, conteo]) => {
      if (!activo) return
      if (empresa.error || conteo.error || !empresa.organizacion) {
        setFalloPlan(true)
        return
      }
      setPlan({ organizacion: empresa.organizacion, areas: empresa.areas, activas: conteo.activas })
    })
    return () => {
      activo = false
    }
  }, [organizacionId, intento])

  function reintentar() {
    if (membresia.fallo) membresia.reintentar()
    setFalloPlan(false)
    setIntento((valor) => valor + 1)
  }

  let contenido = (
    <p className="adq-cargando" aria-live="polite">
      Revisando tu plan…
    </p>
  )
  if (!cargando && !sesion) {
    contenido = (
      <Aviso
        icono={SignIn}
        titulo="Entrá para pagar"
        texto="Desde acá paga quien ya tiene un piloto o un plan de PhishGuard, con la misma cuenta con la que lo usa."
      >
        <Link className="sg-boton sg-boton-pg" to={`/ingresar?volver=${encodeURIComponent(`/adquirir${conPersonas}`)}`}>
          Ingresar
        </Link>
        <Link className="sg-boton-sec" to={`/piloto${conPersonas}`}>
          Todavía no lo tengo
        </Link>
      </Aviso>
    )
  } else if (!cargando && (membresia.fallo || (falloPlan && !plan))) {
    contenido = (
      <Aviso icono={WifiSlash} titulo="No pudimos cargar tu plan" texto={SIN_CONEXION}>
        <button type="button" className="sg-boton sg-boton-pg" onClick={reintentar}>
          Probar de nuevo
        </button>
      </Aviso>
    )
  } else if (!cargando && !membresia.cargando && !membresia.pertenece) {
    contenido = (
      <Aviso
        icono={RocketLaunch}
        titulo="Primero probalo gratis"
        texto={`PhishGuard empieza con un piloto de ${DIAS_DE_PILOTO} días para hasta ${PERSONAS_DE_PILOTO} personas, sin pagar. Si después querés seguir, lo pagás desde acá.`}
      >
        <Link className="sg-boton sg-boton-pg" to={`/piloto${conPersonas}`}>
          Pedí un piloto
        </Link>
        <Link className="sg-boton-sec" to="/empresas">
          Conocé PhishGuard
        </Link>
      </Aviso>
    )
  } else if (!cargando && !membresia.cargando && !administra) {
    contenido = (
      <Aviso
        icono={UsersThree}
        titulo="Paga quien administra"
        texto="Tu organización ya tiene PhishGuard, pero el pago lo hace la persona que lo administra. Pedile que entre con su cuenta."
      >
        <Link className="sg-boton sg-boton-pg" to={rutaEnApp('/panel')}>
          Ir al inicio
        </Link>
      </Aviso>
    )
  } else if (plan) {
    contenido = <PagarUnMes usuarioId={usuarioId} plan={plan} correo={sesion?.user?.email ?? ''} pedidas={pedidas} />
  }

  return (
    <Marco interior>
      <div className="adq">{contenido}</div>
    </Marco>
  )
}

export default Adquirir
