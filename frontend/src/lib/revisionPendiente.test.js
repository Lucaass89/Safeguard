import assert from 'node:assert/strict'
import { beforeEach, describe, test } from 'node:test'
import { dejarParaRevisar, guardarRevision, ingresoDesde, recordarRevision, retomarRevision, tomarParaRevisar, vuelveARevisar } from './revisionPendiente.js'

function almacenFalso() {
  const datos = new Map()
  return {
    datos,
    getItem: (clave) => datos.get(clave) ?? null,
    setItem: (clave, valor) => datos.set(clave, String(valor)),
    removeItem: (clave) => datos.delete(clave),
  }
}

const ARCHIVO = { name: 'factura.pdf' }

beforeEach(() => {
  recordarRevision()
  retomarRevision(almacenFalso())
  tomarParaRevisar()
})

describe('de la portada a la página que revisa', () => {
  test('lo que se dejó se toma una sola vez', () => {
    dejarParaRevisar({ texto: '  Hola ma, cambié de número  ' })
    assert.deepEqual(tomarParaRevisar(), { texto: 'Hola ma, cambié de número', archivo: null })
    assert.equal(tomarParaRevisar(), null)
  })

  test('un archivo pasa entero, sin texto', () => {
    dejarParaRevisar({ archivo: ARCHIVO })
    assert.deepEqual(tomarParaRevisar(), { texto: '', archivo: ARCHIVO })
  })

  test('lo vacío no deja nada', () => {
    for (const pedido of [undefined, {}, { texto: '   ' }, { texto: null }]) {
      dejarParaRevisar(pedido)
      assert.equal(tomarParaRevisar(), null)
    }
  })

  test('lo último que se dejó reemplaza a lo anterior', () => {
    dejarParaRevisar({ texto: 'https://uno.com' })
    dejarParaRevisar({ texto: 'https://dos.com' })
    assert.equal(tomarParaRevisar().texto, 'https://dos.com')
  })
})

describe('entrar con la cuenta sin perder lo que se estaba viendo', () => {
  test('al volver se revisa de nuevo lo que estaba en pantalla', () => {
    recordarRevision({ texto: 'https://bna-acceso.com/clave' })
    assert.equal(tomarParaRevisar(), null)
    retomarRevision(almacenFalso())
    assert.equal(tomarParaRevisar().texto, 'https://bna-acceso.com/clave')
  })

  test('el ingreso con Google recarga la página: el texto espera en la pestaña y se borra al usarlo', () => {
    const almacen = almacenFalso()
    recordarRevision({ texto: 'Tu paquete quedó retenido' })
    guardarRevision(almacen)
    recordarRevision()
    retomarRevision(almacen)
    assert.equal(tomarParaRevisar().texto, 'Tu paquete quedó retenido')
    assert.equal(almacen.datos.size, 0)
    retomarRevision(almacen)
    assert.equal(tomarParaRevisar(), null)
  })

  test('si no había nada en pantalla, no se guarda ni se revisa nada', () => {
    const almacen = almacenFalso()
    guardarRevision(almacen)
    assert.equal(almacen.datos.size, 0)
    retomarRevision(almacen)
    assert.equal(tomarParaRevisar(), null)
  })

  test('un archivo no se puede guardar en la pestaña, pero sirve si la página no se recarga', () => {
    const almacen = almacenFalso()
    recordarRevision({ archivo: ARCHIVO })
    guardarRevision(almacen)
    assert.equal(almacen.datos.size, 0)
    retomarRevision(almacen)
    assert.equal(tomarParaRevisar().archivo, ARCHIVO)
  })

  test('retomar dos veces no pisa lo que ya estaba listo', () => {
    recordarRevision({ texto: 'https://bna-acceso.com' })
    retomarRevision(almacenFalso())
    retomarRevision(almacenFalso())
    assert.equal(tomarParaRevisar().texto, 'https://bna-acceso.com')
  })

  test('con «Atrás» se ve de nuevo lo último que se revisó; si se llega de otra forma, la caja está vacía', () => {
    recordarRevision({ texto: 'https://bna-acceso.com' })
    assert.equal(tomarParaRevisar({ alVolver: false }), null)
    assert.equal(tomarParaRevisar({ alVolver: true }).texto, 'https://bna-acceso.com')
    dejarParaRevisar({ texto: 'https://otro.com' })
    assert.equal(tomarParaRevisar({ alVolver: true }).texto, 'https://otro.com')
    recordarRevision()
    assert.equal(tomarParaRevisar({ alVolver: true }), null)
  })

  test('un QR leído no se abre en la caja al tocar «Atrás», pero sigue ahí después de ingresar', () => {
    recordarRevision({ texto: 'https://bna-acceso.com' }, { desdeQr: true })
    assert.equal(tomarParaRevisar({ alVolver: true }), null)
    retomarRevision(almacenFalso())
    assert.equal(tomarParaRevisar().texto, 'https://bna-acceso.com')
  })

  test('desde donde se revisa, el ingreso vuelve a la página que revisa; desde otro lado, a donde estaba', () => {
    for (const pathname of ['/revisar', '/revisar/qr', '/safelink', '/safelink/qr']) {
      assert.equal(ingresoDesde({ pathname, search: '?url=https%3A%2F%2Fa.com' }), '/ingresar?volver=%2Frevisar', pathname)
    }
    assert.equal(ingresoDesde({ pathname: '/compartido/abc' }), '/ingresar?volver=%2Fcompartido%2Fabc')
    assert.equal(ingresoDesde({ pathname: '/revisar' }, { crear: true }), '/ingresar?volver=%2Frevisar&crear=1')
  })

  test('solo se retoma si el ingreso vuelve a la página que revisa', () => {
    assert.equal(vuelveARevisar('/revisar'), true)
    assert.equal(vuelveARevisar('/revisar?url=https%3A%2F%2Fa.com'), true)
    for (const ruta of ['/panel', '/revisar/qr', '/revisarlo', '', null, undefined]) assert.equal(vuelveARevisar(ruta), false, String(ruta))
  })

  test('sin almacén, o si el navegador lo bloquea, no falla', () => {
    const roto = {
      getItem: () => {
        throw new Error('bloqueado')
      },
      setItem: () => {
        throw new Error('lleno')
      },
      removeItem: () => {},
    }
    recordarRevision({ texto: 'https://a.com' })
    assert.doesNotThrow(() => guardarRevision(roto))
    assert.doesNotThrow(() => guardarRevision(null))
    recordarRevision()
    assert.doesNotThrow(() => retomarRevision(roto))
    assert.doesNotThrow(() => retomarRevision(null))
    assert.equal(tomarParaRevisar(), null)
  })
})
