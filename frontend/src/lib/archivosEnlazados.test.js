import assert from 'node:assert/strict'
import { existsSync, readdirSync, readFileSync } from 'node:fs'
import { test } from 'node:test'

const FUENTES = new URL('../', import.meta.url)
const PUBLICO = new URL('../../public/', import.meta.url)

function archivosDe(carpeta) {
  return readdirSync(carpeta, { withFileTypes: true }).flatMap((entrada) => {
    const ruta = new URL(entrada.isDirectory() ? `${entrada.name}/` : entrada.name, carpeta)
    if (entrada.isDirectory()) return archivosDe(ruta)
    return /\.jsx?$/.test(entrada.name) && !entrada.name.endsWith('.test.js') ? [ruta] : []
  })
}

test('todo archivo que se ofrece para bajar o ver existe en public', () => {
  const enlazados = new Set()
  for (const ruta of archivosDe(FUENTES)) {
    for (const [, archivo] of readFileSync(ruta, 'utf8').matchAll(/(?:href|src|poster)=\{?["'`]\/([\w./-]+\.\w{2,5})["'`]/g)) {
      enlazados.add(archivo)
    }
  }
  assert.ok(enlazados.has('safelink.zip') && enlazados.has('plantilla-importacion.xlsx'))
  assert.deepEqual(
    [...enlazados].filter((archivo) => !existsSync(new URL(archivo, PUBLICO))),
    [],
  )
})
