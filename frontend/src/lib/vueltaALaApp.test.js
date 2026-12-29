import assert from 'node:assert/strict'
import { createHash } from 'node:crypto'
import { readdirSync, readFileSync } from 'node:fs'
import { describe, test } from 'node:test'
import { VERSION_QUE_ABRE_GOOGLE_AFUERA, VUELTA_A_LA_APP } from './altaCuenta.js'
import { SITIO } from './metaPaginas.js'

const raiz = new URL('../../../', import.meta.url)
const leer = (ruta) => readFileSync(new URL(ruta, raiz), 'utf8')
const APK = 'frontend/public/app/'
const JAVA = 'android/app/src/main/java/com/safeguard/app/'
const paquete = leer('android/app/build.gradle.kts').match(/applicationId = "([^"]+)"/)[1]
const pagina = leer(`frontend/public${VUELTA_A_LA_APP}`)

function conLargo(bytes, desde = 0) {
  const fin = desde + 4 + bytes.readUInt32LE(desde)
  return [bytes.subarray(desde + 4, fin), fin]
}

function huellaDeLaFirma(apk) {
  const indice = apk.readUInt32LE(apk.lastIndexOf('PK\x05\x06') + 16)
  const firmas = apk.subarray(indice - Number(apk.readBigUInt64LE(indice - 24)), indice - 24)
  for (let i = 0; i < firmas.length; i += 8 + Number(firmas.readBigUInt64LE(i))) {
    if (firmas.readUInt32LE(i + 8) !== 0x7109871a) continue
    const [firmado] = conLargo(conLargo(conLargo(firmas, i + 12)[0])[0])
    const [certificado] = conLargo(conLargo(firmado, conLargo(firmado)[1])[0])
    return createHash('sha256').update(certificado).digest('hex').toUpperCase().match(/../g).join(':')
  }
  return null
}

describe('volver a la app después de entrar con Google', () => {
  test('la app atiende esa dirección y ninguna otra del sitio', () => {
    const direcciones = [...leer('android/app/src/main/AndroidManifest.xml').matchAll(/<data\s[^>]*android:scheme="https"[^>]*>/g)]
    assert.equal(direcciones.length, 1)
    assert.match(direcciones[0][0], new RegExp(`android:host="${new URL(SITIO).host}"`))
    assert.match(direcciones[0][0], new RegExp(`android:path="${VUELTA_A_LA_APP}"`))
    assert.ok(leer(`${JAVA}Destinos.java`).includes(`VUELTA_DEL_INGRESO = "${VUELTA_A_LA_APP}"`))
  })

  test('la app que abre Google en el navegador se anuncia con esa versión o una más nueva', () => {
    const [, version] = leer(`${JAVA}MainActivity.java`).match(/AGENTE = " SafeGuardApp\/(\d+)"/)
    assert.ok(Number(version) >= VERSION_QUE_ABRE_GOOGLE_AFUERA)
  })

  test('el sitio reconoce a la app por su paquete y por la firma de los APK publicados', () => {
    const [{ relation, target }] = JSON.parse(leer('frontend/public/.well-known/assetlinks.json'))
    assert.deepEqual(relation, ['delegate_permission/common.handle_all_urls'])
    assert.equal(target.package_name, paquete)
    for (const nombre of readdirSync(new URL(APK, raiz)).filter((archivo) => archivo.endsWith('.apk'))) {
      assert.deepEqual(target.sha256_cert_fingerprints, [huellaDeLaFirma(readFileSync(new URL(`${APK}${nombre}`, raiz)))], nombre)
    }
  })

  test('el botón de la página abre solo nuestra app y la página no usa el código', () => {
    assert.ok(pagina.includes(`#Intent;scheme=https;package=${paquete};`))
    assert.doesNotMatch(pagina, /<script[^>]*\ssrc=|supabase|localStorage|fetch\(/)
  })
})
