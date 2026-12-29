import { PASOS_CAMPANA, primerPasoIncompleto } from './armarCampana.js'

let guardado = null

function tieneAlgo({ plantillaId, elegidos, nombre, paso }) {
  return Boolean(plantillaId || elegidos?.length || nombre?.trim() || paso > 0)
}

export function guardarBorradorCampana(usuarioId, armado) {
  if (!usuarioId) return
  guardado = tieneAlgo(armado) ? { usuarioId, armado } : null
}

export function olvidarBorradorCampana() {
  guardado = null
}

export function leerBorradorCampana(usuarioId, { plantillas = [], empleados = [] } = {}) {
  if (!guardado || guardado.usuarioId !== usuarioId) return null
  const { canal, plantillaId, elegidos, nombre, paso } = guardado.armado
  const plantilla = plantillas.find((una) => una.id === plantillaId && (una.canal === canal || una.canal === 'todos'))
  const activos = new Set(empleados.map((persona) => persona.id))
  const armado = { canal, plantillaId: plantilla?.id ?? '', elegidos: (elegidos ?? []).filter((id) => activos.has(id)), nombre: nombre ?? '' }
  const hasta = Math.min(paso ?? 0, primerPasoIncompleto(armado), PASOS_CAMPANA.length - 1)
  const borrador = { ...armado, paso: Math.max(0, hasta) }
  return tieneAlgo(borrador) ? borrador : null
}
