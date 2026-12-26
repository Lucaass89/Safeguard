import { useEffect, useRef, useState } from 'react'
import { Link, Navigate, useParams } from 'react-router'
import { CheckCircle } from '@phosphor-icons/react/dist/csr/CheckCircle'
import { HandPalm } from '@phosphor-icons/react/dist/csr/HandPalm'
import { LockKey } from '@phosphor-icons/react/dist/csr/LockKey'
import FaroPersonaje from '../components/FaroPersonaje.jsx'
import {
  ConsejosProxima,
  MarcoLeccion,
  MensajeConPistas,
  NotasAMano,
  PistaDelCaso,
  VistaDeAdministracion,
} from '../components/LeccionSimulacion.jsx'
import { FormularioTrampa, TiendaTrampa } from '../components/PaginaTrampa.jsx'
import { esTienda, MARCA_TIENDA, paginaTrampa } from '../lib/paginaTrampa.js'
import { pistasDelMensaje, textoDeLeccion } from '../lib/pistasMensaje.js'
import { pasoInicial } from '../lib/registroSimulacion.js'
import { vigilarPersona, vigilarVuelta } from '../lib/senalPersona.js'
import { useSimulacion } from '../lib/useSimulacion.js'
import './Simulacion.css'

const TITULO_LECCION = 'Entrenamiento de PhishGuard — SafeGuard'

function LoQuePaso({ ficha }) {
  if (!ficha.ingreso_datos) {
    return (
      <p className="lec-tranqui">
        <HandPalm weight="duotone" aria-hidden="true" />
        Abriste el enlace, pero frenaste antes de dejar tus datos. Bien ahí: la próxima, frená antes de tocarlo.
      </p>
    )
  }
  return (
    <p className="lec-tranqui">
      <LockKey weight="duotone" aria-hidden="true" />
      {esTienda(ficha.categoria)
        ? 'No se hizo ningún pago ni se guardó nada.'
        : 'Lo que escribiste no se guardó ni se envió.'}
    </p>
  )
}

function Leccion({ ficha, onEntendido }) {
  const portada = useRef(null)
  const [guardando, setGuardando] = useState(false)
  const [fallo, setFallo] = useState(false)
  const marcas = pistasDelMensaje(ficha)
  const leccion = textoDeLeccion(ficha.leccion)

  useEffect(() => {
    window.scrollTo(0, 0)
    portada.current?.focus({ preventScroll: true })
  }, [])

  async function entendido() {
    setGuardando(true)
    setFallo(!(await onEntendido()))
    setGuardando(false)
  }

  return (
    <MarcoLeccion
      portada={
        <section ref={portada} tabIndex={-1} className="lec-portada">
          <FaroPersonaje className="lec-faro" sinLuz animo="contento" brazos="saluda" />
          <h1>Tranqui: era un ejercicio de tu organización.</h1>
          <p className="lec-bajada">
            Esto era una simulación de phishing. Nadie te va a retar: sirve para que la próxima la veas venir.
            Mirá las pistas que tenía el mensaje.
          </p>
          <LoQuePaso ficha={ficha} />
        </section>
      }
    >
      <section aria-labelledby="lec-mensaje-titulo">
        <div className="lec-seccion-cabeza">
          <h2 id="lec-mensaje-titulo">El mensaje que te llegó</h2>
          <p>Marcamos lo que tenía para desconfiar.</p>
        </div>
        <div className="lec-pistas">
          <MensajeConPistas canal={ficha.canal} marcas={marcas} />
          <NotasAMano titulo="Fijate:" notas={marcas.pistas} />
        </div>
      </section>
      <PistaDelCaso rotulo="La pista de este caso" titulo={leccion.titulo}>
        <p>{leccion.cuerpo}</p>
        <p>
          {esTienda(ficha.categoria)
            ? 'La tienda y la billetera de esta página eran inventadas. Una tienda real no te pide pagar desde un aviso que llegó por mail.'
            : 'La página a la que te llevó también era inventada. Antes de escribir una clave, mirá qué dirección dice arriba.'}
        </p>
        {ficha.refuerzo && (
          <p className="lec-refuerzo">Esta era una segunda ronda, un poco más difícil a propósito.</p>
        )}
      </PistaDelCaso>
      <ConsejosProxima />
      <div className="lec-cierre">
        {ficha.capacitado ? (
          <p className="lec-listo" role="status">
            <CheckCircle weight="duotone" aria-hidden="true" />
            Listo: terminaste el entrenamiento. Ya podés cerrar esta página.
          </p>
        ) : (
          <>
            <p role={fallo ? 'alert' : undefined}>
              {fallo
                ? 'No pudimos guardarlo. Revisá tu conexión y tocá «Entendido» de nuevo.'
                : '¿Lo viste? Tocá «Entendido» para terminar.'}
            </p>
            <button type="button" className="sg-boton sg-boton-pg" disabled={guardando} onClick={entendido}>
              Entendido
            </button>
          </>
        )}
      </div>
    </MarcoLeccion>
  )
}

function Simulacion() {
  const { token } = useParams()
  const { inicial, ficha, error, noCargo, reintentar, administra, registrar } = useSimulacion(token)
  const [salio, setSalio] = useState(false)
  const escribio = useRef(false)

  const paso = !inicial ? 'cargando' : salio ? 'leccion' : pasoInicial(inicial)
  const enLaTrampa = paso === 'pagina'
  const tienda = esTienda(ficha?.categoria)
  const pagina = paginaTrampa(ficha ?? undefined)
  const titulo = { leccion: TITULO_LECCION, pagina: tienda ? MARCA_TIENDA : pagina.marca }[paso]

  useEffect(() => {
    if (titulo) document.title = titulo
  }, [titulo])

  useEffect(() => {
    if (!enLaTrampa) return undefined
    registrar('abrio')
    const dejarDeMirar = vigilarPersona(window, () => registrar('clic'))
    const dejarDeEsperar = vigilarVuelta(window, () => {
      if (escribio.current) return
      registrar('clic')
      setSalio(true)
    })
    return () => {
      dejarDeMirar()
      dejarDeEsperar()
    }
  }, [enLaTrampa, registrar])

  function pasarALaLeccion(evento, escrito) {
    registrar(evento, escrito)
    setSalio(true)
  }

  if (error) {
    return (
      <MarcoLeccion
        portada={
          <section className="lec-portada">
            <FaroPersonaje className="lec-faro" sinLuz animo="dudando" />
            <h1>{error}</h1>
            <Link to="/" className="sg-boton-sec">
              Ir a SafeGuard
            </Link>
          </section>
        }
      />
    )
  }

  if (noCargo) {
    return (
      <main className="trampa-espera" role="alert">
        <div className="trampa-reintento">
          <p>No pudimos cargar la página. Fijate si tenés conexión.</p>
          <button type="button" onClick={reintentar}>
            Probar de nuevo
          </button>
        </div>
      </main>
    )
  }

  if (paso === 'cargando') {
    return (
      <main className="trampa-espera" role="status">
        Cargando…
      </main>
    )
  }

  if (paso === 'reconocimiento') return <Navigate to={`/bien/${token}`} replace />

  return (
    <>
      {administra && <VistaDeAdministracion />}
      {paso === 'leccion' && <Leccion ficha={ficha} onEntendido={() => registrar('capacitacion')} />}
      {enLaTrampa && tienda && (
        <TiendaTrampa onPagar={() => pasarALaLeccion('datos')} onCancelar={() => pasarALaLeccion('clic')} />
      )}
      {enLaTrampa && !tienda && (
        <FormularioTrampa
          pagina={pagina}
          onEscribir={() => {
            escribio.current = true
          }}
          onEnviar={(escrito) => pasarALaLeccion('datos', escrito)}
          onCancelar={() => pasarALaLeccion('clic')}
        />
      )}
    </>
  )
}

export default Simulacion
