import { analizar } from './analisis.js'

export const HISTORIAL_INGRESAR = [
  { url: 'https://bna-acceso.com/clave', entrada: 'web', cuando: 'Hace 5 min' },
  { url: 'https://ofertas-cuotas.top/promo', entrada: 'qr', cuando: 'Hace 2 h' },
  { url: 'https://www.mercadolibre.com.ar/ofertas', entrada: 'web', cuando: 'Ayer' },
]

export const ESTADO_DEL_COLOR = {
  verde: 'seguro',
  amarillo: 'sospechoso',
  rojo: 'peligroso',
  gris: 'sin_verificar',
}

export function historialDeEjemplo(lista = HISTORIAL_INGRESAR) {
  return lista.map((item) => {
    const analisis = analizar(item.url)
    const color = analisis?.nivel ?? 'gris'
    return {
      ...item,
      dominio: analisis?.dominio ?? '',
      color,
      estado: ESTADO_DEL_COLOR[color] ?? ESTADO_DEL_COLOR.gris,
    }
  })
}
