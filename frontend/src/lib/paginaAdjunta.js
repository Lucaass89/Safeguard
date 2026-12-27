import { leerHtml } from './htmlCorreo.js'
import { deBase64 } from './correoMime.js'
import { marcaEnTexto } from './marcas.js'
import { direccionesEn, leerOrdenes } from './ordenes.js'
import { tipoReal } from './tipoArchivo.js'

const ARMA_ARCHIVO = /(?:new\s+blob\s*\(|mssaveoropenblob|createobjecturl)/i
const LO_BAJA = /\.download\s*=|setattribute\(\s*["']download["']|mssaveoropenblob|\.click\s*\(\s*\)|location(?:\.href)?\s*=\s*(?:window\.)?url/i
const ENREDADO = /_0x[a-f0-9]{4}[\s\S]{0,320}_0x[a-f0-9]{4}|document\.write\s*\(\s*(?:unescape|atob|decodeuricomponent)\s*\(|eval\s*\(\s*(?:unescape|atob|decodeuricomponent|string\.fromcharcode|function\s*\(p,a,c,k)|(?:\\x[0-9a-f]{2}){40,}|(?:%[0-9a-f]{2}){120,}|string\.fromcharcode\s*\((?:\s*\d+\s*,){40,}/i
const SALTA = /(?:window\.|document\.|top\.|self\.)?location(?:\.(?:href|replace|assign))?\s*(?:=|\()\s*["'`](https?:\/\/[^"'`\s]+)/i
const COPIA_ORDEN = /clipboard\.writetext|execcommand\(\s*["']copy["']/i
const PEGA_ORDEN = /powershell|mshta|cmd(?:\.exe)?\s*\/c|win(?:dows)?\s*\+\s*r|tecla windows|ctrl\s*\+\s*v[\s\S]{0,200}enter|curl\s+-/i
const DE_TARJETA = /cvv|cvc|ccv|card.?num|numero.?(?:de.?)?tarjeta|cc-(?:number|csc|exp)|vencimiento|expir/i
const DE_CLAVE = /pass|clave|contrase|pwd|pin(?![a-z])/i

function trozosEnBase64(texto) {
  const hallados = []
  for (const hallado of texto.matchAll(/(?<![A-Za-z0-9+/])[A-Za-z0-9+/]{400,}={0,2}/g)) {
    hallados.push(hallado[0])
    if (hallados.length >= 12) break
  }
  return hallados
}

export function textoDeBytes(bytes) {
  if (bytes[0] === 0xff && bytes[1] === 0xfe) return new TextDecoder('utf-16le').decode(bytes)
  if (bytes[0] === 0xfe && bytes[1] === 0xff) return new TextDecoder('utf-16be').decode(bytes)
  try {
    return new TextDecoder('utf-8', { fatal: true }).decode(bytes)
  } catch {
    return new TextDecoder('windows-1252').decode(bytes)
  }
}

export function leerPagina(texto) {
  const lectura = leerHtml(texto)
  const guiones = lectura.piezas.filter((pieza) => pieza.tipo === 'crudo' && pieza.nombre === 'script').map((pieza) => pieza.texto).join('\n')
  const codigo = `${guiones}\n${lectura.piezas.filter((pieza) => pieza.tipo === 'abre').flatMap((pieza) => Object.entries(pieza.atributos).filter(([nombre]) => nombre.startsWith('on')).map(([, valor]) => valor)).join('\n')}`
  const escondidos = trozosEnBase64(codigo).map((trozo) => deBase64(trozo))
  const programa = escondidos.map((bytes) => tipoReal(bytes)).find((tipo) => ['programa', 'disco', 'orden', 'comprimido'].includes(tipo.clase))
  const abierto = escondidos.map((bytes) => textoDeBytes(bytes.subarray(0, 400_000))).filter((parte) => /<|http|function|document/i.test(parte)).join('\n')
  const todo = `${codigo}\n${abierto}`
  const senales = []
  const sumar = (id, grupo, peso, fuerza, motivo) => senales.push({ id, grupo, peso, fuerza, texto: motivo })

  const internos = abierto ? leerHtml(abierto) : { campos: [], texto: '', formularios: [] }
  const campos = [...lectura.campos, ...internos.campos]
  const clave = campos.some((campo) => campo.tipo === 'password' || (campo.tipo !== 'checkbox' && DE_CLAVE.test(campo.nombre)))
  const tarjeta = campos.some((campo) => DE_TARJETA.test(campo.nombre))
  if (programa || (ARMA_ARCHIVO.test(todo) && LO_BAJA.test(todo) && (escondidos.length > 0 || /atob\s*\(|uint8array/i.test(todo)))) {
    sumar('arc_pagina_arma_archivo', 'arc_contrabando', 60, 'fuerte', 'Apenas la abrís arma un archivo adentro de tu compu y lo baja, para que los filtros no lo vean pasar.')
  }
  if (clave) sumar('arc_pagina_clave', 'arc_pide', 50, 'fuerte', 'Es una página guardada que pide una clave. Las de verdad se abren desde su sitio, no desde un archivo.')
  if (tarjeta) sumar('arc_pagina_tarjeta', 'arc_pide_tarjeta', 50, 'fuerte', 'Es una página guardada que pide los datos de una tarjeta.')
  const marca = clave || tarjeta ? marcaEnTexto(`${lectura.texto} ${internos.texto} ${texto.match(/<title[^<>]*>([^<]*)/i)?.[1] ?? ''}`) : null
  if (marca) sumar('arc_pagina_marca', 'arc_marca', 30, 'fuerte', `Se hace pasar por ${marca.nombre}.`)
  if (COPIA_ORDEN.test(todo) && PEGA_ORDEN.test(`${todo}\n${lectura.texto}`)) {
    sumar('arc_pagina_pegar', 'arc_orden', 60, 'fuerte', 'Te hace pegar una orden en tu computadora para «arreglar» un problema. Esa orden instala un virus.')
  }
  if (ENREDADO.test(todo)) sumar('arc_pagina_enredada', 'arc_esconde', 35, 'media', 'El código está escrito para que no se entienda qué hace.')
  for (const orden of leerOrdenes(todo)) {
    if (['bot', 'roba', 'defensas'].includes(orden.id)) sumar(`arc_orden_${orden.id}`, `arc_${orden.id}`, orden.peso, orden.fuerza, orden.texto)
  }
  const salta = lectura.refresco ?? todo.match(SALTA)?.[1] ?? null
  if (salta && /^https?:/i.test(salta)) sumar('arc_pagina_salta', 'arc_salto', 30, 'media', 'Apenas la abrís te manda sola a otro sitio.')
  const enlaces = [salta, ...lectura.formularios.map((formulario) => formulario.accion), ...lectura.enlaces.map((enlace) => enlace.href), ...(abierto ? direccionesEn(abierto, 5) : [])]
  return { senales, texto: lectura.texto, enlaces: [...new Set(enlaces.filter((enlace) => /^https?:\/\//i.test(enlace ?? '')))].slice(0, 20), marca }
}

export function leerSvg(texto) {
  const senales = []
  const lectura = leerHtml(texto)
  const conCodigo = lectura.scripts > 0 || /javascript:/i.test(texto)
  if (conCodigo) {
    senales.push({ id: 'arc_svg_codigo', grupo: 'arc_contrabando', peso: 60, fuerza: 'fuerte', texto: 'Parece una imagen, pero trae código que se ejecuta al abrirla. Una imagen común no lo necesita.' })
  }
  const interna = conCodigo || /<foreignobject/i.test(texto) ? leerPagina(texto) : null
  for (const senal of interna?.senales ?? []) senales.push(senal)
  const enlaces = [...lectura.enlaces.map((enlace) => enlace.href), ...[...texto.matchAll(/xlink:href\s*=\s*["'](https?:[^"']+)/gi)].map((hallado) => hallado[1]), ...(interna?.enlaces ?? [])]
  return { senales, texto: lectura.texto, enlaces: [...new Set(enlaces.filter((enlace) => /^https?:\/\//i.test(enlace)))].slice(0, 20) }
}
