import { tipoDeVista } from '../lib/vistaPrevia.js'
import VistaRecibido from './VistaRecibido.jsx'
import VistaSitio from './VistaSitio.jsx'
import './VistaPrevia.css'

function VistaPrevia({ resultado, numeros, captura = null }) {
  const tipo = tipoDeVista(resultado)
  if (!tipo && !captura?.direccion) return null
  return (
    <div className={`vpr-todo vpr-${resultado.nivel ?? 'gris'}`}>
      {tipo ? <VistaRecibido tipo={tipo} resultado={resultado} numeros={numeros} /> : null}
      {captura?.direccion ? <VistaSitio captura={captura} resultado={resultado} numeros={numeros} /> : null}
    </div>
  )
}

export default VistaPrevia
