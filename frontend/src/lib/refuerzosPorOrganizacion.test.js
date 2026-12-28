import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { describe, test } from 'node:test'

const leer = (ruta) => readFileSync(new URL(ruta, import.meta.url), 'utf8')
const MIGRACION = leer('../../../supabase/migrations/20261228150000_refuerzos_por_organizacion.sql')
const PANTALLA = leer('../pages/PanelCampanas.jsx')

const funcion = (nombre) => MIGRACION.match(new RegExp(`function public\\.${nombre}\\([\\s\\S]*?\\n\\$\\$;`))[0]
const columnas = (tabla) =>
  MIGRACION.match(new RegExp(`grant insert \\(([^)]*)\\) on public\\.${tabla} to authenticated;`))[1]
    .split(',')
    .map((columna) => columna.trim())
    .sort()

describe('lo que el navegador puede escribir en las campañas', () => {
  test('la base deja crear una campaña con las columnas que manda la pantalla y ninguna más', () => {
    const [, campana] = PANTALLA.match(/const campana = \{([\s\S]*?)\n {4}\}/)
    const [, resto] = PANTALLA.match(/from\('campanas'\)\.insert\(\{ \.\.\.campana, (\w+): [^}]*\}\)/)
    const claves = [...campana.matchAll(/^ {6}(\w+)/gm)].map(([, clave]) => clave)
    assert.deepEqual([...claves, resto].sort(), columnas('campanas'))
  })

  test('lo mismo con los envíos de esa campaña', () => {
    const [, envio] = PANTALLA.match(/const envios = elegidos\.map\(\(\w+\) => \(\{([\s\S]*?)\n {4}\}\)\)/)
    assert.match(PANTALLA, /from\('eventos_simulacion'\)\.insert\(envios\)/)
    const claves = [...envio.matchAll(/^ {6}(\w+)/gm)].map(([, clave]) => clave)
    assert.deepEqual(claves.sort(), columnas('eventos_simulacion'))
  })

  test('nadie modifica una campaña ni un envío desde el navegador', () => {
    for (const tabla of ['campanas', 'eventos_simulacion']) {
      assert.ok(MIGRACION.includes(`revoke insert, update on public.${tabla} from authenticated;`), tabla)
      assert.doesNotMatch(MIGRACION, new RegExp(`grant[^;]*update[^;]*public\\.${tabla}`), tabla)
    }
  })
})

describe('los refuerzos de una organización no dependen de otra', () => {
  test('el refuerzo se busca entre las campañas de la misma organización', () => {
    const busquedas = funcion('phishguard_programar_refuerzo').split('c.origen_campana_id = p_campana_id').slice(1)
    assert.equal(busquedas.length, 2)
    for (const busqueda of busquedas) assert.match(busqueda.slice(0, 90), /and c\.organizacion_id = v_camp\.organizacion_id/)
  })

  test('un pendiente que no es de una persona se saltea', () => {
    const activar = funcion('phishguard_activar_refuerzos_de')
    assert.match(activar, /e\.id::text = pendiente\.valor/)
    assert.doesNotMatch(activar, /::uuid/)
    assert.match(activar, /jsonb_typeof\(c\.extra->'pendientes'\) = 'array'/)
  })

  test('si falla una organización, sigue con la próxima', () => {
    const [vuelta] = funcion('phishguard_refuerzos_por_mandar').match(/ {2}loop[\s\S]*?end loop;/)
    assert.match(vuelta, /begin\s+perform public\.phishguard_activar_refuerzos_de\(v_org\);\s+exception when others then\s+raise warning/)
  })
})
