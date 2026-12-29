import assert from 'node:assert/strict'
import { readdirSync, readFileSync } from 'node:fs'
import { test } from 'node:test'
import { decidirCaida, erroresParaAvisar, FUNCIONES, funcionArranca, guionDe, listaAlDia, SITIO_VIGILADO, textoErrores } from './vigilancia.js'
import { SITIO } from './metaPaginas.js'

const raiz = new URL('../../../', import.meta.url)

test('vigila todas las funciones del repo y el sitio de verdad', () => {
  const carpetas = readdirSync(new URL('supabase/functions/', raiz), { withFileTypes: true })
    .filter((entrada) => entrada.isDirectory() && !entrada.name.startsWith('_'))
    .map((entrada) => entrada.name)
  assert.deepEqual([...FUNCIONES].sort(), carpetas.sort())
  assert.equal(SITIO_VIGILADO, SITIO)
})

test('encuentra el código de la aplicación en la portada', () => {
  assert.equal(guionDe('<script type="module" crossorigin src="/assets/index-a1.js"></script>'), '/assets/index-a1.js')
  assert.equal(guionDe('<html>Error</html>'), null)
})

test('una función arranca si contesta algo suyo', () => {
  for (const estado of [200, 204, 401, 405]) assert.equal(funcionArranca(estado), true)
  for (const estado of [404, 500, 503, 546]) assert.equal(funcionArranca(estado), false)
})

test('la lista vale un día', () => {
  const ahora = Date.parse('2026-12-29T12:00:00Z')
  assert.equal(listaAlDia([{ visto_en: '2026-12-28T13:00:00Z' }], ahora), true)
  assert.equal(listaAlDia([{ visto_en: '2026-12-28T11:00:00Z' }], ahora), false)
  assert.equal(listaAlDia([], ahora), false)
})

test('abre un solo aviso por caída y lo cierra al volver', () => {
  assert.equal(decidirCaida(['x'], false), 'abrir')
  assert.equal(decidirCaida(['x'], true), 'nada')
  assert.equal(decidirCaida([], true), 'cerrar')
  assert.equal(decidirCaida([], false), 'nada')
})

test('avisa los errores desde su tope', () => {
  assert.deepEqual(erroresParaAvisar({ pantalla: 0, servidor: 1, navegador: 2, tareas: 0 }), [])
  assert.equal(erroresParaAvisar({ pantalla: 1, servidor: 2, navegador: 3, tareas: 1 }).length, 4)
  assert.match(textoErrores(['2 veces']), /errores_app/)
})

test('la base y el navegador usan los mismos tipos y nadie lee la tabla desde la API', () => {
  const sql = readFileSync(new URL('supabase/migrations/20261229120000_avisos_de_errores.sql', raiz), 'utf8')
  for (const tipo of ['pantalla', 'servidor', 'navegador']) assert.ok(sql.includes(`'${tipo}'`))
  assert.match(sql, /revoke all on public\.errores_app from public, anon, authenticated/)
})

test('la base pide que corra la tarea de verdad y nadie más puede pedirlo', () => {
  const sql = readFileSync(new URL('supabase/migrations/20261229150000_vigilar_desde_la_base.sql', raiz), 'utf8')
  const tarea = readFileSync(new URL('.github/workflows/vigilar.yml', raiz), 'utf8')
  assert.ok(sql.includes('/repos/Lucaass89/Safeguard/actions/workflows/vigilar.yml/dispatches'))
  const pedido = JSON.parse(/body := '(.+)'::jsonb/.exec(sql)[1])
  assert.deepEqual(pedido, { ref: 'main', inputs: { prueba: 'false' } })
  assert.match(tarea, /workflow_dispatch:\s+inputs:\s+prueba:/)
  assert.match(sql, /revoke all on function public\.vigilar_disparar\(\) from public, anon, authenticated/)
  assert.doesNotMatch(sql, /github_pat_|ghp_/)
})
