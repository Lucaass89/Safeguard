import { analizar, dominioBase, esDominioOficial, FALLO_AL_SEGUIR, motivosLimpios, POCO_TEXTO, SIN_FORMATO } from './analisis.js'
import { marcaOficialDe } from './marcas.js'
import { comoAbrio } from './paginaTapada.js'

export const SIN_ABRIR = 'No pudimos abrir el sitio para confirmarlo: puede que no exista o que no haya respondido.'
export const SIN_BASE = 'No pudimos consultar la base de amenazas.'
export const VISTO_A_MEDIAS = 'Pudimos ver la página, pero no averiguar desde cuándo existe el sitio ni quién lo registró.'
export const SIN_DEJAR_VER =
  'El sitio no dejó entrar a nuestro navegador, así que no pudimos ver la página: las páginas truchas también se esconden así.'
export const CON_ERROR = 'El sitio contestó con un error, así que no pudimos ver la página.'

export const MOTIVOS_VISIBLES = 3

const dominioDe = (resultado) => resultado.dominioDestino ?? resultado.dominio

function esSitioOficial(resultado) {
  return !resultado.contenido && !resultado.plataforma && esDominioOficial(dominioDe(resultado))
}

export function fraseOficial(dominio) {
  const marca = marcaOficialDe(dominioBase(dominio))
  if (!marca) return 'Es una dirección oficial'
  return `Es la dirección oficial de ${[marca.nombre, marca.aclaracion].filter(Boolean).join(', ')}`
}

export function veredictoDe(resultado) {
  const nivel = resultado?.nivel
  if (nivel === 'rojo') return { clave: 'peligroso', titulo: 'Peligroso' }
  if (nivel === 'amarillo') return { clave: 'sospechoso', titulo: 'Precaución' }
  if (nivel !== 'verde') return { clave: 'sin_verificar', titulo: 'No pudimos verificarlo' }
  return !resultado.sinVerificar && esSitioOficial(resultado)
    ? { clave: 'seguro', titulo: 'Seguro' }
    : { clave: 'sin_senales', titulo: 'Sin señales de riesgo' }
}

export const SIN_CONTENIDO =
  'No pudimos revisar el contenido de la página. Esta evaluación se basa solo en la dirección del enlace.'

function tieneSenal(resultado, id) {
  return (resultado?.senales ?? []).some((senal) => senal.id === id)
}

export function notaSinContenido(resultado) {
  if (!resultado) return null
  const motivos = motivosLimpios(resultado.motivos)
  if (motivos.includes(SIN_DEJAR_VER) || motivos.includes(CON_ERROR)) return null
  return resultado.falloAlSeguir || motivos.includes(SIN_ABRIR) || comoAbrio(resultado.revision?.extra) ? SIN_CONTENIDO : null
}

export function porQueSinVerificar(resultado) {
  if (!resultado || (!resultado.sinVerificar && resultado.nivel !== 'gris')) return null
  const motivos = motivosLimpios(resultado.motivos)
  if (motivos.includes(POCO_TEXTO)) return POCO_TEXTO
  if (tieneSenal(resultado, 'otra_app')) return 'No es una dirección web: abre otra aplicación.'
  if (resultado.sinFormato || tieneSenal(resultado, 'sin_formato')) return 'El enlace no es válido.'
  if (resultado.demasiadoLarga) return 'La dirección es demasiado larga para revisarla.'
  if (resultado.plataforma?.tipo === 'acortador') return 'Es un acortador y no pudimos ver a dónde lleva.'
  if (resultado.plataforma?.tipo === 'temporal') return 'Es una dirección temporal: no se sabe quién la armó.'
  if (resultado.plataforma?.tipo === 'contenido') return 'El sitio es conocido, pero lo que se abre lo subió otra persona.'
  if (motivos.includes(SIN_BASE)) return 'No pudimos consultar la base de amenazas.'
  if (resultado.nivel === 'gris' && motivos.some((motivo) => REPITEN_LA_NOTA.has(motivo)) && esSitioOficial(resultado)) {
    return `${fraseOficial(dominioDe(resultado))}, pero no pudimos abrir la página para confirmarlo.`
  }
  return null
}

const REPITEN_LA_CAUSA = new Set([SIN_FORMATO, POCO_TEXTO])
const REPITEN_LA_NOTA = new Set([
  SIN_ABRIR,
  FALLO_AL_SEGUIR.tiempo,
  FALLO_AL_SEGUIR.conexion,
  FALLO_AL_SEGUIR.tls,
  FALLO_AL_SEGUIR.dns,
])
const ORDEN_FUERZA = { fuerte: 0, media: 1, debil: 2 }
const TEMAS = {
  msj_se_hace_pasar: 'marca',
  pdf_marca_ajena: 'marca',
  msj_carga_clave: 'datos',
  msj_datos_por_enlace: 'datos',
  msj_datos_a_un_enlace: 'datos',
  msj_excusa_y_enlace: 'datos',
  tld_barato: 'final',
  nombre_senuelo: 'senuelo',
}
const temaDe = (senal) => TEMAS[senal.id] ?? (senal.grupo === 'marca' ? 'marca' : null)

function gruposOrdenados(motivos, senales) {
  const deFrase = new Map()
  ;(senales ?? []).forEach((senal, indice) => {
    if (!senal?.texto) return
    const rango = { clave: `${senal.id}-${indice}`, id: senal.id, tema: temaDe(senal), fuerza: ORDEN_FUERZA[senal.fuerza] ?? 3, peso: senal.peso ?? 0 }
    for (const frase of motivosLimpios([senal.texto])) {
      const previo = deFrase.get(frase)
      if (!previo || rango.fuerza < previo.fuerza || (rango.fuerza === previo.fuerza && rango.peso > previo.peso)) {
        deFrase.set(frase, rango)
      }
    }
  })

  const grupos = []
  for (const frase of motivosLimpios(motivos)) {
    const rango = deFrase.get(frase) ?? { clave: null, fuerza: 4, peso: 0 }
    const ultimo = grupos.at(-1)
    if (rango.clave && ultimo?.clave === rango.clave) ultimo.texto = `${ultimo.texto} ${frase}`
    else grupos.push({ ...rango, texto: frase })
  }
  return grupos
    .map((grupo, indice) => ({ ...grupo, indice }))
    .sort((a, b) => a.fuerza - b.fuerza || b.peso - a.peso || a.indice - b.indice)
}

export function motivosOrdenados(motivos, senales = []) {
  return gruposOrdenados(motivos, senales).map((grupo) => grupo.texto)
}

function sinRepetirTema(grupos) {
  const primeros = new Map()
  const repetidos = new Map()
  const lista = grupos.filter((grupo) => {
    const primero = grupo.tema ? primeros.get(grupo.tema) : null
    if (grupo.tema && !primero) primeros.set(grupo.tema, grupo)
    if (!primero || (grupo.tema === 'marca' && primero.id === grupo.id)) return true
    repetidos.set(grupo.texto, primero.texto)
    return false
  })
  return { lista: lista.map((grupo) => grupo.texto), repetidos }
}

export function motivosCortos(motivos, { abierto = false, conCausa = false, senales = [], sinContenido = false } = {}) {
  const { lista: todos, repetidos } = sinRepetirTema(gruposOrdenados(motivos, senales))
  const lista = todos.filter((motivo) => !(conCausa && REPITEN_LA_CAUSA.has(motivo)) && !(sinContenido && REPITEN_LA_NOTA.has(motivo)))
  return { visibles: abierto ? lista : lista.slice(0, MOTIVOS_VISIBLES), ocultos: Math.max(0, lista.length - MOTIVOS_VISIBLES), lista, repetidos }
}

const CONTENIDO_DE = { whatsapp: 'mensaje', correo: 'correo', pdf: 'pdf', archivo: 'archivo' }

export function contenidoDe(entrada) {
  return CONTENIDO_DE[entrada] ?? null
}

export function casoGuardado(fila) {
  const motivos = motivosLimpios(fila.explicacion ? [fila.explicacion] : [])
  let base = null
  try {
    base = fila.url_analizada ? analizar(fila.url_analizada) : null
  } catch {
    base = null
  }
  const guardada = Number(fila.puntuacion_riesgo)
  return {
    nivel: fila.nivel_riesgo,
    contenido: contenidoDe(fila.entrada),
    url: fila.url_analizada,
    dominio: fila.dominio,
    motivos,
    diferencia: base?.diferencia ?? null,
    sinVerificar: fila.nivel_riesgo === 'gris',
    puntuacion: Number.isFinite(guardada) ? guardada : (base?.puntuacion ?? null),
    senales: base?.senales ?? [],
  }
}

export function desarmar(dominio) {
  return String(dominio ?? '').replace(/\./g, '[.]')
}

export function textoAlerta(resultado, titulo) {
  const dominio = resultado.dominioDestino ?? resultado.dominio
  const sitio = dominio && dominio.includes('.') ? ` Sitio: ${desarmar(dominio)}.` : ''
  const motivos = motivosCortos(resultado.motivos, { senales: resultado.senales }).visibles.join(' ')
  return `SafeLink: ${titulo}.${sitio}${motivos ? ` ${motivos}` : ''}`
}
