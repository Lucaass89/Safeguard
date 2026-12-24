import { useEffect, useState } from 'react'
import { leLlego } from './enviosCampana.js'
import { supabase } from './supabase.js'
import { fechaDeSalida, porFechaDeSalida, recienSalio, toco } from './tableroEquipo.js'

const CANALES = {
  whatsapp: 'WhatsApp',
  sms: 'SMS',
  email: 'Correo',
}

function termino(evento) {
  return Boolean(evento.completo_capacitacion || (evento.vio_reconocimiento && !toco(evento)))
}

function resumir(campana) {
  const eventos = (Array.isArray(campana.eventos_simulacion) ? campana.eventos_simulacion : []).filter((evento) =>
    leLlego(evento, campana.canal),
  )
  return {
    id: campana.id,
    nombre: campana.nombre_campana || 'Campaña sin nombre',
    canal: CANALES[campana.canal] ?? 'Correo',
    reciente: recienSalio(fechaDeSalida(campana)),
    eventos,
    enviados: eventos.length,
    clics: eventos.filter(toco).length,
    datos: eventos.filter((e) => e.ingreso_datos).length,
    reconocieron: eventos.filter((e) => e.vio_reconocimiento && !toco(e)).length,
    capacitados: eventos.filter((e) => toco(e) && e.completo_capacitacion).length,
    completaron: eventos.filter(termino).length,
  }
}

export function useCampanas(organizacionId) {
  const [leido, setLeido] = useState({ organizacionId: null, campanas: [], error: false })

  useEffect(() => {
    if (!organizacionId) return undefined
    let activo = true

    supabase
      .from('campanas')
      .select(
        'id, nombre_campana, canal, es_refuerzo, estado, fecha_inicio, creado_en, eventos_simulacion(hizo_clic, ingreso_datos, completo_capacitacion, vio_reconocimiento, mail_enviado, empleados(id, nombre, departamento))',
      )
      .eq('organizacion_id', organizacionId)
      .neq('estado', 'programada')
      .order('creado_en', { ascending: false })
      .limit(10)
      .then(({ data, error }) => {
        if (!activo) return
        setLeido({
          organizacionId,
          campanas: error ? [] : [...(data ?? [])].sort(porFechaDeSalida).map(resumir),
          error: Boolean(error),
        })
      })

    return () => {
      activo = false
    }
  }, [organizacionId])

  if (!organizacionId) return { cargando: false, campanas: [], error: false }
  if (leido.organizacionId !== organizacionId) return { cargando: true, campanas: [], error: false }
  return { cargando: false, campanas: leido.campanas, error: leido.error }
}
