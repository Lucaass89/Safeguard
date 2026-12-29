import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { describe, test } from 'node:test'
import {
  cantidadCampanas,
  fechaLarga,
  letraDelNombre,
  periodoDelInforme,
  resumenDelInforme,
  textoPeriodo,
} from './informe.js'

describe('período del informe', () => {
  test('escribe la fecha completa en castellano y en hora de Argentina', () => {
    assert.equal(fechaLarga('2026-11-24T13:00:00Z'), '24 de noviembre de 2026')
    assert.equal(fechaLarga('2026-12-01T02:00:00Z'), '30 de noviembre de 2026')
  })

  test('junta el año cuando las dos fechas son del mismo', () => {
    assert.equal(textoPeriodo('2026-09-15T13:00:00Z', '2026-11-24T13:00:00Z'), 'Del 15 de septiembre al 24 de noviembre de 2026')
    assert.equal(
      textoPeriodo('2026-12-15T13:00:00Z', '2027-01-10T13:00:00Z'),
      'Del 15 de diciembre de 2026 al 10 de enero de 2027',
    )
  })

  test('con una sola campaña es un solo día', () => {
    assert.equal(textoPeriodo('2026-11-24T13:00:00Z', '2026-11-24T18:00:00Z'), '24 de noviembre de 2026')
    assert.equal(periodoDelInforme([{ fecha: '2026-11-24T13:00:00Z' }]), '24 de noviembre de 2026')
    assert.equal(periodoDelInforme([]), '')
  })
})

describe('resumenDelInforme', () => {
  test('cuenta si el equipo mejora, empeora o sigue igual', () => {
    assert.equal(
      resumenDelInforme([{ porcentaje: 42 }, { porcentaje: 25 }, { porcentaje: 13 }]),
      'El equipo cae cada vez menos: pasó de 42 % a 13 % en 3 campañas.',
    )
    assert.match(resumenDelInforme([{ porcentaje: 10 }, { porcentaje: 30 }]), /^Cae más gente que al principio/)
    assert.match(resumenDelInforme([{ porcentaje: 20 }, { porcentaje: 20 }]), /^Se mantiene igual/)
  })

  test('con una campaña o ninguna', () => {
    assert.equal(resumenDelInforme([{ porcentaje: 13 }]), 'En la primera campaña, 13 % tocó el enlace.')
    assert.equal(resumenDelInforme([]), 'Todavía no hay campañas con resultados.')
  })

  test('no cuenta como mejora una campaña que recién salió', () => {
    const ahora = new Date('2026-12-04T12:00:00Z').getTime()
    const hoy = { porcentaje: 0, fecha: '2026-12-04T09:00:00Z' }
    assert.equal(resumenDelInforme([hoy], ahora), 'La primera campaña recién salió: todavía puede cambiar.')
    assert.equal(
      resumenDelInforme([{ porcentaje: 42, fecha: '2026-10-01T09:00:00Z' }, hoy], ahora),
      'En la primera campaña, 42 % tocó el enlace.',
    )
  })

  test('cantidad de campañas', () => {
    assert.equal(cantidadCampanas([{}]), '1 campaña')
    assert.equal(cantidadCampanas([{}, {}, {}]), '3 campañas')
  })
})

describe('letraDelNombre', () => {
  test('un nombre corto va en la letra más grande', () => {
    for (const nombre of ['Panadería Ana', 'Distribuidora del Sur', 'Instituto Superior San Martín', '', null, undefined]) {
      assert.equal(letraDelNombre(nombre), 52, String(nombre))
    }
  })

  test('cuanto más largo es el nombre, más chica, y nunca menos de 32', () => {
    const letras = Array.from({ length: 150 }, (_, cuantas) => letraDelNombre('a'.repeat(cuantas)))
    for (let i = 1; i < letras.length; i += 1) assert.ok(letras[i] <= letras[i - 1], `con ${i} letras`)
    assert.equal(letraDelNombre('Instituto Superior de Formación Técnica Nuestra Señora del Buen Consejo'), 38)
    assert.equal(letras.at(-1), 32)
  })

  test('en mayúsculas ocupa más, así que va más chica', () => {
    const nombre = 'Cooperativa de Trabajo y Consumo del Oeste de Mendoza'
    assert.ok(letraDelNombre(nombre.toUpperCase()) < letraDelNombre(nombre))
  })
})

describe('cortes de hoja al imprimir el informe', () => {
  const leer = (ruta) => readFileSync(new URL(ruta, import.meta.url), 'utf8')
  const pagina = leer('../pages/PanelInforme.jsx')
  const estilos = leer('../pages/Informe.css')
  const impreso = estilos.slice(estilos.indexOf('@media print'))
  const [comun, safari] = impreso.split('@supports (hanging-punctuation: first)')
  const regla = (selector, css = comun) => {
    const inicio = css.indexOf(`${selector} {`)
    assert.notEqual(inicio, -1, selector)
    return css.slice(inicio, css.indexOf('}', inicio))
  }
  const milimetros = (selector, propiedad) =>
    Number(regla(selector).split(`${propiedad}: `)[1]?.match(/^(-?\d+)mm/)?.[1])

  test('cada tabla va en la caja que le guarda lugar a su título, para que no quede solo al final de una hoja', () => {
    const cajas = pagina.split('<div className="inf-larga">').slice(1)
    assert.equal(cajas.length, pagina.match(/<table |<MapaCalor |<TablaPersonas /g).length)
    for (const caja of cajas) assert.match(caja, /^\s*(<MapaCalor |<TablaPersonas |<section [^>]*>\s*<h2>)/)
  })

  test('el lugar que se guarda para el título no corre lo que sigue', () => {
    const titulo = milimetros('.inf-larga::before', 'height')
    assert.ok(titulo >= 82, `quedan ${titulo} mm`)
    assert.equal(milimetros('.inf-larga::before', 'margin-bottom'), -titulo)
  })

  test('la última fila guarda lugar para lo que va después de la tabla: los colores, la nota y la frase final', () => {
    const minimos = {
      '.inf-larga:has(.ae-nota)': 24,
      '.inf-larga:has(.ae-calor)': 38,
      '.inf-cuerpo:has(+ .informe-cierre) > .inf-larga:last-child': 22,
      '.inf-cuerpo:has(+ .informe-cierre) > .inf-larga:last-child:has(.ae-nota)': 39,
    }
    for (const [selector, minimo] of Object.entries(minimos)) {
      const lugar = milimetros(selector, '--inf-lugar')
      assert.ok(lugar >= minimo, `${selector}: quedan ${lugar} mm`)
    }
    for (const tabla of ['.ae-calor-tabla', '.ae-tabla', '.tabla-equipo']) {
      assert.match(regla(`${tabla} tbody tr:last-child > *`), /padding-bottom: .*var\(--inf-lugar\)/)
    }
    assert.match(regla('.inf-larga tbody tr:last-child', safari), /margin-bottom: var\(--inf-lugar\)/)
  })

  test('ese lugar se descuenta después, así no queda un hueco', () => {
    const cajas = '.inf-larga :is(.ae-calor-wrap, .ae-tabla-wrap, .tabla-wrap)'
    assert.match(regla(cajas), /margin-bottom: calc\(-1 \* var\(--inf-lugar\)\)/)
    assert.match(regla('.inf-larga .ae-calor-wrap'), /margin-bottom: calc\(-6px - var\(--inf-lugar\)\)/)
  })

  test('en Safari el recuadro lo dibuja cada fila, entera, así queda cerrado en cada hoja', () => {
    assert.match(regla('.inf-larga > section', safari), /border: 0 !important/)
    const fila = regla('.informe .inf-larga tr', safari)
    for (const parte of ['display: inline-table', 'border: 1px solid', 'margin-bottom: -1px']) assert.ok(fila.includes(parte), parte)
  })

  test('el nombre de la organización se achica en la portada si es largo', () => {
    assert.match(pagina, /<h2 [^>]*'--inf-letra': `\$\{letraDelNombre\(organizacion\)\}px`/)
    assert.match(regla('.inf-portada-titulo h2'), /font-size: var\(--inf-letra, 52px\)/)
  })

  test('en Safari la portada mide lo que mide la hoja y va entera en la suya', () => {
    assert.match(
      safari,
      /html\[data-tema\]:has\(\.inf-portada\),\s+html\[data-tema\] :has\(\.inf-portada\) \{\s+height: 100% !important;\s+min-height: 0 !important;/,
    )
    const portada = regla('body .inf-portada', safari)
    for (const parte of ['display: inline-grid', 'width: 100%', 'min-height: calc(100% - 2mm)']) assert.ok(portada.includes(parte), parte)
    assert.match(regla('.inf-cuerpo', safari), /break-before: page/)
  })

  test('en Safari ninguna medida de la portada sale de la ventana', () => {
    assert.doesNotMatch(safari, /\d(vw|vh)\b|@media/)
    const pantalla = estilos.slice(0, estilos.indexOf('@media (max-width: 760px)'))
    const conVentana = [...pantalla.matchAll(/([^{}]+)\{([^}]*\dvw[^}]*)\}/g)]
    assert.ok(conVentana.length >= 6, `quedan ${conVentana.length}`)
    for (const [, selector, medidas] of conVentana) {
      const caja = selector.trim().replace(/^(html\S* body )?(\.inf-portada(?= |$) ?)?/, 'html[data-tema] body .inf-portada ').trim()
      const enPapel = [comun, safari].map((css) => css.split(`${caja} {`)[1]?.split('}')[0] ?? '').join('')
      for (const [, propiedad] of medidas.matchAll(/([\w-]+): [^;]*\dvw/g)) {
        assert.match(enPapel, new RegExp(`\\s${propiedad === 'font' ? 'font-size' : propiedad}: [^;]*;`), `${caja}: ${propiedad}`)
      }
    }
  })

  test('en una hoja horizontal se usa todo el ancho, aunque la ventana sea angosta', () => {
    const [, ancho] = leer('../pages/Landing.css').match(/\.sg-landing \.container \{\s+width: min\((\d+px), calc\(100% - 48px\)\)/)
    assert.ok(regla('.panel-lienzo:has(.informe)').includes(`min-width: clamp(0px, (100% - 850px) * 999, min(${ancho}, 100% - 48px))`))
    assert.match(regla('.ae-prota'), /grid-template-columns: repeat\(auto-fit, minmax\(340px, 1fr\)\)/)
  })

  test('en una hoja horizontal la portada gana alto, así entra un nombre largo: las cifras en una fila y los textos a lo ancho', () => {
    const angosta = 'clamp(0px, (760px - 100%) * 999, 100%)'
    assert.ok(regla('.inf-portada-cifras > .inf-portada-cifra-grande', safari).includes(`flex: 1.3 1 ${angosta}`))
    assert.match(comun, /@media \(min-width: 600px\) and \(max-height: 600px\) \{\s+\S+ \.inf-portada-cifra-grande \{\s+grid-column: auto;/)
    for (const [texto, letras] of [['resumen', 46], ['pie', 64]]) {
      assert.ok(regla(`.inf-portada .inf-portada-${texto}`).includes(`max-width: max(${letras}ch, (100% - 760px) * 999)`), texto)
    }
  })

  test('no usa medidas de contenedor, que Firefox dibuja mal al imprimir', () => {
    assert.doesNotMatch(impreso, /@container|container-type|\dcq/)
  })

  test('el lugar del cartel que ofrece la app no achica la portada', () => {
    assert.match(leer('../components/InstalarApp.css'), /@media screen and \(max-width: 850px\) \{\s+body:has\(\.instalar-app\)/)
  })
})
