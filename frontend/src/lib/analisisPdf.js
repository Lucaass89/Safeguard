import { dominioEsMarca, esDominioOficial, marcaEnTexto } from './analisis.js'
import { armarResultado } from './armarResultado.js'
import { sacarEnvoltorio } from './envoltorios.js'
import { inspeccionarArchivo, notaDeLoQueFalto } from './inspeccionArchivo.js'
import { leerTextoDeDocumento } from './lecturaDocumento.js'
import { analizarDireccion, NOTA_DEMASIADOS } from './lecturaMensaje.js'
import { leerPaginas, relojVisible } from './paginasPdf.js'
import { puntajeFinal } from './puntaje.js'
import { codigoPeligroso } from './qrContenido.js'

const LARGO_CORTO = 2500
const HOJA_ENTERA = 0.55
const PIDE_ABRIR =
  /(?:ver|abrir|descargar|visualizar|acceder a?l?|leer|mostrar|revisar|firmar)(?: el| la| los| su| tu| este| mi)? ?(?:documento|archivo|pdf|factura|comprobante|contenido|adjunto|original|contrato)|(?:view|open|download|review|access|preview|read|sign)(?: the| your| this)? ?(?:document|file|pdf|invoice|message|attachment|shared|contract|statement|secure)|(?:documento|archivo|contenido|document|file)(?: es| est[aá]| is)? ?(?:protegid|segur|cifrad|encriptad|compartid|bloquead|protected|encrypted|secured|locked)|(?:hac[eé]|haga|hacer) cl[ií]c (?:aqu[ií]|ac[aá]|en el bot[oó]n)|click (?:here|the button|below)|no se puede (?:mostrar|visualizar)|(?:cannot|can.t|unable to) (?:be )?(?:display|preview|view|load)|no soy un robot|captcha|(?:actualiz|update)\w* (?:tu |su |your )?(?:lector|visor|adobe|pdf|reader|viewer)/i

const senal = (id, grupo, peso, fuerza, texto) => ({ id, grupo, peso, fuerza, texto })

export function copiaParaPdfjs(datos) {
  const bytes = datos instanceof Uint8Array ? datos : new Uint8Array(datos)
  return bytes.slice()
}

function sitioDe(direccion) {
  if (!/^https?:\/\//i.test(direccion ?? '')) return null
  return analizarDireccion(sacarEnvoltorio(direccion))
}

const esAjeno = (sitio) => Boolean(sitio) && !sitio.sinSitio && !esDominioOficial(sitio.dominio)

function deLasPaginas(paginas, texto) {
  const senales = []
  const corto = texto.trim().length <= LARGO_CORTO
  const hojaEntera = paginas.flatMap((pagina) => pagina.enlaces.filter((enlace) => enlace.w * enlace.h >= HOJA_ENTERA && pagina.letras < 1500)).map((enlace) => sitioDe(enlace.url)).find(esAjeno)
  if (hojaEntera) senales.push(senal('pdf_hoja_enlace', 'pdf_boton', 30, 'media', `Toda la hoja es un enlace: toques donde toques, te lleva a ${hojaEntera.dominio}.`))

  const enlazados = paginas.flatMap((pagina) => pagina.enlaces).map((enlace) => sitioDe(enlace.url)).find(esAjeno)
  if (corto && enlazados && PIDE_ABRIR.test(texto) && !hojaEntera) {
    senales.push(senal('pdf_boton_ver', 'pdf_boton', 28, 'media', `Te hace tocar un botón para ver el documento, y ese botón te lleva a ${enlazados.dominio}. Un PDF ya es el documento.`))
  }

  const codigos = paginas.flatMap((pagina) => pagina.codigos)
  const peligroso = codigoPeligroso(codigos)
  const codigo = codigos.map((uno) => sitioDe(uno.texto)).find(esAjeno)
  if (peligroso) senales.push(senal('pdf_qr_acceso', 'pdf_qr', 60, 'fuerte', peligroso.texto))
  else if (codigo) senales.push(senal('pdf_qr', 'pdf_qr', corto ? 28 : 12, corto ? 'media' : 'debil', `Trae un código QR que lleva a ${codigo.dominio}.`))
  return senales
}

function deLaMarca(texto, enlaces, peor) {
  if (!peor || texto.trim().length > LARGO_CORTO) return []
  const marca = marcaEnTexto(texto)
  if (!marca || enlaces.some((enlace) => dominioEsMarca(enlace.dominio, marca.marca)) || esDominioOficial(peor.dominio)) return []
  return [senal('pdf_marca_ajena', 'pdf_marca', 25, 'media', `El PDF habla de ${marca.nombre}, pero el enlace va a ${peor.dominio}.`)]
}

const NOTAS = {
  protegido: {
    id: 'pdf_con_clave',
    texto: 'Está cerrado con una contraseña, así que no pudimos ver lo que dice. Los resúmenes del banco suelen venir así, con tu DNI como clave. Si no esperabas este archivo, no lo abras.',
  },
  ilegible: { id: 'pdf_ilegible', texto: 'No pudimos leer las hojas del PDF. Puede estar roto o armado para que no se pueda revisar.' },
  sin_lector: { id: 'pdf_sin_lector', texto: 'No pudimos bajar el lector de PDF, así que no vimos lo que dice. Fijate si tenés conexión, recargá la página y probá de nuevo.' },
  incompleto: { id: 'pdf_incompleto', texto: 'No pudimos leer todas las hojas del PDF, así que puede haber algo que no vimos. Si no lo esperabas, preguntale a quien te lo mandó por otro medio.' },
}

function loQueTraeAdentro({ adentro }, enlaces) {
  if (adentro.length) return `Trae ${adentro.length === 1 ? 'otro archivo' : 'otros archivos'} adentro, pero no encontramos programas ni nada raro.`
  return enlaces.length ? 'No trae código, archivos escondidos ni formularios, y sus enlaces no muestran señales de engaño.' : 'No trae enlaces, código, archivos escondidos ni formularios.'
}

export function analizarPdfLeido({ nombre, bytes, leido, inspeccion = null }, { abierto = null, contexto = 'suelto' } = {}) {
  const archivo = inspeccion ?? inspeccionarArchivo({ nombre, bytes }, { contexto })
  const { paginas = [], total = 0, texto = '', fallo = 'ilegible', incompleto = false } = leido ?? {}
  const direcciones = [
    ...new Set([
      ...paginas.flatMap((pagina) => [...pagina.enlaces.map((enlace) => enlace.url), ...pagina.codigos.map((codigo) => codigo.texto)]),
      ...archivo.enlaces,
    ]),
  ].filter((direccion) => /^https?:\/\//i.test(direccion))
  const lectura = leerTextoDeDocumento(texto, { direcciones, abierto })
  const propias = [...archivo.senales, ...deLasPaginas(paginas, texto), ...deLaMarca(texto, lectura.enlaces, lectura.peor)]
  const { enlaces } = lectura
  const deLasHojas = NOTAS[fallo ?? (incompleto ? 'incompleto' : '')] ?? null
  const sinVer = notaDeLoQueFalto({ adentro: archivo.adentro, ilegible: !fallo && (archivo.ilegible || archivo.estructura?.cifrado) })
  const sinMirar = Boolean(deLasHojas || sinVer || lectura.sobran)

  return armarResultado({
    propias,
    engano: lectura.engano,
    extras: lectura.extras,
    enlaces,
    peor: lectura.peor,
    sinMirar,
    notas: [deLasHojas, sinVer, lectura.sobran && NOTA_DEMASIADOS].filter(Boolean),
    siNada: loQueTraeAdentro(archivo, enlaces),
    contenido: 'pdf',
    url: nombre,
    nombre,
    dominio: lectura.peor?.dominio ?? 'archivo-sin-enlaces',
    texto,
    archivo: { nombre: archivo.nombre, tamano: archivo.tamano, tipo: archivo.tipo.nombre, clase: archivo.tipo.clase, adentro: archivo.adentro, sinMirar },
    paginas: { lista: paginas, total, fallo },
  })
}

export function pdfComoAdjunto(resultado) {
  const deEnlaces = new Set(resultado.enlaces.flatMap((enlace) => enlace.senales))
  const senales = resultado.senales.filter((una) => una.puntos > 0 && !deEnlaces.has(una))
  const puntuacion = puntajeFinal(senales.reduce((total, una) => total + una.puntos, 0), senales)
  return {
    nombre: resultado.archivo.nombre,
    tamano: resultado.archivo.tamano,
    tipo: { id: 'pdf', nombre: resultado.archivo.tipo, clase: resultado.archivo.clase },
    senales,
    puntuacion,
    sinMirar: resultado.archivo.sinMirar,
    nivel: resultado.nivel,
    enlaces: resultado.enlaces.map((enlace) => enlace.url),
    texto: resultado.texto,
    adentro: resultado.archivo.adentro,
  }
}

async function herramientasDelNavegador() {
  const [{ cargarPdfjs, dibujarPagina, OPCIONES_PDFJS }, { leerCodigosConLugar }] = await Promise.all([import('./cargarPdfjs.js'), import('./lectorQr.js')])
  return { pdfjs: await cargarPdfjs(), dibujar: dibujarPagina, leerQr: leerCodigosConLugar, opciones: OPCIONES_PDFJS }
}

const sinHojas = (fallo) => ({ paginas: [], total: 0, texto: '', fallo, incompleto: false })

export async function abrirPaginas(bytes, { reloj = null, buscarHerramientas = herramientasDelNavegador, ...dadas } = {}) {
  const limite = reloj ?? relojVisible()
  try {
    const herramientas = dadas.pdfjs ? dadas : await Promise.race([buscarHerramientas().catch(() => null), limite.promesa])
    return herramientas ? await leerPaginas(bytes, { ...herramientas, reloj: limite }) : sinHojas('sin_lector')
  } catch {
    return sinHojas('ilegible')
  } finally {
    if (!reloj) limite.soltar()
  }
}
