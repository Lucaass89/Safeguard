const DIA_MS = 86_400_000
export const DIAS_PARA_CERRAR = 3
export const YA_NO_ESTA = 'Ya no está en el equipo'

function porcentaje(parte, total) {
  return total > 0 ? Math.round((parte / total) * 100) : 0
}

function momento(valor) {
  const tiempo = new Date(valor ?? 0).getTime()
  return Number.isNaN(tiempo) ? 0 : tiempo
}

export function toco(evento) {
  return Boolean(evento?.hizo_clic || evento?.ingreso_datos)
}

export function recienSalio(fecha, ahora = Date.now()) {
  const tiempo = momento(fecha)
  return tiempo > 0 && ahora - tiempo < DIAS_PARA_CERRAR * DIA_MS
}

export function fechaDeSalida(campana) {
  const propia = campana?.es_refuerzo && campana.estado !== 'programada' ? campana.fecha_inicio : null
  return propia ?? campana?.creado_en ?? campana?.fecha_inicio ?? null
}

export function porFechaDeSalida(a, b) {
  return momento(fechaDeSalida(b)) - momento(fechaDeSalida(a))
}

export function soloCerradas(campanas, ahora = Date.now()) {
  return campanas.filter((campana) => !recienSalio(campana.fecha, ahora))
}

export function historialCaidas(empleados, eventos, campanas) {
  const porEmpleado = new Map(empleados.map((e) => [e.id, e]))
  const porCampana = new Map(campanas.map((c) => [c.id, c]))

  return eventos
    .filter(toco)
    .map((ev) => {
      const persona = porEmpleado.get(ev.empleado_id)
      const campana = porCampana.get(ev.campana_id)
      return {
        id: ev.id,
        nombre: persona?.nombre ?? YA_NO_ESTA,
        area: persona ? persona.departamento || 'General' : '—',
        campana: campana?.nombre_campana ?? 'Campaña',
        canal: campana?.canal ?? '',
        refuerzo: Boolean(campana?.es_refuerzo),
        accion: ev.ingreso_datos ? 'Cargó datos' : 'Tocó el enlace',
        fecha: ev.fecha_evento ?? null,
      }
    })
    .sort((a, b) => momento(b.fecha) - momento(a.fecha))
}

function yaSeSabe(evento, campana, ahora) {
  return toco(evento) || Boolean(evento.vio_reconocimiento) || !recienSalio(campana?.creado_en, ahora)
}

function resultadoDe(propios, porCampana, ahora) {
  if (propios.length === 0) return 'sin'
  const vigente = propios.find((evento) => yaSeSabe(evento, porCampana.get(evento.campana_id), ahora)) ?? propios[0]
  if (toco(vigente)) return 'cayo'
  return propios.some(toco) ? 'mejoro' : 'nocayo'
}

export function resumirEquipo(empleados, eventos, campanas, ahora = Date.now()) {
  const porCampana = new Map(campanas.map((campana) => [campana.id, campana]))
  const cuando = (evento) => momento(porCampana.get(evento.campana_id)?.creado_en)

  const porPersona = empleados
    .map((persona) => {
      const propios = eventos
        .filter((evento) => evento.empleado_id === persona.id)
        .sort((a, b) => cuando(b) - cuando(a))
      const caidas = propios.filter(toco)
      return {
        ...persona,
        resultado: resultadoDe(propios, porCampana, ahora),
        recibio: propios.length,
        veces: caidas.length,
        falta: caidas.length > 0 && !caidas[0].completo_capacitacion,
        reconocio: propios.some((evento) => evento.vio_reconocimiento && !toco(evento)),
      }
    })
    .sort((a, b) => {
      const area = (a.departamento || 'General').localeCompare(b.departamento || 'General', 'es')
      if (area !== 0) return area
      return (a.nombre || '').localeCompare(b.nombre || '', 'es')
    })

  const grupos = new Map()
  for (const persona of porPersona) {
    const area = persona.departamento || 'General'
    const grupo = grupos.get(area) ?? { area, total: 0, cayo: 0, noCayo: 0 }
    grupo.total += 1
    if (persona.resultado === 'cayo') grupo.cayo += 1
    else if (persona.resultado !== 'sin') grupo.noCayo += 1
    grupos.set(area, grupo)
  }

  return { porPersona, porArea: [...grupos.values()] }
}

export function areasConPorcentaje(porArea) {
  const lista = porArea
    .map((area) => {
      const evaluadas = area.cayo + area.noCayo
      return { ...area, evaluadas, porcentaje: porcentaje(area.cayo, evaluadas) }
    })
    .filter((area) => area.evaluadas > 0)
    .sort((a, b) => b.porcentaje - a.porcentaje || b.evaluadas - a.evaluadas || a.area.localeCompare(b.area, 'es'))
  return lista.map((area, indice) => ({ ...area, reforzar: indice === 0 && area.porcentaje > 0 }))
}

export function fueraDelEquipo(empleados, eventos) {
  const estan = new Set(empleados.map((persona) => persona.id))
  return new Set(eventos.map((evento) => evento.empleado_id).filter((id) => id && !estan.has(id))).size
}

export function notaDeQuienesNoEstan(cantidad) {
  if (!cantidad) return ''
  return cantidad === 1
    ? 'Las campañas también cuentan a 1 persona que ya no está en el equipo, por eso algunos totales no coinciden con esta lista.'
    : `Las campañas también cuentan a ${cantidad} personas que ya no están en el equipo, por eso algunos totales no coinciden con esta lista.`
}
