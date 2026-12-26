import { Buildings } from '@phosphor-icons/react/dist/csr/Buildings'
import { EnvelopeSimple } from '@phosphor-icons/react/dist/csr/EnvelopeSimple'
import { Lifebuoy } from '@phosphor-icons/react/dist/csr/Lifebuoy'
import { ShieldWarning } from '@phosphor-icons/react/dist/csr/ShieldWarning'
import { Siren } from '@phosphor-icons/react/dist/csr/Siren'
import { WhatsappLogo } from '@phosphor-icons/react/dist/csr/WhatsappLogo'
import { Link } from 'react-router'
import IconoDuo from '../components/IconoDuo.jsx'
import Marco from '../components/Marco.jsx'
import { CONTACTO, enlaceCorreo, enlaceWhatsapp, hayWhatsapp, MOTIVOS_CONTACTO, numerosWhatsapp } from '../lib/contacto.js'
import './Contacto.css'

const ICONO_MOTIVO = {
  phishguard: [Buildings, 'pg'],
  problema: [Lifebuoy, 'azul'],
  sospechoso: [Siren, 'rojo'],
}

function Contacto() {
  const conWhatsapp = hayWhatsapp()
  const [usuario, dominio] = CONTACTO.correo.split('@')
  return (
    <Marco interior>
      <div className="ct">
        <section className="ct-hero" aria-labelledby="ct-titulo">
          <div className="ct-hero-brillo" aria-hidden="true" />
          <div className="ct-ancho ct-hero-cuerpo">
            <div>
              <h1 id="ct-titulo">Hablemos.</h1>
              <p className="ct-sub">
                Escribinos {conWhatsapp ? 'por correo o por WhatsApp' : 'por correo'}, sobre PhishGuard, SafeLink o algo
                que te llegó. Te respondemos nosotros, en español.
              </p>
            </div>
            <div className={conWhatsapp ? 'ct-canales' : 'ct-canales ct-canales-uno'}>
              <a className="ct-canal ct-canal-correo" href={enlaceCorreo('Consulta desde SafeGuard')}>
                <IconoDuo icono={EnvelopeSimple} />
                <span className="ct-canal-texto">
                  <span className="ct-canal-tipo">Correo</span>
                  <strong>
                    {usuario}@<wbr />
                    {dominio}
                  </strong>
                </span>
                <span className="ct-canal-accion">Escribir →</span>
              </a>
              {conWhatsapp ? (
                <div className="ct-canal ct-canal-whatsapp">
                  <IconoDuo icono={WhatsappLogo} tono="verde" />
                  <span className="ct-canal-texto">
                    <span className="ct-canal-tipo">WhatsApp</span>
                    <ul className="ct-numeros">
                      {numerosWhatsapp().map((item) => (
                        <li key={item.numero}>
                          <a
                            href={enlaceWhatsapp('Hola, les escribo desde la página de SafeGuard.', item.numero)}
                            target="_blank"
                            rel="noreferrer"
                          >
                            <strong className="sg-cifra">{item.texto}</strong>
                            <span className="ct-canal-accion">Abrir →</span>
                          </a>
                        </li>
                      ))}
                    </ul>
                  </span>
                </div>
              ) : null}
            </div>
          </div>
        </section>

        <section className="ct-seccion" aria-labelledby="ct-motivos">
          <div className="ct-ancho">
            <h2 id="ct-motivos" className="ct-titulo">
              ¿Sobre qué nos escribís?
            </h2>
            <div className="ct-motivos">
              {MOTIVOS_CONTACTO.map((motivo) => (
                <article key={motivo.id} className={`ct-motivo ct-motivo-${motivo.id}`}>
                  <IconoDuo icono={ICONO_MOTIVO[motivo.id]?.[0] ?? Lifebuoy} tono={ICONO_MOTIVO[motivo.id]?.[1] ?? 'azul'} />
                  <h3>{motivo.titulo}</h3>
                  <p>{motivo.texto}</p>
                  <div className="ct-motivo-acciones">
                    {conWhatsapp ? (
                      <a className="sg-boton-sec sg-boton-chico" href={enlaceWhatsapp(motivo.mensaje)} target="_blank" rel="noreferrer">
                        Escribir por WhatsApp
                      </a>
                    ) : null}
                    <a className={conWhatsapp ? 'sg-enlace' : 'sg-boton-sec sg-boton-chico'} href={enlaceCorreo(motivo.titulo)}>
                      {conWhatsapp ? 'Por correo' : 'Escribir un correo'}
                    </a>
                    <Link className="sg-enlace" to={motivo.pagina.ruta}>
                      {motivo.pagina.texto}
                    </Link>
                  </div>
                </article>
              ))}
            </div>
          </div>
        </section>

        <section className="ct-aviso" aria-labelledby="ct-aviso-titulo">
          <div className="ct-ancho ct-aviso-fila">
            <span className="ct-aviso-icono" aria-hidden="true">
              <ShieldWarning weight="duotone" />
            </span>
            <div>
              <h2 id="ct-aviso-titulo">Nunca te vamos a pedir claves ni códigos</h2>
              <p>
                Ni por correo, ni por WhatsApp, ni por teléfono. Si alguien te los pide en nombre de SafeGuard, es un
                engaño: no respondas y avisanos.
              </p>
            </div>
          </div>
        </section>
      </div>
    </Marco>
  )
}

export default Contacto
