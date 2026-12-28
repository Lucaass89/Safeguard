import { motivosLimpios } from './analisis.js'
import { coincideBusqueda } from './buscarTexto.js'
import { textoGuardable } from './textoGuardable.js'
import { contenidoDe } from './veredicto.js'

export const ENTRADA_DE = {
  enlace: 'web',
  mensaje: 'whatsapp',
  correo: 'correo',
  pdf: 'pdf',
  archivo: 'archivo',
}

export const CANAL_DE = {
  enlace: 'enlace',
  mensaje: 'whatsapp',
  correo: 'correo',
  pdf: 'pdf',
  archivo: 'archivo',
  qr: 'qr',
}

export const ENTRADA_A_TIPO = {
  web: 'enlace',
  whatsapp: 'mensaje',
  correo: 'correo',
  pdf: 'pdf',
  archivo: 'archivo',
  qr: 'qr',
}

export function filaDeAnalisis(usuarioId, resultado, entrada) {
  return {
    usuario_id: usuarioId,
    url_analizada: textoGuardable(resultado.url),
    dominio: textoGuardable(resultado.dominioDestino ?? resultado.dominio),
    nivel_riesgo: resultado.nivel,
    explicacion: textoGuardable(motivosLimpios(resultado.motivos).join(' ')),
    puntuacion_riesgo: resultado.puntuacion,
    entrada,
  }
}

const TIPO_DE_CONTENIDO = { mensaje: 'mensaje', correo: 'correo', pdf: 'pdf', archivo: 'archivo' }

export function tipoRevisado(tipo, resultado) {
  return tipo === 'archivo' ? (TIPO_DE_CONTENIDO[resultado?.contenido] ?? tipo) : tipo
}

const recortar = (texto) => (texto.length > 72 ? `${texto.slice(0, 72)}…` : texto)

export function resumenDe(tipo, entrada, archivo = '', resultado = null) {
  if (tipo === 'pdf') return archivo || 'PDF'
  if (tipo === 'archivo') return archivo || 'Archivo'
  if (tipo === 'correo' && resultado?.correo?.asunto) return recortar(resultado.correo.asunto)
  return recortar(String(entrada ?? '').trim().split('\n')[0] || archivo)
}

const CON_NOMBRE_PROPIO = new Set(['pdf', 'archivo', 'correo'])

export function tituloDeFila(fila) {
  const texto = String(fila?.url_analizada ?? '').trim()
  const dominio = String(fila?.dominio ?? '').trim()
  const titulo = CON_NOMBRE_PROPIO.has(fila?.entrada) ? texto || dominio : dominio || texto
  return recortar(titulo)
}

function direccionWeb(texto) {
  try {
    const url = new URL(texto)
    return url.protocol === 'http:' || url.protocol === 'https:' ? url : null
  } catch {
    return null
  }
}

export function partesDeFila(fila) {
  const url = direccionWeb(String(fila?.url_analizada ?? '').trim())
  if (!url) return { titulo: tituloDeFila(fila), ruta: '', host: '' }
  const ruta = `${url.pathname}${url.search}`
  return { titulo: url.hostname, ruta: ruta === '/' ? '' : ruta, host: url.hostname }
}

export function casoDeRevisado(item) {
  const textual = ['whatsapp', 'pdf', 'correo', 'archivo'].includes(item.entrada)
  return {
    id: item.id,
    caso: {
      nivel: item.nivelRiesgo,
      contenido: contenidoDe(item.entrada),
      url: item.url,
      dominio: item.dominio,
      motivos: item.motivos,
      diferencia: item.diferencia,
      sinVerificar: item.nivelRiesgo === 'gris',
    },
    canal: CANAL_DE[ENTRADA_A_TIPO[item.entrada]] ?? 'enlace',
    subtitulo: textual ? item.texto : undefined,
  }
}

export function buscarEnRevisados(items, texto) {
  return (items ?? []).filter((item) => coincideBusqueda([item.texto, item.dominio, item.url, item.tipo], texto))
}

export function partesDeTotales({ total = 0, seguros = 0, dudosos = 0, peligrosos = 0 } = {}) {
  const conColor = seguros + dudosos + peligrosos
  const grises = Math.max(0, total - conColor)
  const suma = conColor + grises
  if (!suma) return []
  return [
    { id: 'verde', etiqueta: 'Seguros', cantidad: seguros },
    { id: 'amarillo', etiqueta: 'Precaución', cantidad: dudosos },
    { id: 'rojo', etiqueta: 'Peligrosos', cantidad: peligrosos },
    ...(grises > 0 ? [{ id: 'gris', etiqueta: 'Sin verificar', cantidad: grises }] : []),
  ].map((parte) => ({ ...parte, porcentaje: Math.round((parte.cantidad / suma) * 1000) / 10 }))
}

const redondear = (valor) => Math.round(valor * 100) / 100

export function tramosDelAnillo(partes = [], separacion = 2) {
  const visibles = partes.filter((parte) => parte.cantidad > 0)
  const total = visibles.reduce((suma, parte) => suma + parte.cantidad, 0)
  if (!total) return []
  const hueco = visibles.length > 1 ? separacion : 0
  const disponible = 100 - hueco * visibles.length
  let desde = 0
  return visibles.map((parte) => {
    const largo = (parte.cantidad / total) * disponible
    const tramo = { id: parte.id, desde: redondear(desde), largo: redondear(largo) }
    desde += largo + hueco
    return tramo
  })
}

export function fechaDeTabla(fecha, hoy = new Date()) {
  const d = new Date(fecha)
  const hora = d.toLocaleTimeString('es-AR', { hour: '2-digit', minute: '2-digit' })
  const mismoDia = (a, b) => a.getFullYear() === b.getFullYear() && a.getMonth() === b.getMonth() && a.getDate() === b.getDate()
  if (mismoDia(d, hoy)) return `Hoy, ${hora}`
  const ayer = new Date(hoy)
  ayer.setDate(hoy.getDate() - 1)
  if (mismoDia(d, ayer)) return `Ayer, ${hora}`
  const opciones = { day: 'numeric', month: 'short' }
  if (d.getFullYear() !== hoy.getFullYear()) opciones.year = 'numeric'
  return `${d.toLocaleDateString('es-AR', opciones)}, ${hora}`
}

function diasDeCalendario(fecha, hoy) {
  const inicio = (dia) => new Date(dia.getFullYear(), dia.getMonth(), dia.getDate())
  return Math.round((inicio(hoy) - inicio(fecha)) / 86400000)
}

export function haceCuanto(fecha, hoy = new Date()) {
  const d = new Date(fecha)
  const minutos = Math.floor((hoy.getTime() - d.getTime()) / 60000)
  if (minutos < 1) return 'Recién'
  if (minutos < 60) return `Hace ${minutos} min`
  const horas = Math.floor(minutos / 60)
  if (horas < 24) return `Hace ${horas} h`
  const dias = diasDeCalendario(d, hoy)
  if (dias === 1) return 'Ayer'
  if (dias < 7) return `Hace ${dias} días`
  return d.toLocaleDateString('es-AR', { day: '2-digit', month: '2-digit' })
}

export const FILTROS_HISTORIAL = [
  { id: 'todos', etiqueta: 'Todo' },
  { id: 'rojo', etiqueta: 'Peligrosos' },
  { id: 'amarillo', etiqueta: 'Precaución' },
  { id: 'verde', etiqueta: 'Seguros' },
  { id: 'gris', etiqueta: 'Sin verificar' },
]

export function conteoPorNivel(items) {
  const conteo = { todos: 0, rojo: 0, amarillo: 0, verde: 0, gris: 0 }
  for (const item of items ?? []) {
    const veces = item.veces ?? 1
    conteo.todos += veces
    const nivel = item.nivelRiesgo in conteo ? item.nivelRiesgo : 'gris'
    conteo[nivel] += veces
  }
  return conteo
}

export function conteoDeTotales({ total = 0, seguros = 0, dudosos = 0, peligrosos = 0 } = {}) {
  const gris = Math.max(0, total - seguros - dudosos - peligrosos)
  return { todos: total, rojo: peligrosos, amarillo: dudosos, verde: seguros, gris }
}

export function motivoCorto(item, largo = 110) {
  const texto = String(item?.motivos?.[0] ?? '').split(/(?<=\.)\s/)[0].trim()
  if (!texto || /^no aparecen/i.test(texto)) return ''
  return texto.length > largo ? `${texto.slice(0, largo).trimEnd()}…` : texto
}

export function horaDe(fecha) {
  return new Date(fecha).toLocaleTimeString('es-AR', { hour: '2-digit', minute: '2-digit' })
}
