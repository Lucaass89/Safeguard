import { leerTodo } from './leerTodo.js'

const ESTADOS = {
  pendiente: { etiqueta: 'En revisión', nivel: 'amarillo' },
  revisado: { etiqueta: 'Revisado', nivel: 'verde' },
  descartado: { etiqueta: 'No era un engaño', nivel: 'gris' },
}

const SIN_CAMBIOS = { etiqueta: 'Sin cambios', nivel: 'gris' }

const QUE_ERA = {
  enlace: 'Un enlace',
  whatsapp: 'Un mensaje',
  correo: 'Un correo',
  pdf: 'Un PDF',
  archivo: 'Un archivo',
  qr: 'Un código QR',
}

const QUE_DIO = { verde: 'Seguro', amarillo: 'Precaución', rojo: 'Peligroso', gris: 'Sin verificar' }

const QUE_DIJISTE = {
  peligroso: 'marcaste que es peligroso',
  legitimo: 'marcaste que es legítimo',
  otro: 'marcaste «Otra cosa»',
}

const COLUMNAS_DENUNCIA = 'dominio, motivo, estado, cierre, origin_type, fecha_reporte'
const COLUMNAS_ERROR = 'url, dominio, canal, nivel, esperado, motivos, comentario, estado, creado_en'

export function estadoReporte(estado) {
  return ESTADOS[estado] ?? ESTADOS.pendiente
}

function deDenuncia(fila) {
  return {
    id: `denuncia-${fila.id}`,
    titulo: fila.dominio,
    texto: fila.motivo || null,
    comentario: null,
    cierre: fila.cierre || null,
    estado: estadoReporte(fila.estado),
    fecha: fila.fecha_reporte,
  }
}

function deError(fila) {
  const dio = QUE_DIO[fila.nivel]
  const dijiste = QUE_DIJISTE[fila.esperado]
  return {
    id: `error-${fila.id}`,
    titulo: fila.dominio || QUE_ERA[fila.canal] || 'Un resultado',
    texto: dio && dijiste ? `Dio «${dio}» y ${dijiste}.` : null,
    comentario: fila.comentario || null,
    cierre: null,
    estado: fila.estado === 'descartado' ? SIN_CAMBIOS : estadoReporte(fila.estado),
    fecha: fila.creado_en,
  }
}

export function juntarReportes(denuncias, errores) {
  return [...(denuncias ?? []).map(deDenuncia), ...(errores ?? []).map(deError)].sort(
    (a, b) => new Date(b.fecha) - new Date(a.fecha),
  )
}

export function faltaElPermiso(respuesta) {
  return Boolean(respuesta?.error) && (respuesta.error.code === '42501' || respuesta.status === 403)
}

export async function leerReportes(cliente, usuarioId, limite = 50) {
  const [denuncias, errores] = await Promise.all([
    cliente
      .from('safelink_reportes')
      .select(`id, ${COLUMNAS_DENUNCIA}`)
      .eq('usuario_id', usuarioId)
      .order('fecha_reporte', { ascending: false })
      .limit(limite),
    cliente
      .from('safelink_errores')
      .select(`id, ${COLUMNAS_ERROR}`)
      .eq('usuario_id', usuarioId)
      .order('creado_en', { ascending: false })
      .limit(limite),
  ])
  if (denuncias.error || (errores.error && !faltaElPermiso(errores))) return { reportes: [], error: true }
  return { reportes: juntarReportes(denuncias.data, errores.error ? [] : errores.data).slice(0, limite), error: false }
}

export async function contarReportes(cliente, usuarioId) {
  const contar = (tabla) => cliente.from(tabla).select('id', { count: 'exact', head: true }).eq('usuario_id', usuarioId)
  const [denuncias, errores] = await Promise.all([contar('safelink_reportes'), contar('safelink_errores')])
  if (denuncias.error || (errores.error && !faltaElPermiso(errores))) return { cantidad: null, error: true }
  return { cantidad: (denuncias.count ?? 0) + (errores.error ? 0 : errores.count ?? 0), error: false }
}

export async function reportesParaBajar(cliente, usuarioId) {
  const leer = (tabla, columnas, fecha) =>
    leerTodo((desde, hasta) =>
      cliente
        .from(tabla)
        .select(columnas)
        .eq('usuario_id', usuarioId)
        .order(fecha, { ascending: false })
        .order('id')
        .range(desde, hasta),
    )
  const [denuncias, errores] = await Promise.all([
    leer('safelink_reportes', COLUMNAS_DENUNCIA, 'fecha_reporte'),
    leer('safelink_errores', COLUMNAS_ERROR, 'creado_en'),
  ])
  if (denuncias.error || (errores.error && !faltaElPermiso(errores))) return { data: null, error: true }
  return { data: [...denuncias.data, ...(errores.error ? [] : errores.data)], error: false }
}

export function textoInvitacion(nombre) {
  const quien = (nombre ?? '').trim().split(/\s+/)[0]
  const firma = quien ? ` Te lo recomienda ${quien}.` : ''
  return `Yo uso SafeGuard para revisar enlaces, QR y mensajes antes de abrirlos. Es gratis: https://safeguard-ar.vercel.app/personas${firma}`
}
