import assert from 'node:assert/strict'
import { describe, test } from 'node:test'
import { unir } from '../../eval/armarArchivos.js'
import { delEditorViejo, ecuacionConTrampa } from './ecuaciones.js'

const CABECERA = Uint8Array.of(0x1c, 0, 0, 0, 2, 0, 0xd5, 0xc1, 0x40, 0, 0, 0, 0, 0, 0, 0, 0x98, 0xf0, 0x5b, 0, 0x94, 0xa8, 0x5b, 0, 0, 0, 0, 0)
const ecuacion = (...partes) => unir(CABECERA, Uint8Array.of(3, 1, 1, 3, 0x0a), ...partes)
const letra = (nombre) => unir(Uint8Array.of(8, 0x81, 0), nombre, Uint8Array.of(0))
const RELLENO = Uint8Array.from({ length: 80 }, (_, i) => 0x90 + (i % 40))

describe('ecuacionConTrampa', () => {
  test('una fórmula común de un trabajo de matemática no marca nada', () => {
    const comun = ecuacion(letra('Times New Roman'), Uint8Array.of(2, 0x83, 0x78, 0, 2, 0x86, 0x3d, 0, 2, 0x88, 0x32, 0, 0))
    assert.equal(ecuacionConTrampa(comun), false)
  })

  test('los renglones de una fórmula escrita en TeX no son una carpeta compartida', () => {
    assert.equal(ecuacionConTrampa(ecuacion(letra('Symbol'), '\\begin{array} a & b \\\\ c & d \\\\ \\end{array}', Uint8Array.of(0))), false)
  })

  test('un nombre de letra que no entra en ningún lado es la falla conocida', () => {
    assert.equal(ecuacionConTrampa(ecuacion(letra(RELLENO))), true)
    assert.equal(ecuacionConTrampa(ecuacion(Uint8Array.of(8, 0x81, 0), RELLENO)), true)
  })

  test('una orden escrita adentro también', () => {
    for (const orden of ['cmd /c calc', 'mshta http://example.com/a', '\\\\servidor\\a.exe', '%temp%\\a', 'WinExec']) {
      assert.equal(ecuacionConTrampa(ecuacion(letra('Symbol'), orden, Uint8Array.of(0))), true, orden)
    }
  })

  test('vacía o cortada no falla', () => {
    for (const largo of [0, 5, 28, 31]) assert.equal(ecuacionConTrampa(CABECERA.subarray(0, largo)), false, `${largo}`)
  })
})

test('delEditorViejo reconoce de qué programa es el objeto', () => {
  const sello = Uint8Array.of(2, 0xce, 2, 0, 0, 0, 0, 0, 0xc0, 0, 0, 0, 0, 0, 0, 0x46)
  assert.equal(delEditorViejo(unir('antes', sello, 'después')), true)
  assert.equal(delEditorViejo(unir('antes', sello.subarray(0, 8), 'después')), false)
})
