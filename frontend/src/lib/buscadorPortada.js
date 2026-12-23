import { analizar, motivosLimpios, SIN_FORMATO } from './analisis.js'
import { sacarEnvoltorio } from './envoltorios.js'
import { fraseOficial, veredictoDe } from './veredicto.js'

const TEXTOS = {
  peligroso: { etiqueta: 'Peligroso', frase: 'No lo abras.' },
  sospechoso: { etiqueta: 'Precaución', frase: 'Hay algo dudoso. Mirá bien antes de seguir.' },
  sin_verificar: { etiqueta: 'Sin verificar', frase: 'No lo podemos revisar solo con la dirección.' },
}

const SIN_NADA_RARO = {
  etiqueta: 'Sin señales de riesgo',
  frase: 'No vimos nada raro en la dirección.',
  detalle: 'Eso no alcanza para decir que sea seguro: fijate que sea el sitio que buscabas.',
}

const CON_UN_DETALLE = { etiqueta: 'Sin señales fuertes', frase: 'Hay un detalle para mirar.' }

function leer(texto) {
  try {
    return analizar(texto)
  } catch {
    return null
  }
}

function textosDe(clave, resultado, motivo) {
  if (clave === 'seguro') return { etiqueta: 'Seguro', frase: `${fraseOficial(resultado.dominio)}.` }
  if (clave === 'sin_senales') return motivo ? CON_UN_DETALLE : SIN_NADA_RARO
  return TEXTOS[clave]
}

export function respuestaDelBuscador(texto) {
  const pegado = String(texto ?? '').trim()
  const direccion = sacarEnvoltorio(pegado)
  const resultado = direccion ? leer(direccion) : null
  if (!resultado || resultado.motivos.includes(SIN_FORMATO)) return null
  const motivo = motivosLimpios(resultado.motivos)[0] ?? ''
  const { etiqueta, frase, detalle = motivo } = textosDe(veredictoDe(resultado).clave, resultado, motivo)
  const destino = direccion === pegado ? '' : `El enlace lleva a ${resultado.dominio}.`
  return { nivel: resultado.nivel, etiqueta, frase, detalle: [detalle, destino].filter(Boolean).join(' ') }
}
