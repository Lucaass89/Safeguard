import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { describe, test } from 'node:test'
import {
  VERSION_QUE_ABRE_GOOGLE_AFUERA,
  YA_EXISTE,
  cuentaYaExiste,
  errorDeVuelta,
  puedeReenviar,
  resultadoAlta,
  traducirError,
  vueltaDeConfirmar,
  vueltaDeGoogle,
} from './altaCuenta.js'

describe('resultadoAlta', () => {
  test('con sesión entra directo', () => {
    assert.deepEqual(resultadoAlta({ session: {}, user: { identities: [{}] } }, 'a@b.com'), { tipo: 'entrar' })
  })

  test('un correo que ya tenía cuenta no promete un correo', () => {
    const data = { session: null, user: { id: 'x', identities: [] } }
    assert.equal(cuentaYaExiste(data), true)
    assert.deepEqual(resultadoAlta(data, 'a@b.com'), { tipo: 'error', texto: YA_EXISTE })
  })

  test('una cuenta nueva avisa que mandamos el correo', () => {
    const resultado = resultadoAlta({ session: null, user: { id: 'x', identities: [{ provider: 'email' }] } }, 'a@b.com')
    assert.equal(resultado.tipo, 'enviado')
    assert.match(resultado.texto, /a@b\.com/)
    assert.match(resultado.texto, /spam/)
  })

  test('sin datos del usuario no dice que ya existe', () => {
    assert.equal(cuentaYaExiste({ user: null }), false)
  })
})

describe('al tocar el enlace del correo de confirmación', () => {
  const pantalla = readFileSync(new URL('../pages/Ingresar.jsx', import.meta.url), 'utf8')

  test('vuelve a Ingresar con un aviso que la pantalla conoce', () => {
    const vuelta = new URL(vueltaDeConfirmar('https://safeguard-ar.vercel.app'))
    assert.equal(vuelta.origin, 'https://safeguard-ar.vercel.app')
    assert.equal(vuelta.pathname, '/ingresar')
    assert.match(pantalla, new RegExp(`\\n  ${vuelta.searchParams.get('aviso')}: '[^']*contraseña`))
  })

  test('lo llevan el primer correo y el que se manda de nuevo', () => {
    for (const pedido of ['signUp', 'resend']) {
      const [llamada] = pantalla.match(new RegExp(`auth\\.${pedido}\\([\\s\\S]*?\\}\\)`))
      assert.ok(llamada.includes('emailRedirectTo: vueltaDeConfirmar(window.location.origin)'), pedido)
    }
  })

  test('si el enlace venció, se lee el error y no que ya está confirmado', () => {
    const vencido = `${vueltaDeConfirmar('')}&error=access_denied&error_code=otp_expired`
    assert.match(errorDeVuelta(vencido.slice(vencido.indexOf('?'))), /venció o ya se usó/)
    assert.match(pantalla, /avisoPedido = errorAlLlegar \? null : params\.get\('aviso'\)/)
  })
})

describe('errorDeVuelta', () => {
  test('un enlace vencido del correo se explica en castellano', () => {
    const hash = '#error=access_denied&error_code=otp_expired&error_description=Email+link+is+invalid+or+has+expired'
    assert.match(errorDeVuelta('', hash), /venció o ya se usó/)
  })

  test('cancelar con Google dice qué hacer', () => {
    assert.match(errorDeVuelta('?error=access_denied&error_description=The+user+denied+access'), /Google/)
  })

  test('cualquier otro error también sale en castellano', () => {
    const texto = errorDeVuelta('?error=server_error&error_code=unexpected_failure&error_description=Unable+to+exchange+external+code')
    assert.match(texto, /Probá de nuevo/)
    assert.doesNotMatch(texto, /Unable|unexpected/)
    assert.match(errorDeVuelta('?error_description=Something+odd'), /Probá de nuevo/)
  })

  test('si volvió con un código y no se abrió la cuenta, lo dice', () => {
    assert.match(errorDeVuelta('?code=abc-123'), /No pudimos terminar/)
    assert.equal(errorDeVuelta('?aviso=confirmado&code=abc-123'), null)
  })

  test('sin error no dice nada', () => {
    assert.equal(errorDeVuelta('?volver=%2Fpanel', ''), null)
    assert.equal(errorDeVuelta('', '#access_token=abc&type=signup'), null)
    assert.equal(errorDeVuelta(), null)
  })
})

describe('vueltaDeGoogle', () => {
  const SITIO = 'https://safeguard-ar.vercel.app'

  test('la web y las versiones de la app que lo abren adentro vuelven a Ingresar', () => {
    for (const version of [undefined, 0, VERSION_QUE_ABRE_GOOGLE_AFUERA - 1]) assert.equal(vueltaDeGoogle(SITIO, version), `${SITIO}/ingresar`)
  })

  test('las que lo abren en el navegador vuelven por la página que abre la app', () => {
    for (const version of [VERSION_QUE_ABRE_GOOGLE_AFUERA, VERSION_QUE_ABRE_GOOGLE_AFUERA + 5]) {
      assert.equal(vueltaDeGoogle(SITIO, version), `${SITIO}/app/volver.html`)
    }
  })
})

describe('traducirError', () => {
  test('traduce por código', () => {
    assert.match(traducirError({ code: 'email_address_invalid', message: 'Email address "x@y.com" is invalid' }), /bien escrita/)
    assert.match(traducirError({ code: 'over_email_send_rate_limit', message: 'email rate limit exceeded' }), /una hora/)
    assert.equal(traducirError({ code: 'user_already_exists', message: 'User already registered' }), YA_EXISTE)
  })

  test('traduce por mensaje si no hay código', () => {
    assert.equal(traducirError({ message: 'Invalid login credentials' }), 'El correo o la contraseña no coinciden.')
  })

  test('nunca deja un mensaje en inglés', () => {
    assert.equal(traducirError({ message: 'Something odd' }), 'No pudimos completar el pedido. Probá de nuevo en un rato.')
    assert.match(traducirError({ status: 429, message: 'Too many' }), /muchos intentos/)
    assert.equal(traducirError(null), null)
  })

  test('ofrece reenviar solo si falta confirmar', () => {
    assert.equal(puedeReenviar({ code: 'email_not_confirmed' }), true)
    assert.equal(puedeReenviar({ message: 'Email not confirmed' }), true)
    assert.equal(puedeReenviar({ code: 'invalid_credentials' }), false)
  })
})
