import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { describe, test } from 'node:test'
import { CONTACTO } from './contacto.js'
import { DIAS_DE_PILOTO, leerPedido, lineasDelPedido, PEDIDO_VACIO, PERSONAS_DE_PILOTO, textoDelPedido, TIPOS_DE_PEDIDO } from './pedidoPiloto.js'

const leer = (ruta) => readFileSync(new URL(ruta, import.meta.url), 'utf8')

const PEDIDO = {
  organizacion: '  Colegio   Ejemplo ',
  tipo: 'educativa',
  personas: ' 40 ',
  nombre: 'Ana Prueba',
  correo: ' Ana@Ejemplo.com ',
  telefono: '+54 11 1234-5678',
  mensaje: 'Queremos empezar\nen marzo.',
}

describe('leerPedido', () => {
  test('limpia espacios, mayúsculas del correo y saltos de línea', () => {
    const { datos, errores, valido } = leerPedido(PEDIDO)
    assert.equal(valido, true)
    assert.deepEqual(errores, {})
    assert.deepEqual(datos, {
      organizacion: 'Colegio Ejemplo',
      tipo: 'educativa',
      personas: 40,
      nombre: 'Ana Prueba',
      correo: 'ana@ejemplo.com',
      telefono: '+54 11 1234-5678',
      mensaje: 'Queremos empezar en marzo.',
    })
  })

  test('el pedido vacío pide lo obligatorio y nada más', () => {
    const { errores, valido } = leerPedido(PEDIDO_VACIO)
    assert.equal(valido, false)
    assert.deepEqual(Object.keys(errores), ['organizacion', 'tipo', 'personas', 'nombre', 'correo'])
    assert.deepEqual(Object.keys(leerPedido(null).errores), Object.keys(errores))
  })

  test('cada dato mal escrito tiene su aviso', () => {
    const error = (cambio) => Object.keys(leerPedido({ ...PEDIDO, ...cambio }).errores)
    assert.deepEqual(error({ personas: '0' }), ['personas'])
    assert.deepEqual(error({ personas: '12,5' }), ['personas'])
    assert.deepEqual(error({ personas: '10001' }), ['personas'])
    assert.deepEqual(error({ tipo: 'banco' }), ['tipo'])
    assert.deepEqual(error({ correo: "ana'); drop table--@ejemplo.com" }), ['correo'])
    assert.deepEqual(error({ correo: 'ana@ejemplo' }), ['correo'])
    assert.deepEqual(error({ telefono: 'llamame' }), ['telefono'])
    assert.deepEqual(error({ mensaje: 'a'.repeat(801) }), ['mensaje'])
    assert.deepEqual(error({ organizacion: 'a'.repeat(121) }), ['organizacion'])
  })

  test('un renglón de más no puede sumar cabeceras al correo', () => {
    const { datos } = leerPedido({ ...PEDIDO, organizacion: 'Colegio\r\nBcc: otra@ejemplo.com' })
    assert.equal(datos.organizacion, 'Colegio Bcc: otra@ejemplo.com')
  })
})

test('el texto del pedido saltea lo que no se completó', () => {
  const { datos } = leerPedido({ ...PEDIDO, telefono: '', mensaje: '' })
  assert.deepEqual(
    lineasDelPedido(datos).map(([rotulo]) => rotulo),
    ['Organización', 'Qué es', 'Personas', 'Nombre', 'Correo'],
  )
  assert.match(textoDelPedido(datos), /^Organización: Colegio Ejemplo\nQué es: Un colegio o instituto\nPersonas: 40\n/)
})

describe('la web y el servidor usan las mismas reglas', () => {
  test('la copia de la función es igual a la de la web', () => {
    assert.equal(leer('./pedidoPiloto.js'), leer('../../../supabase/functions/phishguard-pedir-piloto/pedido.js'))
  })

  test('el pedido le llega al correo de contacto', () => {
    const funcion = leer('../../../supabase/functions/phishguard-pedir-piloto/index.ts')
    const servidor = readFileSync(new URL('../../../supabase/functions/_shared/correo.ts', import.meta.url), 'utf8')
    assert.ok(servidor.includes(`export const EQUIPO = '${CONTACTO.correo}'`))
    assert.match(funcion, /import \{[^}]*\bEQUIPO\b[^}]*\} from '\.\.\/_shared\/correo\.ts'/)
    assert.match(funcion, /para: EQUIPO,/)
  })

  test('los días y las personas son los que habilita la base', () => {
    const base = leer('../../../supabase/migrations/20261228180000_dominios_aprobados.sql')
    assert.match(base, new RegExp(`p_personas integer default ${PERSONAS_DE_PILOTO}\\b`))
    assert.match(base, new RegExp(`p_dias integer default ${DIAS_DE_PILOTO}\\b`))
  })

  test('cada tipo tiene un nombre que se entiende', () => {
    assert.ok(TIPOS_DE_PEDIDO.length >= 2)
    for (const [clave, nombre] of TIPOS_DE_PEDIDO) assert.ok(clave && nombre.length > 5)
  })
})
