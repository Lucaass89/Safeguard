import { Camera } from '@phosphor-icons/react/dist/csr/Camera'
import { Flashlight } from '@phosphor-icons/react/dist/csr/Flashlight'
import { ImageSquare } from '@phosphor-icons/react/dist/csr/ImageSquare'
import { MagnifyingGlassMinus } from '@phosphor-icons/react/dist/csr/MagnifyingGlassMinus'
import { MagnifyingGlassPlus } from '@phosphor-icons/react/dist/csr/MagnifyingGlassPlus'
import { X } from '@phosphor-icons/react/dist/csr/X'
import { useEffect, useLayoutEffect, useRef, useState } from 'react'
import { vigilarCaja } from '../lib/cajaALaVista.js'
import { lugarEnPantalla, marcoAlrededor } from '../lib/recorteQr.js'
import { pasoEn } from '../lib/safelinkApp.js'
import { DibujoEscanear } from './Ilustraciones.jsx'
import './VisorQr.css'

function useCaja() {
  const caja = useRef(null)
  const [medida, setMedida] = useState(null)
  useEffect(() => {
    const observador = new ResizeObserver(([entrada]) => setMedida({ ancho: entrada.contentRect.width, alto: entrada.contentRect.height }))
    observador.observe(caja.current)
    return () => observador.disconnect()
  }, [])
  return [caja, medida]
}

function Esquinas({ lugar, imagen, medida, ajuste, fijo, buscando = false }) {
  const estilo = lugar && medida ? marcoAlrededor(lugarEnPantalla(lugar, imagen, medida, ajuste)) : undefined
  const alto = medida ? { '--vqr-alto': `${medida.alto}px` } : undefined
  return (
    <span className={`vqr-marco${estilo ? ' vqr-marco-fijo' : ''}${fijo ? ' vqr-marco-listo' : ''}`} style={estilo ?? alto} aria-hidden="true">
      <i />
      <i />
      <i />
      <i />
      {buscando && !estilo ? <b /> : null}
    </span>
  )
}

function Progreso({ tipo }) {
  const [pasado, setPasado] = useState(0)
  useEffect(() => {
    const desde = performance.now()
    const reloj = setInterval(() => setPasado(performance.now() - desde), 400)
    return () => clearInterval(reloj)
  }, [])
  const { indice, texto, total } = pasoEn(tipo, pasado)
  return (
    <span className="vqr-progreso">
      {texto}
      <span className="vqr-tramos" aria-hidden="true">
        {Array.from({ length: total }, (_, lugar) => (
          <i key={lugar} className={lugar <= indice ? 'vqr-tramo-hecho' : undefined} />
        ))}
      </span>
    </span>
  )
}

export function VisorQuieto({ escena, tipo }) {
  const [caja, medida] = useCaja()
  const ajuste = escena.entera ? 'entera' : 'cubrir'
  return (
    <div ref={caja} className={`vqr vqr-quieto${escena.entera ? ' vqr-entera' : ''}`} role="status">
      <img src={escena.imagen} alt="La imagen con el código QR" />
      <Esquinas lugar={escena.lugar} imagen={escena} medida={medida} ajuste={ajuste} fijo />
      <span className="vqr-haz" aria-hidden="true" />
      <p className="vqr-estado">
        <Progreso tipo={tipo} />
      </p>
    </div>
  )
}

function VisorQr({ escaner, camara, onElegirImagen }) {
  const { video, fase, visto, extras, linterna, acercado, foco } = escaner
  const [caja, medida] = useCaja()
  const mirando = fase === 'mirando'
  const abierto = mirando || fase === 'abriendo'
  useLayoutEffect(() => vigilarCaja(caja.current), [caja])
  return (
    <div ref={caja} className={mirando ? 'vqr vqr-mirando' : 'vqr'}>
      <video ref={video} autoPlay muted playsInline hidden={!mirando} onClick={mirando ? escaner.enfocar : undefined} />
      {abierto ? <Esquinas lugar={mirando ? visto?.lugar : null} imagen={visto} medida={medida} buscando={mirando} /> : null}
      {foco ? <span key={foco.id} className="vqr-foco" style={{ left: foco.x, top: foco.y }} aria-hidden="true" /> : null}

      {abierto ? (
        <>
          <div className="vqr-arriba">
            {extras.linterna ? (
              <button type="button" className="vqr-redondo" aria-pressed={linterna} aria-label="Linterna" onClick={escaner.alternarLinterna}>
                <Flashlight weight={linterna ? 'fill' : 'bold'} aria-hidden="true" />
              </button>
            ) : null}
            {extras.zoom ? (
              <button type="button" className="vqr-redondo" aria-pressed={acercado} aria-label={acercado ? 'Alejar' : 'Acercar'} onClick={escaner.alternarZoom}>
                {acercado ? <MagnifyingGlassMinus weight="bold" aria-hidden="true" /> : <MagnifyingGlassPlus weight="bold" aria-hidden="true" />}
              </button>
            ) : null}
            <button type="button" className="vqr-redondo vqr-cerrar" aria-label="Apagar la cámara" onClick={escaner.detener}>
              <X weight="bold" aria-hidden="true" />
            </button>
          </div>
          <p className="vqr-estado" role="status">
            {fase === 'abriendo' ? 'Abriendo la cámara…' : visto ? 'Quedate quieto un segundo' : extras.enfoque ? 'Poné el código en el cuadro. Tocá la imagen para enfocar' : 'Poné el código en el cuadro'}
          </p>
          <button type="button" className="vqr-galeria" onClick={onElegirImagen}>
            <ImageSquare weight="duotone" aria-hidden="true" />
            Elegir una foto
          </button>
        </>
      ) : (
        <div className="vqr-apagado">
          <DibujoEscanear className="vqr-dibujo" />
          <p className="vqr-frase" role="status">
            {fase === 'leyendo' ? 'Buscando el código en la imagen…' : 'Te mostramos a dónde lleva antes de abrir nada'}
          </p>
          {fase === 'leyendo' ? null : (
            <div className="vqr-botones">
              {camara ? (
                <button type="button" className="vqr-boton vqr-boton-fuerte" onClick={escaner.iniciar}>
                  <Camera weight="fill" aria-hidden="true" />
                  Usar la cámara
                </button>
              ) : null}
              <button type="button" className={camara ? 'vqr-boton' : 'vqr-boton vqr-boton-fuerte'} onClick={onElegirImagen}>
                <ImageSquare weight="duotone" aria-hidden="true" />
                Elegir una foto
              </button>
            </div>
          )}
        </div>
      )}
    </div>
  )
}

export default VisorQr
