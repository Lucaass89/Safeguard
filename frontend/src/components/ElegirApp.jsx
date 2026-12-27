import { ArrowRight } from '@phosphor-icons/react/dist/csr/ArrowRight'
import { Link } from 'react-router'
import { datoPhishGuard, datoSafeLink } from '../lib/elegirApp.js'
import { DIAS_DE_PILOTO } from '../lib/pedidoPiloto.js'
import { saludo } from '../lib/saludo.js'
import { useAhora } from '../lib/useAhora.js'
import { useTotalesPropios } from '../lib/useAnalisisPropios.js'
import { CorreoYTablero } from './DibujosEmpresas.jsx'
import { CelularResultado } from './DibujosPersonas.jsx'
import './ElegirApp.css'

function ElegirApp({ nombre, acceso, tablero, onElegir }) {
  const totales = useTotalesPropios()
  const hora = useAhora().getHours()
  const hola = nombre ? `${saludo(hora)}, ${nombre}` : saludo(hora)
  const datoPhish = acceso ? datoPhishGuard(tablero) : ''
  const flecha = <ArrowRight weight="bold" className="ea-flecha" aria-hidden="true" />

  return (
    <section className="ea" aria-labelledby="ea-titulo">
      <h1 id="ea-titulo" className="visualmente-oculto">
        ¿Qué aplicación querés usar?
      </h1>
      <div className="ea-lado ea-safelink">
        <p className="ea-hola">{hola} · elegí una aplicación</p>
        <div className="ea-textos">
          <p className="ea-etiqueta">Para vos</p>
          <h2 className="ea-nombre">SafeLink</h2>
          <p className="ea-texto">Revisá lo que te llega antes de abrirlo: enlaces, mensajes, correos y archivos.</p>
          <p className="ea-dato">{totales.cargando ? 'Contando tus revisiones…' : datoSafeLink(totales)}</p>
          <button type="button" className="ea-entrar" onClick={() => onElegir('safelink')}>
            Entrar a SafeLink
            {flecha}
          </button>
        </div>
        <div className="ea-dibujo" aria-hidden="true">
          <CelularResultado className="ea-celular" />
        </div>
      </div>
      <div className="ea-lado ea-phish">
        <div className="ea-textos">
          <p className="ea-etiqueta">Para tu equipo</p>
          <h2 className="ea-nombre">PhishGuard</h2>
          <p className="ea-texto">Simulá correos de phishing y enseñale a cada persona en el momento.</p>
          <p className="ea-dato">
            {acceso === false
              ? `Empieza con un piloto gratis de ${DIAS_DE_PILOTO} días`
              : acceso === null
                ? 'Revisando tu plan…'
                : datoPhish || 'Tu equipo, las campañas y el tablero'}
          </p>
          {acceso === false ? (
            <Link className="ea-entrar" to="/empresas">
              Conocer PhishGuard
              {flecha}
            </Link>
          ) : (
            <button type="button" className="ea-entrar" onClick={() => onElegir('phishguard')} disabled={acceso === null}>
              Entrar a PhishGuard
              {flecha}
            </button>
          )}
        </div>
        <div className="ea-dibujo" aria-hidden="true">
          <CorreoYTablero className="ea-pila" />
        </div>
      </div>
    </section>
  )
}

export default ElegirApp
