import { Camera } from '@phosphor-icons/react/dist/csr/Camera'
import { HandCoins } from '@phosphor-icons/react/dist/csr/HandCoins'
import { QrCode } from '@phosphor-icons/react/dist/csr/QrCode'
import { ShieldCheck } from '@phosphor-icons/react/dist/csr/ShieldCheck'
import { Sticker } from '@phosphor-icons/react/dist/csr/Sticker'
import { TrafficSignal } from '@phosphor-icons/react/dist/csr/TrafficSignal'
import { useEffect, useEffectEvent, useRef, useState } from 'react'
import { Link } from 'react-router'
import AvisoALaVista from '../components/AvisoALaVista.jsx'
import { CodigoLeido, CodigoWeb } from '../components/CodigoQr.jsx'
import IconoDuo from '../components/IconoDuo.jsx'
import VisorQr, { VisorQuieto } from '../components/VisorQr.jsx'
import { esAppNativa, rutaEnApp } from '../lib/esAppNativa.js'
import { leerQr, resultadoDeQr } from '../lib/qrContenido.js'
import { useAtras } from '../lib/useAtras.js'
import { camaraYaUsada, hayCamara, useEscaner } from '../lib/useEscaner.js'
import { useRevision } from '../lib/useRevision.js'
import { useSesion } from '../lib/useSesion.js'
import { conSentido, resumenDeQr } from '../lib/vistaQr.js'
import { PantallaResultado } from './SafeLink.jsx'
import './Qr.css'

const PASOS_QR = [
  { icono: Camera, texto: 'Apuntá al código' },
  { icono: TrafficSignal, texto: 'Mirá el color' },
  { icono: ShieldCheck, texto: 'Recién ahí, abrilo' },
]

const CONSEJOS = [
  { icono: Sticker, titulo: 'Pasá el dedo por arriba', texto: 'En un cartel, un parquímetro o una mesa pueden pegar un QR falso sobre el original.' },
  { icono: HandCoins, titulo: 'Un QR es para pagar', texto: 'Para cobrar no hace falta escanear nada: alcanza con pasar tu alias.' },
  { icono: QrCode, titulo: 'No escanees para «verificarte»', texto: 'El código que te mandan para votar o validar tu cuenta le abre tu WhatsApp a otro.' },
]

function ElegirCodigo({ codigos, onElegir }) {
  return (
    <section className="qr-varios">
      <h2>Hay {codigos.length} códigos en la imagen</h2>
      <p>Elegí cuál querés revisar. No revisamos ninguno hasta que elijas.</p>
      <ol>
        {codigos.map((codigo) => {
          const leido = leerQr(codigo.texto)
          return (
            <li key={codigo.texto}>
              <button type="button" onClick={() => onElegir(codigo)}>
                <img src={codigo.foto} alt="" />
                <span>
                  <strong>{leido.titulo ?? 'Una dirección web'}</strong>
                  <span className="qr-varios-resumen">{resumenDeQr(leido)}</span>
                </span>
              </button>
            </li>
          )
        })}
      </ol>
    </section>
  )
}

function PanelQr() {
  const enApp = esAppNativa()
  const { sesion, cargando: cargandoSesion } = useSesion()
  const sinCuenta = !sesion && !cargandoSesion
  const archivo = useRef(null)
  const arriba = useRef(null)
  const [escena, setEscena] = useState(null)
  const [codigos, setCodigos] = useState(null)
  const [codigo, setCodigo] = useState(null)
  const [encima, setEncima] = useState(false)
  const revision = useRevision()

  function limpiar() {
    setEscena(null)
    setCodigos(null)
    setCodigo(null)
    revision.mostrar(null)
  }

  async function revisar(elegido) {
    const leido = leerQr(elegido.texto)
    setCodigos(null)
    revision.mostrar(null)
    setCodigo({ ...elegido, leido })
    if (leido.tipo === 'web') await revision.ejecutar('enlace', leido.valor, null, { desdeQr: true })
    if (leido.tipo === 'texto') await revision.ejecutar('mensaje', leido.crudo, null, { desdeQr: true })
  }

  function alEncontrar({ codigos: hallados, escena: nueva }) {
    setEscena(nueva)
    if (hallados.length > 1) setCodigos(hallados)
    else revisar(hallados[0])
  }

  const escaner = useEscaner({ alEncontrar })

  const alEntrar = useEffectEvent(() => {
    if (enApp && hayCamara() && camaraYaUsada()) escaner.iniciar()
  })
  useEffect(() => {
    alEntrar()
  }, [])

  const alPegar = useEffectEvent((evento) => {
    const imagen = [...(evento.clipboardData?.files ?? [])].find((uno) => uno.type.startsWith('image/'))
    if (!imagen || codigo || codigos) return
    evento.preventDefault()
    escaner.leerImagen(imagen)
  })
  useEffect(() => {
    const oir = (evento) => alPegar(evento)
    window.addEventListener('paste', oir)
    return () => window.removeEventListener('paste', oir)
  }, [])

  const listo = Boolean(codigo) && !revision.revisando
  useAtras(Boolean(codigo || codigos), limpiar)
  useEffect(() => {
    if (listo || codigos) arriba.current?.scrollIntoView({ block: 'start' })
  }, [listo, codigos])

  const elegirImagen = () => archivo.current?.click()
  const camara = hayCamara() && !escaner.sinLector
  const leido = codigo?.leido
  const revisado = revision.resultado
  const local = leido && !['web', 'texto'].includes(leido.tipo) ? resultadoDeQr(leido) : null
  const resultado = local ? { id: `qr-${codigo.texto}`, caso: local, canal: 'qr', subtitulo: leido.titulo } : revisado
  const conVeredicto = listo && leido && resultado && conSentido(leido, resultado.caso)
  const fallo = escaner.error || revision.aviso
  const deWeb = leido?.tipo === 'web'
  const tarjeta = (extra) => <CodigoLeido foto={codigo.foto} leido={leido} onRevisarEnlace={(enlace) => revisar({ texto: enlace, foto: codigo.foto })} {...extra} />

  return (
    <div ref={arriba} className={enApp ? 'qr qr-app' : 'qr qr-web'}>
      {!codigo && !codigos && !enApp && sinCuenta ? (
        <Link className="slw-volver" to="/revisar">
          ← Volver a SafeLink
        </Link>
      ) : null}

      {fallo ? (
        <AvisoALaVista className="qr-aviso" role="alert">
          {fallo}
        </AvisoALaVista>
      ) : null}

      <input
        ref={archivo}
        type="file"
        accept="image/*"
        hidden
        aria-hidden="true"
        tabIndex={-1}
        onChange={(evento) => {
          const elegido = evento.target.files?.[0]
          evento.target.value = ''
          escaner.leerImagen(elegido)
        }}
      />

      {!codigo && !codigos ? (
        <div
          className={encima ? 'qr-lector qr-lector-encima' : 'qr-lector'}
          onDragOver={(evento) => {
            evento.preventDefault()
            setEncima(true)
          }}
          onDragLeave={() => setEncima(false)}
          onDrop={(evento) => {
            evento.preventDefault()
            setEncima(false)
            escaner.leerImagen(evento.dataTransfer?.files?.[0])
          }}
        >
          <header className="qr-cabeza">
            <h1>¿Qué trae ese QR?</h1>
            {enApp ? null : (
              <p>
                Usá la cámara o elegí una foto.<span className="qr-solo-compu"> También podés soltar una captura acá o pegarla con Ctrl + V.</span>
              </p>
            )}
          </header>
          {escaner.sinLector ? (
            <p className="qr-aviso" role="alert">
              No se pudo cargar el lector de QR en este dispositivo. Pegá el enlace en <Link to={rutaEnApp('/revisar')}>SafeLink</Link>.
            </p>
          ) : (
            <VisorQr escaner={escaner} camara={camara} onElegirImagen={elegirImagen} />
          )}
          {enApp ? (
            <ol className="qr-pasos">
              {PASOS_QR.map(({ icono, texto }) => (
                <li key={texto}>
                  <IconoDuo icono={icono} tamano="chico" />
                  <span>{texto}</span>
                </li>
              ))}
            </ol>
          ) : (
            <ul className="qr-consejos">
              {CONSEJOS.map(({ icono, titulo, texto }) => (
                <li key={titulo}>
                  <IconoDuo icono={icono} />
                  <span>
                    <strong>{titulo}</strong>
                    {texto}
                  </span>
                </li>
              ))}
            </ul>
          )}
        </div>
      ) : null}

      {codigos ? (
        <div className="qr-neutro">
          <ElegirCodigo codigos={codigos} onElegir={revisar} />
          <button type="button" className="qr-otro" onClick={limpiar}>
            Escanear otro
          </button>
        </div>
      ) : null}

      {codigo && revision.revisando && escena ? <VisorQuieto escena={escena} tipo={leido.tipo === 'web' ? 'enlace' : 'mensaje'} /> : null}

      {conVeredicto ? (
        <PantallaResultado key={resultado.id} resultado={resultado} web={!enApp} alSubir={revision.alSubir} onCerrar={limpiar} otra="Escanear otro" antes={deWeb ? <CodigoWeb foto={codigo.foto} leido={leido} /> : tarjeta({ tono: resultado.caso.nivel, breve: leido.tipo === 'texto' })} />
      ) : null}

      {listo && !conVeredicto ? (
        <div className="qr-neutro">
          {deWeb ? <CodigoWeb foto={codigo.foto} leido={leido} /> : tarjeta()}
          <button type="button" className="qr-otro" onClick={limpiar}>
            Escanear otro
          </button>
        </div>
      ) : null}
    </div>
  )
}

export default PanelQr
