import { marcasDeEjemplo } from './carruselEstafas.js'

const TIPOS = { Correo: 'correo', QR: 'cartel' }
const CANALES = { 'Llamada o WhatsApp': 'WhatsApp' }
const LLEGA = {
  SMS: 'Llega por SMS',
  WhatsApp: 'Llega por WhatsApp',
  Correo: 'Llega por correo',
  QR: 'Aparece en carteles con QR',
  'Llamada o WhatsApp': 'Llega por llamada o WhatsApp',
}

export function comoLlega(canal) {
  const texto = String(canal ?? '').trim()
  if (!texto) return ''
  return LLEGA[texto] ?? `Llega por ${texto.toLowerCase()}`
}

export function dibujoDeEstafa(estafa) {
  const ejemplo = {
    tipo: TIPOS[estafa?.canal] ?? 'mensaje',
    canal: CANALES[estafa?.canal] ?? estafa?.canal ?? '',
    remitente: estafa?.remitente ?? estafa?.quien ?? '',
    asunto: estafa?.asunto ?? '',
    mensaje: estafa?.ejemplo ?? '',
    marcas: estafa?.marcas ?? [],
  }
  return { ejemplo, marcado: marcasDeEjemplo(ejemplo) }
}
