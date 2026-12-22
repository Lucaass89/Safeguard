export const CON_MOUSE = '(hover: hover) and (pointer: fine)'

export const VARIANTES_FOCO = ['dark', 'light']

export function clasesDelFoco(variante, otras = '') {
  const tono = VARIANTES_FOCO.includes(variante) ? variante : VARIANTES_FOCO[0]
  return ['spot', `spot-${tono}`, otras].filter(Boolean).join(' ')
}

export function posicionDelFoco(puntero, caja) {
  return {
    x: `${Math.round(puntero.clientX - caja.left)}px`,
    y: `${Math.round(puntero.clientY - caja.top)}px`,
  }
}
