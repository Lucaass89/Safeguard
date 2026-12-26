import { ArrowBendDownRight } from '@phosphor-icons/react/dist/csr/ArrowBendDownRight'
import { WarningCircle } from '@phosphor-icons/react/dist/csr/WarningCircle'
import { useState } from 'react'
import { copiarTexto } from '../lib/copiar.js'
import { crudoParaVer } from '../lib/qrContenido.js'
import { partesDelHost } from '../lib/vistaPrevia.js'
import { vistaDeQr } from '../lib/vistaQr.js'
import DibujoDelCodigo from './DibujoDelCodigo.jsx'
import './CodigoQr.css'

function Destino({ direccion }) {
  const { sub, dominio } = partesDelHost(direccion)
  return (
    <p className="cqr-destino">
      <ArrowBendDownRight weight="bold" aria-hidden="true" />
      <span>
        <span className="cqr-chico">El código abre</span>
        <span className="cqr-host">
          {sub}
          <strong>{dominio}</strong>
        </span>
      </span>
    </p>
  )
}

function Crudo({ texto }) {
  return (
    <details className="cqr-crudo">
      <summary>Ver todo lo que trae el código</summary>
      <pre>{texto ? crudoParaVer(texto) : '(vacío)'}</pre>
    </details>
  )
}

function Copiar({ rotulo, valor }) {
  const [estado, setEstado] = useState('')
  async function copiar() {
    setEstado((await copiarTexto(valor)) ? 'Copiado' : 'No se pudo copiar')
  }
  return (
    <button type="button" className="cqr-boton" onClick={copiar}>
      <span aria-live="polite">{estado || rotulo}</span>
    </button>
  )
}

export function CodigoWeb({ foto, leido }) {
  return (
    <section className="cqr cqr-web" aria-label="Lo que escaneaste">
      {foto ? <img className="cqr-foto" src={foto} alt="El código QR que escaneaste" /> : null}
      <div className="cqr-cuerpo">
        <h3 className="cqr-titulo">Lo que escaneaste</h3>
        <Destino direccion={leido.valor} />
        {leido.invisibles ? <p className="cqr-nota">El código traía letras invisibles. Las sacamos para revisar la dirección de verdad.</p> : null}
        <Crudo texto={leido.crudo} />
      </div>
    </section>
  )
}

export function CodigoLeido({ foto, leido, onRevisarEnlace, tono = '', breve = false }) {
  const vista = vistaDeQr(leido)
  const propio = leido.nivel === null
  return (
    <section className={`cqr cqr-leido${tono ? ` cqr-${tono}` : ''}`} aria-label="Lo que escaneaste">
      <div className="cqr-cabeza">
        {foto ? <img className="cqr-foto" src={foto} alt="El código QR que escaneaste" /> : null}
        <div>
          <p className="cqr-chico">Escaneaste</p>
          <h3 className="cqr-titulo">{leido.titulo}</h3>
        </div>
      </div>
      {breve ? null : <DibujoDelCodigo vista={vista} />}
      {leido.regla ? (
        <p className="cqr-regla">
          <WarningCircle weight="fill" aria-hidden="true" />
          {leido.regla}
        </p>
      ) : null}
      {vista.resto.length ? (
        <dl className="cqr-datos">
          {vista.resto.map(([clave, valor], indice) => (
            <div key={`${clave}-${indice}`}>
              <dt>{clave}</dt>
              <dd>{valor}</dd>
            </div>
          ))}
        </dl>
      ) : null}
      {leido.nota ? <p className="cqr-aviso">{leido.nota}</p> : null}
      {leido.consejo && propio ? <p className="cqr-nota">{leido.consejo}</p> : null}
      {!breve && (leido.enlace || (leido.copiar && leido.nivel !== 'rojo')) ? (
        <div className="cqr-botones">
          {leido.enlace && onRevisarEnlace ? (
            <button type="button" className="cqr-boton cqr-boton-fuerte" onClick={() => onRevisarEnlace(leido.enlace)}>
              Revisar el enlace que trae
            </button>
          ) : null}
          {leido.copiar && leido.nivel !== 'rojo' ? <Copiar {...leido.copiar} /> : null}
        </div>
      ) : null}
      <Crudo texto={leido.crudo} />
    </section>
  )
}
