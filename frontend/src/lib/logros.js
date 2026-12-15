export function calcularLogros(
  { peligrosos = 0, total = 0, mejorRacha = 0, listaCompleta = false, lecciones = 0 },
  { enWeb = false } = {},
) {
  const logros = [
    { id: 'primera', titulo: 'Primera revisión', tono: 'azul', logrado: total >= 1 },
    { id: 'freno', titulo: 'Frenaste un engaño', tono: 'rojo', logrado: peligrosos >= 1 },
    { id: 'diez', titulo: '10 revisiones', tono: 'azul', logrado: total >= 10 },
    { id: 'racha', titulo: '5 bien seguidas', tono: 'amarillo', logrado: mejorRacha >= 5, soloApp: true },
    { id: 'lecciones', titulo: '3 lecciones', tono: 'pg', logrado: lecciones >= 3, soloApp: true },
    { id: 'lista', titulo: 'Cuentas cuidadas', tono: 'verde', logrado: listaCompleta },
  ]
  return enWeb ? logros.filter((logro) => !logro.soloApp) : logros
}

export function resumenLogros(logros) {
  const hechos = logros.filter((logro) => logro.logrado).length
  return `${hechos} de ${logros.length} logros`
}
