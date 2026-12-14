import { useId } from 'react'
import { Check } from '@phosphor-icons/react/dist/csr/Check'
import {
  avanceDelDeslizador,
  deslizadorDePersonas,
  escalonesDePrecio,
  marcasDelDeslizador,
  MAX_DESLIZADOR,
  partesDelPrecio,
  personasDelDeslizador,
} from '../lib/deslizadorPrecio.js'
import { formatoUsd, MARGEN_PORCENTAJE, MAX_PERSONAS, MIN_PERSONAS, MINIMO_USD, precioPhishguard } from '../lib/precioPhishguard.js'
import './CalculadoraPrecio.css'

const ESCALONES = escalonesDePrecio()
const MARCAS = marcasDelDeslizador()

function CalculadoraPrecio({ valor, onCambiar, children }) {
  const id = useId()
  const precio = precioPhishguard(valor)
  const partes = partesDelPrecio(precio)
  const posicion = deslizadorDePersonas(valor)
  const personas = precio?.personas

  return (
    <div className="calc">
      <div className="calc-elegir">
        <label className="calc-pregunta" htmlFor={`${id}-cantidad`}>
          ¿Cuántas personas van a recibir las simulaciones?
        </label>
        <div className="calc-cantidad">
          <input
            id={`${id}-cantidad`}
            className="calc-campo"
            type="number"
            inputMode="numeric"
            min={MIN_PERSONAS}
            max={MAX_PERSONAS}
            step="1"
            value={valor}
            aria-describedby={`${id}-total`}
            onChange={(evento) => onCambiar(evento.target.value)}
          />
          <span>personas</span>
        </div>
        <div className="calc-escalones" aria-hidden="true">
          {ESCALONES.map((escalon) => (
            <div
              key={escalon.rango}
              className={precio?.tramo === escalon.tramo ? 'calc-escalon calc-escalon-activo' : 'calc-escalon'}
              style={{ '--alto': escalon.alto / 100 }}
            >
              <span className="calc-escalon-tarifa">
                <small>USD</small> {escalon.tarifa}
              </span>
              <span className="calc-escalon-barra" />
              <span className="calc-escalon-rango">{escalon.rango}</span>
            </div>
          ))}
        </div>
        <input
          className="calc-deslizador"
          type="range"
          min="1"
          max={MAX_DESLIZADOR}
          step="1"
          value={posicion}
          aria-label="Cantidad de personas"
          aria-valuetext={personas ? `${personas.toLocaleString('es-AR')} ${personas === 1 ? 'persona' : 'personas'}` : undefined}
          style={{ '--avance': avanceDelDeslizador(posicion) / 100 }}
          onChange={(evento) => onCambiar(String(personasDelDeslizador(evento.target.value)))}
        />
        <div className="calc-marcas" aria-hidden="true">
          {MARCAS.map((marca) => (
            <span key={marca}>{marca}</span>
          ))}
        </div>
        <p className="calc-tramos-nota">Cada persona paga la tarifa del tramo en el que cae tu organización.</p>
      </div>

      <div className="calc-total">
        <p className="sg-chip sg-chip-pg calc-chip">Pago único · sin suscripción</p>
        <div id={`${id}-total`} aria-live="polite">
          {partes ? (
            <>
              <p className="calc-cifra">
                <small>{partes.moneda}</small>
                <strong>{partes.cifra}</strong>
                <span>por mes</span>
              </p>
              <p className="calc-pesos">
                En pesos: <strong>{partes.pesos}</strong>, con USD 1 = $ 1.500.
              </p>
              <p className="calc-detalle">
                {precio.aplicaMinimo
                  ? `Con ${precio.personas} ${precio.personas === 1 ? 'persona' : 'personas'} se cobra el mínimo de ${formatoUsd(MINIMO_USD)} por mes.`
                  : `${precio.personas.toLocaleString('es-AR')} personas × USD ${partes.porPersona}.`}
              </p>
            </>
          ) : (
            <p className="calc-error">Escribí un número entero de 1 a 10.000.</p>
          )}
        </div>
        <ul className="calc-incluye">
          <li>
            <Check weight="bold" aria-hidden="true" />
            Pagás el primer mes con Mercado Pago, en pesos, y PhishGuard se activa en tu cuenta.
          </li>
          <li>
            <Check weight="bold" aria-hidden="true" />
            No se renueva solo: no hay suscripción ni pago anual.
          </li>
          <li>
            <Check weight="bold" aria-hidden="true" />
            Margen del {MARGEN_PORCENTAJE} % para sumar a alguien de último momento.
          </li>
        </ul>
        {children}
      </div>
    </div>
  )
}

export default CalculadoraPrecio
