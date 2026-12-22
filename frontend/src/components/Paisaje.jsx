import { useId } from 'react'
import FaroPersonaje from './FaroPersonaje.jsx'
import './Bienvenida.css'

const ESTRELLAS = Array.from({ length: 36 }, (_, indice) => ({
  x: (indice * 37.7 + 11) % 100,
  y: (indice * 23.3 + 5) % 58,
  tamano: 1.5 + (indice % 3) * 0.8,
  demora: (indice % 7) * 0.6,
}))

export function Roca({ className = 'bienvenida-roca' }) {
  return (
    <svg className={className} viewBox="0 0 200 60" aria-hidden="true">
      <path d="M10 60C18 34 40 20 70 16c22-3 44-10 66-4 30 8 48 26 56 48Z" />
      <path className="bienvenida-roca-luz" d="M44 30c16-8 34-12 52-12" />
    </svg>
  )
}

export function Paisaje({ momento, faro = true }) {
  const agua = `bienvenida-agua-${useId().replace(/:/g, '')}`
  return (
    <div className="bienvenida-paisaje" aria-hidden="true">
      {momento === 'noche' ? (
        <div className="bienvenida-estrellas">
          {ESTRELLAS.map((estrella) => (
            <i
              key={`${estrella.x}-${estrella.y}`}
              style={{
                left: `${estrella.x}%`,
                top: `${estrella.y}%`,
                '--tamano': `${estrella.tamano}px`,
                '--demora': `${estrella.demora}s`,
              }}
            />
          ))}
        </div>
      ) : (
        <div className="bienvenida-nubes">
          <i />
          <i />
          <i />
        </div>
      )}
      <div className="bienvenida-astro" />
      <svg className="bienvenida-mar" viewBox="0 0 1440 120" preserveAspectRatio="none">
        <defs>
          <linearGradient id={agua} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" className="bienvenida-agua-arriba" />
            <stop offset="1" className="bienvenida-agua-abajo" />
          </linearGradient>
        </defs>
        <path d="M0 18C240 6 480 30 720 18s480-12 720 0v102H0Z" fill={`url(#${agua})`} />
        <path className="bienvenida-ola" d="M60 52c60-8 120 8 180 0M420 44c70-9 140 9 210 0M820 60c60-8 120 8 180 0M1150 46c70-9 140 9 210 0" />
        <path className="bienvenida-ola" d="M200 88c60-8 120 8 180 0M620 96c70-9 140 9 210 0M1010 84c60-8 120 8 180 0" />
      </svg>
      {faro ? (
        <div className="bienvenida-faro">
          {momento === 'dia' ? null : <div className="bienvenida-haz" />}
          <FaroPersonaje sinLuz />
          <Roca />
        </div>
      ) : null}
    </div>
  )
}
