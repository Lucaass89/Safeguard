import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { describe, test } from 'node:test'
import { cantidadCampanas, fechaLarga, periodoDelInforme, resumenDelInforme, textoPeriodo } from './informe.js'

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

describe('cortes de hoja al imprimir el informe', () => {
  const leer = (ruta) => readFileSync(new URL(ruta, import.meta.url), 'utf8')
  const pagina = leer('../pages/PanelInforme.jsx')
  const estilos = leer('../pages/Informe.css')
  const impreso = estilos.slice(estilos.indexOf('@media print'))
  const milimetros = (selector, propiedad) => {
    const inicio = impreso.indexOf(`${selector} {`)
    assert.notEqual(inicio, -1, selector)
    const valor = impreso.slice(inicio, impreso.indexOf('}', inicio)).split(`${propiedad}: `)[1] ?? ''
    return Number(valor.match(/(-?\d+)mm/)?.[1])
  }

  test('cada tabla va en la caja que le guarda lugar a su título, para que no quede solo al final de una hoja', () => {
    const cajas = pagina.split('<div className="inf-larga">').slice(1)
    assert.equal(cajas.length, pagina.match(/<table |<TablaPersonas /g).length)
    for (const caja of cajas) assert.match(caja, /^\s*(<TablaPersonas |<section [^>]*>\s*<h2>)/)
  })

  test('el lugar que se guarda no corre lo que sigue', () => {
    const titulo = milimetros('.inf-larga::before', 'height')
    assert.ok(titulo >= 82, `quedan ${titulo} mm`)
    assert.equal(milimetros('.inf-larga::before', 'margin-bottom'), -titulo)
    const cierre = milimetros('tbody tr:last-child > *', 'padding-bottom')
    assert.ok(cierre >= 22, `quedan ${cierre} mm`)
    assert.equal(milimetros(':has(+ .informe-cierre) :is(.ae-tabla-wrap, .tabla-wrap)', 'margin-bottom'), -cierre)
  })
})
