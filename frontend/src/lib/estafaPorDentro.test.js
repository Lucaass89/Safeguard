import assert from 'node:assert/strict'
import test from 'node:test'
import { ESTAFA_POR_DENTRO, partirUltimaPalabra, pistasNumeradas, textoDelMensaje } from './estafaPorDentro.js'

test('numera las pistas en el orden en que se leen, empezando por quién lo manda', () => {
  const { remitente, partes, pistas } = pistasNumeradas()
  assert.deepEqual(remitente, { texto: '+54 9 11 ••••-7812', pista: 'remitente', numero: 1 })
  assert.deepEqual(
    pistas.map((pista) => [pista.numero, pista.id]),
    [
      [1, 'remitente'],
      [2, 'gancho'],
      [3, 'apuro'],
      [4, 'plata'],
      [5, 'enlace'],
    ],
  )
  assert.deepEqual(
    partes.filter((parte) => parte.pista).map((parte) => [parte.numero, parte.texto]),
    [
      [2, 'tu paquete está retenido'],
      [3, 'Abonalo hoy antes de las 20 h o vuelve al remitente.'],
      [4, '$1.890'],
      [5, 'correo-envios-ar.top/pago'],
    ],
  )
})

test('cada pista del ejemplo aparece marcada en el mensaje y tiene su explicación', () => {
  const usadas = new Set(['remitente', ...ESTAFA_POR_DENTRO.partes.map((parte) => parte.pista).filter(Boolean)])
  for (const pista of ESTAFA_POR_DENTRO.pistas) {
    assert.ok(usadas.has(pista.id), pista.id)
    assert.ok(pista.titulo.length > 0 && pista.texto.endsWith('.'), pista.id)
  }
  assert.equal(usadas.size, ESTAFA_POR_DENTRO.pistas.length)
})

test('una pista que se repite lleva el número solo la primera vez', () => {
  const estafa = {
    remitente: 'Banco',
    partes: [{ texto: 'hoy', pista: 'apuro' }, { texto: ' y ' }, { texto: 'ya', pista: 'apuro' }],
    pistas: [{ id: 'apuro', titulo: 'Apura', texto: 'Apura.' }],
  }
  const { remitente, partes, pistas } = pistasNumeradas(estafa)
  assert.deepEqual(remitente, { texto: 'Banco' })
  assert.deepEqual(partes, [
    { texto: 'hoy', pista: 'apuro', numero: 1 },
    { texto: ' y ' },
    { texto: 'ya', pista: 'apuro', numero: null },
  ])
  assert.deepEqual(pistas.map((pista) => pista.numero), [1])
})

test('ignora las marcas que no tienen explicación', () => {
  const estafa = { remitente: 'X', partes: [{ texto: 'raro', pista: 'otra' }], pistas: [] }
  assert.deepEqual(pistasNumeradas(estafa).partes, [{ texto: 'raro' }])
})

test('el mensaje completo se lee de corrido', () => {
  assert.equal(
    textoDelMensaje(),
    'Correo: tu paquete está retenido por falta de franqueo. Abonalo hoy antes de las 20 h o vuelve al remitente. Pagá $1.890 acá: correo-envios-ar.top/pago',
  )
})

test('separa la última palabra para que el número no quede solo en otra línea', () => {
  assert.deepEqual(partirUltimaPalabra('tu paquete está retenido'), ['tu paquete está ', 'retenido'])
  assert.deepEqual(partirUltimaPalabra('$1.890'), ['', '$1.890'])
  assert.deepEqual(partirUltimaPalabra('vuelve al remitente.'), ['vuelve al ', 'remitente.'])
  assert.deepEqual(partirUltimaPalabra(''), ['', ''])
})
