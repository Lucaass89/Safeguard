import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { dirname, join, relative } from 'node:path'
import { test } from 'node:test'
import { fileURLToPath } from 'node:url'
import { importacionesDe } from './ordenEstilos.js'

const SRC = join(dirname(fileURLToPath(import.meta.url)), '..')
const DEL_DETECTOR = ['lib/analisis.js', 'lib/analisisWhatsapp.js', 'lib/revisarSafeLink.js', 'lib/safelinkApp.js', 'components/Resultado.jsx', 'pages/SafeLink.jsx']

function sinLasDiferidas(codigo) {
  return codigo.replace(/\bimport\(\s*['"][^'"]+['"]\s*\)/g, '')
}

function loQueTrae(entrada) {
  const vistos = new Set()
  const pendientes = [join(SRC, entrada)]
  while (pendientes.length) {
    const ruta = pendientes.pop()
    if (vistos.has(ruta)) continue
    vistos.add(ruta)
    if (!/\.jsx?$/.test(ruta)) continue
    for (const otra of importacionesDe(sinLasDiferidas(readFileSync(ruta, 'utf8')))) pendientes.push(join(dirname(ruta), otra))
  }
  return new Set([...vistos].map((ruta) => relative(SRC, ruta).replaceAll('\\', '/')))
}

test('la portada trae la caja para revisar, pero no el detector: se baja al tocarla', () => {
  const portada = loQueTrae('pages/Landing.jsx')
  assert.ok(portada.has('components/CajaRevisar.jsx'))
  for (const entrada of ['main.jsx', 'pages/Landing.jsx']) {
    const trae = loQueTrae(entrada)
    assert.deepEqual(DEL_DETECTOR.filter((archivo) => trae.has(archivo)), [], entrada)
  }
})

test('la página que revisa sí trae el detector, así que la lista de arriba está bien escrita', () => {
  const trae = loQueTrae('pages/Revisar.jsx')
  assert.deepEqual(DEL_DETECTOR.filter((archivo) => !trae.has(archivo)), [])
})
