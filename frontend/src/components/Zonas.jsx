const porciento = (valor) => `${Math.round(valor * 10000) / 100}%`

function Zonas({ zonas }) {
  return zonas.map((zona, indice) => (
    <span
      key={indice}
      className={['vpr-zona', zona.nivel ? `vpr-${zona.nivel}` : '', zona.entera ? 'vpr-zona-entera' : ''].filter(Boolean).join(' ')}
      style={{ left: porciento(zona.x), top: porciento(zona.y), width: porciento(zona.w), height: porciento(zona.h) }}
    >
      {zona.numero ? <span className="vpr-numero">{zona.numero}</span> : null}
      {zona.texto || zona.host ? <span className="vpr-zona-dice">{zona.texto || zona.host}</span> : null}
    </span>
  ))
}

export default Zonas
