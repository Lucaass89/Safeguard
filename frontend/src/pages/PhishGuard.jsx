import { ChatText } from '@phosphor-icons/react/dist/csr/ChatText'
import { EnvelopeSimple } from '@phosphor-icons/react/dist/csr/EnvelopeSimple'
import { FileText } from '@phosphor-icons/react/dist/csr/FileText'
import { Plus } from '@phosphor-icons/react/dist/csr/Plus'
import { WhatsappLogo } from '@phosphor-icons/react/dist/csr/WhatsappLogo'
import { Link } from 'react-router'
import { Embudo, Tendencia } from '../components/AnalisisEquipo.jsx'
import { Chip } from '../components/ChipEstado.jsx'
import CifraQueCuenta from '../components/CifraQueCuenta.jsx'
import { DibujoAnzuelo } from '../components/Ilustraciones.jsx'
import NoCargo from '../components/NoCargo.jsx'
import { PhishGuardPago } from '../components/PhishGuardAcceso.jsx'
import { iniciales } from '../lib/analisisEquipo.js'
import { botonDePago, estadoDelPlan } from '../lib/planPhishguard.js'
import { toco } from '../lib/tableroEquipo.js'
import { areasOrdenadas, tonoDeArea } from '../lib/tonoArea.js'
import { useCampanas } from '../lib/useCampanas.js'
import { esAdministrador, useMembresia } from '../lib/useMembresia.js'
import { usePlan } from '../lib/usePlan.js'
import { useSesion } from '../lib/useSesion.js'
import './PhishGuard.css'

const ICONO_CANAL = { WhatsApp: WhatsappLogo, SMS: ChatText }

const RESULTADO = {
  datos: { texto: 'Cargó datos', tono: 'rojo', icono: 'mal' },
  clic: { texto: 'Tocó el enlace', tono: 'amarillo', icono: 'alerta' },
}

function porcentaje(parte, total) {
  return total > 0 ? Math.round((parte / total) * 100) : 0
}

function armarReforzar(ultima) {
  return ultima.eventos
    .filter(toco)
    .map((evento, indice) => ({
      id: evento.empleados?.id ?? `${ultima.id}-${indice}`,
      nombre: evento.empleados?.nombre || 'Sin nombre',
      area: evento.empleados?.departamento?.trim() || 'General',
      resultado: evento.ingreso_datos ? 'datos' : 'clic',
    }))
    .sort((a, b) => (a.resultado === b.resultado ? 0 : a.resultado === 'datos' ? -1 : 1))
}

function AnilloCampana({ valor }) {
  const radio = 52
  const largo = 2 * Math.PI * radio
  return (
    <div className="phish-anillo">
      <svg viewBox="0 0 120 120" aria-hidden="true">
        <defs>
          <linearGradient id="phish-anillo-degradado" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0" className="phish-anillo-color-0" />
            <stop offset="1" className="phish-anillo-color-1" />
          </linearGradient>
        </defs>
        <circle cx="60" cy="60" r={radio} className="phish-anillo-fondo" />
        <circle
          cx="60"
          cy="60"
          r={radio}
          className="phish-anillo-valor"
          style={{ '--lleno': (largo * valor) / 100, '--largo': largo }}
        />
      </svg>
      <p className="phish-anillo-centro">
        <strong>
          <CifraQueCuenta valor={valor} duracion={1100} /> %
        </strong>
        <span>tocó el enlace</span>
      </p>
    </div>
  )
}

function CampanaActiva({ campana, previa }) {
  const clic = porcentaje(campana.clics, campana.enviados)
  const diferencia = previa ? clic - porcentaje(previa.clics, previa.enviados) : null
  const IconoCanal = ICONO_CANAL[campana.canal] ?? EnvelopeSimple

  return (
    <section className="phish-campana" aria-labelledby="phish-campana-titulo">
      <div className="phish-campana-cabeza">
        <p className="phish-canal">
          <IconoCanal weight="bold" aria-hidden="true" />
          <span>Última campaña · {campana.canal}</span>
        </p>
        <h2 id="phish-campana-titulo">{campana.nombre}</h2>
      </div>
      <div className="phish-campana-cifra">
        <AnilloCampana valor={clic} />
        <div className="phish-campana-resumen">
          <p>
            <strong>
              {campana.clics} de {campana.enviados}
            </strong>{' '}
            {campana.clics === 1 ? 'tocó' : 'tocaron'} el enlace
          </p>
          <Tendencia diferencia={diferencia} reciente={campana.reciente} />
        </div>
      </div>
      <Embudo
        campana={{
          recibieron: campana.enviados,
          clics: campana.clics,
          datos: campana.datos,
          capacitacion: campana.capacitados,
        }}
      />
    </section>
  )
}

function Reforzar({ personas, areas }) {
  return (
    <section className="phish-bloque" aria-labelledby="phish-reforzar">
      <h2 id="phish-reforzar">Para reforzar</h2>
      {personas.length === 0 ? (
        <p className="phish-lista-vacia">En la última simulación nadie tocó el enlace.</p>
      ) : (
        <ul className="phish-lista">
          {personas.map((persona) => (
            <li className="phish-item" key={persona.id}>
              <span
                className={`phish-avatar sg-avatar-area sg-tono-area-${tonoDeArea(persona.area, areas)}`}
                aria-hidden="true"
              >
                {iniciales(persona.nombre)}
              </span>
              <span className="phish-item-cuerpo">
                <span className="phish-item-texto">
                  <strong>{persona.nombre}</strong>
                  <span>{persona.area}</span>
                </span>
                <Chip tono={RESULTADO[persona.resultado].tono} icono={RESULTADO[persona.resultado].icono}>
                  {RESULTADO[persona.resultado].texto}
                </Chip>
              </span>
            </li>
          ))}
        </ul>
      )}
    </section>
  )
}

function PlanDeLaApp({ vigencia }) {
  const estado = estadoDelPlan(vigencia)
  if (!estado) return null
  return (
    <section className="phish-plan" aria-label="Tu plan">
      <Chip tono={estado.tono} icono={estado.icono}>
        {estado.rotulo}
      </Chip>
      <p>{estado.texto}</p>
      {vigencia.estado === 'vigente' ? null : (
        <Link className="phish-plan-pagar" to="/adquirir">
          {botonDePago(vigencia)}
        </Link>
      )}
    </section>
  )
}

function PhishGuard() {
  const { sesion, cargando } = useSesion()
  const membresia = useMembresia()
  const admin = Boolean(sesion) && esAdministrador(membresia.rol)
  const listo = !cargando && !membresia.cargando
  const datos = useCampanas(listo && admin ? membresia.organizacionId : null)
  const vigencia = usePlan(listo && admin ? membresia.organizacionId : null)
  const enPausa = vigencia?.estado === 'terminado'

  if (!listo) return <p className="phish-estado">Revisando tu plan…</p>

  if (membresia.fallo) return <NoCargo titulo="No pudimos revisar tu plan" alReintentar={membresia.reintentar} />

  if (!admin) {
    return (
      <div className="phish">
        <h1 className="visualmente-oculto">PhishGuard</h1>
        <PhishGuardPago />
      </div>
    )
  }

  if (datos.cargando) return <p className="phish-estado">Buscando tus campañas…</p>

  if (datos.error) return <NoCargo titulo="No pudimos leer tus campañas" alReintentar={datos.reintentar} />

  const [ultima, ...anteriores] = datos.campanas
  const enviada = Boolean(ultima?.enviados)
  const previa = anteriores.find((campana) => campana.enviados > 0) ?? null
  const reforzar = enviada ? armarReforzar(ultima) : []
  const areas = areasOrdenadas(datos.campanas.flatMap((campana) => campana.eventos.map((evento) => evento.empleados ?? {})))
  const hayInforme = datos.campanas.some((campana) => campana.enviados > 0)
  const hayCampanas = datos.campanas.length > 0

  return (
    <div className={hayCampanas && !enPausa ? 'phish phish-con-fab' : 'phish'}>
      <h1 className="visualmente-oculto">PhishGuard</h1>
      <PlanDeLaApp vigencia={vigencia} />
      {enviada ? (
        <CampanaActiva campana={ultima} previa={previa} />
      ) : ultima ? (
        <section className="phish-vacio" aria-labelledby="phish-sin-envio">
          <DibujoAnzuelo className="phish-vacio-dibujo" />
          <h2 id="phish-sin-envio">Todavía no enviaste esta simulación</h2>
          <p>
            {ultima.nombre} todavía no le llegó a nadie. Cuando la envíes, acá vas a ver quién hace clic y quién
            lee la lección sin caer.
          </p>
          {enPausa ? null : (
            <Link className="phish-armar" to="/phishguard/campanas" state={{ abrir: ultima.id }}>
              Enviar simulación
            </Link>
          )}
        </section>
      ) : (
        <section className="phish-vacio" aria-label="Sin campaña activa">
          <DibujoAnzuelo className="phish-vacio-dibujo" />
          <h2>No hay una simulación en curso</h2>
          <p>Armá una y mirá quién hace clic, quién da datos y quién lee la lección sin caer.</p>
          {enPausa ? null : (
            <Link className="phish-armar" to="/phishguard/campanas">
              Armar una simulación
            </Link>
          )}
        </section>
      )}

      {enviada ? <Reforzar personas={reforzar} areas={areas} /> : null}

      {hayInforme ? (
        <Link className="phish-exportar" to="/phishguard/informe">
          <FileText weight="duotone" aria-hidden="true" />
          <span>Exportar informe</span>
        </Link>
      ) : (
        <div className="phish-exportar-bloque">
          <button className="phish-exportar" type="button" disabled aria-describedby="phish-exportar-nota">
            <FileText weight="duotone" aria-hidden="true" />
            <span>Exportar informe</span>
          </button>
          <p id="phish-exportar-nota">Vas a poder exportarlo cuando una simulación tenga envíos.</p>
        </div>
      )}

      {hayCampanas && !enPausa ? (
        <Link className="phish-fab" to="/phishguard/campanas">
          <Plus weight="bold" aria-hidden="true" />
          <span>Nueva campaña</span>
        </Link>
      ) : null}
    </div>
  )
}

export default PhishGuard
