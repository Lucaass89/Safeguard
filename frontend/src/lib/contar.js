export function suavizar(progreso) {
  const p = Math.min(1, Math.max(0, Number(progreso) || 0))
  return 1 - (1 - p) ** 3
}

export function valorContado(final, progreso) {
  const destino = Number(final) || 0
  return Math.round(destino * suavizar(progreso))
}
