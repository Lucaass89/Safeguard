import tiempos from '../data/videoPhishguard.json' with { type: 'json' }

export const DURACION = tiempos.duracion

const TEXTOS = [
  ['panel', 'Tu panel', 'Cómo viene el equipo y qué conviene hacer hoy.'],
  ['campana', 'Armás una campaña', 'Por dónde, qué mensaje y a quiénes, en cuatro pasos.'],
  ['empleado', 'Lo que ve tu equipo', 'Quien toca el enlace ve en el momento que era una simulación.'],
  ['tablero', 'El tablero', 'Quién cayó, por área y campaña a campaña, y qué hacer ahora.'],
  ['informe', 'El informe', 'Listo para guardar en PDF o imprimir.'],
]

export const CAPITULOS_PHISHGUARD = TEXTOS.map(([id, titulo, texto]) => ({
  id,
  titulo,
  texto,
  inicio: tiempos.inicios[id],
}))
