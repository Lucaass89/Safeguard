import { decodificarEntidades, direccionCompleta, trozos } from './htmlCorreo.js'
import { direccionesEn, ENLACES_MAXIMOS } from './ordenes.js'

const LARGO_DE_FORMULA = 8200
const LARGO_DE_CAMPO = 5000

export const esWeb = (direccion) => /^https?:\/\//i.test(direccion ?? '')

export function deXml(bytes) {
  if (!bytes) return ''
  const ancho = bytes[0] === 0xff && bytes[1] === 0xfe ? 'utf-16le' : bytes[0] === 0xfe && bytes[1] === 0xff ? 'utf-16be' : 'utf-8'
  return new TextDecoder(ancho).decode(bytes)
}

export const sinPrefijos = (xml) => xml.replace(/<(\/?)[\w.-]{1,60}:(?=\w)/g, '<$1')

export function relaciones(xml) {
  return trozos(sinPrefijos(xml))
    .filter((pieza) => pieza.tipo === 'abre' && pieza.nombre === 'relationship')
    .map(({ atributos }) => ({
      tipo: (atributos.type ?? '').split('/').pop().toLowerCase(),
      destino: atributos.target ?? '',
      externa: /external/i.test(atributos.targetmode ?? ''),
    }))
}

export function destinosDeCampos(ordenes) {
  return ordenes
    .split(/(?<!\w)HYPERLINK(?!\w)/i)
    .slice(1, ENLACES_MAXIMOS + 2)
    .flatMap((tramo) => {
      const propio = tramo.slice(0, LARGO_DE_CAMPO).split(/(?<!\w)INCLUDE(?:PICTURE|TEXT)(?!\w)/i, 1)[0]
      const sinProtocolo = propio.match(/^\s*"\s*(www\.[^\s"]{4,2000})"/i)?.[1]
      return sinProtocolo ? [direccionCompleta(sinProtocolo)] : direccionesEn(propio)
    })
}

const enUnaPieza = (formula) =>
  formula
    .replaceAll('""', '"')
    .replace(/"\s*&\s*"/g, '')
    .replace(/(?<!\w)CONCAT(?:ENATE)?\s*\(([^()]*)\)/gi, (_, partes) => `"${partes.replace(/"\s*[,;]\s*"/g, '').replaceAll('"', '')}"`)

export function destinosDeFormulas(xml) {
  const formulas = []
  for (const { index } of xml.matchAll(/(?<!\w)HYPERLINK\s*\(/gi)) {
    formulas.push(enUnaPieza(decodificarEntidades(xml.slice(index, index + LARGO_DE_FORMULA).split(/[<\n]/, 1)[0])))
    if (formulas.length > ENLACES_MAXIMOS) break
  }
  return direccionesEn(formulas.join('\n'))
}

const PARECE_WEB = /^\s*(?:https?:|www\.|[\\/]{2}|&#)/i

export function destinosDeAtributos(xml, nombres) {
  const patron = new RegExp(`\\s(?:${nombres})\\s*=\\s*(?:"([^"<]*)"|'([^'<]*)')`, 'gi')
  const halladas = []
  let miradas = 0
  for (const [, conDobles, conSimples] of xml.matchAll(patron)) {
    const valor = conDobles ?? conSimples
    if (!PARECE_WEB.test(valor)) continue
    miradas += 1
    const destino = direccionCompleta(decodificarEntidades(valor))
    if (esWeb(destino)) halladas.push(destino)
    if (halladas.length > ENLACES_MAXIMOS || miradas > ENLACES_MAXIMOS * 4) break
  }
  return halladas
}

const ESPACIO_DE_NOMBRES = /\sxmlns(?::[\w.-]+)?\s*=\s*(?:"[^"]*"|'[^']*')/g

export function direccionesDelXml(xml) {
  return direccionesEn(xml.replace(ESPACIO_DE_NOMBRES, '')).map((direccion) => decodificarEntidades(direccion).split(/["'<>\s]/, 1)[0])
}
