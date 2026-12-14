export const FUNCION_GENERAR = 'phishguard-generar-plantilla'

export const TEMAS_GENERADOR = [
  { id: 'BANCO', etiqueta: 'Banco o tarjeta' },
  { id: 'PAQUETE', etiqueta: 'Paquete o envío' },
  { id: 'RRHH', etiqueta: 'Recursos humanos' },
  { id: 'ORGANISMO', etiqueta: 'Organismo público' },
  { id: 'TIENDA', etiqueta: 'Compra o tienda' },
  { id: 'CEO', etiqueta: 'Pedido del jefe' },
]

export const DIFICULTADES_GENERADOR = [
  { id: 'bajo', etiqueta: 'Fácil de detectar' },
  { id: 'medio', etiqueta: 'Intermedia' },
  { id: 'alto', etiqueta: 'Difícil de detectar' },
]

export const CANALES_GENERADOR = ['email', 'whatsapp', 'sms']

const TOPES = {
  titulo: 80,
  asunto: 120,
  remitente: 60,
  cuerpo: 1400,
  leccionTitulo: 100,
  leccionCuerpo: 500,
}

function texto(valor) {
  return typeof valor === 'string' ? valor : ''
}

function recortar(valor, tope) {
  const limpio = texto(valor)
    .replace(/[\r\n]+/g, (parte) => (parte.length > 2 ? '\n\n' : parte))
    .replace(/[ \t]+/g, ' ')
    .trim()
  return limpio.length <= tope ? limpio : `${limpio.slice(0, tope).trimEnd()}…`
}

function soloNombre(valor) {
  return texto(valor)
    .replace(/<[^>]*>/g, '')
    .replaceAll('"', '')
    .replace(/[\r\n]+/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
}

function sinEnlacesReales(valor) {
  return texto(valor)
    .replace(/https?:\/\/\S+/gi, '{link}')
    .replace(/\bwww\.\S+/gi, '{link}')
    .replace(/\{link\}(\s*\{link\})+/g, '{link}')
}

export function temaValido(tema) {
  return TEMAS_GENERADOR.some((t) => t.id === tema)
}

export function pedidoGenerador({ canal, tema, dificultad, area } = {}) {
  if (!CANALES_GENERADOR.includes(canal)) return null
  if (!temaValido(tema)) return null
  const nivel = DIFICULTADES_GENERADOR.some((d) => d.id === dificultad) ? dificultad : 'medio'
  const pedido = { canal, tema, dificultad: nivel }
  const areaLimpia = soloNombre(area).slice(0, 40)
  if (areaLimpia) pedido.area = areaLimpia
  return pedido
}

export function normalizarBorrador(crudo) {
  if (!crudo || typeof crudo !== 'object') return null
  const cuerpoBase = sinEnlacesReales(recortar(crudo.cuerpo_html ?? crudo.cuerpo, TOPES.cuerpo))
  const cuerpo = cuerpoBase.includes('{link}') ? cuerpoBase : `${cuerpoBase}\n\n{link}`.trim()
  const titulo = recortar(crudo.titulo, TOPES.titulo)
  const asunto = recortar(crudo.asunto_mail ?? crudo.asunto, TOPES.asunto)
  const remitente = soloNombre(crudo.remitente_falso ?? crudo.remitente).slice(0, TOPES.remitente)
  if (!titulo || !cuerpo || cuerpo === '{link}') return null

  const nivel = DIFICULTADES_GENERADOR.some((d) => d.id === crudo.nivel_dificultad)
    ? crudo.nivel_dificultad
    : 'medio'
  const categoria = temaValido(crudo.categoria) ? crudo.categoria : 'BANCO'

  const lecc = crudo.lesson && typeof crudo.lesson === 'object' ? crudo.lesson : {}
  const leccionTitulo = recortar(lecc.titulo, TOPES.leccionTitulo)
  const leccionCuerpo = sinEnlacesReales(recortar(lecc.cuerpo, TOPES.leccionCuerpo))

  return {
    titulo,
    asunto_mail: asunto || titulo,
    remitente_falso: remitente || 'Notificaciones',
    cuerpo_html: cuerpo,
    nivel_dificultad: nivel,
    categoria,
    lesson:
      leccionTitulo && leccionCuerpo
        ? { titulo: leccionTitulo, cuerpo: leccionCuerpo }
        : null,
  }
}

export function borradorAPlantilla(borrador, canal, organizacionId = null) {
  if (!borrador) return null
  const metadata = { generada_por_ia: true }
  if (borrador.lesson) metadata.lesson = borrador.lesson
  return {
    titulo: borrador.titulo,
    asunto_mail: borrador.asunto_mail,
    remitente_falso: borrador.remitente_falso,
    cuerpo_html: borrador.cuerpo_html,
    nivel_dificultad: borrador.nivel_dificultad,
    categoria: borrador.categoria,
    canal: CANALES_GENERADOR.includes(canal) ? canal : 'email',
    metadata,
    organizacion_id: organizacionId || null,
  }
}
