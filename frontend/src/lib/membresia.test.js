import assert from 'node:assert/strict'
import { describe, test } from 'node:test'
import {
  esAdministrador,
  guardarPertenencia,
  leerPertenencia,
  membresiaDe,
  membresiaRecordada,
  olvidarMembresia,
  recordarMembresia,
  vistaDeMembresia,
} from './membresia.js'
import { olvidarAcceso } from './verificarPago.js'

const ADMIN = { rol: 'Admin_Principal', organizacion_id: 'o1' }

test('esAdministrador mira el comienzo del rol', () => {
  assert.equal(esAdministrador('Admin_Principal'), true)
  assert.equal(esAdministrador('admin'), true)
  assert.equal(esAdministrador('Tecnico'), false)
  assert.equal(esAdministrador(null), false)
})

describe('membresiaDe', () => {
  test('sin fila no pertenece a ninguna organización', () => {
    assert.deepEqual(membresiaDe(null), { pertenece: false, rol: null, organizacionId: null, unicoAdmin: false })
  })

  test('dice si es la única persona que administra', () => {
    assert.equal(membresiaDe(ADMIN, 1).unicoAdmin, true)
    assert.equal(membresiaDe(ADMIN, 2).unicoAdmin, false)
    assert.equal(membresiaDe(ADMIN, null).unicoAdmin, null)
    assert.equal(membresiaDe({ rol: 'Tecnico', organizacion_id: 'o1' }, 1).unicoAdmin, false)
  })
})

describe('vistaDeMembresia', () => {
  test('apenas aparece la sesión, está cargando: nunca se ve como alguien sin organización', () => {
    const vista = vistaDeMembresia({ id: 'u1', estado: null })
    assert.equal(vista.cargando, true)
    assert.equal(vista.fallo, false)
    assert.equal(vista.rol, null)
  })

  test('lo leído para otra cuenta no vale para esta', () => {
    const estado = { id: 'u1', datos: membresiaDe(ADMIN, 1), fallo: false }
    assert.equal(vistaDeMembresia({ id: 'u1', estado }).rol, 'Admin_Principal')
    const otra = vistaDeMembresia({ id: 'u2', estado })
    assert.equal(otra.cargando, true)
    assert.equal(otra.rol, null)
  })

  test('si la consulta falla se dice, en vez de tratarla como alguien sin organización', () => {
    const vista = vistaDeMembresia({ id: 'u1', estado: { id: 'u1', datos: null, fallo: true } })
    assert.equal(vista.cargando, false)
    assert.equal(vista.fallo, true)
    assert.equal(vista.pertenece, null)
  })

  test('sin sesión no hay nada para esperar', () => {
    assert.equal(vistaDeMembresia({ id: null }).cargando, false)
    assert.equal(vistaDeMembresia({ id: null, cargandoSesion: true }).cargando, true)
  })
})

describe('lo último que se leyó', () => {
  test('sirve para la misma cuenta y no se pisa con un fallo', () => {
    olvidarMembresia()
    assert.equal(membresiaRecordada('u1'), null)
    const leida = { id: 'u1', datos: membresiaDe(ADMIN, 1), fallo: false }
    recordarMembresia(leida)
    recordarMembresia({ id: 'u1', datos: null, fallo: true })
    assert.equal(membresiaRecordada('u1'), leida)
    assert.equal(membresiaRecordada(), leida)
    assert.equal(membresiaRecordada('u2'), null)
  })

  test('se olvida cuando un pago cambia el acceso', () => {
    recordarMembresia({ id: 'u1', datos: membresiaDe(null), fallo: false })
    olvidarAcceso('u1', null)
    assert.equal(membresiaRecordada('u1'), null)
  })
})

describe('la pertenencia recordada', () => {
  test('se guarda por cuenta', () => {
    const datos = new Map()
    const almacen = { getItem: (clave) => datos.get(clave) ?? null, setItem: (clave, valor) => datos.set(clave, valor) }
    assert.equal(leerPertenencia('u1', almacen), null)
    guardarPertenencia('u1', true, almacen)
    guardarPertenencia('u2', false, almacen)
    assert.equal(leerPertenencia('u1', almacen), true)
    assert.equal(leerPertenencia('u2', almacen), false)
    assert.equal(leerPertenencia(null, almacen), null)
  })

  test('con el almacenamiento bloqueado no falla', () => {
    const roto = {
      getItem() {
        throw new Error('bloqueado')
      },
      setItem() {
        throw new Error('bloqueado')
      },
    }
    guardarPertenencia('u1', true, roto)
    assert.equal(leerPertenencia('u1', roto), null)
  })
})
