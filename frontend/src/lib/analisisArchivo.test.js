import assert from 'node:assert/strict'
import { readdirSync, readFileSync } from 'node:fs'
import { describe, test } from 'node:test'
import { armarApk, armarExe, armarXlsx, armarZip } from '../../eval/armarArchivos.js'
import APK_PROPIOS from '../data/apkPropios.json' with { type: 'json' }
import { analizarArchivoLeido, huellaDe, leerArchivo, LIMITE_ARCHIVO } from './analisisArchivo.js'

const carpeta = new URL('../../public/app/', import.meta.url)

async function revisar(nombre, contenido, extras = {}) {
  const datos = await leerArchivo(new File([contenido], nombre))
  return analizarArchivoLeido({ ...datos, huella: await huellaDe(datos.bytes), ...extras })
}

describe('las apps de SafeGuard', () => {
  test('cada APK que publicamos está en la lista con su huella', async () => {
    const apks = readdirSync(carpeta).filter((nombre) => nombre.endsWith('.apk'))
    assert.ok(apks.length > 0)
    for (const nombre of apks) {
      const huella = await huellaDe(new Uint8Array(readFileSync(new URL(nombre, carpeta))))
      assert.equal(APK_PROPIOS[huella], nombre.match(/(\d+\.\d+)\.apk$/)[1], `Falta ${nombre} en src/data/apkPropios.json: ${huella}`)
    }
  })

  test('la nuestra da verde aunque le cambien el nombre; una que la imita, rojo', async () => {
    const [propia] = readdirSync(carpeta).filter((nombre) => nombre.endsWith('.apk'))
    const buena = await revisar('cualquiera.apk', readFileSync(new URL(propia, carpeta)))
    assert.equal(buena.nivel, 'verde')
    assert.match(buena.motivos[0], /app de SafeGuard/)
    const falsa = await revisar('safeguard-1.8.apk', armarApk({ paquete: 'com.safeguard.app', version: '1.8' }))
    assert.equal(falsa.nivel, 'rojo')
  })
})

describe('analizarArchivoLeido', () => {
  test('cuenta qué es, qué dice ser y qué trae adentro', async () => {
    const resultado = await revisar('fotos.zip', armarZip([{ nombre: 'foto.jpg.exe', datos: armarExe() }, { nombre: 'leeme.txt', datos: 'hola' }]))
    assert.equal(resultado.contenido, 'archivo')
    assert.equal(resultado.nivel, 'rojo')
    assert.equal(resultado.archivo.tipo, 'un archivo comprimido')
    assert.deepEqual(resultado.archivo.adentro.map(({ nombre, nivel }) => [nombre, nivel]), [['foto.jpg.exe', 'rojo'], ['leeme.txt', 'verde']])
    assert.match(resultado.archivo.huella, /^[0-9a-f]{64}$/)
  })

  test('un disfraz queda anotado', async () => {
    const resultado = await revisar('factura.pdf', armarExe())
    assert.equal(resultado.archivo.disfrazado, true)
    assert.equal(resultado.archivo.esperado, 'un PDF')
    assert.equal(resultado.archivo.tipo, 'un programa de Windows')
    assert.equal(resultado.archivo.ejecutable, true)
  })

  test('una planilla común da verde y explica qué se miró', async () => {
    const resultado = await revisar('gastos.xlsx', armarXlsx())
    assert.equal(resultado.nivel, 'verde')
    assert.deepEqual(resultado.motivos, ['No trae macros, programas escondidos ni enlaces raros.'])
  })

  test('un chat exportado que pide el código se lee como un mensaje', async () => {
    const resultado = await revisar('chat.txt', 'Hola, soy del banco. Pasame el código de 6 dígitos que te llegó por SMS para cancelar la compra.')
    assert.equal(resultado.nivel, 'rojo')
    assert.ok(resultado.pide.includes('codigo'))
  })

  test('el QR de una imagen se revisa como un enlace', async () => {
    const imagen = readFileSync(new URL('../../public/compartir.png', import.meta.url))
    const mala = await revisar('promo.png', imagen, { codigos: [{ texto: 'http://banco-galicia-verificar.xyz/login' }] })
    assert.equal(mala.nivel, 'rojo')
    assert.equal(mala.enlaces.length, 1)
    const comun = await revisar('captura.png', imagen)
    assert.equal(comun.nivel, 'verde')
    assert.match(comun.motivos.at(-1), /captura de un chat/)
  })

  test('la captura de un QR que entrega la cuenta de Telegram da rojo', async () => {
    const imagen = readFileSync(new URL('../../public/compartir.png', import.meta.url))
    const mala = await revisar('sorteo.png', imagen, { codigos: [{ texto: 'tg://login?token=AQIDBAUGBwgJCgsMDQ4PEBESExQVFhcYGRobHB0eHyA' }] })
    assert.equal(mala.nivel, 'rojo')
    assert.ok(mala.senales.some((senal) => senal.id === 'arc_qr_acceso' && senal.puntos > 0))
    assert.match(mala.motivos.join(' '), /Telegram/)
  })

  test('una foto que no se pudo abrir queda sin verificar y dice qué hacer', async () => {
    const imagen = readFileSync(new URL('../../public/compartir.png', import.meta.url))
    const cerrada = await revisar('foto.heic', imagen, { codigos: null })
    assert.equal(cerrada.nivel, 'gris')
    assert.ok(cerrada.senales.some((senal) => senal.id === 'arc_foto_cerrada'))
    assert.match(cerrada.motivos.join(' '), /JPG o PNG/)
    assert.equal((await revisar('foto.png', imagen, { codigos: [] })).nivel, 'verde')
  })

  test('un archivo vacío no da verde', async () => {
    for (const nombre of ['resumen.pdf', 'foto.jpg', 'nota.txt', 'nada']) {
      const resultado = await revisar(nombre, new Uint8Array())
      assert.equal(resultado.nivel, 'gris', nombre)
      assert.match(resultado.motivos[0], /llegó vacío/, nombre)
    }
  })

  test('de un comprimido que trae algo que no se pudo abrir dice cuál es', async () => {
    const resultado = await revisar('fotos.zip', armarZip([{ nombre: 'leeme.txt', datos: 'hola' }, { nombre: 'cosas.7z', datos: Uint8Array.of(0x37, 0x7a, 0xbc, 0xaf, 0x27, 0x1c, 0, 4, 1, 2, 3) }]))
    assert.equal(resultado.nivel, 'gris')
    assert.match(resultado.motivos.join(' '), /cosas\.7z\) que no pudimos mirar/)
  })

  test('lo que no reconocemos queda sin verificar', async () => {
    const resultado = await revisar('cosa.xyz', Uint8Array.from({ length: 900 }, (_, i) => (i * 7) % 5))
    assert.equal(resultado.nivel, 'gris')
    assert.match(resultado.motivos[0], /No reconocemos/)
  })
})

test('un archivo enorme se mira solo al principio y se avisa', async () => {
  const pedidos = []
  const enorme = { name: 'video.mp4', size: LIMITE_ARCHIVO + 1, slice: (desde, hasta) => { pedidos.push([desde, hasta]); return new Blob([new Uint8Array(100)]) } }
  const datos = await leerArchivo(enorme)
  assert.equal(datos.entero, false)
  assert.equal(pedidos.length, 1)
  const resultado = analizarArchivoLeido(datos)
  assert.notEqual(resultado.nivel, 'verde')
  assert.ok(resultado.motivos.some((motivo) => /miramos solo el principio/.test(motivo)))
})
