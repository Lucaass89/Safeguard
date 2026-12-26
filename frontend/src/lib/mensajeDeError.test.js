import assert from 'node:assert/strict'
import { test } from 'node:test'
import { esMensajePropio, mensajeDeError, mensajeDeFuncion } from './mensajeDeError.js'

test('los mensajes que escribimos en la base se muestran', () => {
  assert.equal(mensajeDeError({ code: 'SG001', message: 'Llegaste al límite.' }, 'No se pudo.'), 'Llegaste al límite.')
  assert.equal(mensajeDeError({ code: 'P0001', message: 'Ese código venció.' }, 'No se pudo.'), 'Ese código venció.')
})

test('un error técnico nunca llega a la pantalla', () => {
  for (const error of [
    { code: 'PGRST301', message: 'JWT expired' },
    { code: '42501', message: 'new row violates row-level security policy' },
    { code: '', message: 'TypeError: Failed to fetch' },
    { message: 'algo raro' },
    { code: 'P0001', message: '  ' },
    null,
  ]) {
    assert.equal(mensajeDeError(error, 'No se pudo.'), 'No se pudo.')
    assert.equal(esMensajePropio(error), false)
  }
})

test('una función que contesta con un motivo lo muestra, venga en el error o en los datos', async () => {
  const conCuerpo = (cuerpo) => ({ data: null, error: { message: 'Edge Function returned a non-2xx status code', context: { json: async () => cuerpo } } })
  assert.equal(await mensajeDeFuncion(conCuerpo({ error: 'Llegaste al tope por hoy.' }), 'No se pudo.'), 'Llegaste al tope por hoy.')
  assert.equal(await mensajeDeFuncion({ data: { ok: false, error: 'Elegí un tema.' }, error: null }, 'No se pudo.'), 'Elegí un tema.')
  assert.equal(await mensajeDeFuncion(conCuerpo({ ok: false }), 'No se pudo.'), 'No se pudo.')
  assert.equal(await mensajeDeFuncion({ data: null, error: { message: 'Failed to fetch' } }, 'No se pudo.'), 'No se pudo.')
  assert.equal(
    await mensajeDeFuncion({ error: { context: { json: async () => { throw new Error('no es JSON') } } } }, 'No se pudo.'),
    'No se pudo.',
  )
  assert.equal(await mensajeDeFuncion(undefined, 'No se pudo.'), 'No se pudo.')
})
