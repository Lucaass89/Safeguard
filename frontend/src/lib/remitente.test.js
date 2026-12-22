import assert from 'node:assert/strict'
import { describe, test } from 'node:test'
import { leerCorreo } from './correoMime.js'
import { areaDelNombre, esCuentaPersonal, esRemitenteOficial, leerRemitente, remitenteEsMarca } from './remitente.js'

const CONTROL = { bien: 'dkim=pass; spf=pass; dmarc=pass (p=REJECT)', mal: 'dkim=none; spf=fail; dmarc=fail (p=REJECT)' }
const correo = (de, { control = null, responder = null } = {}) =>
  leerCorreo([`From: ${de}`, ...(responder ? [`Reply-To: ${responder}`] : []), ...(control ? [`Authentication-Results: x; ${CONTROL[control] ?? control}`] : []), 'Subject: Aviso', '', 'Hola'].join('\n'))
const ids = (leido) => leido.senales.map((senal) => senal.id)

describe('leerRemitente', () => {
  test('un nombre de marca con una dirección que no es suya', () => {
    const leido = leerRemitente(correo('Banco Galicia <avisos@clientes-seguros.example.net>'))
    assert.deepEqual(ids(leido), ['cor_marca_ajena'])
    assert.match(leido.senales[0].texto, /Galicia/)
  })

  test('el banco de verdad, comprobado', () => {
    const leido = leerRemitente(correo('Banco Galicia <avisos@galicia.ar>', { control: 'bien' }))
    assert.deepEqual(ids(leido), [])
    assert.equal(leido.verificado, true)
    assert.equal(leido.oficial, true)
  })

  test('alguien que falsifica la dirección del banco', () => {
    assert.deepEqual(ids(leerRemitente(correo('Banco Galicia <avisos@galicia.ar>', { control: 'mal' }))), ['cor_dmarc'])
  })

  test('sin los controles, avisa que la dirección se puede falsificar', () => {
    assert.equal(leerRemitente(correo('Banco Galicia <avisos@galicia.ar>')).notas[0].id, 'cor_sin_control')
  })

  test('una cuenta gratuita que dice ser un área o una marca', () => {
    assert.deepEqual(ids(leerRemitente(correo('Soporte Técnico <ayuda.tecnica22@gmail.com>'))), ['cor_area_personal'])
    assert.deepEqual(ids(leerRemitente(correo('Avisos <mercadopago.soporte@gmail.com>'))), ['cor_marca_personal'])
    assert.deepEqual(ids(leerRemitente(correo('Ana Prueba <ana.prueba@gmail.com>'))), [])
  })

  test('el nombre muestra otra dirección', () => {
    assert.deepEqual(ids(leerRemitente(correo('"rrhh@miempresa.example.com" <x@otro.example.net>'))), ['cor_otra_direccion'])
  })

  test('una dirección que imita a la de una marca', () => {
    assert.ok(ids(leerRemitente(correo('Avisos <no-reply@mercadopago-verificar.com>'))).includes('cor_dominio_parecido'))
  })

  test('la respuesta va a otra cuenta', () => {
    assert.deepEqual(ids(leerRemitente(correo('Compras <compras@miempresa.example.com>', { responder: 'compras.miempresa@gmail.com' }))), ['cor_responde_otro'])
  })

  test('un dominio creado hace poco', () => {
    const leido = leerRemitente(correo('Avisos <a@nuevo-sitio.com>'), { dominio: 'nuevo-sitio.com', edad_dias: 3 })
    assert.ok(ids(leido).includes('cor_dominio_nuevo'))
    assert.match(leido.senales.at(-1).texto, /hace 3 días/)
    assert.deepEqual(ids(leerRemitente(correo('Avisos <a@nuevo-sitio.com>'), { dominio: 'otro.com', edad_dias: 3 })), [])
  })

  test('si no se ve quién escribe, lo dice', () => {
    const leido = leerRemitente(leerCorreo('Tu cuenta fue bloqueada'))
    assert.deepEqual(ids(leido), [])
    assert.equal(leido.notas[0].id, 'cor_sin_remitente')
  })
})

test('cuentas personales y oficiales', () => {
  assert.equal(esCuentaPersonal('GMAIL.com'), true)
  assert.equal(esCuentaPersonal('galicia.ar'), false)
  assert.equal(esRemitenteOficial('anses.gob.ar'), true)
  assert.equal(esRemitenteOficial('facebookmail.com'), true)
  assert.equal(esRemitenteOficial('gmail.com'), false)
  assert.equal(remitenteEsMarca('facebookmail.com', 'facebook'), true)
  assert.equal(remitenteEsMarca('gmail.com', 'google'), false)
})

test('areaDelNombre', () => {
  assert.equal(areaDelNombre('Mesa de Ayuda'), 'un área de soporte')
  assert.equal(areaDelNombre('Juzgado Civil 4'), 'un organismo público')
  assert.equal(areaDelNombre('Ana Prueba'), null)
})
