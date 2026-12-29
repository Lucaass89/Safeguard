import { Component } from 'react'
import { esFalloDeCarga } from '../lib/cargaDiferida.js'
import { alcanzaElNavegador } from '../lib/navegadorViejo.js'
import { textoDelError } from '../lib/avisoErrores.js'
import { avisarError } from '../lib/registrarErrores.js'
import FaroPersonaje from './FaroPersonaje.jsx'
import './ErrorDeCarga.css'

class ErrorDeCarga extends Component {
  constructor(props) {
    super(props)
    this.state = { error: null }
  }

  static getDerivedStateFromError(error) {
    return { error }
  }

  componentDidCatch(error) {
    if (!esFalloDeCarga(error)) avisarError('pantalla', textoDelError(error))
  }

  componentDidUpdate(previas) {
    if (this.state.error && previas.ruta !== this.props.ruta) this.setState({ error: null })
  }

  render() {
    const { error } = this.state
    if (!error) return this.props.children
    const deCarga = esFalloDeCarga(error)
    if (!alcanzaElNavegador()) {
      return (
        <main className="sg-fallo-carga" role="alert">
          <FaroPersonaje className="sg-fallo-carga-faro" sinLuz animo="dudando" />
          <h1>Este navegador es muy viejo para abrir esta parte</h1>
          <p>Actualizá el sistema del teléfono o el navegador y entrá de nuevo. Si no se puede, probá desde otro aparato.</p>
          <a className="sg-boton" href="/">
            Ir al inicio
          </a>
        </main>
      )
    }
    return (
      <main className="sg-fallo-carga" role="alert">
        <FaroPersonaje className="sg-fallo-carga-faro" sinLuz animo={deCarga ? 'dudando' : 'alerta'} />
        <h1>{deCarga ? 'No pudimos abrir esta página' : 'Algo falló al abrir esta página'}</h1>
        {deCarga ? (
          <p>Puede ser la conexión: revisala y probá de nuevo.</p>
        ) : (
          <p>
            Probá de nuevo. Si vuelve a pasar, contanos desde{' '}
            <a className="sg-enlace" href="/contacto">
              Contacto
            </a>
            .
          </p>
        )}
        <button type="button" className="sg-boton" onClick={() => window.location.reload()}>
          Probar de nuevo
        </button>
      </main>
    )
  }
}

export default ErrorDeCarga
