import { useEffect, useId, useLayoutEffect, useRef, useState } from 'react'
import { flushSync } from 'react-dom'
import { Link, useSearchParams } from 'react-router'
import { CheckCircle } from '@phosphor-icons/react/dist/csr/CheckCircle'
import { CreditCard } from '@phosphor-icons/react/dist/csr/CreditCard'
import { EnvelopeSimple } from '@phosphor-icons/react/dist/csr/EnvelopeSimple'
import { FloppyDisk } from '@phosphor-icons/react/dist/csr/FloppyDisk'
import { Pause } from '@phosphor-icons/react/dist/csr/Pause'
import { PauseCircle } from '@phosphor-icons/react/dist/csr/PauseCircle'
import { ShieldCheck } from '@phosphor-icons/react/dist/csr/ShieldCheck'
import { WhatsappLogo } from '@phosphor-icons/react/dist/csr/WhatsappLogo'
import { Campo } from '../components/FormEmpresa.jsx'
import IconoDuo from '../components/IconoDuo.jsx'
import Marco from '../components/Marco.jsx'
import { vigilarCaja } from '../lib/cajaALaVista.js'
import { diasDelPiloto, HITOS_DEL_PILOTO } from '../lib/calendarioPiloto.js'
import { enlaceCorreo, enlaceWhatsapp, hayWhatsapp } from '../lib/contacto.js'
import { rutaEnApp } from '../lib/esAppNativa.js'
import { mostrarEntero } from '../lib/irAlLugar.js'
import { DIAS_DE_PILOTO, PEDIDO_VACIO, PERSONAS_DE_PILOTO, TIPOS_DE_PEDIDO } from '../lib/pedidoPiloto.js'
import { completarConLaCuenta, pedidoPorMensaje, pedirPiloto } from '../lib/pedirPiloto.js'
import { formatoUsd, leerPersonas, MINIMO_USD, precioPhishguard } from '../lib/precioPhishguard.js'
import { supabase } from '../lib/supabase.js'
import { useMembresia } from '../lib/useMembresia.js'
import { useSesion } from '../lib/useSesion.js'
import './Piloto.css'

const CONVENIO = '/convenio-piloto-safeguard.pdf'

const DESPUES = [
  {
    icono: PauseCircle,
    titulo: 'Las campañas quedan en pausa',
    texto: 'No salen simulaciones nuevas, pero seguís viendo el tablero, los informes y tu equipo.',
  },
  {
    icono: CreditCard,
    titulo: 'Nada se cobra solo',
    texto: 'El piloto no pide tarjeta, así que no hay nada que cancelar.',
  },
  {
    icono: FloppyDisk,
    titulo: 'Tus resultados no se borran ese día',
    texto: 'Si decidís no seguir, los datos se borran en el plazo que fija el convenio.',
  },
]

function invocar(datos) {
  return supabase.functions.invoke('phishguard-pedir-piloto', { body: datos })
}

function pedidoInicial(usuario, personas) {
  const meta = usuario?.user_metadata ?? {}
  return {
    ...PEDIDO_VACIO,
    sitio: '',
    personas: personas ? String(personas) : '',
    nombre: String(meta.full_name || meta.name || '').trim(),
    correo: usuario?.email ?? '',
  }
}

function PedidoMandado({ correo, conCuenta }) {
  const titulo = useRef(null)

  useEffect(() => {
    titulo.current?.focus()
  }, [])

  return (
    <section className="pil-tarjeta pil-mandado">
      <IconoDuo icono={CheckCircle} tono="verde" tamano="grande" />
      <h2 ref={titulo} tabIndex={-1}>
        Nos llegó tu pedido
      </h2>
      <p>
        Te respondemos a <strong>{correo}</strong> en 2 días hábiles. Si no ves el correo, fijate en spam.
      </p>
      <p>Mientras tanto, podés adelantar esto:</p>
      <div className="pil-botones">
        {conCuenta ? null : (
          <Link className="sg-boton sg-boton-pg" to="/ingresar?crear=1">
            Crear tu cuenta
          </Link>
        )}
        <a className={conCuenta ? 'sg-boton sg-boton-pg' : 'sg-boton-sec'} href={CONVENIO} target="_blank" rel="noreferrer">
          Leer el convenio
        </a>
      </div>
      {conCuenta ? null : <p className="pil-chico">Creala con ese mismo correo: es la que habilitamos para el piloto.</p>}
    </section>
  )
}

function YaTiene() {
  return (
    <section className="pil-tarjeta pil-mandado">
      <IconoDuo icono={ShieldCheck} tono="pg" tamano="grande" />
      <h2>Tu cuenta ya tiene PhishGuard</h2>
      <p>El piloto es para organizaciones que todavía no lo usan. El tuyo lo ves y lo pagás desde el panel.</p>
      <div className="pil-botones">
        <Link className="sg-boton sg-boton-pg" to={rutaEnApp('/panel?app=phishguard')}>
          Ir a PhishGuard
        </Link>
        <Link className="sg-boton-sec" to={rutaEnApp('/panel/empresa')}>
          Ver tu plan
        </Link>
      </div>
    </section>
  )
}

function NoSalio({ texto, datos }) {
  const mensaje = pedidoPorMensaje(datos)
  const caja = useRef(null)

  useEffect(() => {
    mostrarEntero(caja.current, window)
  }, [])

  return (
    <div ref={caja} className="pil-fallo a-la-vista" role="alert">
      <p>
        <strong>{texto}</strong> Mandanos lo mismo por otro lado: ya está escrito.
      </p>
      <div className="pil-botones">
        {hayWhatsapp() ? (
          <a className="sg-boton-sec sg-boton-chico" href={enlaceWhatsapp(mensaje)} target="_blank" rel="noreferrer">
            <WhatsappLogo weight="bold" aria-hidden="true" />
            Por WhatsApp
          </a>
        ) : null}
        <a className="sg-boton-sec sg-boton-chico" href={enlaceCorreo('Piloto de PhishGuard', undefined, mensaje)}>
          <EnvelopeSimple weight="bold" aria-hidden="true" />
          Por correo
        </a>
      </div>
    </div>
  )
}

function FormPiloto({ inicial, conCuenta }) {
  const id = useId()
  const formulario = useRef(null)
  const [pedido, setPedido] = useState(inicial)
  const [cuenta, setCuenta] = useState(inicial.correo)
  const [errores, setErrores] = useState({})
  const [enviando, setEnviando] = useState(false)
  const [respuesta, setRespuesta] = useState(null)
  const muchas = (leerPersonas(pedido.personas) ?? 0) > PERSONAS_DE_PILOTO

  if (cuenta !== inicial.correo) {
    setCuenta(inicial.correo)
    setPedido((antes) => completarConLaCuenta(antes, inicial))
  }

  useLayoutEffect(() => vigilarCaja(formulario.current), [])

  function escribir(campo, valor) {
    setPedido((antes) => ({ ...antes, [campo]: valor }))
    if (errores[campo]) setErrores((antes) => ({ ...antes, [campo]: undefined }))
  }

  function propiedades(campo, conAyuda = false) {
    const clave = `${id}-${campo}`
    return {
      id: clave,
      value: pedido[campo],
      onChange: (evento) => escribir(campo, evento.target.value),
      'aria-invalid': errores[campo] ? true : undefined,
      'aria-describedby': errores[campo] ? `${clave}-error` : conAyuda ? `${clave}-ayuda` : undefined,
    }
  }

  async function mandar(evento) {
    evento.preventDefault()
    if (enviando) return
    setEnviando(true)
    setRespuesta(null)
    const resultado = await pedirPiloto(invocar, pedido)
    flushSync(() => {
      setEnviando(false)
      setErrores(resultado.errores)
      setRespuesta(resultado)
    })
    if (resultado.estado === 'revisar') formulario.current?.querySelector('[aria-invalid="true"]')?.focus()
  }

  if (respuesta?.estado === 'mandado') return <PedidoMandado correo={respuesta.datos.correo} conCuenta={conCuenta} />

  return (
    <form className="pil-tarjeta pil-form" onSubmit={mandar} noValidate ref={formulario} aria-labelledby={`${id}-titulo`}>
      <h2 id={`${id}-titulo`}>Contanos de tu organización</h2>

      <Campo id={`${id}-organizacion`} etiqueta="Nombre de la organización" error={errores.organizacion}>
        <input {...propiedades('organizacion')} type="text" autoComplete="organization" maxLength={120} required />
      </Campo>

      <fieldset className="pil-tipo" aria-describedby={errores.tipo ? `${id}-tipo-error` : undefined}>
        <legend>Tipo de organización</legend>
        <div className="pil-tipo-opciones">
          {TIPOS_DE_PEDIDO.map(([clave, nombre]) => (
            <label key={clave}>
              <input
                type="radio"
                name={`${id}-tipo`}
                value={clave}
                checked={pedido.tipo === clave}
                onChange={() => escribir('tipo', clave)}
                aria-invalid={errores.tipo ? true : undefined}
                required
              />
              <span>{nombre}</span>
            </label>
          ))}
        </div>
        {errores.tipo ? (
          <span className="form-empresa-mensaje" id={`${id}-tipo-error`} role="alert">
            {errores.tipo}
          </span>
        ) : null}
      </fieldset>

      <Campo
        id={`${id}-personas`}
        etiqueta="Cuántas personas son"
        ayuda={
          muchas
            ? `El piloto cubre hasta ${PERSONAS_DE_PILOTO}: podés empezar con un área y sumar al resto después.`
            : `El piloto cubre hasta ${PERSONAS_DE_PILOTO} personas.`
        }
        error={errores.personas}
      >
        <input {...propiedades('personas', true)} type="text" inputMode="numeric" maxLength={6} required />
      </Campo>

      <div className="pil-dos">
        <Campo id={`${id}-nombre`} etiqueta="Tu nombre y apellido" error={errores.nombre}>
          <input {...propiedades('nombre')} type="text" autoComplete="name" maxLength={120} required />
        </Campo>
        <Campo id={`${id}-telefono`} etiqueta="Teléfono (opcional)" error={errores.telefono}>
          <input {...propiedades('telefono')} type="tel" autoComplete="tel" maxLength={25} />
        </Campo>
      </div>

      <Campo
        id={`${id}-correo`}
        etiqueta="Tu correo"
        ayuda={
          conCuenta
            ? 'Es el de tu cuenta de SafeGuard, la que habilitamos para el piloto.'
            : 'Usá el mismo para crear tu cuenta de SafeGuard: es la que habilitamos.'
        }
        error={errores.correo}
      >
        <input {...propiedades('correo', true)} type="email" autoComplete="email" maxLength={254} required />
      </Campo>

      <Campo id={`${id}-mensaje`} etiqueta="Algo que quieras contarnos (opcional)" error={errores.mensaje}>
        <textarea {...propiedades('mensaje')} rows={3} maxLength={800} />
      </Campo>

      <div className="pil-trampa" aria-hidden="true">
        <label htmlFor={`${id}-sitio`}>No completes este campo</label>
        <input {...propiedades('sitio')} type="text" tabIndex={-1} autoComplete="off" />
      </div>

      <button type="submit" className="sg-boton sg-boton-pg pil-mandar" aria-busy={enviando || undefined} disabled={enviando}>
        {enviando ? 'Mandando tu pedido…' : 'Pedir el piloto'}
      </button>
      {respuesta?.estado === 'fallo' ? <NoSalio texto={respuesta.texto} datos={respuesta.datos} /> : null}
      <p className="pil-chico">
        Usamos estos datos solo para responderte. Te lo contamos en <Link to="/privacidad">Privacidad</Link>.
      </p>
    </form>
  )
}

function Calendario() {
  return (
    <div className="pil-cal">
      <ol className="pil-cal-hitos" role="list">
        {HITOS_DEL_PILOTO.map((hito) => (
          <li key={hito.dia} className={`pil-hito pil-hito-${hito.tipo}`} style={{ '--dia': hito.dia }}>
            <span className="pil-hito-dia">Día {hito.dia}</span>
            <strong>{hito.titulo}</strong>
            <span>{hito.texto}</span>
          </li>
        ))}
      </ol>
      <div className="pil-cal-dias" aria-hidden="true">
        {diasDelPiloto().map(({ dia, tipo, espera }) => (
          <span key={dia} className={tipo ? `pil-dia pil-dia-${tipo}` : espera ? 'pil-dia pil-dia-espera' : 'pil-dia'}>
            {tipo === 'final' ? <Pause weight="fill" /> : tipo ? dia : null}
          </span>
        ))}
      </div>
    </div>
  )
}

function Piloto() {
  const { sesion } = useSesion()
  const { pertenece } = useMembresia()
  const [params] = useSearchParams()
  const pedidas = leerPersonas(params.get('personas'))
  const usuario = sesion?.user ?? null
  const precio = precioPhishguard(PERSONAS_DE_PILOTO)

  return (
    <Marco interior>
      <div className="pil">
        <section className="pil-hero" aria-labelledby="pil-titulo">
          <div className="pil-ancho pil-hero-cuerpo">
            <div className="pil-hero-texto">
              <h1 id="pil-titulo">Probá PhishGuard {DIAS_DE_PILOTO} días gratis con tu equipo</h1>
              <p className="pil-sub">
                Para hasta {PERSONAS_DE_PILOTO} personas de tu empresa, colegio u organización, sin pagar nada. Pedilo
                desde acá y te respondemos por correo en 2 días hábiles.
              </p>
            </div>
            {pertenece ? (
              <YaTiene />
            ) : (
              <FormPiloto inicial={pedidoInicial(usuario, pedidas)} conCuenta={Boolean(usuario)} />
            )}
            <div className="pil-arranque">
              <h2>Qué pasa después de pedirlo</h2>
              <ol className="pil-pasos">
                <li>
                  <strong>Te escribimos</strong>
                  <span>Para sacarte dudas y acordar cuándo empezar.</span>
                </li>
                <li>
                  <strong>Firmamos el convenio</strong>
                  <span>
                    Dice qué pasa con los datos y que nadie recibe una sanción por caer.{' '}
                    <a href={CONVENIO} target="_blank" rel="noreferrer">
                      Leé el modelo (PDF)
                    </a>
                  </span>
                </li>
                <li>
                  <strong>Habilitamos tu cuenta</strong>
                  <span>La creás gratis en SafeGuard, con el mismo correo del pedido.</span>
                </li>
                <li>
                  <strong>Cargás a tu equipo y mandás la primera simulación</strong>
                  <span>
                    La <Link to="/guia">guía</Link> te lleva paso a paso.
                  </span>
                </li>
              </ol>
            </div>
          </div>
        </section>

        <section className="pil-seccion pil-seccion-alterna" aria-labelledby="pil-dias-titulo">
          <div className="pil-ancho">
            <h2 id="pil-dias-titulo" className="pil-titulo">
              Lo que entra en {DIAS_DE_PILOTO} días
            </h2>
            <p className="pil-bajada">Un ejemplo con dos simulaciones. Vos elegís cuándo sale cada una y con qué mensaje.</p>
            <Calendario />
          </div>
        </section>

        <section className="pil-seccion" aria-labelledby="pil-despues-titulo">
          <div className="pil-ancho pil-despues">
            <div>
              <h2 id="pil-despues-titulo" className="pil-titulo">
                Y cuando termina
              </h2>
              <p className="pil-bajada">
                Si querés seguir, pagás un mes: para {PERSONAS_DE_PILOTO} personas son {formatoUsd(precio.totalUsd)} y el
                mínimo es {formatoUsd(MINIMO_USD)}. Sin suscripción.
              </p>
              <div className="pil-botones">
                <Link className="sg-boton-sec" to="/empresas#precios">
                  Ver los precios
                </Link>
                <Link className="sg-enlace" to="/adquirir">
                  Ya tengo un piloto y quiero pagar
                </Link>
              </div>
            </div>
            <ul className="pil-despues-lista">
              {DESPUES.map((punto) => (
                <li key={punto.titulo}>
                  <IconoDuo icono={punto.icono} tono="pg" />
                  <div>
                    <h3>{punto.titulo}</h3>
                    <p>{punto.texto}</p>
                  </div>
                </li>
              ))}
            </ul>
          </div>
        </section>
      </div>
    </Marco>
  )
}

export default Piloto
