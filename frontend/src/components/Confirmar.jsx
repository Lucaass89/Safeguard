import { useEffect, useId, useRef } from 'react'
import { useAtras } from '../lib/useAtras.js'

function Confirmar({ titulo, texto, accion, accionOcupada = accion, ocupado = false, error = null, alConfirmar, alCerrar }) {
  const id = useId()
  const dialogo = useRef(null)

  function cerrar() {
    if (!ocupado) alCerrar()
  }

  useAtras(true, cerrar)

  useEffect(() => {
    const nodo = dialogo.current
    const antes = document.activeElement
    if (nodo && !nodo.open) nodo.showModal()
    return () => {
      if (nodo?.open) nodo.close()
      antes?.focus?.()
    }
  }, [])

  return (
    <dialog
      ref={dialogo}
      className="perfil-dialogo"
      aria-modal="true"
      aria-labelledby={`${id}-titulo`}
      aria-describedby={`${id}-texto`}
      onCancel={(evento) => {
        evento.preventDefault()
        cerrar()
      }}
    >
      <h2 id={`${id}-titulo`}>{titulo}</h2>
      <p id={`${id}-texto`}>{texto}</p>
      <div aria-live="polite">{error ? <p className="panel-error">{error}</p> : null}</div>
      <div className="perfil-modal-acciones">
        <button type="button" className="panel-boton-borde" onClick={cerrar} disabled={ocupado}>
          Cancelar
        </button>
        <button type="button" className="perfil-borrar" onClick={alConfirmar} disabled={ocupado} aria-busy={ocupado}>
          {ocupado ? accionOcupada : accion}
        </button>
      </div>
    </dialog>
  )
}

export default Confirmar
