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

export function faseDe(texto, ciclo = 6) {
  let suma = 0
  for (const letra of String(texto ?? '')) suma = (suma * 31 + letra.codePointAt(0)) % 100003
  const decimas = Math.round(Math.max(0, Number(ciclo) || 0) * 10)
  if (decimas === 0) return 0
  return (suma % decimas) / 10
}
