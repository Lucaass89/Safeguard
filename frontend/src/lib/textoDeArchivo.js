import { destinosDeAtributos, destinosDeFormulas } from './enlacesOffice.js'
import { decodificarEntidades } from './htmlCorreo.js'
import { direccionesEn } from './ordenes.js'

const SEPARADORES = [',', ';', '\t', '|']
const MUESTRA = 5000
const EMPIEZA_XML = /^\s*(?:<\?xml\s|<!doctype\s|<!--|<([a-z_][\w:.-]*)(?:\s[^<>]*)?>)/i
const EN_AGENDA = { n: '\n', N: '\n' }
const EN_JSON = { n: '\n', r: '\r', t: '\t', b: '', f: '' }

const enLineas = (texto) =>
  texto
    .split('\n')
    .map((linea) => linea.trim())
    .filter(Boolean)
    .join('\n')

function deAgenda(texto) {
  return texto
    .replace(/\r?\n[ \t]/g, '')
    .replace(/^tzurl[:;].*$/gim, '')
    .replace(/\\([;,])(?=\S)/g, '$1 ')
    .replace(/\\([\\;,:nN])/g, (_, letra) => EN_AGENDA[letra] ?? letra)
}

function dePlanilla(texto) {
  const muestra = texto.slice(0, MUESTRA).split('"').filter((_, indice) => indice % 2 === 0).join('')
  const [separador] = SEPARADORES.map((signo) => ({ signo, veces: muestra.split(signo).length })).sort((a, b) => b.veces - a.veces)
  return texto
    .split('"')
    .map((parte, indice) => (indice % 2 ? parte : parte.replaceAll(separador.signo, '\t')))
    .join('')
}

const deJson = (texto) =>
  texto.replace(/\\(?:u([0-9a-f]{4})|(.))/gi, (_, codigo, letra) => (codigo ? String.fromCharCode(Number.parseInt(codigo, 16)) : (EN_JSON[letra] ?? letra)))

const deXml = (texto) => enLineas(decodificarEntidades(texto.replaceAll('<![CDATA[', ' ').replaceAll(']]>', ' ').replace(/<[^<>]*>/g, '\n')))

function escrito(junto, enlaces = []) {
  const texto = junto.replace(/[;,|](?=https?:\/\/)/gi, '$&\n')
  return { texto, enlaces: [...enlaces, ...direccionesEn(texto)], esMensaje: false }
}

export function leerTextoDeArchivo(texto, tipo) {
  if (tipo === 'ics' || tipo === 'vcf') return escrito(deAgenda(texto))
  if (tipo === 'csv') return escrito(dePlanilla(texto), destinosDeFormulas(texto))
  if (/^\s*[[{]\s*["[{]/.test(texto)) return escrito(deJson(texto))
  if (EMPIEZA_XML.test(texto)) return escrito(deXml(texto), destinosDeAtributos(texto, 'href|src|url|link|action|xlink:href'))
  return { texto, enlaces: direccionesEn(texto), esMensaje: true }
}
