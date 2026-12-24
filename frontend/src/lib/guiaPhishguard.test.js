import { test, describe } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync, readdirSync } from 'node:fs'
import { EN_CORTO_GUIA, INDICE_GUIA, SECCIONES_GUIA } from './guiaPhishguard.js'
import { PAGINAS } from './metaPaginas.js'

function fuentes() {
  const carpetas = ['../pages/', '../components/']
  return carpetas
    .flatMap((carpeta) => {
      const url = new URL(carpeta, import.meta.url)
      return readdirSync(url)
        .filter((nombre) => nombre.endsWith('.jsx') && nombre !== 'Guia.jsx' && !nombre.startsWith('Dibujos'))
        .map((nombre) => readFileSync(new URL(nombre, url), 'utf8'))
    })
    .concat(readFileSync(new URL('./planPhishguard.js', import.meta.url), 'utf8'))
    .join('\n')
}

describe('guía de PhishGuard', () => {
  test('cada sección tiene id único, título, introducción y pasos', () => {
    const ids = SECCIONES_GUIA.map((seccion) => seccion.id)
    assert.equal(new Set(ids).size, ids.length)
    for (const seccion of SECCIONES_GUIA) {
      assert.ok(seccion.titulo && seccion.intro, seccion.id)
      assert.ok(seccion.pasos.length > 0, seccion.id)
    }
  })

  test('el índice empieza con En corto y sigue el orden de las secciones', () => {
    assert.deepEqual(INDICE_GUIA[0], ['en-corto', 'En corto'])
    assert.deepEqual(
      INDICE_GUIA.slice(1).map(([id]) => id),
      SECCIONES_GUIA.map((seccion) => seccion.id),
    )
    assert.ok(EN_CORTO_GUIA.length >= 3)
  })

  test('cada botón que nombra la guía existe en las pantallas y aparece en su texto', () => {
    const codigo = fuentes()
    for (const seccion of SECCIONES_GUIA) {
      const texto = [seccion.intro, ...seccion.pasos, seccion.nota ?? ''].join(' ')
      for (const boton of seccion.botones) {
        assert.ok(codigo.includes(boton), `${boton} no está en las pantallas`)
        assert.ok(texto.includes(boton) || texto.includes(boton.replace(/ \(Excel\)$/, '')), `${boton} no está en la sección ${seccion.id}`)
      }
    }
  })

  test('dice lo mismo que la pantalla de pago sobre cuándo se suma el mes', () => {
    const adquirir = readFileSync(new URL('../pages/Adquirir.jsx', import.meta.url), 'utf8').replace(/\s+/g, ' ')
    const pasos = SECCIONES_GUIA.find((seccion) => seccion.id === 'seguir').pasos
    assert.ok(adquirir.includes(pasos.at(-1)))
  })

  test('los enlaces de las secciones llevan a páginas públicas', () => {
    const publicas = Object.keys(PAGINAS)
    const enlaces = SECCIONES_GUIA.map((seccion) => seccion.enlace).filter(Boolean)
    assert.ok(enlaces.length > 0)
    for (const enlace of enlaces) assert.ok(enlace.texto && publicas.includes(enlace.a), enlace.a)
  })

  test('el piloto que ofrece es el que habilita el equipo', () => {
    const { intro, pasos } = SECCIONES_GUIA.find((seccion) => seccion.id === 'piloto')
    assert.match(intro, /60 días, para hasta 50 personas/)
    assert.match(pasos[0], /2 días hábiles/)
  })

  test('promete el mismo soporte que la página Empresas', () => {
    const empresas = readFileSync(new URL('../pages/Empresas.jsx', import.meta.url), 'utf8')
    const ayuda = SECCIONES_GUIA.find((seccion) => seccion.id === 'ayuda').intro
    assert.match(ayuda, /2 días hábiles/)
    assert.match(empresas, /2 días hábiles/)
    assert.match(ayuda, /más de 100 personas, también por WhatsApp/)
    assert.match(empresas, /más de 100 personas, también por WhatsApp/)
  })
})
