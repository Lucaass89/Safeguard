import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { test } from 'node:test'
import {
  armarPlataformas,
  hostDeLista,
  hostsDeLista,
  LISTAS,
  motivoParaDescartar,
  sinWww,
} from '../../../supabase/functions/safelink-listas/listas.js'
import { amenazaCreible, analizar, combinarConAmenaza } from './analisis.js'
import { dominioRegistrable, nombresParaBuscar } from './enlace.js'

const leer = (ruta) => readFileSync(new URL(ruta, import.meta.url), 'utf8')

const plataformas = armarPlataformas({
  contenidoDeTerceros: ['blogspot.com', 'sites.google.com', 'github.io'],
  direccionesTemporales: ['ngrok-free.app'],
  acortadores: ['bit.ly'],
})
const contexto = { registrable: dominioRegistrable, populares: new Set(['google.com', 'clarin.com']), plataformas }

test('la función usa la misma lista de plataformas que la web', () => {
  assert.deepEqual(
    JSON.parse(leer('../../../supabase/functions/safelink-listas/plataformas.json')),
    JSON.parse(leer('../data/plataformas.json')),
  )
})

test('cada lista externa tiene origen, nombre, dirección https y un mínimo', () => {
  for (const lista of LISTAS) {
    assert.match(lista.origen, /^[a-z]+$/)
    assert.ok(lista.nombre)
    assert.ok(lista.url.startsWith('https://'))
    assert.ok(lista.minimo > 0)
  }
})

test('hostDeLista saca el host de cada línea, sin www, y descarta lo que no sirve', () => {
  assert.equal(hostDeLista('https://WWW.Banco-Clave.example/ingreso?x=1'), 'banco-clave.example')
  assert.equal(hostDeLista('trucho.example/pago'), 'trucho.example')
  assert.equal(hostDeLista('http://10.0.0.1/login'), '10.0.0.1')
  assert.equal(hostDeLista('http://300.1.1.1/'), null)
  assert.equal(hostDeLista('# comentario'), null)
  assert.equal(hostDeLista(''), null)
  assert.equal(hostDeLista('localhost'), null)
  assert.equal(hostDeLista('http://mal_nombre.example/'), null)
  assert.equal(hostDeLista(`https://${'a'.repeat(2050)}.com`), null)
})

test('nunca marca un sitio popular, una plataforma entera ni un acortador', () => {
  assert.equal(motivoParaDescartar('docs.google.com', contexto), 'popular')
  assert.equal(motivoParaDescartar('clarin.com', contexto), 'popular')
  assert.equal(motivoParaDescartar('sites.google.com', contexto), 'plataforma')
  assert.equal(motivoParaDescartar('blogspot.com', contexto), 'plataforma')
  assert.equal(motivoParaDescartar('bit.ly', contexto), 'acortador')
  assert.equal(motivoParaDescartar('x.bit.ly', contexto), 'acortador')
})

test('sí marca la página de alguien dentro de una plataforma, una IP y un dominio cualquiera', () => {
  assert.equal(motivoParaDescartar('face-book-1.blogspot.com', contexto), null)
  assert.equal(motivoParaDescartar('banco.github.io', contexto), null)
  assert.equal(motivoParaDescartar('abc.ngrok-free.app', contexto), null)
  assert.equal(motivoParaDescartar('10.0.0.1', contexto), null)
  assert.equal(motivoParaDescartar('banco-clave.example', contexto), null)
})

test('hostsDeLista junta los hosts sin repetir, cuenta los descartados y respeta el máximo', () => {
  const texto = [
    'https://banco-clave.example/a',
    'https://www.banco-clave.example/b',
    'https://docs.google.com/forms/x',
    'https://bit.ly/abc',
    'https://face-book-1.blogspot.com/',
    'basura con espacios',
    'https://otro-trucho.example/',
  ].join('\n')
  const { hosts, descartados } = hostsDeLista(texto, contexto)
  assert.deepEqual(hosts, ['banco-clave.example', 'face-book-1.blogspot.com', 'otro-trucho.example'])
  assert.deepEqual(descartados, { popular: 1, acortador: 1 })
  assert.deepEqual(hostsDeLista(texto, contexto, 2).hosts, ['banco-clave.example', 'face-book-1.blogspot.com'])
})

test('todo lo que carga la lista se encuentra al revisar esa misma dirección', () => {
  const direcciones = [
    'https://trucho-pagos.com/a',
    'https://www.trucho-pagos2.com.ar/a',
    'https://ingreso.trucho-pagos3.com/clave',
    'http://WWW.Uno.Dos.Tres.trucho-pagos4.com.ar:8080/clave?x=1',
    'https://face-book-1.blogspot.com/',
    'https://pagos.cuenta-3.workers.dev/',
    'https://una.dos.tres.cuatro.cinco.seis.siete.trucho-pagos5.net/x',
    'https://www.www.trucho-pagos6.com/',
    'https://ñandú-pagos.com.ar/',
    'http://45.10.20.30/login',
    'http://0x2d.0x0a.0x14.0x1f/login',
  ]
  const { hosts } = hostsDeLista(direcciones.join('\n'), contexto)
  assert.equal(hosts.length, direcciones.length)
  direcciones.forEach((direccion, indice) => {
    const nombres = nombresParaBuscar([analizar(direccion).host])
    assert.ok(nombres.includes(hosts[indice]), `${direccion}: la lista guarda ${hosts[indice]} y se busca ${nombres.join(', ')}`)
  })
})

test('sinWww saca solo el www del principio', () => {
  assert.equal(sinWww('WWW.ejemplo.com'), 'ejemplo.com')
  assert.equal(sinWww('wwwejemplo.com'), 'wwwejemplo.com')
})

test('un dominio de la lista externa dice de qué lista sale y queda en rojo', () => {
  const final = combinarConAmenaza(analizar('https://promo-del-dia.com.ar/'), {
    nivel: 'rojo',
    veces_reportado: 1,
    origen: 'openphish',
  })
  assert.equal(final.nivel, 'rojo')
  assert.match(final.motivos[0], /lista pública de phishing de OpenPhish/)
  assert.ok(final.senales.some((senal) => senal.id === 'en_lista_externa'))
})

test('un reporte de la gente sigue diciendo que está denunciado en SafeLink', () => {
  const final = combinarConAmenaza(analizar('https://promo-del-dia.com.ar/'), { nivel: 'rojo', veces_reportado: 2, origen: 'reporte' })
  assert.match(final.motivos[0], /denunciado en la base de SafeLink \(2 veces\)/)
})

test('un reporte equivocado no pesa sobre un sitio oficial, una plataforma entera ni un acortador', () => {
  const reporte = { nivel: 'rojo', veces_reportado: 1, origen: 'reporte' }
  for (const dominio of ['google.com', 'www.mercadopago.com.ar', 'safeguard-ar.vercel.app', 'vercel.app', 'bit.ly', 'WWW.Google.com']) {
    assert.equal(amenazaCreible(reporte, dominio), null, dominio)
  }
  for (const dominio of ['pagos-seguridad-ar.com', 'trucho.vercel.app', 'google.com.trucho.net']) {
    assert.equal(amenazaCreible(reporte, dominio), reporte, dominio)
  }
  const lista = { nivel: 'rojo', veces_reportado: 1, origen: 'openphish' }
  assert.equal(amenazaCreible(lista, 'google.com'), lista)
  assert.equal(amenazaCreible(null, 'google.com'), null)
  assert.equal(amenazaCreible(undefined, undefined), null)
})
