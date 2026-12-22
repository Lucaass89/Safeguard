import { Link, Navigate } from 'react-router'
import FaroPersonaje from '../components/FaroPersonaje.jsx'
import Marco from '../components/Marco.jsx'
import { esAppNativa } from '../lib/esAppNativa.js'
import './NoEncontrada.css'

function NoEncontrada() {
  if (esAppNativa()) return <Navigate to="/" replace />
  return (
    <Marco interior>
      <section className="ne" aria-labelledby="ne-titulo">
        <div className="ne-escena" aria-hidden="true">
          <span className="ne-cuatro">4</span>
          <FaroPersonaje className="ne-faro" sinLuz animo="dudando" />
          <span className="ne-cuatro">4</span>
        </div>
        <h1 id="ne-titulo">Acá no hay nada, ni luz.</h1>
        <p>
          Esta dirección no existe o cambió de lugar. Si te llegó en un mensaje y no la esperabas, desconfiá: revisala
          antes de tocar otra cosa.
        </p>
        <div className="ne-botones">
          <Link className="sg-boton" to="/">
            Ir al inicio
          </Link>
          <Link className="sg-boton-sec" to="/personas#revisar">
            Revisar algo que me llegó
          </Link>
        </div>
      </section>
    </Marco>
  )
}

export default NoEncontrada
