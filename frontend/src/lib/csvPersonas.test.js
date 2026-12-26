import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { describe, test } from 'node:test'
import leerLibro from 'read-excel-file/node'
import { analizarCsv, analizarFilas, decodificarCsv, interpretarLibro, personaManual } from './csvPersonas.js'

describe('nómina desde CSV', () => {
  test('un correo sin arroba no entra en las filas válidas', () => {
    const resultado = analizarFilas([
      { fila: 2, nombre: 'Ana', correo: 'ana-sin-arroba', area: 'Ventas' },
    ])
    assert.equal(resultado.validas.length, 0)
    assert.equal(resultado.invalidas.length, 1)
    assert.equal(resultado.invalidas[0].resultado, 'invalida')
    assert.equal(resultado.invalidas[0].motivo, 'El correo no es válido.')
  })
})

describe('sumar una persona a mano', () => {
  const empleados = [{ email: 'beto@taller.com', departamento: 'Ventas' }, { email: 'caro@taller.com', departamento: null }]

  test('guarda el correo en minúsculas y usa el área como ya está escrita', () => {
    assert.deepEqual(personaManual({ nombre: '  Ana Ruiz ', correo: ' ANA@Taller.com ', area: 'ventas' }, { empleados }), {
      persona: { nombre: 'Ana Ruiz', email: 'ana@taller.com', departamento: 'Ventas' },
      error: null,
    })
    assert.equal(
      personaManual({ nombre: 'Ana', correo: 'ana@taller.com', area: 'depósito' }, { empleados, areas: ['Depósito'] }).persona.departamento,
      'Depósito',
    )
  })

  test('sin área queda en General', () => {
    assert.equal(personaManual({ nombre: 'Ana', correo: 'ana@taller.com', area: '  ' }, { empleados }).persona.departamento, 'General')
  })

  test('avisa si falta el nombre, si el correo está mal o si ya está cargado', () => {
    assert.equal(personaManual({ nombre: '   ', correo: 'ana@taller.com', area: '' }, { empleados }).error, 'Falta el nombre.')
    assert.equal(personaManual({ nombre: 'Ana', correo: 'ana@taller', area: '' }, { empleados }).error, 'El correo no es válido.')
    assert.equal(
      personaManual({ nombre: 'Beto', correo: 'Beto@taller.com', area: '' }, { empleados }).error,
      'Ese correo ya está cargado en tu empresa.',
    )
  })
})

describe('las plantillas para bajar', () => {
  const archivo = (nombre) => new URL(`../../public/${nombre}`, import.meta.url)
  const ejemplo = { nombre: 'Ana Pérez', correo: 'ana.perez@empresa.com', area: 'Ventas', resultado: 'valida' }

  function revisar(leida) {
    assert.equal(leida.error, undefined)
    assert.equal(leida.filas.length, 1)
    for (const [clave, valor] of Object.entries(ejemplo)) assert.equal(leida.filas[0][clave], valor)
  }

  test('la de Excel existe y se puede volver a subir', async () => {
    revisar(interpretarLibro(await leerLibro(readFileSync(archivo('plantilla-importacion.xlsx')))))
  })

  test('la de CSV existe y se puede volver a subir', () => {
    const bytes = readFileSync(archivo('plantilla-personas.csv'))
    const { texto, error } = decodificarCsv(bytes.buffer.slice(bytes.byteOffset, bytes.byteOffset + bytes.byteLength))
    assert.ok(!error)
    revisar(analizarCsv(texto))
  })
})
