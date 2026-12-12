import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { test } from 'node:test'
import { analizar, combinarConEnriquecimiento } from './analisis.js'
import { esElSitioMismo, frasePopular, listaDesdeTranco, POPULARES, puestoValido } from './populares.js'

const nota = 'https://www.clarin.com/politica/la-nota-del-dia-con-un-titulo-bastante-largo_0_aBc123.html'
const respuesta = (url, extra = {}) => ({
  destino: url,
  cadena: [url],
  dominio: analizar(url).dominio,
  cert_dias: 3,
  pide_datos: true,
  ...extra,
})

test('la lista sale de Tranco en orden, sin repetidos y con el largo pedido', () => {
  const csv = '1,google.com\r\n2,Clarin.com\r\n3,google.com\r\n4,ole.com.ar\r\n'
  assert.deepEqual(listaDesdeTranco(csv, 2), ['google.com', 'clarin.com'])
  assert.deepEqual(listaDesdeTranco(csv), ['google.com', 'clarin.com', 'ole.com.ar'])
})

test('el archivo publicado tiene la cantidad de POPULARES y empieza por el primero de la lista', () => {
  const lineas = readFileSync(new URL('../../public/datos/populares.txt', import.meta.url), 'utf8').trim().split('\n')
  assert.equal(lineas.length, POPULARES.cantidad)
  assert.equal(lineas[0], 'google.com')
  assert.equal(new Set(lineas).size, lineas.length)
})

test('solo vale un puesto entero dentro de la lista', () => {
  assert.equal(puestoValido(7370), 7370)
  for (const valor of [0, -1, 1.5, '12', null, undefined, POPULARES.cantidad + 1]) assert.equal(puestoValido(valor), null)
})

test('cuenta el dominio mismo o con www, no otros subdominios', () => {
  assert.ok(esElSitioMismo('www.ole.com.ar', 'ole.com.ar'))
  assert.ok(esElSitioMismo('ole.com.ar', 'ole.com.ar'))
  assert.ok(!esElSitioMismo('postp-en.tumblr.com', 'tumblr.com'))
})

test('la frase dice el puesto con punto de miles', () => {
  assert.match(frasePopular('ole.com.ar', 7370), /puesto 7\.370 de la lista Tranco/)
})

test('en un sitio popular no cuentan las señales chicas', () => {
  const sinPuesto = combinarConEnriquecimiento(analizar(nota), respuesta(nota))
  assert.equal(sinPuesto.nivel, 'amarillo')
  const conPuesto = combinarConEnriquecimiento(analizar(nota), respuesta(nota, { puesto_popular: 120 }))
  assert.equal(conPuesto.nivel, 'verde')
  assert.equal(conPuesto.puntuacion, 0)
  assert.equal(conPuesto.puestoPopular, 120)
  assert.ok(conPuesto.motivos.some((motivo) => motivo.includes('puesto 120')))
})

test('en un sitio popular, las señales chicas que no cuentan no aparecen entre los motivos pero quedan en el desglose', () => {
  const conPuesto = combinarConEnriquecimiento(analizar(nota), respuesta(nota, { puesto_popular: 120 }))
  assert.ok(!conPuesto.motivos.some((motivo) => motivo.startsWith('El texto de la página pide')))
  assert.ok(!conPuesto.motivos.some((motivo) => motivo.startsWith('El certificado del sitio')))
  assert.deepEqual(conPuesto.motivos, [frasePopular('clarin.com', 120)])
  const pideDatos = conPuesto.senales.find((senal) => senal.id === 'pide_datos')
  assert.equal(pideDatos.puntos, 0)
})

test('en un sitio popular, el motivo de una señal media se sigue mostrando', () => {
  const url = 'https://www.clarin.com/'
  const final = combinarConEnriquecimiento(analizar(url), respuesta(url, { puesto_popular: 120, script_otro: 'robo.xyz' }))
  assert.ok(final.motivos.some((motivo) => motivo.startsWith('Un script de la página abre robo.xyz')))
  assert.ok(!final.motivos.some((motivo) => motivo.startsWith('El texto de la página pide')))
})

test('en un sitio popular las señales medias y fuertes se siguen contando', () => {
  const url = 'https://www.clarin.com/'
  const final = combinarConEnriquecimiento(analizar(url), respuesta(url, { puesto_popular: 120, formulario_otro: 'robo.xyz' }))
  assert.ok(final.senales.some((senal) => senal.id === 'formulario_a_otro_sitio' && senal.puntos > 0))
  assert.notEqual(final.nivel, 'verde')
})

test('un subdominio de un sitio popular no recibe el dato a favor', () => {
  const url = 'https://postp-en.tumblr.com/'
  const final = combinarConEnriquecimiento(analizar(url), respuesta(url, { puesto_popular: 300 }))
  assert.equal(final.puestoPopular, undefined)
  assert.equal(final.nivel, 'amarillo')
})

test('si el enlace redirige a un sitio popular, las señales del enlace original no se borran', () => {
  const url = 'http://premio-ya.xyz/'
  const local = analizar(url)
  const final = combinarConEnriquecimiento(local, {
    destino: 'https://www.google.com/',
    cadena: [url, 'https://www.google.com/'],
    dominio: 'google.com',
    puesto_popular: 1,
  })
  assert.equal(final.puestoPopular, undefined)
  assert.ok(final.puntuacion >= local.puntuacion)
})

test('una descarga de APK de un sitio popular no cambia', () => {
  const url = 'https://f-droid.org/F-Droid.apk'
  const sin = combinarConEnriquecimiento(analizar(url), { destino: url, cadena: [url], dominio: 'f-droid.org', archivo_peligroso: true })
  const con = combinarConEnriquecimiento(analizar(url), { destino: url, cadena: [url], dominio: 'f-droid.org', archivo_peligroso: true, puesto_popular: 9442 })
  assert.equal(con.nivel, sin.nivel)
  assert.equal(con.puestoPopular, undefined)
})

test('una plataforma donde cualquiera publica no recibe el dato a favor', () => {
  const url = 'https://ejemplo.weebly.com/'
  const final = combinarConEnriquecimiento(analizar(url), respuesta(url, { dominio: 'weebly.com', puesto_popular: 800 }))
  assert.equal(final.puestoPopular, undefined)
})
