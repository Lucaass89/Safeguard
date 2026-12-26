import { useEffect } from 'react'
import { Link, Navigate, useParams } from 'react-router'
import { ArrowRight } from '@phosphor-icons/react/dist/csr/ArrowRight'
import { BookOpenText } from '@phosphor-icons/react/dist/csr/BookOpenText'
import { Medal } from '@phosphor-icons/react/dist/csr/Medal'
import { Megaphone } from '@phosphor-icons/react/dist/csr/Megaphone'
import FaroPersonaje from '../components/FaroPersonaje.jsx'
import IconoDuo from '../components/IconoDuo.jsx'
import {
  MarcoLeccion,
  MensajeConPistas,
  NotasAMano,
  PistaDelCaso,
  VistaDeAdministracion,
} from '../components/LeccionSimulacion.jsx'
import { SIN_CONEXION } from '../lib/mensajeDeError.js'
import { pistasDelMensaje, SENALES_RECONOCIDAS, textoDeLeccion } from '../lib/pistasMensaje.js'
import { vigilarPersona } from '../lib/senalPersona.js'
import { useSimulacion } from '../lib/useSimulacion.js'

const CONFETI = Array.from({ length: 8 }, (_, indice) => indice)

function Reconocimiento() {
  const { token } = useParams()
  const { inicial, ficha, error, noCargo, reintentar, administra, registrar } = useSimulacion(token)
  const falta = Boolean(inicial) && !inicial.hizo_clic && !inicial.reconocio

  useEffect(() => {
    if (!falta) return undefined
    return vigilarPersona(window, () => registrar('reconocimiento'))
  }, [falta, registrar])

  if (error) {
    return (
      <MarcoLeccion
        portada={
          <section className="lec-portada">
            <FaroPersonaje className="lec-faro" sinLuz animo="dudando" />
            <h1>{error}</h1>
            <Link to="/" className="sg-boton-sec">
              Ir a SafeGuard
            </Link>
          </section>
        }
      />
    )
  }

  if (noCargo) {
    return (
      <MarcoLeccion
        portada={
          <section className="lec-portada" role="alert">
            <FaroPersonaje className="lec-faro" sinLuz animo="dudando" />
            <h1>No pudimos cargar esta página</h1>
            <p className="lec-bajada">{SIN_CONEXION}</p>
            <button type="button" className="sg-boton sg-boton-pg" onClick={reintentar}>
              Probar de nuevo
            </button>
          </section>
        }
      />
    )
  }

  if (!inicial) {
    return (
      <MarcoLeccion
        portada={
          <section className="lec-portada">
            <p className="lec-bajada">Cargando…</p>
          </section>
        }
      />
    )
  }

  if (inicial.hizo_clic && !inicial.capacitado) return <Navigate to={`/simulacion/${token}`} replace />

  if (inicial.hizo_clic) {
    return (
      <MarcoLeccion
        portada={
          <section className="lec-portada">
            <IconoDuo icono={BookOpenText} tono="pg" tamano="grande" />
            <h1>Esta parte ya la viste</h1>
            <p className="lec-bajada">
              Tocaste el enlace de la simulación y ya terminaste la explicación. Gracias por completar el
              entrenamiento.
            </p>
            <Link to={`/simulacion/${token}`} className="sg-boton-sec">
              Verla de nuevo
            </Link>
          </section>
        }
      />
    )
  }

  const marcas = pistasDelMensaje(ficha)
  const leccion = textoDeLeccion(ficha.leccion)
  const nombre = String(ficha.nombre ?? '').trim()
  const senales = marcas.pistas.map((pista) => ({ ...pista, texto: SENALES_RECONOCIDAS[pista.id] }))

  return (
    <>
      {administra && <VistaDeAdministracion />}
      <MarcoLeccion
        variante="festejo"
        portada={
          <section className="lec-portada">
            <div className="lec-medalla" aria-hidden="true">
              {CONFETI.map((numero) => (
                <span key={numero} className="lec-confeti" />
              ))}
              <span className="lec-medalla-circulo">
                <Medal weight="duotone" />
              </span>
              <FaroPersonaje className="lec-medalla-faro" sinLuz animo="feliz" brazos="festeja" />
            </div>
            <h1>{nombre ? `¡Lo hiciste bien, ${nombre}!` : '¡Lo hiciste bien!'}</h1>
            <p className="lec-bajada">
              Era un ejercicio de tu organización y no tocaste el enlace. Eso es exactamente lo que había que hacer.
            </p>
          </section>
        }
      >
        <section aria-labelledby="lec-mensaje-titulo">
          <div className="lec-seccion-cabeza">
            <h2 id="lec-mensaje-titulo">Las señales que tenía</h2>
            <p>Las marcamos para que las tengas a mano la próxima vez.</p>
          </div>
          <div className="lec-pistas">
            <MensajeConPistas canal={ficha.canal} marcas={marcas} />
            <NotasAMano titulo="Bien visto:" notas={senales} />
          </div>
        </section>
        <PistaDelCaso rotulo="La pista de este caso" titulo={leccion.titulo}>
          <p>{leccion.cuerpo}</p>
        </PistaDelCaso>
        <section className="sg-tarjeta lec-avisar" aria-labelledby="lec-avisar-titulo">
          <IconoDuo icono={Megaphone} tono="pg" tamano="grande" />
          <div>
            <h2 id="lec-avisar-titulo">Si te llega uno de verdad</h2>
            <p>
              Avisale a quien se ocupa de sistemas en tu organización y borralo sin tocar el enlace. Así cuidás también
              al resto.
            </p>
          </div>
          <Link to="/" className="sg-boton-sec">
            Conocer SafeGuard
            <ArrowRight weight="bold" aria-hidden="true" />
          </Link>
        </section>
      </MarcoLeccion>
    </>
  )
}

export default Reconocimiento
