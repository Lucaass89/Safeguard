import { SIN_CONEXION } from '../lib/mensajeDeError.js'
import FaroPersonaje from './FaroPersonaje.jsx'
import './ErrorDeCarga.css'

function NoCargo({ titulo, texto = SIN_CONEXION, alReintentar, children = null }) {
  return (
    <section className="sg-no-cargo" role="alert">
      <FaroPersonaje className="sg-no-cargo-faro" sinLuz animo="dudando" />
      <h2>{titulo}</h2>
      <p>{texto}</p>
      <div className="sg-no-cargo-botones">
        <button type="button" className="sg-boton" onClick={alReintentar}>
          Probar de nuevo
        </button>
        {children}
      </div>
    </section>
  )
}

export default NoCargo
