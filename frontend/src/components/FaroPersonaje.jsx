import { useId } from 'react'
import './FaroPersonaje.css'

function FaroPersonaje({ className = '', pensando = false, sinLuz = false, cara = false }) {
  const base = useId().replace(/:/g, '')
  const cuerpo = `faro-cuerpo-${base}`
  const haz = `faro-haz-${base}`
  const recorte = `faro-recorte-${base}`
  const clases = ['faro-personaje', cara ? 'faro-personaje-cara' : '', pensando ? 'faro-personaje-pensando' : '', className]
    .filter(Boolean)
    .join(' ')
  const vista = cara ? '31 6 58 78' : sinLuz ? '24 6 72 142' : '0 0 120 150'

  return (
    <svg className={clases} viewBox={vista} aria-hidden="true" focusable="false">
      <defs>
        <linearGradient id={cuerpo} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#2ad4ee" />
          <stop offset="0.45" stopColor="#1e8ed4" />
          <stop offset="1" stopColor="#1a52be" />
        </linearGradient>
        <linearGradient id={haz} x1="0" y1="0" x2="1" y2="0">
          <stop offset="0" stopColor="#a5f3fc" stopOpacity="0.85" />
          <stop offset="1" stopColor="#a5f3fc" stopOpacity="0" />
        </linearGradient>
        <clipPath id={recorte}>
          <path d="M43 52h34l6 84H37z" />
        </clipPath>
      </defs>
      {sinLuz || cara ? null : <polygon className="faro-personaje-haz" points="69,40.5 120,20 120,61" fill={`url(#${haz})`} />}
      <circle cx="60" cy="13.5" r="3" fill="#1a52be" />
      <path d="M41 33 60 15.5 79 33z" fill="#1a52be" />
      <rect x="45" y="32" width="30" height="17" rx="5" fill="#e0f2fe" />
      <rect className="faro-personaje-lampara" x="50.5" y="36" width="19" height="9" rx="3.5" fill="#67e8f9" />
      <rect x="39" y="48" width="42" height="5" rx="2.5" fill="#1a1c8c" />
      <path d="M43 52h34l6 84H37z" fill={`url(#${cuerpo})`} />
      <g clipPath={`url(#${recorte})`} fill="#f8fafc" opacity="0.92">
        <polygon points="30,74 90,98 90,110 30,86" />
        <polygon points="30,102 90,126 90,138 30,114" />
      </g>
      <g className="faro-personaje-ojos">
        <ellipse cx="53.5" cy="62" rx="3.2" ry="3.7" fill="#071120" />
        <ellipse cx="66.5" cy="62" rx="3.2" ry="3.7" fill="#071120" />
        <circle cx="54.6" cy="60.6" r="1.05" fill="#fff" />
        <circle cx="67.6" cy="60.6" r="1.05" fill="#fff" />
      </g>
      <path d="M55 68.5q5 4.5 10 0" fill="none" stroke="#071120" strokeWidth="2.4" strokeLinecap="round" />
      <circle cx="48.5" cy="68" r="2.4" fill="#f9a8d4" opacity="0.55" />
      <circle cx="71.5" cy="68" r="2.4" fill="#f9a8d4" opacity="0.55" />
      <rect x="55" y="118" width="10" height="18" rx="5" fill="#12306a" />
      <rect x="28" y="134" width="64" height="10" rx="5" fill="#152d50" />
    </svg>
  )
}

export default FaroPersonaje
