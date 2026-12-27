import { useEffect, useId, useRef, useState } from 'react'
import { Link, useLocation } from 'react-router'
import { animoDeNivel } from '../lib/animoFaro.js'
import { consultarFaro } from '../lib/consultarFaro.js'
import { MODOS, PREGUNTAS_LISTAS, SALUDO, SALUDO_SIN_CUENTA, bloquesRespuesta, modoValido, partesTexto, plano, recortarTexto, textoTokens, ultimaPregunta } from '../lib/faro.js'
import { dejarLugarAbajo } from '../lib/irAlLugar.js'
import { esTactil } from '../lib/leerCopiado.js'
import { ingresoDesde } from '../lib/revisionPendiente.js'
import { useSesion } from '../lib/useSesion.js'
import FaroPersonaje from './FaroPersonaje.jsx'
import './Faro.css'

const LUGAR_PARA_LA_RESPUESTA = 240

function Texto({ texto }) {
  return partesTexto(texto).map((parte, indice) =>
    parte.tipo === 'fuerte' ? <strong key={indice}>{parte.texto}</strong> : parte.texto,
  )
}

function Lista({ bloque }) {
  const Ordenada = bloque.tipo === 'lista'
  const Etiqueta = Ordenada ? 'ol' : 'ul'
  return (
    <Etiqueta className={Ordenada ? 'faro-lista' : 'faro-lista faro-vinetas'}>
      {bloque.items.map((item, numero) => (
        <li key={numero}>
          <Texto texto={item} />
        </li>
      ))}
    </Etiqueta>
  )
}

function Faro({ casoId, nivel, motivos, caso }) {
  const campoId = useId()
  const entrada = useRef(null)
  const charla = useRef(null)
  const lugar = useLocation()
  const { sesion, cargando } = useSesion()
  const sinCuenta = !sesion && !cargando
  const casoActual = useRef(casoId)
  const [abierto, setAbierto] = useState(false)
  const [modo, setModo] = useState('simple')
  const [mensajes, setMensajes] = useState([])
  const [borrador, setBorrador] = useState('')
  const [pensando, setPensando] = useState(false)
  const [uso, setUso] = useState(null)

  useEffect(() => {
    casoActual.current = casoId
    setAbierto(false)
    setMensajes([])
    setBorrador('')
    setPensando(false)
    setUso(null)
  }, [casoId])

  useEffect(() => {
    if (!abierto) return
    if (esTactil()) charla.current?.focus({ preventScroll: true })
    else (entrada.current ?? charla.current)?.focus()
  }, [abierto])

  const ultima = ultimaPregunta(mensajes)
  useEffect(() => {
    const fila = ultima > 0 ? charla.current?.querySelectorAll('.faro-mensajes > li')[ultima] : null
    if (fila) dejarLugarAbajo(fila, LUGAR_PARA_LA_RESPUESTA, window)
  }, [ultima])

  function abrir() {
    setAbierto(true)
    setMensajes([{ rol: 'faro', texto: sinCuenta ? SALUDO_SIN_CUENTA : SALUDO }])
  }

  async function preguntar(texto) {
    const visible = recortarTexto(texto)
    const idCaso = casoId
    if (!visible || !/[a-z0-9]/i.test(plano(visible))) {
      setMensajes((prev) => [
        ...prev,
        {
          rol: 'faro',
          texto: 'Escribí la duda en una frase. No hace falta pegar el mensaje ni el enlace.',
          tokens: null,
        },
      ])
      setBorrador('')
      return
    }

    const previos = mensajes.slice(-6)
    setMensajes((prev) => [...prev, { rol: 'vos', texto: visible }])
    setBorrador('')
    setPensando(true)
    const respuesta = await consultarFaro(nivel, motivos, visible, previos, modoValido(modo), caso)
    if (casoActual.current !== idCaso) return
    if (Number.isInteger(respuesta.tokensUsuario)) setUso(respuesta.tokensUsuario)
    setMensajes((prev) => [...prev, { rol: 'faro', texto: respuesta.texto, tokens: respuesta.tokens }])
    setPensando(false)
  }

  if (!abierto) {
    return (
      <button type="button" className="faro-abrir" onClick={abrir}>
        <span className="faro-avatar">
          <FaroPersonaje cara animo={animoDeNivel(nivel)} />
        </span>
        <span>Preguntale a Faro</span>
      </button>
    )
  }

  return (
    <section ref={charla} className="faro" aria-label="Faro" tabIndex={-1}>
      <div className="faro-panel">
        <p className="faro-nota">
          Faro analiza este caso. No cambia el semáforo.
          {textoTokens(uso) ? ` Usaste ${textoTokens(uso)}.` : ''}
        </p>
        <div className="faro-cuerpo">
          <FaroPersonaje className="faro-robot" pensando={pensando} animo={pensando ? 'dudando' : animoDeNivel(nivel)} />
          <div className="faro-dialogo" aria-busy={pensando}>
          <ol className="faro-mensajes">
            {mensajes.map((mensaje, indice) => (
              <li key={`${mensaje.rol}-${indice}`} className={mensaje.rol === 'faro' ? 'faro-msg-faro' : 'faro-msg-vos'}>
                <span className="faro-quien">{mensaje.rol === 'faro' ? 'Faro' : 'Vos'}</span>
                {bloquesRespuesta(mensaje.texto).map((bloque, orden) =>
                  bloque.tipo === 'lista' || bloque.tipo === 'vinetas' ? (
                    <Lista key={orden} bloque={bloque} />
                  ) : (
                    <p key={orden}>
                      <Texto texto={bloque.texto} />
                    </p>
                  ),
                )}
                {textoTokens(mensaje.tokens) ? <p className="faro-tokens">Esta respuesta: {textoTokens(mensaje.tokens)}.</p> : null}
              </li>
            ))}
          </ol>
          {pensando && (
            <p className="faro-pensando-texto" role="status" aria-live="polite">
              Faro está pensando…
            </p>
          )}
          <div className="faro-modos" role="group" aria-label="Forma de responder">
            {MODOS.map((item) => (
              <button
                key={item.id}
                type="button"
                aria-pressed={modo === item.id}
                disabled={pensando}
                onClick={() => setModo(item.id)}
              >
                {item.etiqueta}
              </button>
            ))}
          </div>
          <ul className="faro-listas">
            {PREGUNTAS_LISTAS.map((pregunta) => (
              <li key={pregunta}>
                <button type="button" disabled={pensando} onClick={() => preguntar(pregunta)}>
                  {pregunta}
                </button>
              </li>
            ))}
          </ul>
          {sinCuenta ? (
            <p className="faro-sin-cuenta">
              Para escribirle otra pregunta, <Link to={ingresoDesde(lugar)}>entrá con tu cuenta</Link>. Es gratis.
            </p>
          ) : (
            <form
              className="faro-form"
              onSubmit={(evento) => {
                evento.preventDefault()
                preguntar(borrador)
              }}
            >
              <label className="faro-campo" htmlFor={campoId}>
                Otra pregunta
              </label>
              <input
                id={campoId}
                ref={entrada}
                value={borrador}
                maxLength={600}
                disabled={pensando}
                autoComplete="off"
                onChange={(evento) => setBorrador(evento.target.value)}
              />
              <button type="submit" className="faro-enviar" disabled={pensando || !borrador.trim()}>
                Preguntar
              </button>
            </form>
          )}
          </div>
        </div>
      </div>
    </section>
  )
}

export default Faro
