import assert from 'node:assert/strict'
import { describe, test } from 'node:test'
import { analizar } from './analisis.js'
import { paginaConCodigo, vinculoDe } from './codigosDeAcceso.js'

const WHATSAPP = '2@H8f3kd9sLqPz7mVxR2tYbN4wE6uJ1oA5cG0iKhTnQrUvWxYz,abc123def456ghi789==,jkl012mno345pqr6==,stu901vwx234yz=='

describe('códigos que conectan una cuenta con otro aparato', () => {
  test('reconoce los de WhatsApp, Telegram, Signal, Discord y Steam', () => {
    const casos = {
      WhatsApp: [WHATSAPP, `${WHATSAPP},1`, 'https://wa.me/settings/linked_devices#2@abc,def'],
      Telegram: ['tg://login?token=AQJxabc', 'https://t.me/login/12345'],
      Signal: ['sgnl://linkdevice?uuid=a&pub_key=b'],
      Discord: ['https://discord.com/ra/AbCdEf123456', 'https://ptb.discord.com/ra/AbCdEf123456'],
      Steam: ['https://s.team/q/1/1234567890'],
    }
    for (const [app, valores] of Object.entries(casos)) {
      for (const valor of valores) assert.equal(vinculoDe(valor)?.app, app, valor)
    }
  })

  test('no confunde un chat, una invitación ni una página común de la misma app', () => {
    for (const valor of [
      'https://wa.me/5491122334455',
      'https://web.whatsapp.com/',
      'https://t.me/canal_oficial',
      'https://discord.gg/abc123',
      'https://discord.com/channels/1/2',
      'https://s.team/chat/abc',
      'https://otro.example.com/settings/linked_devices',
      'https://discord.com.example.net/ra/AbC',
      '2@hola',
      'ana@ejemplo.com',
      '',
      null,
    ]) {
      assert.equal(vinculoDe(valor), null, String(valor))
    }
  })

  test('explica qué pierde la persona y cómo cerrarlo', () => {
    assert.match(vinculoDe(WHATSAPP).texto, /leer tus chats y escribir en tu nombre/)
    assert.match(vinculoDe('https://s.team/q/1/2').texto, /usar tu cuenta/)
    assert.match(vinculoDe(WHATSAPP).consejo, /dispositivos vinculados/)
  })
})

describe('páginas para conectar un aparato con un código', () => {
  test('reconoce las de Microsoft y GitHub', () => {
    for (const valor of [
      'https://microsoft.com/devicelogin',
      'https://www.microsoft.com/devicelogin/',
      'https://aka.ms/devicelogin',
      'https://login.microsoftonline.com/common/oauth2/deviceauth',
    ]) {
      assert.equal(paginaConCodigo(valor)?.app, 'Microsoft', valor)
    }
    assert.equal(paginaConCodigo('https://github.com/login/device')?.app, 'GitHub')
  })

  test('no toca otras páginas de esas empresas', () => {
    for (const valor of ['https://www.microsoft.com/es-ar/', 'https://github.com/login', 'https://login.live.com/', 'sin dirección']) {
      assert.equal(paginaConCodigo(valor), null, valor)
    }
  })
})

describe('en el detector de enlaces', () => {
  test('un enlace que conecta tu cuenta da rojo aunque el sitio sea el oficial', () => {
    for (const valor of ['https://discord.com/ra/AbCdEf123456', 'https://s.team/q/1/1234567890', 'https://wa.me/settings/linked_devices#2@abc,def']) {
      const resultado = analizar(valor)
      assert.equal(resultado.nivel, 'rojo', valor)
      assert.ok(resultado.senales.some((senal) => senal.id === 'vincula_cuenta'), valor)
    }
  })

  test('la página para poner un código da amarillo', () => {
    assert.equal(analizar('https://microsoft.com/devicelogin').nivel, 'amarillo')
    assert.equal(analizar('https://github.com/login/device').nivel, 'amarillo')
  })

  test('el resto de esos sitios sigue igual', () => {
    assert.equal(analizar('https://discord.com/channels/1/2').nivel, 'verde')
    assert.equal(analizar('https://www.microsoft.com/es-ar/').nivel, 'verde')
    assert.equal(analizar('https://github.com/login').nivel, 'verde')
  })
})
