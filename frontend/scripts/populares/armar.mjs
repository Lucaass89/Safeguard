import { readFileSync, writeFileSync } from 'node:fs'
import process from 'node:process'
import { POPULARES, listaDesdeTranco } from '../../src/lib/populares.js'

const destino = new URL('../../public/datos/populares.txt', import.meta.url)
const [, , id = POPULARES.id, archivo] = process.argv

async function leer() {
  if (archivo) return readFileSync(archivo, 'utf8')
  const respuesta = await fetch(`https://tranco-list.eu/download/${id}/${POPULARES.cantidad}`)
  if (!respuesta.ok) throw new Error(`Tranco respondió ${respuesta.status}`)
  return respuesta.text()
}

const dominios = listaDesdeTranco(await leer(), POPULARES.cantidad)
writeFileSync(destino, `${dominios.join('\n')}\n`)
console.log(`Lista ${id}: ${dominios.length} dominios en public/datos/populares.txt`)
if (id !== POPULARES.id) console.log(`Acordate de cambiar POPULARES.id a ${id} en src/lib/populares.js`)
