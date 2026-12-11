import { Link } from 'react-router'
import { CabeceraPublica, PiePublico } from '../components/Publico.jsx'
import { CONTACTO, enlaceCorreo, enlaceWhatsapp, hayWhatsapp, MOTIVOS_CONTACTO, numerosWhatsapp } from '../lib/contacto.js'
import './Contacto.css'

function Contacto() {
  const conWhatsapp = hayWhatsapp()
  return (
    <div className="pub ct">
      <CabeceraPublica />

      <main>
        <section className="ct-hero" aria-labelledby="ct-titulo">
          <div className="pub-ancho ct-hero-grilla">
            <div>
              <h1 id="ct-titulo">Escribinos.</h1>
              <p className="pub-entrada">
                Sobre PhishGuard, sobre SafeLink o sobre algo raro que te llegó. Los mensajes los leemos y los
                contestamos nosotros, en español.
              </p>
            </div>

            <dl className="ct-canales">
              <div>
                <dt>Correo</dt>
                <dd>
                  <a className="ct-dato" href={enlaceCorreo('Consulta desde SafeGuard')}>
                    {CONTACTO.correo}
                  </a>
                </dd>
              </div>
              {conWhatsapp ? (
                <div>
                  <dt>WhatsApp</dt>
                  <dd>
                    <ul className="ct-numeros">
                      {numerosWhatsapp().map((item) => (
                        <li key={item.numero}>
                          <a
                            className="ct-dato"
                            href={enlaceWhatsapp('Hola, les escribo desde la página de SafeGuard.', item.numero)}
                            target="_blank"
                            rel="noreferrer"
                          >
                            {item.texto}
                          </a>
                        </li>
                      ))}
                    </ul>
                  </dd>
                </div>
              ) : null}
            </dl>
          </div>
        </section>

        <section className="pub-seccion" aria-labelledby="ct-motivos">
          <div className="pub-ancho">
            <h2 id="ct-motivos">¿Sobre qué nos escribís?</h2>
            <p className="ct-motivos-texto">Elegí uno y se abre con el mensaje ya escrito. Lo podés cambiar antes de mandarlo.</p>
            <div className="ct-motivos">
              {MOTIVOS_CONTACTO.map((motivo) => (
                <article key={motivo.id}>
                  <h3>{motivo.titulo}</h3>
                  <p>{motivo.texto}</p>
                  <ul className="ct-motivo-acciones">
                    {conWhatsapp ? (
                      <li>
                        <a className="pub-enlace" href={enlaceWhatsapp(motivo.mensaje)} target="_blank" rel="noreferrer">
                          Por WhatsApp
                        </a>
                      </li>
                    ) : null}
                    <li>
                      <a className="pub-enlace" href={enlaceCorreo(motivo.titulo)}>
                        Por correo
                      </a>
                    </li>
                    <li>
                      <Link className="pub-enlace" to={motivo.pagina.ruta}>
                        {motivo.pagina.texto}
                      </Link>
                    </li>
                  </ul>
                </article>
              ))}
            </div>
          </div>
        </section>

        <section className="pub-seccion ct-aviso" aria-labelledby="ct-aviso-titulo">
          <div className="pub-ancho pub-dos">
            <h2 id="ct-aviso-titulo">Nunca te vamos a pedir claves ni códigos</h2>
            <div>
              <p>
                Ni por correo, ni por WhatsApp, ni por teléfono. Si alguien te los pide en nombre de SafeGuard, es un
                engaño: no le contestes y avisanos.
              </p>
            </div>
          </div>
        </section>
      </main>

      <PiePublico />
    </div>
  )
}

export default Contacto
