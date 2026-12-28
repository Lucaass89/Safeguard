import APK_PROPIOS from '../data/apkPropios.json' with { type: 'json' }
import { armarResultado } from './armarResultado.js'
import { inspeccionarArchivo, notaDeLoQueFalto } from './inspeccionArchivo.js'
import { leerTextoDeDocumento } from './lecturaDocumento.js'
import { leerMensaje, NOTA_DEMASIADOS } from './lecturaMensaje.js'
import { codigoPeligroso } from './qrContenido.js'
import { tipoReal } from './tipoArchivo.js'
import { fotoParaVer } from './vistaArchivo.js'

export const LIMITE_ARCHIVO = 80_000_000
const MUESTRA = 2_000_000
const LARGO_DE_MENSAJE = 2500

export async function huellaDe(bytes) {
  try {
    const resumen = await crypto.subtle.digest('SHA-256', bytes)
    return [...new Uint8Array(resumen)].map((byte) => byte.toString(16).padStart(2, '0')).join('')
  } catch {
    return null
  }
}

export async function leerArchivo(archivo) {
  const entero = archivo.size <= LIMITE_ARCHIVO
  const bytes = new Uint8Array(await (entero ? archivo : archivo.slice(0, MUESTRA)).arrayBuffer())
  return { nombre: archivo.name || 'archivo', tamano: archivo.size, bytes, entero, tipo: tipoReal(bytes, archivo.name) }
}

const SIN_NADA = {
  imagen: 'Es una imagen común: no trae programas ni un código QR con un enlace.',
  medio: 'Es un archivo de audio o video común: no trae programas ni enlaces.',
  documento: 'No trae macros, programas escondidos ni enlaces raros.',
  comprimido: 'Miramos lo que viene adentro y no encontramos programas ni enlaces raros.',
  pagina: 'No pide claves ni trae código escondido.',
  texto: 'No encontramos un pedido de plata, de claves ni de datos, ni enlaces raros.',
  programa: 'No encontramos señales de riesgo.',
}

const NOTAS = {
  sinAbrir: { id: 'arc_foto_cerrada', texto: 'No pudimos abrir la imagen para ver si trae un código QR. Si tenés una captura o la misma foto en JPG o PNG, probá con esa.' },
  captura: { id: 'arc_captura', texto: 'Si es la captura de un chat o de un correo, copiá el mensaje y pegalo: así podemos leer lo que dice.' },
  grande: { id: 'arc_grande', texto: 'Es muy grande para revisarlo entero en tu equipo: miramos solo el principio.' },
  desconocido: { id: 'arc_desconocido', texto: 'No reconocemos qué tipo de archivo es, así que no podemos decirte si es seguro abrirlo.' },
  vacio: { id: 'arc_vacio', texto: 'El archivo llegó vacío, así que no hay nada para revisar. Puede que no se haya terminado de bajar: probá bajarlo de nuevo.' },
}

function notasDe({ inspeccion, entero, codigos, sinAbrir }) {
  const { tipo, nivel } = inspeccion
  const notas = []
  if (!entero) notas.push(NOTAS.grande)
  if (tipo.id === 'vacio') notas.push(NOTAS.vacio)
  else if (tipo.id === 'otro') notas.push(NOTAS.desconocido)
  else if (entero && nivel === 'gris') notas.push(notaDeLoQueFalto(inspeccion))
  if (sinAbrir) notas.push(NOTAS.sinAbrir)
  if (tipo.clase === 'imagen' && !codigos.length) notas.push(NOTAS.captura)
  return notas
}

function propio(datos, version) {
  return armarResultado({
    contenido: 'archivo',
    siNada: `Es la app de SafeGuard, versión ${version}. Su huella coincide con la que publicamos nosotros.`,
    url: datos.nombre,
    nombre: datos.nombre,
    dominio: 'archivo-sin-enlaces',
    texto: '',
    archivo: { nombre: datos.nombre, tamano: datos.tamano, tipo: datos.tipo.nombre, clase: datos.tipo.clase, huella: datos.huella, adentro: [], propio: version },
  })
}

export function analizarArchivoLeido(datos, { abierto = null } = {}) {
  const { nombre, tamano, bytes, huella = null, entero = true } = datos
  if (huella && APK_PROPIOS[huella]) return propio(datos, APK_PROPIOS[huella])
  const inspeccion = datos.inspeccion ?? inspeccionarArchivo({ nombre, bytes })
  const { tipo } = inspeccion
  const sinAbrir = tipo.clase === 'imagen' && datos.codigos === null
  const codigos = datos.codigos ?? []
  const peligroso = codigoPeligroso(codigos)
  const deCodigos = codigos.map((codigo) => codigo.texto).filter((texto) => /^https?:\/\//i.test(texto))
  const direcciones = [...new Set([...deCodigos, ...inspeccion.enlaces])].filter((direccion) => /^https?:\/\//i.test(direccion))
  const comoMensaje = inspeccion.esMensaje && inspeccion.texto.trim().length <= LARGO_DE_MENSAJE
  const lectura = comoMensaje ? leerMensaje(inspeccion.texto, { direcciones, abierto }) : leerTextoDeDocumento(inspeccion.texto, { direcciones, abierto })
  const peligrosa = tipo.clase === 'programa' || tipo.clase === 'orden'

  return armarResultado({
    propias: peligroso ? [...inspeccion.senales, { id: 'arc_qr_acceso', grupo: 'arc_qr', peso: 60, fuerza: 'fuerte', texto: peligroso.texto }] : inspeccion.senales,
    engano: lectura.engano,
    extras: lectura.extras,
    enlaces: lectura.enlaces,
    peor: lectura.peor,
    sinMirar: inspeccion.sinMirar || !entero || sinAbrir || tipo.clase === 'otro' || lectura.sobran,
    notas: [...notasDe({ inspeccion, entero, codigos, sinAbrir }), ...(lectura.sobran ? [NOTA_DEMASIADOS] : [])],
    siNada: tipo.clase === 'otro' ? null : (SIN_NADA[tipo.clase] ?? 'No encontramos señales de riesgo.'),
    contenido: 'archivo',
    url: inspeccion.nombre || 'archivo',
    nombre: inspeccion.nombre,
    dominio: lectura.peor?.dominio ?? 'archivo-sin-enlaces',
    texto: inspeccion.texto.slice(0, 4000),
    archivo: {
      nombre: inspeccion.nombre,
      tamano,
      tipo: tipo.nombre,
      clase: tipo.clase,
      id: tipo.id,
      esperado: inspeccion.esperado?.nombre ?? '',
      disfrazado: inspeccion.senales.some((senal) => ['arc_no_coincide', 'arc_doble_extension', 'arc_al_reves', 'arc_espacios'].includes(senal.id)),
      huella,
      adentro: inspeccion.adentro.map((uno) => ({ nombre: uno.nombre, tamano: uno.tamano, nivel: uno.nivel, tipo: uno.tipo?.nombre ?? '' })),
      app: inspeccion.app,
      ejecutable: peligrosa,
      foto: entero ? fotoParaVer(tipo, bytes) : null,
    },
  })
}
