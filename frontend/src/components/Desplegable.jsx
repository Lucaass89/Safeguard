import { CaretDown } from '@phosphor-icons/react/dist/csr/CaretDown'
import './Desplegable.css'

function Desplegable({ icono, titulo, texto, abierto, onCambiar, className = '', children }) {
  function alCambiar(evento) {
    const bloque = evento.currentTarget
    if (evento.target !== bloque) return
    if (!bloque.open) for (const video of bloque.querySelectorAll('video')) video.pause()
    onCambiar(bloque.open)
  }

  return (
    <details className={`desp ${className}`.trim()} open={abierto} onToggle={alCambiar}>
      <summary className="desp-cabeza">
        {icono}
        <span className="desp-texto">
          <strong>{titulo}</strong>
          <span>{texto}</span>
        </span>
        <CaretDown className="desp-flecha" weight="bold" aria-hidden="true" />
      </summary>
      <div className="desp-cuerpo">{children}</div>
    </details>
  )
}

export default Desplegable
