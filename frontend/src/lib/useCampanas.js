import { useCallback, useEffect, useState } from 'react'
import { leLlego } from './enviosCampana.js'
import { completarEventos } from './leerTodo.js'
import { supabase } from './supabase.js'
import { fechaDeSalida, porFechaDeSalida, recienSalio, toco } from './tableroEquipo.js'

const CANALES = {
  whatsapp: 'WhatsApp',
  sms: 'SMS',
  email: 'Correo',
}

const EVENTO =
  'id, hizo_clic, ingreso_datos, completo_capacitacion, vio_reconocimiento, mail_enviado, empleados(id, nombre, departamento)'

async function leer(organizacionId) {
  const { data, error } = await supabase
    .from('campanas')
    .select(
      `id, nombre_campana, canal, es_refuerzo, estado, fecha_inicio, creado_en, eventos_simulacion(${EVENTO})`,
    )
    .eq('organizacion_id', organizacionId)
    .neq('estado', 'programada')
    .order('creado_en', { ascending: false })
    .limit(10)
  if (error) return { campanas: [], error }
  return completarEventos(data, (campanaId, desde, hasta) =>
    supabase.from('eventos_simulacion').select(EVENTO).eq('campana_id', campanaId).order('id').range(desde, hasta),
  )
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
  }
}

export function useCampanas(organizacionId) {
  const [leido, setLeido] = useState({ organizacionId: null, campanas: [], error: false })
  const [intento, setIntento] = useState(0)

  useEffect(() => {
    if (!organizacionId) return undefined
    let activo = true

    leer(organizacionId).then(({ campanas, error }) => {
      if (!activo) return
      setLeido({
        organizacionId,
        campanas: error ? [] : [...campanas].sort(porFechaDeSalida).map(resumir),
        error: Boolean(error),
      })
    })

    return () => {
      activo = false
    }
  }, [organizacionId, intento])

  const reintentar = useCallback(() => {
    setLeido({ organizacionId: null, campanas: [], error: false })
    setIntento((valor) => valor + 1)
  }, [])

  if (!organizacionId) return { cargando: false, campanas: [], error: false, reintentar }
  if (leido.organizacionId !== organizacionId) return { cargando: true, campanas: [], error: false, reintentar }
  return { cargando: false, campanas: leido.campanas, error: leido.error, reintentar }
}
