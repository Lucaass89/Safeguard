import { analizar, motivosLimpios } from './analisis.js'
import { analizarCorreo } from './analisisCorreo.js'
import { analizarWhatsapp } from './analisisWhatsapp.js'

export const MAXIMO_MOTIVOS = 2

export const EJEMPLOS = [
  {
    id: 'correo-argentino-paquete',
    canal: 'SMS',
    quien: 'Correo Argentino',
    tipo: 'mensaje',
    remitente: '+54 9 11 2345-6789',
    mensaje:
      'Correo Argentino: tu paquete quedó retenido por falta de pago de $1.850. Abonalo hoy para recibirlo: https://correoargentino-envios.com/paquete/retenido',
    esperado: 'rojo',
    marcas: [
      { texto: '$1.850', nota: 'te pide plata' },
      { texto: 'Abonalo hoy', nota: 'te apura' },
      { texto: 'correoargentino-envios.com', nota: 'no es la web del correo' },
    ],
    consejo: 'Si esperás un envío, seguilo desde correoargentino.com.ar escribiendo vos la dirección.',
  },
  {
    id: 'hola-ma-cambie-numero',
    canal: 'WhatsApp',
    quien: 'Un familiar',
    tipo: 'mensaje',
    remitente: 'Número desconocido',
    mensaje:
      'Hola ma, cambié de número, agendame este. Necesito que me transfieras $85.000 urgente, después te explico. Te paso el alias.',
    esperado: 'rojo',
    marcas: [
      { texto: 'cambié de número', nota: 'no es el número de siempre' },
      { texto: '$85.000 urgente', nota: 'plata con apuro' },
    ],
    consejo: 'Llamá al número de siempre antes de transferir. Si es tu familiar, te va a atender.',
  },
  {
    id: 'mercado-pago-bono',
    canal: 'WhatsApp',
    quien: 'Mercado Pago',
    tipo: 'mensaje',
    remitente: 'Una amiga',
    mensaje:
      '¡Acabo de recibir el mío! Mercado Pago regala $150.000 por el Día de la Madre. Reclamalo acá: https://mercadopago-regalo.top/madre',
    esperado: 'rojo',
    marcas: [
      { texto: 'regala $150.000', nota: 'nadie regala plata' },
      { texto: 'mercadopago-regalo.top', nota: 'no es Mercado Pago' },
    ],
    consejo: 'Ninguna billetera regala plata por una cadena. Si querés ver promos, abrí vos la app.',
  },
  {
    id: 'arca-deuda',
    canal: 'Correo',
    quien: 'ARCA (ex AFIP)',
    tipo: 'correo',
    remitente: 'ARCA Fiscalizacion <avisos@arca-notificaciones.com>',
    asunto: 'Deuda pendiente en su CUIT',
    mensaje:
      'Registramos una deuda pendiente en su CUIT. Para evitar el embargo, ingrese y regularice hoy: https://arca-notificaciones.com/deuda',
    esperado: 'rojo',
    marcas: [
      { campo: 'remitente', texto: 'arca-notificaciones.com', nota: 'no es arca.gob.ar' },
      { texto: 'evitar el embargo', nota: 'te asusta' },
      { texto: 'regularice hoy', nota: 'te apura' },
    ],
    consejo: 'Los avisos reales están en tu Domicilio Fiscal Electrónico. Entrá escribiendo arca.gob.ar.',
  },
  {
    id: 'banco-nacion-clave',
    canal: 'Enlace',
    quien: 'Banco Nación',
    tipo: 'enlace',
    mensaje: 'https://bna-acceso.com/clave',
    esperado: 'rojo',
    marcas: [
      { texto: 'bna-acceso.com', nota: 'no es bna.com.ar' },
      { texto: '/clave', nota: 'te pide la clave' },
    ],
    consejo: 'El banco no te pide la clave por un enlace. Entrá desde la app oficial.',
  },
  {
    id: 'trabajo-likes',
    canal: 'WhatsApp',
    quien: 'Falsa oferta de trabajo',
    tipo: 'mensaje',
    remitente: '+1 (555) 201-4433',
    mensaje:
      'Hola! Soy de Recursos Humanos. Tenemos un trabajo desde casa: ganás $40.000 por día dando me gusta a videos. Escribime al +1 (555) 201-4433',
    esperado: 'rojo',
    marcas: [
      { campo: 'remitente', texto: '+1 (555) 201-4433', nota: 'un número de afuera' },
      { texto: 'ganás $40.000 por día', nota: 'plata demasiado fácil' },
    ],
    consejo: 'Nadie paga por dar me gusta. Al final te piden que pongas plata para "desbloquear" lo ganado.',
  },
  {
    id: 'mercado-libre-real',
    canal: 'Enlace',
    quien: 'Mercado Libre (el sitio real)',
    tipo: 'enlace',
    mensaje: 'https://www.mercadolibre.com.ar/ofertas',
    esperado: 'verde',
    marcas: [{ texto: 'mercadolibre.com.ar', nota: 'es el dominio oficial', tono: 'verde' }],
    consejo: 'Es el dominio oficial. Igual, nunca pongas tu clave en una página que te llegó por mensaje.',
  },
]

const CAMPOS_MARCADOS = ['remitente', 'asunto', 'mensaje']

export function marcarTexto(texto, marcas = [], desde = 1) {
  const fuente = String(texto ?? '')
  const ubicadas = []
  for (const marca of marcas) {
    if (!marca?.texto) continue
    const inicio = fuente.indexOf(marca.texto)
    if (inicio < 0) continue
    const fin = inicio + marca.texto.length
    if (ubicadas.some((otra) => inicio < otra.fin && fin > otra.inicio)) continue
    ubicadas.push({ ...marca, inicio, fin })
  }
  ubicadas.sort((a, b) => a.inicio - b.inicio)
  const partes = []
  let cursor = 0
  ubicadas.forEach((marca, indice) => {
    if (marca.inicio > cursor) partes.push({ texto: fuente.slice(cursor, marca.inicio) })
    partes.push({ texto: marca.texto, numero: desde + indice, nota: marca.nota, tono: marca.tono ?? 'rojo' })
    cursor = marca.fin
  })
  if (cursor < fuente.length) partes.push({ texto: fuente.slice(cursor) })
  return partes
}

export function partirRemitente(remitente) {
  const texto = String(remitente ?? '').trim()
  const coincide = /^(.*?)\s*<([^<>]+)>$/.exec(texto)
  if (!coincide) return { nombre: '', direccion: texto }
  return { nombre: coincide[1].trim(), direccion: coincide[2].trim() }
}

export function direccionDeBarra(partes) {
  const [primera, ...resto] = partes
  if (!primera || primera.numero) return partes
  const limpio = primera.texto.replace(/^https?:\/\//i, '').replace(/^www\./i, '')
  return limpio ? [{ ...primera, texto: limpio }, ...resto] : resto
}

export function marcasDeEjemplo(ejemplo) {
  const marcas = ejemplo?.marcas ?? []
  const { nombre, direccion } = partirRemitente(ejemplo?.remitente)
  const textos = { remitente: direccion, asunto: ejemplo?.asunto ?? '', mensaje: ejemplo?.mensaje ?? '' }
  const campos = {}
  const notas = []
  let siguiente = 1
  for (const campo of CAMPOS_MARCADOS) {
    const propias = marcas.filter((marca) => (marca.campo ?? 'mensaje') === campo)
    const partes = marcarTexto(textos[campo], propias, siguiente)
    for (const parte of partes) {
      if (parte.numero) notas.push({ numero: parte.numero, nota: parte.nota, tono: parte.tono })
    }
    siguiente += partes.filter((parte) => parte.numero).length
    campos[campo] = partes
  }
  return { ...campos, nombre, notas }
}

export function textoDeEjemplo(ejemplo) {
  if (ejemplo.tipo !== 'correo') return ejemplo.mensaje
  return `From: ${ejemplo.remitente}\nSubject: ${ejemplo.asunto}\n\n${ejemplo.mensaje}`
}

const PARA_PROBAR = ['correo-argentino-paquete', 'hola-ma-cambie-numero', 'arca-deuda', 'mercado-libre-real']

export const EJEMPLOS_PARA_PROBAR = PARA_PROBAR.map((id) => EJEMPLOS.find((ejemplo) => ejemplo.id === id))

function analizarEjemplo(ejemplo) {
  const entrada = textoDeEjemplo(ejemplo)
  if (ejemplo.tipo === 'enlace') return analizar(entrada)
  if (ejemplo.tipo === 'correo') return analizarCorreo(entrada)
  return analizarWhatsapp(entrada)
}

export function veredictoEjemplo(ejemplo) {
  const resultado = analizarEjemplo(ejemplo)
  if (!resultado) return { nivel: 'gris', motivos: [] }
  return {
    nivel: resultado.nivel,
    motivos: motivosEnteros(resultado.motivos).slice(0, MAXIMO_MOTIVOS),
  }
}

export function motivosEnteros(lista) {
  const vistos = new Set()
  const enteros = []
  for (const item of lista ?? []) {
    const frase = motivosLimpios([item]).join(' ')
    const clave = frase.toLowerCase()
    if (!frase || vistos.has(clave)) continue
    vistos.add(clave)
    enteros.push(frase)
  }
  return enteros
}

export function siguienteIndice(actual, paso, total) {
  if (total <= 0) return 0
  return Math.min(Math.max(actual + paso, 0), total - 1)
}

export function indiceVisible(desplazamiento, anchoTarjeta, total) {
  if (total <= 0 || anchoTarjeta <= 0) return 0
  return Math.min(Math.max(Math.round(desplazamiento / anchoTarjeta), 0), total - 1)
}

export const INTERVALO_MS = 6500

export function tarjetasVisibles(ancho) {
  if (!(ancho > 0)) return 1
  if (ancho >= 1040) return 3
  if (ancho >= 680) return 2
  return 1
}

export function ultimaPosicion(total, visibles) {
  return Math.max(total - Math.max(visibles, 1), 0)
}

export function siguienteCircular(actual, total, visibles) {
  const ultima = ultimaPosicion(total, visibles)
  if (total <= 0) return 0
  return actual >= ultima ? 0 : actual + 1
}

export function anteriorCircular(actual, total, visibles) {
  const ultima = ultimaPosicion(total, visibles)
  if (total <= 0) return 0
  return actual <= 0 ? ultima : Math.min(actual - 1, ultima)
}

export function debeAvanzarSolo({ reproduciendo, apuntado, enfocado, visible, pestanaVisible, movimientoReducido }) {
  return Boolean(reproduciendo && visible && pestanaVisible && !apuntado && !enfocado && !movimientoReducido)
}
