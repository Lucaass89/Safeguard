import { EnvelopeSimple } from '@phosphor-icons/react/dist/csr/EnvelopeSimple'
import { GraduationCap } from '@phosphor-icons/react/dist/csr/GraduationCap'
import { HandHeart } from '@phosphor-icons/react/dist/csr/HandHeart'
import { Info } from '@phosphor-icons/react/dist/csr/Info'
import { LockKey } from '@phosphor-icons/react/dist/csr/LockKey'
import { Tag } from '@phosphor-icons/react/dist/csr/Tag'
import { Link } from 'react-router'
import { EnCorto, Indice, Seccion } from '../components/Legal.jsx'
import Marco from '../components/Marco.jsx'
import { CONTACTO, enlaceCorreo } from '../lib/contacto.js'
import { EN_CORTO_GUIA, INDICE_GUIA, SECCIONES_GUIA } from '../lib/guiaPhishguard.js'
import './Legal.css'

const ICONOS_EN_CORTO = [GraduationCap, LockKey, Tag, HandHeart, EnvelopeSimple]
const EN_CORTO = EN_CORTO_GUIA.map((texto, indice) => ({ icono: ICONOS_EN_CORTO[indice] ?? Info, texto }))

function Guia() {
  return (
    <Marco interior>
      <div className="lg">
        <header className="lg-hero">
          <div className="lg-ancho">
            <p className="lg-eti">Guía · PhishGuard</p>
            <h1>Cómo usar PhishGuard paso a paso</h1>
            <p className="lg-sub">
              Desde que pedís el piloto hasta que le mostrás los resultados a la gerencia. Si algo no te sale, escribinos
              por correo.
            </p>
            <div className="lg-acciones">
              <a className="lg-boton" href={enlaceCorreo('Consulta sobre PhishGuard')}>
                Escribinos a {CONTACTO.correo}
              </a>
              <Link className="lg-boton-sec" to="/empresas">
                Ver PhishGuard
              </Link>
            </div>
          </div>
        </header>

        <div className="lg-ancho lg-grilla">
          <Indice items={INDICE_GUIA} />

          <div className="lg-texto">
            <EnCorto items={EN_CORTO} />

            {SECCIONES_GUIA.map((seccion, indice) => (
              <Seccion key={seccion.id} id={seccion.id} numero={indice + 1} titulo={seccion.titulo}>
                <p>{seccion.intro}</p>
                <ol className="lg-lista">
                  {seccion.pasos.map((paso) => (
                    <li key={paso}>{paso}</li>
                  ))}
                </ol>
                {seccion.nota ? <p>{seccion.nota}</p> : null}
                {seccion.enlace ? (
                  <p>
                    <Link to={seccion.enlace.a}>{seccion.enlace.texto}</Link>
                  </p>
                ) : null}
              </Seccion>
            ))}
          </div>
        </div>
      </div>
    </Marco>
  )
}

export default Guia
