import assert from 'node:assert/strict'
import { describe, test } from 'node:test'
import { analizar, combinarConEnriquecimiento, esSitioPropio } from './analisis.js'
import { analizarCorreo } from './analisisCorreo.js'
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
