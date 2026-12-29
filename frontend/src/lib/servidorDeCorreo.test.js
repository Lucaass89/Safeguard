import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { stripTypeScriptTypes } from 'node:module'
import test from 'node:test'
import { CONTACTO } from './contacto.js'

const funciones = new URL('../../../supabase/functions/', import.meta.url)
const leerFuncion = (ruta) => readFileSync(new URL(ruta, funciones), 'utf8')

const fuente = stripTypeScriptTypes(leerFuncion('_shared/correo.ts').replace(/^import .*$/m, ''))
const { configAvisos, configCorreo, errorCorreo } = await import(
  `data:text/javascript,${encodeURIComponent(fuente)}`
)

const GMAIL = { GMAIL_USER: 'practicas@gmail.com', GMAIL_APP_PASSWORD: 'abcd efgh' }
const PROPIO = { SMTP_HOST: 'smtp.uno.com', SMTP_USER: 'uno', SMTP_PASSWORD: 'x', SMTP_FROM: 'hola@simulaciones.uno.com' }
const AVISOS = {
  AVISOS_SMTP_HOST: 'smtp.dos.com',
  AVISOS_SMTP_USER: 'dos',
  AVISOS_SMTP_PASSWORD: 'y',
  AVISOS_SMTP_FROM: 'avisos@dos.com',
}
const con = (variables) => (nombre) => variables[nombre]

test('sin los secretos nuevos, los avisos salen por el mismo servidor que las simulaciones', () => {
  assert.deepEqual(configAvisos(con(GMAIL)), configCorreo(con(GMAIL)))
  assert.deepEqual(configAvisos(con({ ...GMAIL, ...PROPIO })), configCorreo(con({ ...GMAIL, ...PROPIO })))
  assert.equal(configAvisos(con(GMAIL)).clave, 'abcdefgh')
  assert.equal(configAvisos(con({})), null)
})

test('con su propio servidor, los avisos salen por ahí y las simulaciones no cambian', () => {
  const todo = con({ ...GMAIL, ...AVISOS })
  assert.equal(configAvisos(todo).direccion, 'avisos@dos.com')
  assert.equal(configAvisos(todo).puerto, 465)
  assert.equal(configCorreo(todo).host, 'smtp.gmail.com')
  assert.equal(configCorreo(con(AVISOS)), null)
  assert.equal(configAvisos(con({ ...AVISOS, AVISOS_SMTP_PORT: '2525' })).puerto, 2525)
})

test('si alguien responde un aviso, le llega al equipo', () => {
  assert.equal(configAvisos(con(AVISOS)).respuestas, CONTACTO.correo)
  assert.equal(configAvisos(con(GMAIL)).respuestas, undefined)
  assert.equal(configCorreo(con(PROPIO)).respuestas, undefined)
  assert.match(fuente, /mensaje\.responderA \?\? config\.respuestas \?\? config\.direccion/)
})

test('si al servidor de avisos le falta un dato, los avisos salen por el otro', () => {
  for (const falta of Object.keys(AVISOS)) {
    assert.equal(configAvisos(con({ ...GMAIL, ...AVISOS, [falta]: '' })).host, 'smtp.gmail.com', falta)
  }
})

test('un servidor de simulaciones a medio cargar no vuelve a Gmail', () => {
  assert.equal(configCorreo(con({ ...GMAIL, ...PROPIO, SMTP_PASSWORD: '' })), null)
})

test('si rechazan la clave, el error nombra los secretos que hay que revisar', () => {
  const rechazo = new Error('535 authentication failed')
  assert.match(errorCorreo(rechazo, configAvisos(con(AVISOS))), /AVISOS_SMTP_USER y AVISOS_SMTP_PASSWORD/)
  assert.match(errorCorreo(rechazo, configCorreo(con(PROPIO))), / SMTP_USER y SMTP_PASSWORD/)
  assert.match(errorCorreo(rechazo, configCorreo(con(GMAIL))), /GMAIL_USER/)
})

test('las simulaciones y los kits nunca usan el servidor de avisos', () => {
  const campanas = leerFuncion('phishguard-avisar-campana/index.ts')
  assert.match(campanas, /const correo = configCorreo\(\)/)
  assert.doesNotMatch(campanas, /configAvisos/)
  assert.doesNotMatch(leerFuncion('_shared/envios.ts'), /configAvisos/)

  const diario = leerFuncion('phishguard-diario/index.ts')
  assert.match(diario, /const correo = configCorreo\(\)/)
  assert.match(diario, /mandarPendientes\(servicio, correo,/)
  assert.match(diario, /avisarUnaVez\(campana, correo, async \(para\) => \{\s+for \(const destino of para\) \{\s+await mandarCorreo\(correo,/)
})

test('los avisos y los pedidos de piloto usan el servidor de avisos', () => {
  for (const nombre of ['phishguard-pedir-piloto', 'phishguard-avisar-caida', 'phishguard-avisar-ingreso']) {
    const codigo = leerFuncion(`${nombre}/index.ts`)
    assert.match(codigo, /const correo = configAvisos\(\)/, nombre)
    assert.doesNotMatch(codigo, /configCorreo/, nombre)
  }
})
