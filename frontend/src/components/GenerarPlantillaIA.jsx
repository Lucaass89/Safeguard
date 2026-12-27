import { useEffect, useRef, useState } from 'react'
import { flushSync } from 'react-dom'
import { supabase } from '../lib/supabase.js'
import {
  DIFICULTADES_GENERADOR,
  FUNCION_GENERAR,
  LARGO_MENSAJE,
  TEMAS_GENERADOR,
  borradorAPlantilla,
  normalizarBorrador,
  pedidoGenerador,
  revisarBorrador,
} from '../lib/generarPlantilla.js'
import { etiquetaDificultad, vistaPrevia } from '../lib/armarCampana.js'
import { mostrarEntero } from '../lib/irAlLugar.js'
import { mensajeDeError, mensajeDeFuncion, SIN_CONEXION } from '../lib/mensajeDeError.js'
import AvisoALaVista from './AvisoALaVista.jsx'

function GenerarPlantillaIA({ canal, organizacionId, onCreada }) {
  const [abierto, setAbierto] = useState(false)
  const [tema, setTema] = useState('BANCO')
  const [dificultad, setDificultad] = useState('medio')
  const [conLeccion, setConLeccion] = useState(false)
  const [generando, setGenerando] = useState(false)
  const [guardando, setGuardando] = useState(false)
  const [borrador, setBorrador] = useState(null)
  const [error, setError] = useState(null)
  const caja = useRef(null)
  const armada = useRef(null)

  useEffect(() => {
    if (abierto) mostrarEntero(caja.current, window)
  }, [abierto])

  function cambiar(campo, valor) {
    setBorrador((previo) => (previo ? { ...previo, [campo]: valor } : previo))
  }

  async function generar() {
    setError(null)
    const pedido = pedidoGenerador({ canal, tema, dificultad })
    if (!pedido) {
      setError('Elegí un tema y una dificultad.')
      return
    }
    setGenerando(true)
    setBorrador(null)
    const { data, error: fallo } = await supabase.functions.invoke(FUNCION_GENERAR, {
      body: { ...pedido, incluir_leccion: conLeccion },
    })
    if (fallo || !data?.ok) {
      setError(await mensajeDeFuncion({ data, error: fallo }, 'No se pudo generar la plantilla. Probá de nuevo en un rato.'))
      setGenerando(false)
      return
    }
    setGenerando(false)
    const limpio = normalizarBorrador(data.borrador, pedido)
    if (!limpio) {
      setError('El modelo no devolvió una plantilla usable. Probá de nuevo.')
      return
    }
    flushSync(() => setBorrador(limpio))
    if (armada.current) mostrarEntero(armada.current, window)
  }

  async function usar() {
    if (!borrador) return
    const revision = revisarBorrador(borrador)
    setError(revision.error)
    if (revision.error) return
    setGuardando(true)
    const fila = { id: crypto.randomUUID(), ...borradorAPlantilla(revision.borrador, canal, organizacionId) }
    const { error: fallo } = await supabase.from('plantillas_phishing').insert(fila)
    setGuardando(false)
    if (fallo) {
      setError(mensajeDeError(fallo, `No se pudo guardar la plantilla. ${SIN_CONEXION}`))
      return
    }
    onCreada({ ...fila, amenaza_dominio: null })
    cerrar()
  }

  function cerrar() {
    setAbierto(false)
    setBorrador(null)
    setError(null)
  }

  if (!abierto) {
    return (
      <button type="button" className="nc-ia-abrir" onClick={() => setAbierto(true)}>
        Crear con Cebo (IA)
      </button>
    )
  }

  return (
    <div ref={caja} className="nc-ia a-la-vista">
      <div className="nc-ia-cabecera">
        <strong>Cebo · asistente de IA</strong>
        <button type="button" className="nc-ia-cerrar" onClick={cerrar} aria-label="Cerrar">
          ✕
        </button>
      </div>
      <p className="nc-ayuda">
        Elegí un tema y una dificultad, y Cebo te arma un mensaje de prueba nuevo. Son marcas inventadas; después lo podés editar.
      </p>

      <div className="nc-ia-campos">
        <label>
          Tema
          <select value={tema} onChange={(e) => setTema(e.target.value)}>
            {TEMAS_GENERADOR.map((t) => (
              <option key={t.id} value={t.id}>
                {t.etiqueta}
              </option>
            ))}
          </select>
        </label>
        <label>
          Dificultad
          <select value={dificultad} onChange={(e) => setDificultad(e.target.value)}>
            {DIFICULTADES_GENERADOR.map((d) => (
              <option key={d.id} value={d.id}>
                {d.etiqueta}
              </option>
            ))}
          </select>
        </label>
      </div>

      <label className="nc-ia-leccion">
        <input type="checkbox" checked={conLeccion} onChange={(e) => setConLeccion(e.target.checked)} />
        <span>Incluir la explicación para quien caiga</span>
      </label>

      <button type="button" className="nc-ia-generar" onClick={generar} disabled={generando || guardando}>
        {generando ? 'Generando…' : borrador ? 'Generar otra' : 'Generar'}
      </button>

      {error && !borrador && (
        <AvisoALaVista className="nc-ia-error" role="alert">
          {error}
        </AvisoALaVista>
      )}

      {borrador && (
        <div ref={armada} className="nc-ia-borrador a-la-vista">
          <label>
            Título
            <input value={borrador.titulo} onChange={(e) => cambiar('titulo', e.target.value)} maxLength={80} />
          </label>
          <label>
            Remitente
            <input
              value={borrador.remitente_falso}
              onChange={(e) => cambiar('remitente_falso', e.target.value)}
              maxLength={60}
            />
          </label>
          <label>
            Asunto
            <input
              value={borrador.asunto_mail}
              onChange={(e) => cambiar('asunto_mail', e.target.value)}
              maxLength={120}
            />
          </label>
          <label>
            Mensaje
            <textarea
              value={borrador.cuerpo_html}
              onChange={(e) => cambiar('cuerpo_html', e.target.value)}
              maxLength={LARGO_MENSAJE}
              rows={6}
            />
          </label>
          <p className="nc-ia-nota">
            Dificultad: {etiquetaDificultad(borrador.nivel_dificultad)}. El texto <code>{'{link}'}</code> es el enlace trampa.
            {borrador.lesson ? ' Incluye explicación.' : ''}
          </p>
          <div className="nc-ia-vista">
            <span>Vista previa</span>
            {vistaPrevia(borrador)}
          </div>
          {error && (
            <AvisoALaVista className="nc-ia-error" role="alert">
              {error}
            </AvisoALaVista>
          )}
          <button type="button" className="nc-ia-usar" onClick={usar} disabled={guardando}>
            {guardando ? 'Guardando…' : 'Usar esta plantilla'}
          </button>
        </div>
      )}
    </div>
  )
}

export default GenerarPlantillaIA
