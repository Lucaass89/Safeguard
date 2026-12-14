import { iniciales } from './analisisEquipo.js'
import { tonoDeArea } from './tonoArea.js'

export const REMITENTE_POR_DEFECTO = 'Notificaciones'
export const ASUNTO_POR_DEFECTO = 'Tenés una notificación pendiente'
export const CUERPO_CORREO_POR_DEFECTO = 'Tenés una notificación pendiente. Ingresá para verla: {link}'
export const CUERPO_CHAT_POR_DEFECTO = 'Entrá acá: {link}'
export const BOTON_DEL_CORREO = 'Ingresar ahora'
export const PIE_DEL_CORREO = 'Si no esperabas este mensaje, ignoralo.'

export function remitenteDelCorreo(plantilla) {
  const nombre = String(plantilla?.remitente_falso ?? '')
    .trim()
    .replace(/<[^>]*>/g, '')
    .replaceAll('"', '')
    .replace(/[\r\n]+/g, ' ')
    .trim()
  return nombre || REMITENTE_POR_DEFECTO
}

export function asuntoDelCorreo(plantilla) {
  return String(plantilla?.asunto_mail ?? '').trim() || ASUNTO_POR_DEFECTO
}

export function enlaceDeMuestra(origen) {
  return `${String(origen ?? '').replace(/\/+$/, '')}/simulacion/…`
}

export function partesDelMensaje(plantilla, canal, enlace) {
  const esCorreo = canal === 'email'
  const crudo = plantilla?.cuerpo_html ?? (esCorreo ? CUERPO_CORREO_POR_DEFECTO : CUERPO_CHAT_POR_DEFECTO)
  const trozos = String(crudo).split('{link}')
  const partes = []
  trozos.forEach((texto, indice) => {
    if (indice > 0) {
      partes.push(esCorreo ? { tipo: 'boton', texto: BOTON_DEL_CORREO } : { tipo: 'enlace', texto: enlace })
    }
    if (texto) partes.push({ tipo: 'texto', texto })
  })
  if (esCorreo && trozos.length === 1) partes.push({ tipo: 'boton', texto: BOTON_DEL_CORREO })
  return partes
}

export function textoDeLasPartes(partes) {
  return partes
    .map((parte) => (parte.tipo === 'boton' ? ` [botón «${parte.texto}»] ` : parte.texto))
    .join('')
    .replace(/\s+/g, ' ')
    .trim()
}

function listaDeAreas(areas) {
  if (areas.length === 1) return areas[0]
  return `${areas.slice(0, -1).join(', ')} y ${areas[areas.length - 1]}`
}

export function destinatarios(empleados, elegidos, maximo = 4) {
  const lista = empleados ?? []
  const todasLasAreas = [...new Set(lista.map((persona) => persona.departamento?.trim() || 'General'))].sort((a, b) =>
    a.localeCompare(b, 'es'),
  )
  const marcados = new Set(elegidos ?? [])
  const elegidas = lista.filter((persona) => marcados.has(persona.id))
  const areas = [...new Set(elegidas.map((persona) => persona.departamento?.trim() || 'General'))].sort((a, b) =>
    a.localeCompare(b, 'es'),
  )
  const caras = elegidas.slice(0, maximo).map((persona) => {
    const area = persona.departamento?.trim() || 'General'
    return { id: persona.id, iniciales: iniciales(persona.nombre), area, tono: tonoDeArea(area, todasLasAreas) }
  })
  let frase = 'Todavía no elegiste a quiénes.'
  if (elegidas.length === 1) frase = `${elegidas[0].nombre}, de ${areas[0]}`
  else if (elegidas.length > 1 && elegidas.length === lista.length) frase = `Todo el equipo: ${elegidas.length} personas`
  else if (elegidas.length > 1 && areas.length <= 2) frase = `${elegidas.length} personas de ${listaDeAreas(areas)}`
  else if (elegidas.length > 1) frase = `${elegidas.length} personas de ${areas.length} áreas`
  return { cantidad: elegidas.length, caras, resto: Math.max(0, elegidas.length - caras.length), frase }
}
