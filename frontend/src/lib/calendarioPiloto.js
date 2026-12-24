import { DIAS_DE_PILOTO } from './pedidoPiloto.js'
import { DIAS_DEL_REFUERZO } from './planPhishguard.js'

const PRIMERA = 1
const SEGUNDA = 30

export const HITOS_DEL_PILOTO = [
  {
    dia: PRIMERA,
    tipo: 'simulacion',
    titulo: 'Primera simulación',
    texto: 'Cargás a tu equipo, elegís el mensaje y sale por correo.',
  },
  {
    dia: PRIMERA + DIAS_DEL_REFUERZO,
    tipo: 'refuerzo',
    titulo: 'Su refuerzo',
    texto: 'A las 3 semanas, otro mensaje para quien tocó el enlace. Sale solo.',
  },
  {
    dia: SEGUNDA,
    tipo: 'simulacion',
    titulo: 'Segunda simulación',
    texto: 'Con otro mensaje. El tablero la compara con la primera.',
  },
  {
    dia: SEGUNDA + DIAS_DEL_REFUERZO,
    tipo: 'refuerzo',
    titulo: 'Su refuerzo',
    texto: 'Otra vez, solo para quien tocó el enlace.',
  },
  {
    dia: DIAS_DE_PILOTO,
    tipo: 'final',
    titulo: 'Termina el piloto',
    texto: 'Te queda el informe para mostrar.',
  },
]

export function diasDelPiloto(hitos = HITOS_DEL_PILOTO, total = DIAS_DE_PILOTO) {
  const porDia = new Map(hitos.map((hito) => [hito.dia, hito.tipo]))
  let esperando = false
  return Array.from({ length: total }, (_, indice) => {
    const dia = indice + 1
    const tipo = porDia.get(dia) ?? null
    if (tipo) esperando = tipo === 'simulacion'
    return { dia, tipo, espera: !tipo && esperando }
  })
}
