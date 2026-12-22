const porciento = (valor) => `${Math.round(valor * 10000) / 100}%`

function lugarDelNumero({ x, w, margen, turno, lejos }) {
  if (margen === undefined) return undefined
  const sentido = Math.sign(turno)
  return {
    '--vpr-al-margen': porciento(1 + (x - margen) / w),
    '--vpr-al-borde': porciento(1 + x / w),
    '--vpr-sentido': sentido,
    '--vpr-turno': Math.abs(turno),
    '--vpr-lejos': porciento(sentido * lejos),
  }
}

function Zonas({ zonas }) {
  return zonas.map((zona, indice) => (
    <span
      key={indice}
      className={['vpr-zona', zona.nivel ? `vpr-${zona.nivel}` : '', zona.entera ? 'vpr-zona-entera' : '', zona.alLado ? 'vpr-zona-al-lado' : ''].filter(Boolean).join(' ')}
      style={{ left: porciento(zona.x), top: porciento(zona.y), width: porciento(zona.w), height: porciento(zona.h) }}
    >
      {zona.numero ? (
        <span className="vpr-numero" style={lugarDelNumero(zona)}>
          {zona.numero}
        </span>
      ) : null}
      {zona.texto || zona.host ? <span className="vpr-zona-dice">{zona.texto || zona.host}</span> : null}
    </span>
  ))
}

export default Zonas
