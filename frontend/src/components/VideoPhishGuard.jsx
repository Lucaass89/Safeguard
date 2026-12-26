import { useRef, useState } from 'react'
import { CAPITULOS_PHISHGUARD, DURACION } from '../lib/videoPhishguard.js'
import { capituloEn } from '../lib/recorridoApp.js'
import { elementoVisible } from '../lib/reproduccion.js'
import { useVideoSegunTema } from '../lib/useVideoSegunTema.js'
import './VideoInstalar.css'

const TEMAS = ['claro', 'oscuro']
const DESCRIPCION =
  'Recorrido por el panel de PhishGuard con datos de ejemplo: el resumen del equipo, cómo se arma una campaña, lo que ve la persona que toca el enlace, el tablero y el informe.'

function VideoPhishGuard({ notebook = false }) {
  const videos = useRef({})
  const [tiempo, setTiempo] = useState(0)
  useVideoSegunTema(videos)
  const actual = capituloEn(tiempo, CAPITULOS_PHISHGUARD)

  function irA(indice) {
    const video = elementoVisible(TEMAS.map((tema) => videos.current[tema]))
    const inicio = CAPITULOS_PHISHGUARD[indice].inicio
    setTiempo(inicio)
    if (!video) return
    video.currentTime = inicio
    video.play().catch(() => {})
  }

  return (
    <div className={notebook ? 'video-instalar video-phishguard video-notebook' : 'video-instalar video-phishguard'}>
      <div className="video-instalar-marco">
        {TEMAS.map((tema) => (
          <video
            key={tema}
            ref={(el) => {
              videos.current[tema] = el
            }}
            className={`video-instalar-video video-instalar-${tema}`}
            src={`/capturas/phishguard-${tema}.mp4`}
            poster={`/capturas/phishguard-${tema}.webp`}
            width="1920"
            height="1080"
            controls
            muted
            playsInline
            preload="none"
            aria-label={DESCRIPCION}
            onTimeUpdate={(evento) => setTiempo(evento.currentTarget.currentTime)}
          />
        ))}
      </div>
      {notebook ? <div className="video-notebook-base" aria-hidden="true" /> : null}
      <ol
        className="video-instalar-pasos video-phishguard-capitulos"
        aria-label={`Capítulos del video, ${Math.round(DURACION)} segundos`}
      >
        {CAPITULOS_PHISHGUARD.map((capitulo, indice) => (
          <li key={capitulo.id}>
            <button
              type="button"
              className={indice === actual ? 'video-instalar-paso video-instalar-actual' : 'video-instalar-paso'}
              aria-current={indice === actual ? 'step' : undefined}
              onClick={() => irA(indice)}
            >
              <span className="video-instalar-numero">{indice + 1}</span>
              <span>
                <strong>{capitulo.titulo}</strong>
                <span>{capitulo.texto}</span>
              </span>
            </button>
          </li>
        ))}
      </ol>
    </div>
  )
}

export default VideoPhishGuard
