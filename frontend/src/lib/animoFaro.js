export const ANIMOS = ['contento', 'feliz', 'alerta', 'dudando', 'guino']
export const BRAZOS = ['saluda', 'senala', 'festeja']

const POR_NIVEL = { verde: 'contento', amarillo: 'dudando', rojo: 'alerta', gris: 'dudando' }

export function animoValido(animo) {
  return ANIMOS.includes(animo) ? animo : 'contento'
}

export function brazosValidos(brazos) {
  return BRAZOS.includes(brazos) ? brazos : null
}

export function animoDeNivel(nivel) {
  return POR_NIVEL[nivel] ?? 'contento'
}

export function animoDeRespuesta(respondio, acerto) {
  if (!respondio) return 'dudando'
  return acerto ? 'feliz' : 'alerta'
}
