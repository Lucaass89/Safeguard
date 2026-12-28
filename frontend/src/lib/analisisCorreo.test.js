import assert from 'node:assert/strict'
import { describe, test } from 'node:test'
import { armarCorreo, armarExe, armarZip } from '../../eval/armarArchivos.js'
import { ADJUNTOS_LEIDOS, analizarCorreo, enlacesQueMienten, remitenteParaConsultar } from './analisisCorreo.js'
import { consejoDe } from './consejos.js'
import { leerCorreo } from './correoMime.js'
import { leerHtml } from './htmlCorreo.js'

const ids = (resultado) => resultado.senales.filter((senal) => senal.puntos > 0).map((senal) => senal.id)
const correo = (datos) => armarCorreo({ de: 'Ana Prueba <ana@example.com>', asunto: 'Hola', html: '<p>Hola</p>', ...datos })

describe('analizarCorreo', () => {
  test('vacío no da resultado', () => {
    assert.equal(analizarCorreo('  '), null)
    assert.equal(analizarCorreo(new Uint8Array()), null)
  })

  test('un correo de trabajo común', () => {
    const resultado = analizarCorreo(correo({ asunto: 'Reunión del jueves', html: '<p>Hola, ¿te sirve el jueves a las 10? Te paso el orden del día.</p>' }))
    assert.equal(resultado.nivel, 'verde')
    assert.equal(resultado.contenido, 'correo')
    assert.equal(resultado.correo.de.email, 'ana@example.com')
  })

  test('un enlace que muestra una dirección y va a otra', () => {
    const resultado = analizarCorreo(correo({ html: '<p>Entrá a <a href="https://robo.example.net/x">https://www.galicia.ar</a> para ver tu resumen</p>' }))
    assert.equal(resultado.nivel, 'rojo')
    assert.ok(ids(resultado).includes('cor_enlace_mentiroso'))
    assert.match(resultado.motivos.join(' '), /muestra galicia\.ar, pero el enlace va a robo\.example\.net/)
  })

  test('un formulario adentro del correo que pide la clave', () => {
    const resultado = analizarCorreo(correo({ html: '<form action="https://junta.example.net/x"><input type="password" name="clave"><input type="submit" value="Entrar"></form>' }))
    assert.equal(resultado.nivel, 'rojo')
    assert.ok(resultado.pide.includes('clave'))
  })

  test('un adjunto que es un programa, aunque diga ser una factura', () => {
    const resultado = analizarCorreo(correo({ asunto: 'Factura', html: '<p>Te adjunto la factura</p>', adjuntos: [{ nombre: 'factura.pdf', tipo: 'application/pdf', datos: armarExe() }] }))
    assert.equal(resultado.nivel, 'rojo')
    assert.match(resultado.motivos.join(' '), /Adjunto «factura\.pdf»/)
    assert.deepEqual(resultado.correo.adjuntos.map((adjunto) => adjunto.nivel), ['rojo'])
  })

  test('un zip con clave y la clave escrita al lado', () => {
    const cerrado = armarZip([{ nombre: 'factura.pdf', datos: 'xxxxxxxxxxxxxxxx', cifrada: true, comprimir: false }])
    const resultado = analizarCorreo(correo({ html: '<p>Te mando la factura. La contraseña del archivo es: 1234</p>', adjuntos: [{ nombre: 'factura.zip', datos: cerrado }] }))
    assert.ok(ids(resultado).includes('cor_clave_del_archivo'))
    assert.equal(resultado.nivel, 'rojo')
  })

  test('un QR que te hacen escanear con el celular', () => {
    const resultado = analizarCorreo(correo({ html: '<p>Escaneá el código QR con tu celular para validar tu acceso</p>' }), { codigos: [{ texto: 'https://acceso.example.net/v' }] })
    assert.ok(ids(resultado).includes('cor_qr'))
    assert.ok(resultado.enlaces.some((enlace) => enlace.host === 'acceso.example.net'))
  })

  test('un QR que entrega la cuenta de WhatsApp da rojo aunque el texto sea amable', () => {
    const resultado = analizarCorreo(correo({ html: '<p>Hola, votá por mi sobrina escaneando este código. ¡Gracias!</p>' }), { codigos: [{ texto: '2@AbCdEfGhIjKlMnOpQrStUvWxYz0123456789+/AbCdEfGh==,QWERTYuiopASDFGHjklzxcvbnm1234567890+/ABCDEF=,ZXCVBNMasdfghjklqwertyuiop0987654321+/ABCDEF=,1' }] })
    assert.ok(ids(resultado).includes('cor_qr_acceso'))
    assert.equal(resultado.nivel, 'rojo')
    assert.match(resultado.motivos.join(' '), /conecta tu cuenta de WhatsApp con otro aparato/)
  })

  test('un correo adentro de otro correo también se lee', () => {
    const interno = correo({ de: 'Banco Galicia <x@robo.example.net>', html: '<p>Ingresá tu clave en <a href="https://robo.example.net">www.galicia.ar</a></p>' })
    const resultado = analizarCorreo(correo({ html: '<p>Mirá lo que me llegó</p>', adjuntos: [{ nombre: 'aviso.eml', tipo: 'message/octet-stream', datos: interno }] }))
    assert.ok(ids(resultado).includes('cor_adentro'))
    assert.equal(resultado.nivel, 'rojo')
  })

  test('un correo común adentro de otro no asusta', () => {
    const interno = correo({ asunto: 'Reunión', html: '<p>Hola, ¿te sirve el jueves a las 10?</p>' })
    const resultado = analizarCorreo(correo({ html: '<p>Te reenvío lo de la reunión</p>', adjuntos: [{ nombre: 'reunion.eml', tipo: 'message/octet-stream', datos: interno }] }))
    assert.equal(resultado.nivel, 'verde')
  })

  test('un adjunto que no se pudo mirar no deja el correo en verde, y dice cuál es', () => {
    const SIETE = Uint8Array.of(0x37, 0x7a, 0xbc, 0xaf, 0x27, 0x1c, 0, 4, 1, 2, 3)
    const cerrados = {
      'fotos.7z': SIETE,
      'fotos.zip': armarZip([{ nombre: 'cosas.7z', datos: SIETE }]),
      'resumen.pdf': new TextEncoder().encode('%PDF-1.4\nnada que se pueda leer'),
    }
    for (const [nombre, datos] of Object.entries(cerrados)) {
      const resultado = analizarCorreo(correo({ html: '<p>Te paso las fotos del cumple</p>', adjuntos: [{ nombre, datos }] }))
      assert.equal(resultado.nivel, 'gris', nombre)
      assert.ok(resultado.senales.some((senal) => senal.id === 'cor_adjunto_cerrado'), nombre)
      assert.ok(resultado.motivos.join(' ').includes(`«${nombre}»`), nombre)
    }
  })

  test('si trae más adjuntos de los que se miran, lo avisa', () => {
    const adjuntos = Array.from({ length: ADJUNTOS_LEIDOS + 1 }, (_, i) => ({ nombre: `nota${i}.txt`, tipo: 'text/plain', datos: 'hola' }))
    const resultado = analizarCorreo(correo({ html: '<p>Te paso las notas</p>', adjuntos }))
    assert.equal(resultado.nivel, 'gris')
    assert.match(resultado.motivos.join(' '), /demasiados adjuntos/)
    assert.equal(analizarCorreo(correo({ html: '<p>Te paso las notas</p>', adjuntos: adjuntos.slice(1) })).nivel, 'verde')
  })

  test('si es tan largo que no se llegó a leer, no da verde y dice qué hacer', () => {
    const largo = '<p>Un renglón de la charla que venimos teniendo hace meses.</p>'.repeat(70_000)
    const resultado = analizarCorreo(correo({ html: largo }))
    assert.equal(resultado.nivel, 'gris')
    assert.ok(resultado.motivos.includes('Es tan largo que no lo pudimos leer entero.'))
    assert.match(consejoDe(resultado), /pegalo en SafeLink/)
  })

  test('el botón de darse de baja no se confunde con una rebaja', () => {
    const deBaja = (html) => analizarCorreo(correo({ html })).enlaces.map((enlace) => Boolean(enlace.deBaja))
    assert.deepEqual(deBaja('<a href="https://envios.example.net/u?id=1">Darme de baja</a>'), [true])
    assert.deepEqual(deBaja('<a href="https://otro.example.org/unsubscribe?id=1">acá</a>'), [true])
    assert.deepEqual(deBaja('<a href="https://tienda.example.com/rebajas">Ver las rebajas</a>'), [false])
    assert.deepEqual(deBaja('<a href="https://tienda.example.com/precios-de-baja-temporada">Ver los precios</a>'), [false])
  })

  test('mira los enlaces que vienen al final de un correo con muchos', () => {
    const comunes = Array.from({ length: 60 }, (_, i) => `<a href="https://sitio-comun${i}.com.ar/nota">Nota ${i}</a>`).join(' ')
    const resultado = analizarCorreo(correo({ html: `<p>Las notas de la semana</p>${comunes} <a href="http://galicia-validar.xyz/login">Otra</a>` }))
    assert.equal(resultado.nivel, 'rojo')
    assert.equal(resultado.enlaces[0].host, 'galicia-validar.xyz')
  })

  test('un enlace que se completa con la base del correo o que viene sin https', () => {
    for (const html of ['<base href="http://galicia-validar.xyz/"><a href="login">Ver</a>', '<a href="//galicia-validar.xyz/login">Ver</a>', '<map name="m"><area href="http://galicia-validar.xyz/login"></map>']) {
      const resultado = analizarCorreo(correo({ html: `<p>Te paso lo que me pediste</p>${html}` }))
      assert.equal(resultado.nivel, 'rojo', html)
    }
  })

  test('un cobro que hace llamar a un teléfono', () => {
    const resultado = analizarCorreo(correo({ de: 'Facturación <facturas.pagos44@gmail.com>', asunto: 'Compra aprobada', html: '<p>Se aprobó la compra por $ 480.000. Si no reconocés esta compra, llamá al 0800-555-0199 para cancelar.</p>' }))
    assert.ok(ids(resultado).includes('cor_llamada'))
  })
})

test('enlacesQueMienten entiende los servicios de envíos y la misma marca', () => {
  const mirar = (html, opciones) => enlacesQueMienten(leerHtml(html).enlaces, opciones).map(({ visible, real, deEnvios }) => ({ visible, real, deEnvios }))
  assert.deepEqual(mirar('<a href="https://a.example.net">www.banco.example.com</a>'), [{ visible: 'banco.example.com', real: 'a.example.net', deEnvios: false }])
  assert.deepEqual(mirar('<a href="https://u1.ct.sendgrid.net/ls/x">www.tienda.example.com</a>'), [{ visible: 'tienda.example.com', real: 'u1.ct.sendgrid.net', deEnvios: true }])
  assert.deepEqual(mirar('<a href="https://www.example.com/a">example.com</a><a href="https://a.example.net">Ver más</a><a href="mailto:a@example.com">a@example.com</a>'), [])
})

test('remitenteParaConsultar elige qué dominio preguntarle al servidor', () => {
  const de = (quien) => remitenteParaConsultar(leerCorreo(`From: ${quien}\nSubject: x\n\nhola`))
  assert.equal(de('A <a@mail.sitio-raro.com>'), 'sitio-raro.com')
  assert.equal(de('A <a@gmail.com>'), null)
  assert.equal(de('A <a@anses.gob.ar>'), null)
  assert.equal(remitenteParaConsultar(leerCorreo('From: A <a@sitio-raro.com>\n\nhola'), [{ host: 'otro.com' }, { host: 'www.sitio-raro.com' }]), null)
})
