import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { describe, test } from 'node:test'

const leer = (ruta) => readFileSync(new URL(ruta, import.meta.url), 'utf8')
const FUNCION = leer('../../../supabase/functions/safelink-faro/index.ts')
const MIGRACION = leer('../../../supabase/migrations/20261228151000_faro_tope_diario.sql')

describe('el tope por día de Faro', () => {
  test('anota la consulta antes de hacérsela al modelo', () => {
    const anotar = FUNCION.indexOf('await reservarUso(')
    const preguntar = FUNCION.indexOf('await pedirGemini(')
    assert.ok(anotar > 0 && preguntar > 0)
    assert.ok(anotar < preguntar)
  })

  test('cuenta y anota de a una por vez', () => {
    const espera = MIGRACION.indexOf("pg_advisory_xact_lock(hashtext('safelink_faro_reservar'))")
    assert.ok(espera > 0)
    assert.ok(espera < MIGRACION.indexOf('select count(*)'))
    assert.ok(MIGRACION.lastIndexOf('select count(*)') < MIGRACION.indexOf('insert into public.safelink_faro_uso'))
  })

  test('manda los mismos datos que pide la base', () => {
    const [, firma] = MIGRACION.match(/function public\.safelink_faro_reservar\(([\s\S]*?)\)\nreturns/)
    const [, pedido] = FUNCION.match(/rpc\('safelink_faro_reservar', \{([\s\S]*?)\}\)/)
    const nombres = (texto) => [...texto.matchAll(/\b(p_\w+)/g)].map(([, nombre]) => nombre).sort()
    assert.deepEqual(nombres(pedido), nombres(firma))
  })

  test('solo la usa el servidor', () => {
    assert.match(MIGRACION, /revoke all on function public\.safelink_faro_reservar\([^)]*\) from public, anon, authenticated;/)
    assert.match(MIGRACION, /grant execute on function public\.safelink_faro_reservar\([^)]*\) to service_role;/)
  })
})

test('Faro no le contesta a una persona con lo que le contestó a otra', () => {
  assert.doesNotMatch(FUNCION, /\.select\('respuesta'\)/)
  assert.doesNotMatch(FUNCION, /\bclave:/)
})
