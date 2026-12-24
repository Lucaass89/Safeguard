import { comoSalio } from './enviosCampana.js'

export const CANALES_CAMPANA = [
  { id: 'email', etiqueta: 'Correo', detalle: 'Le llega a cada persona a su correo. Se envía solo.' },
  { id: 'whatsapp', etiqueta: 'WhatsApp', detalle: 'Te armamos los mensajes y los mandás vos desde tu WhatsApp.' },
  { id: 'sms', etiqueta: 'SMS', detalle: 'Te armamos los mensajes y los mandás vos por SMS.' },
]

const DIFICULTAD = {
  bajo: 'Fácil de detectar',
  medio: 'Intermedia',
  alto: 'Difícil de detectar',
}

const CATEGORIA = {
  BANCO: 'Banco',
  ORGANISMO: 'Organismo público',
  TIENDA: 'Compras',
  MERCADOLIBRE: 'Compras',
  RRHH: 'Recursos humanos',
  COLEGIO: 'Colegio',
  PAQUETE: 'Envíos',
  CEO: 'Jefe o director',
  AMENAZA_REAL: 'Engaño real visto en SafeLink',
}

export function etiquetaDificultad(nivel) {
  return DIFICULTAD[nivel] ?? 'Intermedia'
}

export function etiquetaCategoria(categoria, amenaza) {
  if (amenaza) return CATEGORIA.AMENAZA_REAL
  return CATEGORIA[categoria] ?? 'General'
}

export function categoriasDePlantillas(plantillas) {
  const cuenta = new Map()
  for (const p of plantillas ?? []) {
    const etiqueta = etiquetaCategoria(p.categoria, p.amenaza_dominio)
    cuenta.set(etiqueta, (cuenta.get(etiqueta) ?? 0) + 1)
  }
  return [...cuenta.entries()]
    .map(([etiqueta, cantidad]) => ({ etiqueta, cantidad }))
    .sort((a, b) => a.etiqueta.localeCompare(b.etiqueta, 'es'))
}

export function filtrarPorCategoria(plantillas, etiqueta) {
  if (!etiqueta) return plantillas ?? []
  return (plantillas ?? []).filter((p) => etiquetaCategoria(p.categoria, p.amenaza_dominio) === etiqueta)
}

export const LARGO_DOMINIO = 32

export function dominioCorto(dominio, largo = LARGO_DOMINIO) {
  const texto = String(dominio ?? '').trim()
  if (texto.length <= largo) return texto
  const partes = texto.split('.')
  const base = partes.length >= 2 ? partes.slice(-2).join('.') : ''
  if (base && base.length < largo - 4) {
    const inicio = texto.slice(0, largo - base.length - 2)
    return `${inicio}….${base}`
  }
  return `${texto.slice(0, largo - 1)}…`
}

export function plantillaDeAmenaza({ dominio, motivo } = {}) {
  const corto = dominioCorto(dominio)
  return {
    titulo: `Estafa real: ${corto}`,
    asunto_mail: 'Tenés un reclamo pendiente',
    remitente_falso: 'Soporte de tu cuenta',
    cuerpo_html: 'Hola, te escribimos de soporte. Tenés un reclamo pendiente. Entrá ahora o se vence el plazo: {link}',
    nivel_dificultad: 'alto',
    categoria: 'AMENAZA_REAL',
    canal: 'whatsapp',
    amenaza_dominio: dominio,
    metadata: {
      lesson: {
        titulo: `Esta estafa ya circuló: ${corto}`,
        cuerpo: `SafeLink marcó ${corto} en rojo${motivo ? ` (${motivo})` : ''}. El mensaje apura y usa un nombre que parece conocido. Nadie de un sitio serio te pide por WhatsApp que entres a un link así.`,
      },
    },
  }
}

export function vistaPrevia(plantilla, largo = 150) {
  const texto = String(plantilla?.cuerpo_html ?? '')
    .replace(/<br\s*\/?>/gi, '\n')
    .replace(/<[^>]+>/g, ' ')
    .replaceAll('{link}', '[enlace]')
    .replace(/&nbsp;/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
  if (texto.length <= largo) return texto
  return `${texto.slice(0, largo).trimEnd()}…`
}

export function areasDeEmpleados(empleados) {
  const mapa = new Map()
  for (const persona of empleados) {
    const area = persona.departamento?.trim() || 'General'
    if (!mapa.has(area)) mapa.set(area, [])
    mapa.get(area).push(persona.id)
  }
  return [...mapa.entries()]
    .map(([area, ids]) => ({ area, ids }))
    .sort((a, b) => a.area.localeCompare(b.area, 'es'))
}

export function estadoGrupo(ids, elegidos) {
  const marcados = ids.filter((id) => elegidos.includes(id)).length
  if (marcados === 0) return 'nada'
  return marcados === ids.length ? 'todo' : 'parte'
}

export function alternarGrupo(ids, elegidos) {
  if (estadoGrupo(ids, elegidos) === 'todo') return elegidos.filter((id) => !ids.includes(id))
  return [...new Set([...elegidos, ...ids])]
}

export function nombrePorDefecto(plantilla, hoy = new Date()) {
  const mes = hoy.toLocaleDateString('es-AR', { month: 'long', year: 'numeric' })
  const base = plantilla?.titulo?.trim() || 'Simulación'
  return `${base} · ${mes}`
}

export function resumenFila(eventos, canal = '') {
  const total = eventos.length
  const salidas = eventos.map((evento) => comoSalio(evento, canal))
  const recibieron = salidas.filter((salida) => salida === 'llego').length
  const clics = eventos.filter((evento) => evento.hizo_clic).length
  return {
    total,
    recibieron,
    porSalir: salidas.filter((salida) => salida === 'falta').length,
    clics,
    porcentaje: recibieron > 0 ? Math.round((clics / recibieron) * 100) : 0,
    conResultados: eventos.some((evento) => evento.hizo_clic || evento.vio_reconocimiento || evento.pagina_abierta),
  }
}

export function textoDeFila(fila, campana) {
  if (fila.total === 0) {
    return campana.es_refuerzo && campana.estado === 'programada'
      ? 'Les llega a quienes cayeron en la campaña anterior'
      : 'Sin personas'
  }
  const cola = fila.porSalir > 0 ? ` · ${fila.porSalir === 1 ? 'falta 1' : `faltan ${fila.porSalir}`}` : ''
  if (fila.recibieron === 0) return `${cuantasPersonas(fila.total)} · el correo todavía no salió`
  if (fila.conResultados) return `${fila.porcentaje} % tocó el enlace · ${fila.clics} de ${fila.recibieron}${cola}`
  return `${cuantasPersonas(fila.recibieron)} · todavía sin resultados${cola}`
}

export const PASOS_CAMPANA = [
  { id: 'canal', titulo: 'Por dónde' },
  { id: 'mensaje', titulo: 'Mensaje' },
  { id: 'personas', titulo: 'A quiénes' },
  { id: 'revisar', titulo: 'Revisar y crear' },
]

export function faltaEnPaso(paso, { canal, plantillaId, elegidos } = {}) {
  if (paso === 'canal' && !CANALES_CAMPANA.some((c) => c.id === canal)) return 'Elegí por dónde lo mandás.'
  if (paso === 'mensaje' && !plantillaId) return 'Elegí qué mensaje le llega.'
  if (paso === 'personas' && !(elegidos?.length > 0)) return 'Elegí al menos una persona.'
  return null
}

export function primerPasoIncompleto(estado) {
  const indice = PASOS_CAMPANA.findIndex((paso) => faltaEnPaso(paso.id, estado))
  return indice === -1 ? PASOS_CAMPANA.length - 1 : indice
}

export function puedeIrAlPaso(indice, estado) {
  if (indice < 0 || indice >= PASOS_CAMPANA.length) return false
  return indice <= primerPasoIncompleto(estado)
}

export function cuantasPersonas(cantidad) {
  if (!cantidad) return 'Nadie todavía'
  return cantidad === 1 ? '1 persona' : `${cantidad} personas`
}
