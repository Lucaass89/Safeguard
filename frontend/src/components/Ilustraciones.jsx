import { useId } from 'react'
import './Ilustraciones.css'

function Svg({ vista, className = '', children }) {
  return (
    <svg className={`ilu ${className}`} viewBox={vista} aria-hidden="true" focusable="false">
      {children}
    </svg>
  )
}

export function DibujoRevisar({ className = '' }) {
  return (
    <Svg vista="0 0 140 84" className={`ilu-atajo ${className}`}>
      <circle cx="119" cy="42" r="40" className="ilu-brillo" />
      <path
        d="M18 8h64a14 14 0 0 1 14 14v22a14 14 0 0 1-14 14H36l-14 12V58h-4A14 14 0 0 1 4 44V22A14 14 0 0 1 18 8Z"
        className="ilu-blanco"
      />
      <rect x="16" y="20" width="58" height="6" rx="3" className="ilu-renglon" />
      <rect x="16" y="31" width="38" height="6" rx="3" className="ilu-renglon" />
      <rect x="16" y="42" width="66" height="6" rx="3" className="ilu-enlace" />
      <path d="M99 33h3" className="ilu-puntos" />
      <rect x="106" y="6" width="26" height="72" rx="13" className="ilu-semaforo" />
      <circle cx="119" cy="21" r="7.5" className="ilu-luz-roja" />
      <circle cx="119" cy="42" r="7.5" className="ilu-luz-amarilla" />
      <circle cx="119" cy="63" r="7.5" className="ilu-luz-verde" />
    </Svg>
  )
}

const MODULOS = [
  [65, 19],
  [71, 25],
  [65, 31],
  [71, 37],
  [47, 39],
  [59, 43],
  [65, 43],
  [77, 43],
  [83, 37],
  [89, 43],
  [77, 51],
  [83, 57],
  [89, 51],
  [71, 57],
  [65, 63],
  [77, 63],
  [89, 63],
]

function Ojo({ x, y, lado = 14 }) {
  const borde = lado * 0.2
  const centro = lado * 0.36
  return (
    <>
      <rect x={x} y={y} width={lado} height={lado} rx={lado * 0.22} className="ilu-modulo" />
      <rect
        x={x + borde}
        y={y + borde}
        width={lado - borde * 2}
        height={lado - borde * 2}
        rx={lado * 0.12}
        className="ilu-blanco"
      />
      <rect x={x + centro} y={y + centro} width={lado - centro * 2} height={lado - centro * 2} rx="1" className="ilu-modulo" />
    </>
  )
}

export function DibujoQr({ className = '' }) {
  const id = useId().replace(/:/g, '')
  return (
    <Svg vista="0 0 140 84" className={`ilu-atajo ${className}`}>
      <defs>
        <linearGradient id={`ilu-barrido-${id}`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" className="ilu-barrido-0" />
          <stop offset="1" className="ilu-barrido-1" />
        </linearGradient>
      </defs>
      <rect x="42" y="14" width="56" height="56" rx="8" className="ilu-blanco ilu-papel-borde" />
      <Ojo x={47} y={19} />
      <Ojo x={79} y={19} />
      <Ojo x={47} y={51} />
      {MODULOS.map(([x, y]) => (
        <rect key={`${x}-${y}`} x={x} y={y} width="5" height="5" rx="1.2" className="ilu-modulo" />
      ))}
      <rect x="36" y="24" width="68" height="18" className="ilu-barrido" fill={`url(#ilu-barrido-${id})`} />
      <rect x="32" y="41" width="76" height="3" rx="1.5" className="ilu-linea-scan" />
      <path
        d="M34 20v-8a6 6 0 0 1 6-6h8M92 6h8a6 6 0 0 1 6 6v8M106 64v8a6 6 0 0 1-6 6h-8M48 78h-8a6 6 0 0 1-6-6v-8"
        className="ilu-esquinas"
      />
    </Svg>
  )
}

function Fondo() {
  return <rect width="64" height="64" rx="18" className="ilu-fondo" />
}

const MINIATURAS = {
  direccion: {
    tono: 'azul',
    dibujo: (
      <>
        <rect x="6" y="22" width="52" height="17" rx="8.5" className="ilu-blanco" />
        <circle cx="14.5" cy="30.5" r="3" className="ilu-gris" />
        <rect x="20.5" y="28.5" width="13" height="4" rx="2" className="ilu-gris" />
        <rect x="35" y="28.5" width="15.5" height="4" rx="2" className="ilu-rojo" />
        <circle cx="43" cy="30.5" r="10.5" className="ilu-vidrio" />
        <circle cx="43" cy="30.5" r="10.5" className="ilu-trazo ilu-trazo-grueso" />
        <path d="m50.6 38.2 6.4 6.4" className="ilu-trazo ilu-mango" />
      </>
    ),
  },
  codigo: {
    tono: 'cian',
    dibujo: (
      <>
        <path
          d="M14 12h36a8 8 0 0 1 8 8v14a8 8 0 0 1-8 8H27l-9 7v-7h-4a8 8 0 0 1-8-8V20a8 8 0 0 1 8-8Z"
          className="ilu-blanco"
        />
        {[14.5, 21, 27.5, 36.5, 43, 49.5].map((x) => (
          <circle key={x} cx={x} cy="27" r="2.6" className="ilu-modulo" />
        ))}
        <circle cx="49" cy="48" r="10" className="ilu-rojo" />
        <circle cx="49" cy="48" r="5.4" className="ilu-prohibido" />
        <path d="m45.2 51.8 7.6-7.6" className="ilu-prohibido" />
      </>
    ),
  },
  apuro: {
    tono: 'indigo',
    dibujo: (
      <>
        <rect x="27.5" y="8" width="9" height="5.5" rx="2" className="ilu-trazo-relleno" />
        <path d="M32 13.5v4.5" className="ilu-trazo ilu-trazo-grueso" />
        <circle cx="32" cy="35" r="17" className="ilu-blanco" />
        <path d="M32 35V20.5A14.5 14.5 0 0 1 46.5 35Z" className="ilu-rojo ilu-tenue" />
        <circle cx="32" cy="35" r="17" className="ilu-trazo ilu-trazo-grueso" />
        <path d="M32 35V24.5" className="ilu-aguja" />
        <path d="m32 35 8.5 5" className="ilu-aguja ilu-aguja-roja" />
        <circle cx="32" cy="35" r="2.6" className="ilu-modulo" />
        <path d="m9.5 27-4.5-2M8.5 35H3.5m6 8-4.5 2m49-18 4.5-2m-3.5 10h5m-6 8 4.5 2" className="ilu-sacudida" />
      </>
    ),
  },
  qr: {
    tono: 'azul',
    dibujo: (
      <>
        <rect x="8" y="9" width="34" height="34" rx="5" className="ilu-blanco" />
        <Ojo x={12} y={13} lado={10} />
        <Ojo x={28} y={13} lado={10} />
        <Ojo x={12} y={29} lado={10} />
        <g transform="rotate(-9 41 41)">
          <rect x="25" y="25" width="31" height="31" rx="4" className="ilu-blanco ilu-pegado" />
          <Ojo x={29} y={29} lado={8} />
          <Ojo x={43} y={29} lado={8} />
          <Ojo x={29} y={43} lado={8} />
          <rect x="39.5" y="39.5" width="3.5" height="3.5" rx="0.8" className="ilu-modulo" />
          <rect x="45" y="42" width="3.5" height="3.5" rx="0.8" className="ilu-modulo" />
          <path d="M56 45v7a4 4 0 0 1-4 4h-7Z" className="ilu-doblez" />
        </g>
      </>
    ),
  },
  familiar: {
    tono: 'cian',
    dibujo: (
      <>
        <circle cx="16" cy="20" r="9" className="ilu-gris" />
        <path d="M13.3 17.6a2.8 2.8 0 1 1 4 2.5c-.8.4-1.3 1-1.3 1.9" className="ilu-pregunta" />
        <circle cx="16" cy="25.6" r="1.3" className="ilu-blanco" />
        <path d="M31 10h21a6 6 0 0 1 6 6v6a6 6 0 0 1-6 6H34l-5 4v-4.4A6 6 0 0 1 25 22v-6a6 6 0 0 1 6-6Z" className="ilu-blanco" />
        <rect x="31" y="15.5" width="20" height="3.6" rx="1.8" className="ilu-gris" />
        <rect x="31" y="21.5" width="12" height="3.6" rx="1.8" className="ilu-gris" />
        <rect x="6" y="37" width="52" height="18" rx="7" className="ilu-blanco" />
        <circle cx="16" cy="46" r="6" className="ilu-amarillo" />
        <path
          d="M18.1 43.7c-.5-.6-1.2-.9-2.1-.9-1.1 0-1.9.6-1.9 1.4 0 1.9 4.2 1.1 4.2 3.2 0 .9-.9 1.5-2.1 1.5-1 0-1.8-.4-2.3-1M16 41.9v.9m0 6.3v.9"
          className="ilu-pesos"
        />
        <rect x="26" y="44" width="25" height="4" rx="2" className="ilu-rojo" />
      </>
    ),
  },
}

export function MiniaturaLeccion({ id, className = '' }) {
  const miniatura = MINIATURAS[id]
  if (!miniatura) return null
  return (
    <Svg vista="0 0 64 64" className={`ilu-miniatura ilu-tono-${miniatura.tono} ${className}`}>
      <Fondo />
      {miniatura.dibujo}
    </Svg>
  )
}

export function Salvavidas({ className = '' }) {
  return (
    <Svg vista="0 0 48 48" className={`ilu-salvavidas ${className}`}>
      <circle cx="24" cy="24" r="17" className="ilu-aro" />
      <circle cx="24" cy="24" r="17" className="ilu-aro-bandas" />
      <circle cx="24" cy="24" r="22.2" className="ilu-aro-borde" />
      <circle cx="24" cy="24" r="11.8" className="ilu-aro-borde" />
    </Svg>
  )
}

export function QrPegado({ className = '' }) {
  return (
    <Svg vista="0 0 64 64" className={`ilu-qr-pegado ${className}`}>
      {MINIATURAS.qr.dibujo}
    </Svg>
  )
}

export function CartelQr({ children }) {
  return (
    <div className="ilu-cartel">
      <p className="ilu-cartel-cabeza">
        <span className="ilu-cartel-letra" aria-hidden="true">
          E
        </span>
        Estacionamiento medido
      </p>
      <div className="ilu-cartel-cuerpo">
        <p className="ilu-cartel-texto">{children}</p>
        <QrPegado />
      </div>
    </div>
  )
}

const MODULOS_PANTALLA = [
  [231, 63],
  [237, 69],
  [231, 75],
  [243, 81],
  [219, 83],
  [225, 89],
  [237, 91],
  [249, 91],
  [261, 85],
  [243, 99],
  [255, 103],
  [231, 103],
  [249, 109],
  [237, 111],
  [261, 115],
]

export function DibujoEscanear({ className = '' }) {
  const id = useId().replace(/:/g, '')
  return (
    <Svg vista="0 0 320 220" className={`ilu-escanear ${className}`}>
      <defs>
        <radialGradient id={`ilu-halo-${id}`} cx="0.5" cy="0.5" r="0.5">
          <stop offset="0" stopColor="#2563eb" stopOpacity="0.45" />
          <stop offset="1" stopColor="#2563eb" stopOpacity="0" />
        </radialGradient>
        <linearGradient id={`ilu-barrido-grande-${id}`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#22d3ee" stopOpacity="0" />
          <stop offset="1" stopColor="#22d3ee" stopOpacity="0.35" />
        </linearGradient>
      </defs>
      <circle cx="240" cy="110" r="118" fill={`url(#ilu-halo-${id})`} />
      <rect x="74" y="140" width="18" height="80" rx="5" className="ilu-poste" />
      <rect x="40" y="36" width="86" height="112" rx="18" className="ilu-maquina" />
      <rect x="54" y="50" width="58" height="18" rx="5" className="ilu-pantallita" />
      <g transform="rotate(-6 83 104)">
        <rect x="59" y="80" width="48" height="48" rx="5" className="ilu-blanco ilu-pegado" />
        <Ojo x={64} y={85} lado={12} />
        <Ojo x={90} y={85} lado={12} />
        <Ojo x={64} y={111} lado={12} />
        {[
          [80, 100],
          [86, 106],
          [94, 102],
          [96, 113],
          [84, 116],
        ].map(([x, y]) => (
          <rect key={`${x}-${y}`} x={x} y={y} width="4.5" height="4.5" rx="1" className="ilu-modulo" />
        ))}
        <path d="M107 116v7a5 5 0 0 1-5 5h-7Z" className="ilu-doblez" />
      </g>
      <path d="M180 104h-48" className="ilu-haz-scan" />
      <rect x="182" y="10" width="116" height="200" rx="24" className="ilu-celular" />
      <rect x="191" y="22" width="98" height="176" rx="16" className="ilu-celular-pantalla" />
      <rect x="226" y="28" width="28" height="6" rx="3" className="ilu-celular-camara" />
      <rect x="208" y="58" width="64" height="64" rx="7" className="ilu-blanco" />
      <Ojo x={213} y={63} />
      <Ojo x={253} y={63} />
      <Ojo x={213} y={103} />
      {MODULOS_PANTALLA.map(([x, y]) => (
        <rect key={`${x}-${y}`} x={x} y={y} width="5" height="5" rx="1.2" className="ilu-modulo" />
      ))}
      <g className="ilu-escaneo">
        <rect x="204" y="70" width="72" height="20" fill={`url(#ilu-barrido-grande-${id})`} />
        <rect x="200" y="89" width="80" height="3" rx="1.5" className="ilu-linea-clara" />
      </g>
      <path
        d="M200 64v-8a6 6 0 0 1 6-6h8M266 50h8a6 6 0 0 1 6 6v8M280 116v8a6 6 0 0 1-6 6h-8M214 130h-8a6 6 0 0 1-6-6v-8"
        className="ilu-esquinas-claras"
      />
      <rect x="206" y="150" width="68" height="28" rx="14" className="ilu-blanco" />
      <circle cx="222" cy="164" r="7" className="ilu-luz-roja" />
      <circle cx="240" cy="164" r="7" className="ilu-luz-amarilla" />
      <circle cx="258" cy="164" r="7" className="ilu-luz-verde" />
    </Svg>
  )
}

const ESCUDO = 'M48 6 86 19v31c0 27-16 46-38 56C26 96 10 77 10 50V19L48 6Z'
const OLA = 'M-96 0q12-6 24 0t24 0t24 0t24 0t24 0t24 0t24 0t24 0t24 0t24 0t24 0t24 0V120H-96Z'

export function EscudoNivel({ porcentaje, tono = 'verde', className = '' }) {
  const id = useId().replace(/:/g, '')
  const valor = Math.min(100, Math.max(0, Math.round(Number(porcentaje) || 0)))
  const nivel = 106 - valor
  return (
    <Svg vista="0 0 96 112" className={`ilu-escudo ilu-escudo-${tono} ${className}`}>
      <defs>
        <clipPath id={`ilu-escudo-${id}`}>
          <path d={ESCUDO} />
        </clipPath>
      </defs>
      <path d={ESCUDO} className="ilu-escudo-fondo" />
      <g clipPath={`url(#ilu-escudo-${id})`}>
        <g className="ilu-escudo-nivel" style={{ '--nivel': `${nivel}px` }}>
          <path d={OLA} className="ilu-escudo-agua" />
        </g>
      </g>
      <path d={ESCUDO} className="ilu-escudo-borde" />
      <text x="48" y="64" textAnchor="middle" className="ilu-escudo-cifra">
        {valor}%
      </text>
    </Svg>
  )
}

export function DibujoFamilia({ className = '' }) {
  return (
    <Svg vista="0 0 300 128" className={`ilu-familia ${className}`}>
      <circle cx="150" cy="64" r="62" className="ilu-brillo" />
      <rect x="22" y="10" width="72" height="112" rx="16" className="ilu-celular" />
      <rect x="29" y="20" width="58" height="92" rx="10" className="ilu-pantalla-roja" />
      <circle cx="58" cy="58" r="16" className="ilu-blanco" />
      <path d="m52 52 12 12M64 52 52 64" className="ilu-cruz" />
      <rect x="40" y="84" width="36" height="6" rx="3" className="ilu-renglon-claro" />
      <rect x="46" y="95" width="24" height="5" rx="2.5" className="ilu-renglon-claro" />
      <path d="M100 66c28-34 72-34 100 0" className="ilu-familia-linea" />
      <g className="ilu-familia-aviso">
        <circle cx="150" cy="34" r="17" className="ilu-familia-campana" />
        <path d="M143 39h14l-2-3v-5a5 5 0 0 0-10 0v5Z" className="ilu-blanco" />
        <path d="M148 41.5a2 2 0 0 0 4 0" className="ilu-familia-badajo" />
      </g>
      <rect x="206" y="10" width="72" height="112" rx="16" className="ilu-celular" />
      <rect x="213" y="20" width="58" height="92" rx="10" className="ilu-celular-pantalla" />
      <rect x="218" y="40" width="48" height="34" rx="8" className="ilu-blanco" />
      <rect x="223" y="46" width="9" height="9" rx="2.5" className="ilu-familia-logo" />
      <rect x="236" y="47" width="24" height="4" rx="2" className="ilu-renglon" />
      <rect x="223" y="60" width="36" height="4" rx="2" className="ilu-renglon" />
      <circle cx="262" cy="42" r="5" className="ilu-luz-roja" />
    </Svg>
  )
}

export function DibujoAnzuelo({ className = '' }) {
  return (
    <Svg vista="0 0 160 112" className={`ilu-anzuelo ${className}`}>
      <circle cx="80" cy="64" r="48" className="ilu-brillo-cian" />
      <path d="M80 0v34" className="ilu-sedal" />
      <rect x="32" y="44" width="96" height="62" rx="10" className="ilu-blanco ilu-papel-borde" />
      <path d="m36 50 44 30 44-30" className="ilu-solapa" />
      <path d="M80 30v14a8 8 0 0 1-16 0v-5l-4 4" className="ilu-gancho" />
      <circle cx="113" cy="92" r="9" className="ilu-luz-roja" />
      <path d="M113 87v5M113 96.5v.5" className="ilu-exclamacion" />
    </Svg>
  )
}
