import { useState } from 'react'
import { ListChecks } from '@phosphor-icons/react/dist/csr/ListChecks'
import IconoDuo from './IconoDuo.jsx'
import { elegirPortapapeles } from '../lib/portapapeles.js'
import './CuidadosCuenta.css'

function Tilde() {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="m5 12.5 4.5 4.5L19 7.5" />
    </svg>
  )
}

function CuidadosCuenta({ estado, onAlternar, abiertaAlEmpezar = false }) {
  const avance = Math.round((estado.listas / estado.total) * 100)
  const [abierta, setAbierta] = useState(abiertaAlEmpezar)

  return (
    <details className="prog prog-caja prog-plegable" open={abierta} onToggle={(evento) => setAbierta(evento.currentTarget.open)}>
      <summary className="prog-cabeza">
        <IconoDuo icono={ListChecks} tamano="chico" />
        <span className="prog-cabeza-texto">
          <span className="prog-titulo">Tu cuenta, más segura</span>
          <span className="prog-bajada">{abierta ? 'Tocá cada punto para ver cómo hacerlo.' : 'Cuidados simples para tus cuentas. Tocá para verlos.'}</span>
        </span>
        <span className="prog-cuenta">
          {estado.listas} de {estado.total}
        </span>
      </summary>
      <div
        className="prog-barra"
        role="progressbar"
        aria-valuemin={0}
        aria-valuemax={estado.total}
        aria-valuenow={estado.listas}
        aria-label="Avance de la lista"
      >
        <span style={{ width: `${avance}%` }} />
      </div>
      <ul className="prog-tareas">
        {estado.tareas.map((tarea) => (
          <li key={tarea.id} className={tarea.hecha ? 'prog-tarea prog-tarea-hecha' : 'prog-tarea'}>
            <details>
              <summary>
                <span className="prog-tarea-marca" aria-hidden="true">
                  {tarea.hecha ? <Tilde /> : null}
                </span>
                <span>{tarea.titulo}</span>
              </summary>
              <p>{tarea.como}</p>
              {tarea.automatica ? (
                tarea.hecha ? null : (
                  <button type="button" className="prog-tarea-boton" onClick={() => elegirPortapapeles(true)}>
                    Activarlo
                  </button>
                )
              ) : (
                <button type="button" className="prog-tarea-boton" onClick={() => onAlternar(tarea.id)}>
                  {tarea.hecha ? 'Desmarcar' : 'Ya lo hice'}
                </button>
              )}
            </details>
          </li>
        ))}
      </ul>
    </details>
  )
}

export default CuidadosCuenta
