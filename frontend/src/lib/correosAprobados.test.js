import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { describe, test } from 'node:test'
import { aprobadosDe, aprobadoUnoPorUno, estaAprobado, noSePuedeSumar, pedidoDeAprobacion } from './correosAprobados.js'
import { mensajeDeError } from './mensajeDeError.js'

const leer = (ruta) => readFileSync(new URL(ruta, import.meta.url), 'utf8')
const MIGRACION = leer('../../../supabase/migrations/20261228180000_dominios_aprobados.sql')
const PANTALLA = leer('../pages/PanelEmpresa.jsx')
const APROBADOS = { dominios: ['empresa.com.ar'], correos: ['juan@gmail.com'] }

const cuerpo = (nombre) => MIGRACION.match(new RegExp(`function public\\.${nombre}[\\s\\S]*?\\n\\$\\$;`))[0]
const palabras = (texto) => [...texto.matchAll(/'([^']+)'/g)].map(([, palabra]) => palabra)
const columnas = (permiso) => {
  const [, lista] = MIGRACION.match(new RegExp(`${permiso} \\(([^)]*)\\)[^;]* on public\\.empleados to authenticated;`))
  return lista.split(',').map((columna) => columna.trim()).sort()
}

describe('a quién puede sumar una organización', () => {
  test('a su dominio y a las direcciones aprobadas una por una', () => {
    for (const correo of ['ana@empresa.com.ar', 'ANA@Empresa.com.ar', 'juan@gmail.com', 'Juan@Gmail.com']) {
      assert.equal(estaAprobado(correo, APROBADOS), true, correo)
    }
  })

  test('a nadie más, aunque el dominio se parezca', () => {
    for (const correo of ['ana@gmail.com', 'ana@otra.com', 'ana@ventas.empresa.com.ar', 'ana@miempresa.com.ar', 'ana@empresa.com.ar.otra.com', 'empresa.com', '']) {
      assert.equal(estaAprobado(correo, APROBADOS), false, correo)
    }
    assert.equal(estaAprobado('ana@empresa.com.ar', { dominios: [], correos: [] }), false)
  })

  test('si la base todavía no lo dice, no frena nada en el navegador', () => {
    for (const organizacion of [null, {}, { dominios_aprobados: null, correos_aprobados: null }]) {
      assert.equal(aprobadosDe(organizacion), null)
    }
    assert.equal(estaAprobado('ana@otra.com', null), true)
    assert.deepEqual(aprobadosDe({ dominios_aprobados: ['empresa.com.ar'], correos_aprobados: ['juan@gmail.com'] }), APROBADOS)
  })

  test('avisa al quitar solo a quien hay que volver a aprobar', () => {
    assert.equal(aprobadoUnoPorUno('juan@gmail.com', APROBADOS), true)
    assert.equal(aprobadoUnoPorUno('ana@empresa.com.ar', { ...APROBADOS, correos: ['ana@empresa.com.ar'] }), false)
    assert.equal(aprobadoUnoPorUno('ana@otra.com', APROBADOS), false)
    assert.equal(aprobadoUnoPorUno('juan@gmail.com', null), false)
  })
})

describe('el pedido para aprobar un correo', () => {
  const QUIEN = { empresa: 'Taller & Cía', cuenta: 'ana@taller.com' }
  const cuerpo = (enlace) => new URL(enlace).searchParams.get('body').replaceAll('\r\n', '\n')

  test('dice qué empresa es, lista las direcciones sin repetir y con qué cuenta se administra', () => {
    const enlace = pedidoDeAprobacion(QUIEN, ['a@otra.com', 'b@otra.com', 'a@otra.com'])
    assert.equal(new URL(enlace).searchParams.get('subject'), 'Aprobar correos para Taller & Cía')
    assert.equal(
      cuerpo(enlace),
      'Hola, somos Taller & Cía. Queremos sumar a PhishGuard a personas con estos correos:\n\na@otra.com\nb@otra.com\n\nAdministra la cuenta: ana@taller.com',
    )
  })

  test('sin direcciones deja lugar para escribir el dominio, y con muchas no se hace eterno', () => {
    assert.match(cuerpo(pedidoDeAprobacion(QUIEN)), /personas con correos de:\n\n\nAdministra la cuenta: ana@taller\.com$/)
    const muchas = Array.from({ length: 400 }, (_, i) => `persona.con.nombre.largo.${i}@otra-empresa.com.ar`)
    assert.match(cuerpo(pedidoDeAprobacion(QUIEN, muchas)), /\ny 370 más\.\n/)
    assert.ok(pedidoDeAprobacion(QUIEN, muchas).length < 2000)
  })
})

describe('la base cumple lo mismo que muestra el panel', () => {
  test('rechaza con el mismo mensaje, y el panel lo muestra tal cual', () => {
    assert.ok(MIGRACION.includes(`'${noSePuedeSumar('%s')}'`))
    const [, codigo] = MIGRACION.match(/function public\.empleados_correo_aprobado[\s\S]*?errcode = '(\w+)'/)
    assert.equal(mensajeDeError({ code: codigo, message: 'No podemos sumar a x.' }, 'otro'), 'No podemos sumar a x.')
  })

  test('mira el correo al cargar a alguien, al cambiarlo y al volver a activarlo', () => {
    assert.match(MIGRACION, /before insert or update of email, organizacion_id, estado on public\.empleados\s+for each row\s+execute function public\.empleados_correo_aprobado\(\)/)
  })

  test('desde el navegador se escriben solo las columnas que manda la pantalla', () => {
    assert.ok(MIGRACION.includes('revoke insert, update on public.empleados from authenticated;'))
    assert.match(PANTALLA, /\.insert\(\{ organizacion_id: organizacion\.id, \.\.\.revision\.persona \}\)/)
    const [, persona] = leer('./csvPersonas.js').match(/return \{ persona: \{([^}]*)\}, error: null \}/)
    const claves = [...persona.matchAll(/(\w+):/g)].map(([, clave]) => clave)
    assert.deepEqual([...claves, 'organizacion_id'].sort(), columnas('grant insert'))
    const cambios = [...PANTALLA.matchAll(/from\('empleados'\)\.update\(\{ (\w+) \}\)/g)].map(([, columna]) => columna)
    assert.deepEqual(cambios, columnas('update'))
  })

  test('al quitar a alguien o borrar su cuenta, su dirección no queda entre las aprobadas', () => {
    for (const tabla of ['empleados', 'usuarios_admin']) {
      assert.match(MIGRACION, new RegExp(`after delete on public\\.${tabla}\\s+for each row\\s+execute function public\\.phishguard_olvidar_correo\\(\\)`))
    }
  })

  test('el tope del día cuenta lo que salió: lo que el servidor de correo no mandó se devuelve', () => {
    const clave = "'phishguard-envios:' || "
    assert.ok(cuerpo('phishguard_tomar_envio').includes(`limite_pasar(${clave}`))
    assert.ok(cuerpo('phishguard_soltar_envios').includes(`returning ${clave}`))
    assert.match(cuerpo('phishguard_soltar_envios'), /delete from public\.limites_uso/)
  })

  test('nadie puede aprobarse a sí mismo', () => {
    assert.doesNotMatch(MIGRACION, /grant[^;]*on public\.organizaciones/)
    const [soloEquipo] = MIGRACION.match(/foreach f in array array\[[\s\S]*?end loop;/)
    assert.match(soloEquipo, /revoke all on function %s from public, anon, authenticated/)
    for (const nombre of ['aprobar_correos', 'quitar_correos', 'habilitar_piloto', 'aprobados_de', 'tomar_envio']) {
      assert.ok(soloEquipo.includes(`public.phishguard_${nombre}(`), nombre)
    }
  })

  test('habilitar un piloto no aprueba ningún dominio que el equipo no haya escrito', () => {
    const piloto = cuerpo('phishguard_habilitar_piloto')
    assert.deepEqual(piloto.match(/v_dominio .*:=.*/g), ["v_dominio text := nullif(btrim(coalesce(p_dominio, '')), '');"])
    assert.ok(piloto.includes('phishguard_aprobar_correos(v_correo, variadic array_remove(array[v_correo, v_dominio], null))'))
    assert.match(piloto, /Todavía no puede cargar a su equipo\. Aprobá el dominio de la organización, si lo usa solo ella/)
  })

  test('un proveedor de correo personal no se puede aprobar como dominio', () => {
    const [, primeras, enteros] = MIGRACION.match(/split_part\(d, '\.', 1\) not in \(([^)]*)\)\s+and d not in \(([^)]*)\)/)
    const [, personales] = leer('./remitente.js').match(/const PERSONALES = new Set\(\[([^\]]*)\]\)/)
    assert.ok(palabras(personales).length > 30)
    for (const dominio of palabras(personales)) {
      assert.ok(palabras(primeras).includes(dominio.split('.')[0]) || palabras(enteros).includes(dominio), dominio)
    }
  })
})
