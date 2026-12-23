import assert from 'node:assert/strict'
import test from 'node:test'
import {
  anteriorCircular,
  debeAvanzarSolo,
  INTERVALO_MS,
  siguienteCircular,
  tarjetasVisibles,
  ultimaPosicion,
  EJEMPLOS,
  EJEMPLOS_PARA_PROBAR,
  MAXIMO_MOTIVOS,
  textoDeEjemplo,
  indiceVisible,
  marcarTexto,
  marcasDeEjemplo,
  partirRemitente,
  direccionDeBarra,
  motivosEnteros, siguienteIndice, veredictoEjemplo } from './carruselEstafas.js'
import { tipoDeEntrada } from './safelinkApp.js'

test('cada ejemplo del carrusel da el color que muestra la portada', () => {
  for (const ejemplo of EJEMPLOS) {
    assert.equal(veredictoEjemplo(ejemplo).nivel, ejemplo.esperado, ejemplo.id)
  }
})

test('los ejemplos que no son verdes explican el motivo', () => {
  for (const ejemplo of EJEMPLOS.filter((e) => e.esperado !== 'verde')) {
    const { motivos } = veredictoEjemplo(ejemplo)
    assert.ok(motivos.length > 0, ejemplo.id)
    assert.ok(motivos.length <= MAXIMO_MOTIVOS, ejemplo.id)
  }
})

test('hay estafas de varios canales y al menos un sitio real', () => {
  const canales = new Set(EJEMPLOS.map((e) => e.canal))
  assert.ok(canales.size >= 3)
  assert.ok(EJEMPLOS.some((e) => e.esperado === 'verde'))
  assert.equal(new Set(EJEMPLOS.map((e) => e.id)).size, EJEMPLOS.length)
})

test('cada ejemplo trae un consejo para seguir', () => {
  for (const ejemplo of EJEMPLOS) assert.ok(ejemplo.consejo.length > 20, ejemplo.id)
})

test('los ejemplos para probar existen, no son todos rojos y la caja los reconoce por lo que son', () => {
  assert.equal(EJEMPLOS_PARA_PROBAR.length, 4)
  assert.equal(EJEMPLOS_PARA_PROBAR.filter(Boolean).length, 4)
  assert.deepEqual([...new Set(EJEMPLOS_PARA_PROBAR.map((e) => e.esperado))].sort(), ['rojo', 'verde'])
  for (const ejemplo of EJEMPLOS_PARA_PROBAR) {
    const esperado = ['enlace', 'correo'].includes(ejemplo.tipo) ? ejemplo.tipo : 'mensaje'
    assert.equal(tipoDeEntrada(textoDeEjemplo(ejemplo)), esperado, ejemplo.id)
  }
})

test('siguienteIndice no se pasa de los bordes', () => {
  assert.equal(siguienteIndice(0, -1, 5), 0)
  assert.equal(siguienteIndice(4, 1, 5), 4)
  assert.equal(siguienteIndice(2, 1, 5), 3)
  assert.equal(siguienteIndice(0, 1, 0), 0)
})

test('indiceVisible redondea a la tarjeta más cercana', () => {
  assert.equal(indiceVisible(0, 300, 5), 0)
  assert.equal(indiceVisible(440, 300, 5), 1)
  assert.equal(indiceVisible(470, 300, 5), 2)
  assert.equal(indiceVisible(9000, 300, 5), 4)
  assert.equal(indiceVisible(100, 0, 5), 0)
})

test('motivosEnteros deja cada motivo completo y sin repetir', () => {
  assert.deepEqual(motivosEnteros(['Promete un premio. Casi nunca es cierto.', 'Promete un premio. Casi nunca es cierto.', 'No aparecen señales de riesgo.']), [
    'Promete un premio. Casi nunca es cierto.',
  ])
  assert.deepEqual(motivosEnteros(undefined), [])
})

test('entran 3 tarjetas en la compu, 2 en la tablet y 1 en el celular', () => {
  assert.equal(tarjetasVisibles(1200), 3)
  assert.equal(tarjetasVisibles(800), 2)
  assert.equal(tarjetasVisibles(360), 1)
  assert.equal(tarjetasVisibles(0), 1)
})

test('avanza de a una y al llegar al final vuelve al principio', () => {
  assert.equal(ultimaPosicion(7, 3), 4)
  assert.equal(siguienteCircular(0, 7, 3), 1)
  assert.equal(siguienteCircular(4, 7, 3), 0)
  assert.equal(siguienteCircular(6, 7, 1), 0)
  assert.equal(siguienteCircular(0, 0, 3), 0)
  assert.equal(anteriorCircular(0, 7, 3), 4)
  assert.equal(anteriorCircular(3, 7, 3), 2)
  assert.equal(anteriorCircular(6, 7, 3), 4)
})

test('solo avanza solo si se ve y nadie lo está usando', () => {
  const base = { reproduciendo: true, apuntado: false, enfocado: false, visible: true, pestanaVisible: true, movimientoReducido: false }
  assert.equal(debeAvanzarSolo(base), true)
  assert.equal(debeAvanzarSolo({ ...base, reproduciendo: false }), false)
  assert.equal(debeAvanzarSolo({ ...base, apuntado: true }), false)
  assert.equal(debeAvanzarSolo({ ...base, enfocado: true }), false)
  assert.equal(debeAvanzarSolo({ ...base, visible: false }), false)
  assert.equal(debeAvanzarSolo({ ...base, pestanaVisible: false }), false)
  assert.equal(debeAvanzarSolo({ ...base, movimientoReducido: true }), false)
})

test('el intervalo deja tiempo para leer una tarjeta', () => {
  assert.ok(INTERVALO_MS >= 5000 && INTERVALO_MS <= 8000)
})

test('marcarTexto parte el texto sin perder nada y numera en orden de lectura', () => {
  const partes = marcarTexto('Pagá $500 hoy en pago.top', [
    { texto: 'pago.top', nota: 'no es la web' },
    { texto: '$500', nota: 'te pide plata' },
  ])
  assert.equal(partes.map((parte) => parte.texto).join(''), 'Pagá $500 hoy en pago.top')
  assert.deepEqual(
    partes.filter((parte) => parte.numero).map((parte) => [parte.texto, parte.numero, parte.tono]),
    [
      ['$500', 1, 'rojo'],
      ['pago.top', 2, 'rojo'],
    ],
  )
})

test('marcarTexto ignora las marcas que no están o que se pisan', () => {
  const partes = marcarTexto('Hola ma', [{ texto: 'chau' }, { texto: 'Hola' }, { texto: 'ola m' }, { nota: 'sin texto' }], 3)
  assert.deepEqual(partes, [{ texto: 'Hola', numero: 3, nota: undefined, tono: 'rojo' }, { texto: ' ma' }])
  assert.deepEqual(marcarTexto('', []), [])
})

test('cada marca del carrusel aparece en su campo y las notas siguen la lectura', () => {
  for (const ejemplo of EJEMPLOS) {
    const { notas, nombre, remitente, asunto, mensaje } = marcasDeEjemplo(ejemplo)
    assert.equal(notas.length, ejemplo.marcas.length, ejemplo.id)
    assert.deepEqual(notas.map((nota) => nota.numero), ejemplo.marcas.map((_, indice) => indice + 1), ejemplo.id)
    const direccion = remitente.map((parte) => parte.texto).join('')
    assert.equal(nombre ? `${nombre} <${direccion}>` : direccion, ejemplo.remitente ?? '', ejemplo.id)
    assert.equal(asunto.map((parte) => parte.texto).join(''), ejemplo.asunto ?? '', ejemplo.id)
    assert.equal(mensaje.map((parte) => parte.texto).join(''), ejemplo.mensaje, ejemplo.id)
    for (const nota of notas) assert.ok(nota.nota.length > 3, ejemplo.id)
  }
})

test('las estafas marcan trampas en rojo y el sitio real se marca en verde', () => {
  for (const ejemplo of EJEMPLOS) {
    const tonos = new Set(marcasDeEjemplo(ejemplo).notas.map((nota) => nota.tono))
    assert.deepEqual([...tonos], [ejemplo.esperado === 'verde' ? 'verde' : 'rojo'], ejemplo.id)
  }
})

test('el remitente marcado va primero en la numeración', () => {
  const arca = EJEMPLOS.find((ejemplo) => ejemplo.id === 'arca-deuda')
  const { remitente, notas } = marcasDeEjemplo(arca)
  assert.equal(remitente.find((parte) => parte.numero)?.numero, 1)
  assert.equal(notas[0].nota, 'no es arca.gob.ar')
})

test('partirRemitente separa el nombre de la dirección de un correo', () => {
  assert.deepEqual(partirRemitente('ARCA Fiscalizacion <avisos@arca-notificaciones.com>'), {
    nombre: 'ARCA Fiscalizacion',
    direccion: 'avisos@arca-notificaciones.com',
  })
  assert.deepEqual(partirRemitente('+54 9 11 2345-6789'), { nombre: '', direccion: '+54 9 11 2345-6789' })
  assert.deepEqual(partirRemitente(undefined), { nombre: '', direccion: '' })
})

test('direccionDeBarra saca el https:// y el www. como los esconde el navegador', () => {
  assert.deepEqual(direccionDeBarra([{ texto: 'https://' }, { texto: 'bna-acceso.com', numero: 1 }]), [{ texto: 'bna-acceso.com', numero: 1 }])
  assert.deepEqual(direccionDeBarra([{ texto: 'https://www.' }, { texto: 'x.com', numero: 1 }]), [{ texto: 'x.com', numero: 1 }])
  assert.deepEqual(direccionDeBarra([{ texto: 'http://sitio.com/a' }]), [{ texto: 'sitio.com/a' }])
  const marcada = [{ texto: 'https://a.com', numero: 1 }]
  assert.equal(direccionDeBarra(marcada), marcada)
  assert.deepEqual(direccionDeBarra([]), [])
})
