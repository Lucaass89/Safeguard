import { ArrowRight } from '@phosphor-icons/react/dist/csr/ArrowRight'
import { BellRinging } from '@phosphor-icons/react/dist/csr/BellRinging'
import { CheckCircle } from '@phosphor-icons/react/dist/csr/CheckCircle'
import { DownloadSimple } from '@phosphor-icons/react/dist/csr/DownloadSimple'
import { Fire } from '@phosphor-icons/react/dist/csr/Fire'
import { LinkSimple } from '@phosphor-icons/react/dist/csr/LinkSimple'
import { Megaphone } from '@phosphor-icons/react/dist/csr/Megaphone'
import { ShieldCheck } from '@phosphor-icons/react/dist/csr/ShieldCheck'
import { WarningOctagon } from '@phosphor-icons/react/dist/csr/WarningOctagon'
import { useEffect, useRef, useState } from 'react'
import { Link, useLocation, useNavigate } from 'react-router'
import { BotonActualizar } from '../components/ActualizarApp.jsx'
import { Paisaje } from '../components/Paisaje.jsx'
import { Marcado, Mensaje, Notas } from '../components/CarruselEstafas.jsx'
import IconoDuo from '../components/IconoDuo.jsx'
import { CartelQr, DibujoQr, DibujoRevisar, MiniaturaLeccion, Salvavidas } from '../components/Ilustraciones.jsx'
import { noSaludar } from '../lib/bienvenida.js'
import { textoCompartido } from '../lib/compartido.js'
import { consejoDelDia } from '../lib/consejoDelDia.js'
import { registrarRespuesta } from '../lib/entrenamiento.js'
import { versionApp } from '../lib/esAppNativa.js'
import { dibujoDelMensaje, elegirMensaje, fraseDelResultado, marcarVisto, safelinkDelMensaje } from '../lib/estafaOReal.js'
import { edicionVigente, fechaLegible } from '../lib/estafasSemana.js'
import { guardarJson, leerJson } from '../lib/guardadoLocal.js'
import { mostrarEntero } from '../lib/irAlLugar.js'
import { leerVistas, marcarVista, ordenarLecciones } from '../lib/lecciones.js'
import { SITUACIONES } from '../lib/mePaso.js'
import { cerrarNovedad, leerCerradas, NOVEDADES, novedadesPendientes } from '../lib/novedades.js'
import { comoLlega, dibujoDeEstafa } from '../lib/ojoHoy.js'
import { olvidarCopiado, usePortapapeles } from '../lib/portapapeles.js'
import { guardarRacha, leerRacha, siguienteRacha, textoRacha } from '../lib/racha.js'
import { equipoDeHoy } from '../lib/resumenPhishguard.js'
import { dejarParaRevisar } from '../lib/revisionPendiente.js'
import { momentoDelDia, saludoPara } from '../lib/saludo.js'
import { activarAvisos, apagarAvisos, appParaAvisos, useAvisos } from '../lib/useAvisos.js'
import { useActualizacion } from '../lib/useActualizacion.js'
import { useAhora } from '../lib/useAhora.js'
import { useAtras } from '../lib/useAtras.js'
import { useCampanas } from '../lib/useCampanas.js'
import { esAdministrador, useMembresia } from '../lib/useMembresia.js'
import { useSesion } from '../lib/useSesion.js'
import './Inicio.css'

function Cerrar() {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" aria-hidden="true">
      <path d="m6 6 12 12M18 6 6 18" />
    </svg>
  )
}

function Dialogo({ abierto, titulo, onCerrar, children }) {
  const ref = useRef(null)

  useAtras(abierto, onCerrar)

  useEffect(() => {
    const dialogo = ref.current
    if (!dialogo) return
    if (abierto && !dialogo.open) dialogo.showModal?.()
    if (!abierto && dialogo.open) dialogo.close()
  }, [abierto])

  return (
    <dialog ref={ref} className="inicio-dialogo" aria-label={titulo} onClose={onCerrar}>
      <div className="inicio-dialogo-cabeza">
        <h2>{titulo}</h2>
        <button type="button" className="inicio-dialogo-cerrar" aria-label="Cerrar" onClick={onCerrar}>
          <Cerrar />
        </button>
      </div>
      {abierto ? children : null}
    </dialog>
  )
}

function Escena({ usuario, hora }) {
  const momento = momentoDelDia(hora)

  return (
    <header className={`inicio-escena bienvenida-cielo-${momento}`}>
      <Paisaje momento={momento} />
      <h1 className="inicio-escena-saludo">{saludoPara(usuario, hora)}</h1>
      <p className="inicio-escena-globo">
        <strong>¿Te llegó algo raro?</strong> Mostrámelo antes de tocarlo.
      </p>
    </header>
  )
}

function Atajos() {
  return (
    <div className="inicio-atajos">
      <Link className="inicio-atajo inicio-atajo-principal" to="/safelink">
        <DibujoRevisar />
        <span>Revisar un mensaje o enlace</span>
      </Link>
      <Link className="inicio-atajo" to="/safelink/qr">
        <DibujoQr />
        <span>Leer un código QR</span>
      </Link>
    </div>
  )
}

function OjoHoy({ edicion, hoy }) {
  const estafa = edicion?.estafas[0] ?? consejoDelDia(hoy)
  const otras = edicion ? edicion.estafas.length - 1 : 0
  const { ejemplo, marcado } = dibujoDeEstafa(estafa)
  const sinMarcas = marcado.notas.length === 0

  return (
    <section className="inicio-ojo" aria-labelledby="inicio-ojo-titulo">
      <p className="inicio-ojo-ceja">
        <span className="inicio-ojo-pastilla">
          <WarningOctagon weight="fill" aria-hidden="true" />
          Ojo hoy
        </span>
        <span>{comoLlega(estafa.canal)}</span>
      </p>
      <h2 id="inicio-ojo-titulo">{estafa.titulo}</h2>
      <div className="carrusel inicio-dibujo">
        {ejemplo.tipo === 'cartel' ? (
          <CartelQr>
            <Marcado partes={marcado.mensaje} />
          </CartelQr>
        ) : (
          <Mensaje ejemplo={ejemplo} marcas={marcado} />
        )}
        <Notas notas={marcado.notas} />
      </div>
      {sinMarcas ? (
        <ul className="inicio-ojo-mirar">
          {estafa.mirar.slice(0, 2).map((punto) => (
            <li key={punto}>{punto}</li>
          ))}
        </ul>
      ) : null}
      {otras > 0 ? (
        <a className="inicio-ojo-mas" href="#inicio-estafas">
          Ver las otras {otras} de la semana
          <ArrowRight weight="bold" aria-hidden="true" />
        </a>
      ) : null}
    </section>
  )
}

function MePaso() {
  const [abierto, setAbierto] = useState(false)
  const [elegida, setElegida] = useState(null)

  function cerrar() {
    setAbierto(false)
    setElegida(null)
  }

  return (
    <>
      <button type="button" className="inicio-mepaso" onClick={() => setAbierto(true)}>
        <Salvavidas className="inicio-mepaso-dibujo" />
        <span className="inicio-mepaso-texto">
          <strong>¿Te pasó algo?</strong>
          <span>Si tocaste un enlace o pasaste datos, te decimos qué hacer.</span>
        </span>
        <ArrowRight className="inicio-mepaso-ir" weight="bold" aria-hidden="true" />
      </button>
      <Dialogo abierto={abierto} titulo={elegida ? elegida.titulo : '¿Qué pasó?'} onCerrar={cerrar}>
        {elegida ? (
          <div className="inicio-mepaso-pasos">
            <ol>
              {elegida.pasos.map((paso) => (
                <li key={paso}>{paso}</li>
              ))}
            </ol>
            <p className="inicio-mepaso-calma">Le pasa a mucha gente. Lo importante es moverse rápido.</p>
            <button type="button" className="inicio-dialogo-secundario" onClick={() => setElegida(null)}>
              Me pasó otra cosa
            </button>
          </div>
        ) : (
          <ul className="inicio-mepaso-opciones">
            {SITUACIONES.map((item) => (
              <li key={item.id}>
                <button type="button" onClick={() => setElegida(item)}>
                  {item.titulo}
                  <ArrowRight weight="bold" aria-hidden="true" />
                </button>
              </li>
            ))}
          </ul>
        )}
      </Dialogo>
    </>
  )
}

function Lecciones({ vistas, onVista }) {
  const [abierta, setAbierta] = useState(null)
  const [parte, setParte] = useState(0)
  const lista = ordenarLecciones(vistas)
  const avance = lista.length ? Math.min(1, vistas.length / lista.length) : 0

  function abrir(leccion) {
    setAbierta(leccion)
    setParte(0)
  }

  function cerrar() {
    setAbierta(null)
  }

  const ultima = abierta && parte === abierta.partes.length - 1

  return (
    <section className="inicio-lecciones" aria-labelledby="inicio-lecciones-titulo">
      <div className="inicio-lista-cabeza">
        <h2 id="inicio-lecciones-titulo">Aprendé en 1 minuto</h2>
        <span className="inicio-lista-cuenta">
          {vistas.length} de {lista.length}
        </span>
      </div>
      <span className="inicio-progreso" aria-hidden="true">
        <i style={{ width: `${avance * 100}%` }} />
      </span>
      <ul className="inicio-lecciones-lista">
        {lista.map((leccion) => {
          const vista = vistas.includes(leccion.id)
          return (
            <li key={leccion.id}>
              <button
                type="button"
                className={vista ? 'inicio-leccion inicio-leccion-vista' : 'inicio-leccion'}
                onClick={() => abrir(leccion)}
              >
                <MiniaturaLeccion id={leccion.id} className="inicio-leccion-miniatura" />
                <span className="inicio-leccion-texto">
                  <strong>{leccion.titulo}</strong>
                  <span>{vista ? 'Ya la viste' : '1 minuto'}</span>
                </span>
                {vista ? (
                  <CheckCircle className="inicio-leccion-hecha" weight="fill" aria-hidden="true" />
                ) : (
                  <ArrowRight className="inicio-leccion-ir" weight="bold" aria-hidden="true" />
                )}
              </button>
            </li>
          )
        })}
      </ul>
      <Dialogo abierto={Boolean(abierta)} titulo={abierta?.titulo ?? ''} onCerrar={cerrar}>
        {abierta ? (
          <div className="inicio-leccion-cuerpo">
            <MiniaturaLeccion id={abierta.id} className="inicio-leccion-portada" />
            <p className="inicio-leccion-parte" aria-live="polite">
              {abierta.partes[parte]}
            </p>
            <div className="inicio-leccion-puntos" aria-hidden="true">
              {abierta.partes.map((texto, indice) => (
                <i key={texto} className={indice === parte ? 'inicio-punto-activo' : undefined} />
              ))}
            </div>
            <div className="inicio-leccion-acciones">
              {parte > 0 ? (
                <button type="button" className="inicio-dialogo-secundario" onClick={() => setParte(parte - 1)}>
                  Atrás
                </button>
              ) : (
                <span />
              )}
              <button
                type="button"
                className="inicio-dialogo-principal"
                onClick={() => {
                  if (!ultima) {
                    setParte(parte + 1)
                    return
                  }
                  onVista(abierta.id)
                  cerrar()
                }}
              >
                {ultima ? 'Listo' : 'Siguiente'}
              </button>
            </div>
          </div>
        ) : null}
      </Dialogo>
    </section>
  )
}

function TarjetaEstafas({ edicion }) {
  return (
    <section className="inicio-estafas" id="inicio-estafas" aria-labelledby="inicio-estafas-titulo">
      <div className="inicio-estafas-cabeza">
        <h2 id="inicio-estafas-titulo">Estafas de la semana</h2>
        <p>
          En Argentina · Actualizado el <time dateTime={edicion.fecha}>{fechaLegible(edicion.fecha)}</time>
        </p>
      </div>
      <ul className="inicio-estafas-lista">
        {edicion.estafas.map((estafa) => (
          <li key={estafa.id} className="inicio-estafa">
            <details>
              <summary>
                <span className="inicio-estafa-quien">
                  {estafa.quien} · {estafa.canal}
                </span>
                <strong>{estafa.titulo}</strong>
              </summary>
              <div className="inicio-estafa-cuerpo">
                <p className="inicio-estafa-etiqueta">Mensaje de ejemplo</p>
                <blockquote className="inicio-estafa-ejemplo">{estafa.ejemplo}</blockquote>
                <p className="inicio-estafa-etiqueta">Qué mirar</p>
                <ul className="inicio-estafa-mirar">
                  {estafa.mirar.map((punto) => (
                    <li key={punto}>{punto}</li>
                  ))}
                </ul>
              </div>
            </details>
            <p className="inicio-estafa-fuente">
              Fuente:{' '}
              <a href={estafa.fuente.url} target="_blank" rel="noopener noreferrer">
                {estafa.fuente.nombre}
              </a>
              , <time dateTime={estafa.fuente.fecha}>{fechaLegible(estafa.fuente.fecha)}</time>
            </p>
          </li>
        ))}
      </ul>
      {versionApp() >= 2 ? (
        <p className="inicio-estafas-nota">
          ¿Te llegó uno parecido? En WhatsApp, mantené apretado el mensaje y tocá ⋮ → Compartir → SafeGuard.
        </p>
      ) : null}
    </section>
  )
}

function EstafaOReal({ racha, onRacha }) {
  const [mensaje, setMensaje] = useState(() => elegirMensaje())
  const [acerto, setAcerto] = useState(null)
  const [foco, setFoco] = useState(null)
  const respuesta = useRef(null)
  const explicacion = useRef(null)
  const primerBoton = useRef(null)
  const respondio = acerto !== null
  const safelink = respondio ? safelinkDelMensaje(mensaje) : null
  const { ejemplo, marcado } = dibujoDelMensaje(mensaje, respondio)
  const rachaTexto = textoRacha(racha)

  useEffect(() => {
    if (foco === 'explicacion' && respuesta.current) {
      explicacion.current?.focus({ preventScroll: true })
      mostrarEntero(respuesta.current, window)
    }
    if (foco === 'pregunta') {
      primerBoton.current?.focus({ preventScroll: true })
      primerBoton.current?.closest('.inicio-juego').scrollIntoView({ block: 'start' })
    }
  }, [foco, mensaje.id])

  function responder(dijoEstafa) {
    if (respondio) return
    const bien = dijoEstafa === mensaje.estafa
    const nueva = siguienteRacha(racha, bien)
    onRacha(nueva)
    setAcerto(bien)
    setFoco('explicacion')
    marcarVisto(mensaje.id)
    registrarRespuesta(mensaje.id, bien)
  }

  function otro() {
    setMensaje(elegirMensaje(undefined, mensaje.id))
    setAcerto(null)
    setFoco('pregunta')
  }

  const resultado = fraseDelResultado(mensaje.estafa, acerto)

  return (
    <section className="inicio-juego" aria-labelledby="inicio-juego-titulo">
      <div className="inicio-juego-cabeza">
        <div>
          <h2 id="inicio-juego-titulo">¿Estafa o real?</h2>
          <p>Mirá el mensaje y elegí.</p>
        </div>
        {rachaTexto ? (
          <p className={racha.racha > 0 ? 'inicio-juego-racha inicio-juego-racha-viva' : 'inicio-juego-racha'}>
            <Fire weight="duotone" aria-hidden="true" />
            {rachaTexto}
          </p>
        ) : null}
      </div>
      <div key={mensaje.id} className="carrusel inicio-dibujo">
        <Mensaje ejemplo={ejemplo} marcas={marcado} />
        {respondio ? <Notas notas={marcado.notas} /> : null}
      </div>
      {respondio ? (
        <div ref={respuesta} className="inicio-juego-respuesta">
          <div
            className={`inicio-juego-explicacion inicio-juego-${mensaje.estafa ? 'estafa' : 'real'} ${acerto ? 'inicio-juego-acerto' : 'inicio-juego-erro'}`}
          >
            <div className="inicio-juego-veredicto">
              {mensaje.estafa ? (
                <WarningOctagon weight="duotone" aria-hidden="true" />
              ) : (
                <ShieldCheck weight="duotone" aria-hidden="true" />
              )}
              <h3 ref={explicacion} tabIndex={-1}>
                {resultado}
              </h3>
            </div>
            <p className="inicio-juego-leccion">{mensaje.leccion.titulo}</p>
            <p>{mensaje.leccion.cuerpo}</p>
            {safelink ? (
              <p className="inicio-juego-safelink">
                SafeLink marca <span className="inicio-juego-enlace">{mensaje.enlace}</span> como{' '}
                <strong>{safelink.titulo}</strong>. {safelink.motivo}
              </p>
            ) : null}
            <button type="button" className="inicio-juego-otro" onClick={otro}>
              Otro mensaje
              <ArrowRight weight="bold" aria-hidden="true" />
            </button>
          </div>
        </div>
      ) : (
        <div className="inicio-juego-botones" role="group" aria-labelledby="inicio-juego-titulo">
          <button
            ref={primerBoton}
            type="button"
            className="inicio-juego-boton inicio-juego-boton-estafa"
            onClick={() => responder(true)}
          >
            <WarningOctagon weight="duotone" aria-hidden="true" />
            Es una estafa
          </button>
          <button type="button" className="inicio-juego-boton inicio-juego-boton-real" onClick={() => responder(false)}>
            <ShieldCheck weight="duotone" aria-hidden="true" />
            Es real
          </button>
        </div>
      )}
    </section>
  )
}

function Anillo({ porcentaje }) {
  const largo = 2 * Math.PI * 26
  const lleno = (Math.min(Math.max(porcentaje, 0), 100) / 100) * largo
  return (
    <span className="inicio-equipo-anillo" aria-hidden="true">
      <svg viewBox="0 0 64 64">
        <circle cx="32" cy="32" r="26" className="inicio-equipo-pista" />
        <circle
          cx="32"
          cy="32"
          r="26"
          className="inicio-equipo-lleno"
          strokeDasharray={`${lleno} ${largo}`}
          transform="rotate(-90 32 32)"
        />
      </svg>
      <strong>{porcentaje}%</strong>
    </span>
  )
}

function TarjetaEquipo() {
  const { sesion } = useSesion()
  const membresia = useMembresia()
  const admin = Boolean(sesion) && !membresia.cargando && esAdministrador(membresia.rol)
  const { campanas } = useCampanas(admin ? membresia.organizacionId : null)
  const equipo = equipoDeHoy(campanas)

  if (!equipo) return null

  const { porcentaje, explicacion, cambio } = equipo

  return (
    <Link className="inicio-equipo-tarjeta" to="/phishguard">
      <Anillo porcentaje={porcentaje} />
      <span className="inicio-equipo-texto">
        <strong>Tu equipo</strong>
        <span>{porcentaje} % cayó en la última campaña</span>
        {explicacion ? <span>{explicacion}</span> : null}
        {cambio ? <span className="inicio-equipo-tendencia">{cambio.texto}</span> : null}
      </span>
      <ArrowRight className="inicio-equipo-ir" weight="bold" aria-hidden="true" />
    </Link>
  )
}

function Novedades() {
  const [cerradas, setCerradas] = useState(() => leerCerradas())
  const pendientes = novedadesPendientes(NOVEDADES, cerradas)
  if (pendientes.length === 0) return null

  return (
    <section className="inicio-novedades" aria-labelledby="inicio-novedades-titulo">
      <h2 id="inicio-novedades-titulo">Novedades de SafeGuard</h2>
      <ul>
        {pendientes.map((item) => (
          <li key={item.id} className="inicio-novedad">
            <IconoDuo icono={Megaphone} tamano="chico" />
            <div>
              <strong>{item.titulo}</strong>
              <p>{item.texto}</p>
            </div>
            <button
              type="button"
              className="inicio-oferta-no"
              aria-label={`Cerrar la novedad: ${item.titulo}`}
              onClick={() => setCerradas(cerrarNovedad(cerradas, item.id))}
            >
              <Cerrar />
            </button>
          </li>
        ))}
      </ul>
    </section>
  )
}

function OfertaActualizar() {
  const { ultima, hayNueva, puedeBajarla } = useActualizacion()
  const [cerrada, setCerrada] = useState(() => leerJson('sg-actualizacion-cerrada', null))
  if (!ultima || (!hayNueva && !puedeBajarla) || cerrada === ultima.nombre) return null

  return (
    <section className="inicio-oferta inicio-actualizar" aria-labelledby="inicio-actualizar-titulo">
      <IconoDuo icono={DownloadSimple} className="inicio-oferta-icono" />
      <div className="inicio-oferta-texto">
        <h2 id="inicio-actualizar-titulo">
          {puedeBajarla ? 'Bajá la app de Android' : `Hay una versión nueva de la app (${ultima.nombre})`}
        </h2>
        <p>
          {puedeBajarla
            ? 'Estás usando la app web. La de Android suma los avisos al celular.'
            : ultima.novedades || 'Trae mejoras y arreglos.'}
        </p>
        <BotonActualizar ultima={ultima} nueva={puedeBajarla} className="inicio-actualizar-boton" />
      </div>
      <button
        type="button"
        className="inicio-oferta-no"
        aria-label="Ahora no"
        onClick={() => {
          guardarJson('sg-actualizacion-cerrada', ultima.nombre)
          setCerrada(ultima.nombre)
        }}
      >
        <Cerrar />
      </button>
    </section>
  )
}

function OfertaAvisos() {
  const avisos = useAvisos()
  const app = appParaAvisos()
  if (app !== 'lista' || avisos.decidido) return null

  return (
    <section className="inicio-oferta" aria-labelledby="inicio-avisos-titulo">
      <IconoDuo icono={BellRinging} className="inicio-oferta-icono" />
      <div className="inicio-oferta-texto">
        <h2 id="inicio-avisos-titulo">¿Te avisamos al celular?</h2>
        <p>Estafas nuevas, mantenimientos y avisos de tu equipo.</p>
      </div>
      <button type="button" className="inicio-oferta-si" onClick={() => activarAvisos({})}>
        Activar
      </button>
      <button type="button" className="inicio-oferta-no" aria-label="Ahora no" onClick={apagarAvisos}>
        <Cerrar />
      </button>
    </section>
  )
}

function OfertaCopiado({ enlace }) {
  return (
    <section className="inicio-oferta" aria-labelledby="inicio-copiado-titulo">
      <IconoDuo icono={LinkSimple} className="inicio-oferta-icono" />
      <div className="inicio-oferta-texto">
        <h2 id="inicio-copiado-titulo">Copiaste un enlace</h2>
        <p className="inicio-copiado-enlace">{enlace}</p>
      </div>
      <Link
        className="inicio-oferta-si"
        to={`/safelink?compartido=${encodeURIComponent(enlace)}`}
        onClick={olvidarCopiado}
      >
        Revisarlo
      </Link>
      <button type="button" className="inicio-oferta-no" aria-label="No, gracias" onClick={olvidarCopiado}>
        <Cerrar />
      </button>
    </section>
  )
}

function Inicio() {
  const { sesion } = useSesion()
  const navegar = useNavigate()
  const compartido = textoCompartido(useLocation())
  const portapapeles = usePortapapeles()
  const ahora = useAhora()
  const estafas = edicionVigente(undefined, ahora)
  const [racha, setRacha] = useState(() => leerRacha())
  const [vistas, setVistas] = useState(() => leerVistas())

  useEffect(() => {
    if (!compartido) return
    noSaludar()
    dejarParaRevisar({ texto: compartido })
    navegar('/safelink', { replace: true })
  }, [compartido, navegar])

  if (compartido) return null

  function cambiarRacha(nueva) {
    setRacha(nueva)
    guardarRacha(nueva)
  }

  return (
    <div className="inicio">
      <Escena usuario={sesion?.user} hora={ahora.getHours()} />
      <Atajos />
      {portapapeles.enlace ? <OfertaCopiado enlace={portapapeles.enlace} /> : null}
      <OfertaActualizar />
      <OfertaAvisos />
      <OjoHoy edicion={estafas} hoy={ahora} />
      <MePaso />
      <EstafaOReal racha={racha} onRacha={cambiarRacha} />
      <Lecciones vistas={vistas} onVista={(id) => setVistas(marcarVista(vistas, id))} />
      <TarjetaEquipo />
      {estafas && estafas.estafas.length > 1 ? <TarjetaEstafas edicion={estafas} /> : null}
      <Novedades />
    </div>
  )
}

export default Inicio
