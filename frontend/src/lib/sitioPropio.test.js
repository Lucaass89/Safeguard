import assert from 'node:assert/strict'
import { describe, test } from 'node:test'
import { analizar, combinarConEnriquecimiento, esPaginaPropia, esSitioPropio } from './analisis.js'
import { analizarCorreo } from './analisisCorreo.js'
import { analizarWhatsapp } from './analisisWhatsapp.js'
import { veredictoDe } from './veredicto.js'

describe('el sitio de SafeGuard', () => {
  for (const entrada of [
    'https://safeguard-ar.vercel.app',
    'https://safeguard-ar.vercel.app/panel/perfil',
    'https://safeguardd.vercel.app/personas',
  ]) {
    test(`${entrada} da verde y Seguro`, () => {
      const resultado = analizar(entrada)
      assert.equal(resultado.nivel, 'verde')
      assert.equal(resultado.plataforma, null)
      assert.equal(veredictoDe(resultado).clave, 'seguro')
      assert.ok(!resultado.motivos.some((motivo) => motivo.includes('el contenido lo creó otra persona')))
    })
  }

  test('sigue en verde después de consultar el servidor', () => {
    const final = combinarConEnriquecimiento(analizar('https://safeguard-ar.vercel.app/panel/perfil'), {
      destino: 'https://safeguard-ar.vercel.app/panel/perfil',
      dominio: 'safeguard-ar.vercel.app',
      edad_dias: 20,
      cert_dias: 5,
    })
    assert.equal(final.nivel, 'verde')
    assert.equal(veredictoDe(final).clave, 'seguro')
  })

  test('una página ajena en Vercel con un nombre parecido no es Seguro', () => {
    for (const entrada of ['https://safeguard-pagos.vercel.app/login', 'https://safeguard-ar-login.vercel.app', 'https://otro.safeguard-ar.vercel.app']) {
      const resultado = analizar(entrada)
      assert.notEqual(veredictoDe(resultado).clave, 'seguro', entrada)
    }
  })

  test('esSitioPropio reconoce solo las dos direcciones exactas', () => {
    assert.equal(esSitioPropio('safeguard-ar.vercel.app'), true)
    assert.equal(esSitioPropio('SAFEGUARDD.vercel.app'), true)
    assert.equal(esSitioPropio('www.safeguard-ar.vercel.app'), false)
    assert.equal(esSitioPropio('safeguard-pagos.vercel.app'), false)
    assert.equal(esSitioPropio('vercel.app'), false)
  })

  test('el aviso de ingreso de SafeGuard por correo da verde', () => {
    const resultado = analizarCorreo(
      'From: SafeGuard <saafeguardd@gmail.com>\nSubject: Entraron a tu cuenta desde un dispositivo nuevo\n\nSi no fuiste vos, cambiá la contraseña ya desde https://safeguard-ar.vercel.app/panel/perfil.',
    )
    assert.equal(resultado.nivel, 'verde')
  })
})

describe('las prácticas de PhishGuard', () => {
  const PRACTICA = 'https://safeguard-ar.vercel.app/simulacion/3f9a1c2e7b'
  const abierta = { destino: PRACTICA, cadena: [PRACTICA], dominio: 'safeguard-ar.vercel.app', estado: 200 }

  test('el enlace de una práctica no sale como el sitio de SafeGuard', () => {
    for (const entrada of [
      PRACTICA,
      'https://safeguardd.vercel.app/simulacion/3f9a1c2e7b',
      'https://safeguard-ar.vercel.app/simulacion',
      'https://safeguard-ar.vercel.app/SIMULACION/3f9a1c2e7b?origen=mail',
      'https://safeguard-ar.vercel.app/%73imulacion/3f9a1c2e7b',
    ]) {
      const resultado = analizar(entrada)
      assert.equal(resultado.nivel, 'gris', entrada)
      assert.equal(veredictoDe(resultado).clave, 'sin_verificar', entrada)
      assert.equal(esPaginaPropia(entrada), false, entrada)
    }
  })

  test('tampoco después de abrirla en el servidor ni cuando llega acortada', () => {
    assert.equal(combinarConEnriquecimiento(analizar(PRACTICA), abierta).nivel, 'gris')
    const acortada = combinarConEnriquecimiento(analizar('https://bit.ly/3xYzAbc'), { ...abierta, cadena: ['https://bit.ly/3xYzAbc', PRACTICA] })
    assert.equal(acortada.nivel, 'gris')
    assert.equal(veredictoDe(acortada).clave, 'sin_verificar')
  })

  test('si la página pide la clave, sube de color como cualquier otra', () => {
    const final = combinarConEnriquecimiento(analizar(PRACTICA), { ...abierta, formulario_clave: true })
    assert.ok(['amarillo', 'rojo'].includes(final.nivel), final.nivel)
  })

  test('el mensaje trampa se marca igual que el de una estafa de verdad', () => {
    const mensajes = [
      'Banco Aurora: tu clave de home banking vence hoy a las 18. Renovala acá para no quedar sin acceso: ',
      'Tu paquete no se pudo entregar. Pagá $2.490 de aduana en 24 hs o vuelve al centro: ',
      'La cuota de marzo figura impaga. Para evitar el recargo, pagala hoy con este enlace: ',
    ]
    for (const mensaje of mensajes) {
      const practica = analizarWhatsapp(`${mensaje}${PRACTICA}`)
      assert.ok(['amarillo', 'rojo'].includes(practica.nivel), `${mensaje}${practica.nivel}`)
      assert.equal(practica.nivel, analizarWhatsapp(`${mensaje}https://otra-pagina.vercel.app/ver/3f9a1c2e7b`).nivel)
    }
  })

  test('el resto del sitio sigue siendo propio, también lo que ve quien no cayó', () => {
    for (const entrada of [
      'https://safeguard-ar.vercel.app/bien/3f9a1c2e7b',
      'https://safeguard-ar.vercel.app/simulaciones',
      'https://safeguardd.vercel.app/guia',
    ]) {
      assert.equal(esPaginaPropia(entrada), true, entrada)
      assert.equal(veredictoDe(analizar(entrada)).clave, 'seguro', entrada)
    }
    assert.equal(esPaginaPropia('https://otra-pagina.vercel.app/personas'), false)
    assert.equal(esPaginaPropia('esto no es una dirección'), false)
  })
})
