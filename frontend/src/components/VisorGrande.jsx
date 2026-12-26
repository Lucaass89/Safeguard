import { X } from '@phosphor-icons/react/dist/csr/X'
import { useEffect, useRef } from 'react'
import { useAtras } from '../lib/useAtras.js'

function VisorGrande({ titulo, nota, tono = 'gris', onCerrar, children }) {
  const ref = useRef(null)

  useAtras(true, () => ref.current?.close())

  useEffect(() => {
    const dialogo = ref.current
    if (dialogo && !dialogo.open) dialogo.showModal?.()
  }, [])

  return (
    <dialog
      ref={ref}
      className={`vpr-visor vpr-${tono}`}
      aria-label={titulo}
      onClose={onCerrar}
      onClick={(evento) => {
        if (evento.target === evento.currentTarget) evento.currentTarget.close()
      }}
    >
      <div className="vpr-visor-cabeza">
        <p>{titulo}</p>
        <button type="button" className="vpr-visor-cerrar" aria-label="Cerrar" onClick={() => ref.current?.close()}>
          <X weight="bold" aria-hidden="true" />
        </button>
      </div>
      <div className="vpr-visor-cuerpo">{children}</div>
      {nota ? <p className="vpr-visor-nota">{nota}</p> : null}
    </dialog>
  )
}

export default VisorGrande
