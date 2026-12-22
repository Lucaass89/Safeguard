import { useId } from 'react'
import { animoValido, brazosValidos, faseDe } from '../lib/animoFaro.js'
import './FaroPersonaje.css'

const TINTA = '#071120'

const POSES = {
  saluda: { izquierdo: 'abajo', derecho: 'arriba' },
  senala: { izquierdo: 'abajo', derecho: 'adelante' },
  festeja: { izquierdo: 'arriba', derecho: 'arriba' },
}

const BRAZO = {
  derecho: {
    arriba: { d: 'M78.6 86q9.5-1.5 13.6-14.6', mano: [92.4, 69.6] },
    adelante: { d: 'M78.6 86q8.4 0.4 15.2-3.4', mano: [95.6, 82] },
    abajo: { d: 'M79.4 86q5.4 3.4 6.6 10.6', mano: [86.2, 98.6] },
  },
  izquierdo: {
    arriba: { d: 'M41.4 86q-9.5-1.5-13.6-14.6', mano: [27.6, 69.6] },
    abajo: { d: 'M40.6 86q-5.4 3.4-6.6 10.6', mano: [33.8, 98.6] },
  },
}

function Brazo({ lado, posicion }) {
  const { d, mano } = BRAZO[lado][posicion]
  return (
    <g className={`faro-personaje-brazo faro-personaje-brazo-${lado} faro-personaje-brazo-${posicion}`}>
      <path d={d} fill="none" stroke="#1e8ed4" strokeWidth="4.6" strokeLinecap="round" />
      <circle cx={mano[0]} cy={mano[1]} r={posicion === 'abajo' ? 3.8 : 4.2} fill="#e0f2fe" stroke="#1a52be" strokeWidth="1.2" />
    </g>
  )
}

function Cejas({ animo }) {
  if (animo === 'alerta') {
    return (
      <g fill="none" stroke={TINTA} strokeWidth="2" strokeLinecap="round">
        <path d="M49.8 56.8 56 54.6" />
        <path d="M64 54.6 70.2 56.8" />
      </g>
    )
  }
  if (animo === 'dudando') {
    return (
      <g fill="none" stroke={TINTA} strokeWidth="2" strokeLinecap="round">
        <path d="M50.2 56.4 56.4 56.8" />
        <path d="M63.6 55.4q3.2-2.8 6.6-0.6" />
      </g>
    )
  }
  return null
}

function Ojos({ animo }) {
  if (animo === 'feliz') {
    return (
      <g fill="none" stroke={TINTA} strokeWidth="2.4" strokeLinecap="round">
        <path d="M50.3 63.4q3.2-4.4 6.4 0" />
        <path d="M63.3 63.4q3.2-4.4 6.4 0" />
      </g>
    )
  }
  const grandes = animo === 'alerta'
  const rx = grandes ? 3.6 : 3.2
  const ry = grandes ? 4.4 : 3.7
  const guino = animo === 'guino'
  return (
    <>
      <g className="faro-personaje-ojos">
        <ellipse cx="53.5" cy="62" rx={rx} ry={ry} fill={TINTA} />
        <circle cx="54.6" cy="60.6" r="1.05" fill="#fff" />
        {guino ? null : <ellipse cx="66.5" cy="62" rx={rx} ry={ry} fill={TINTA} />}
        {guino ? null : <circle cx="67.6" cy="60.6" r="1.05" fill="#fff" />}
      </g>
      {guino ? <path d="M63.3 62.8q3.2 2.8 6.4 0" fill="none" stroke={TINTA} strokeWidth="2.4" strokeLinecap="round" /> : null}
    </>
  )
}

function Boca({ animo }) {
  if (animo === 'feliz') return <path d="M54.6 67.4h10.8q-0.6 6.6-5.4 6.6t-5.4-6.6z" fill={TINTA} />
  if (animo === 'alerta') return <ellipse cx="60" cy="70.2" rx="2.3" ry="2.7" fill={TINTA} />
  const d = animo === 'dudando' ? 'M55.4 70q2.3-2 4.6 0t4.6 0' : animo === 'guino' ? 'M54.5 68q5.5 5.2 11 0' : 'M55 68.5q5 4.5 10 0'
  return <path d={d} fill="none" stroke={TINTA} strokeWidth="2.4" strokeLinecap="round" />
}

function vistaDe(cara, sinLuz, conBrazos) {
  if (cara) return '31 6 58 78'
  if (sinLuz) return conBrazos ? '18 6 84 142' : '24 6 72 142'
  return '0 0 120 150'
}

function FaroPersonaje({ className = '', pensando = false, sinLuz = false, cara = false, animo = 'contento', brazos = null }) {
  const base = useId().replace(/:/g, '')
  const cuerpo = `faro-cuerpo-${base}`
  const haz = `faro-haz-${base}`
  const recorte = `faro-recorte-${base}`
  const gesto = animoValido(animo)
  const pose = cara ? null : brazosValidos(brazos)
  const ritmo = { '--faro-fase': `${faseDe(base)}s` }
  const clases = [
    'faro-personaje',
    cara ? 'faro-personaje-cara' : '',
    pensando ? 'faro-personaje-pensando' : '',
    pose ? `faro-personaje-${pose}` : '',
    className,
  ]
    .filter(Boolean)
    .join(' ')

  return (
    <svg className={clases} style={ritmo} viewBox={vistaDe(cara, sinLuz, Boolean(pose))} aria-hidden="true" focusable="false">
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
      <g className={cara ? undefined : 'faro-personaje-meceo'}>
        {sinLuz || cara ? null : <polygon className="faro-personaje-haz" points="69,40.5 120,20 120,61" fill={`url(#${haz})`} />}
        {pose ? <Brazo lado="izquierdo" posicion={POSES[pose].izquierdo} /> : null}
        {pose ? <Brazo lado="derecho" posicion={POSES[pose].derecho} /> : null}
        <g className="faro-personaje-figura">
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
          <g key={gesto} className="faro-personaje-gesto">
            <Cejas animo={gesto} />
            <Ojos animo={gesto} />
            <Boca animo={gesto} />
          </g>
          <circle cx="48.5" cy="68" r="2.4" fill="#f9a8d4" opacity="0.55" />
          <circle cx="71.5" cy="68" r="2.4" fill="#f9a8d4" opacity="0.55" />
          <rect x="55" y="118" width="10" height="18" rx="5" fill="#12306a" />
          <rect x="28" y="134" width="64" height="10" rx="5" fill="#152d50" />
        </g>
      </g>
    </svg>
  )
}

export default FaroPersonaje
