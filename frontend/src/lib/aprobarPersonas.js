export function pendientesElegidas(visibles, elegidos) {
  const marcados = new Set(elegidos)
  return visibles
    .filter((persona) => persona.estado === 'pendiente_aprobacion' && marcados.has(persona.id))
    .map((persona) => persona.id)
}

export function botonDeLote(accion, cantidad) {
  return cantidad > 0 ? `${accion} (${cantidad})` : accion
}

export function textoSinPersonas({ pendientes, vistaPendientes }) {
  return vistaPendientes && pendientes === 0
    ? 'No hay personas pendientes de aprobación.'
    : 'Ninguna persona coincide con esos filtros.'
}
