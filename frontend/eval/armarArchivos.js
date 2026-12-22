import { Buffer } from 'node:buffer'
import { deflateRawSync, deflateSync } from 'node:zlib'

const codificar = (texto) => new TextEncoder().encode(texto)
export const enBytes = (dato) => (typeof dato === 'string' ? codificar(dato) : dato)

export function unir(...partes) {
  const trozos = partes.map(enBytes)
  const salida = new Uint8Array(trozos.reduce((total, trozo) => total + trozo.length, 0))
  let lugar = 0
  for (const trozo of trozos) {
    salida.set(trozo, lugar)
    lugar += trozo.length
  }
  return salida
}

function numeros(...pares) {
  const salida = new Uint8Array(pares.reduce((total, [, largo]) => total + largo, 0))
  const vista = new DataView(salida.buffer)
  let lugar = 0
  for (const [valor, largo] of pares) {
    if (largo === 1) vista.setUint8(lugar, valor)
    else if (largo === 2) vista.setUint16(lugar, valor, true)
    else vista.setUint32(lugar, valor >>> 0, true)
    lugar += largo
  }
  return salida
}

const TABLA_CRC = Array.from({ length: 256 }, (_, indice) => {
  let valor = indice
  for (let i = 0; i < 8; i += 1) valor = valor & 1 ? (valor >>> 1) ^ 0xedb88320 : valor >>> 1
  return valor >>> 0
})

export function crc32(bytes) {
  let valor = 0xffffffff
  for (const byte of bytes) valor = (valor >>> 8) ^ TABLA_CRC[(valor ^ byte) & 0xff]
  return (valor ^ 0xffffffff) >>> 0
}

export function armarZip(entradas) {
  const cuerpo = []
  const directorio = []
  let lugar = 0
  for (const { nombre, datos = '', cifrada = false, comprimir = true, tamano } of entradas) {
    const originales = enBytes(datos)
    const guardados = comprimir ? new Uint8Array(deflateRawSync(originales)) : originales
    const enNombre = codificar(nombre)
    const comunes = [[(cifrada ? 1 : 0) | 0x800, 2], [comprimir ? 8 : 0, 2], [0, 4], [crc32(originales), 4], [guardados.length, 4], [tamano ?? originales.length, 4], [enNombre.length, 2], [0, 2]]
    const local = unir(numeros([0x04034b50, 4], [20, 2], ...comunes), enNombre, guardados)
    directorio.push(unir(numeros([0x02014b50, 4], [20, 2], [20, 2], ...comunes, [0, 2], [0, 2], [0, 2], [0, 4], [lugar, 4]), enNombre))
    cuerpo.push(local)
    lugar += local.length
  }
  const indice = unir(...directorio)
  return unir(...cuerpo, indice, numeros([0x06054b50, 4], [0, 2], [0, 2], [entradas.length, 2], [entradas.length, 2], [indice.length, 4], [lugar, 4], [0, 2]))
}

export function armarExe({ firmado = false } = {}) {
  const bytes = new Uint8Array(1024)
  const vista = new DataView(bytes.buffer)
  bytes.set(codificar('MZ'), 0)
  vista.setUint32(60, 128, true)
  bytes.set(codificar('PE\0\0'), 128)
  vista.setUint16(132, 0x14c, true)
  vista.setUint16(134, 1, true)
  vista.setUint16(148, 224, true)
  vista.setUint16(150, 0x102, true)
  vista.setUint16(152, 0x10b, true)
  vista.setUint32(244, 16, true)
  if (firmado) {
    vista.setUint32(280, 768, true)
    vista.setUint32(284, 128, true)
  }
  bytes.set(codificar('.text'), 376)
  return bytes
}

export function comprimirVba(texto) {
  const datos = enBytes(texto)
  const trozos = [Uint8Array.of(1)]
  for (let i = 0; i < datos.length; i += 3600) {
    const parte = datos.subarray(i, i + 3600)
    const grupos = []
    for (let j = 0; j < parte.length; j += 8) grupos.push(Uint8Array.of(0), parte.subarray(j, j + 8))
    const junto = unir(...grupos)
    trozos.push(numeros([0xb000 | (junto.length - 1), 2]), junto)
  }
  return unir(...trozos)
}

export function armarOle(entradas) {
  const SECTOR = 512
  const nodos = [{ nombre: 'Root Entry', tipo: 5, hijos: [] }]
  for (const { ruta, datos } of entradas) {
    const partes = ruta.split('/')
    let padre = 0
    partes.forEach((nombre, nivel) => {
      const ultimo = nivel === partes.length - 1
      let indice = nodos[padre].hijos.find((hijo) => nodos[hijo].nombre === nombre)
      if (indice === undefined) {
        indice = nodos.push({ nombre, tipo: ultimo ? 2 : 1, hijos: [], datos: ultimo ? enBytes(datos) : null }) - 1
        nodos[padre].hijos.push(indice)
      }
      padre = indice
    })
  }
  const sectoresDirectorio = Math.ceil(nodos.length / 4)
  const fat = []
  const contenido = []
  const reservar = (bytes) => {
    const cuantos = Math.max(1, Math.ceil(bytes.length / SECTOR))
    const primero = fat.length
    for (let i = 0; i < cuantos; i += 1) {
      fat.push(i === cuantos - 1 ? 0xfffffffe : primero + i + 1)
      const sector = new Uint8Array(SECTOR)
      sector.set(bytes.subarray(i * SECTOR, (i + 1) * SECTOR))
      contenido.push(sector)
    }
    return primero
  }
  reservar(new Uint8Array(sectoresDirectorio * SECTOR))
  for (const nodo of nodos) if (nodo.datos) nodo.primero = reservar(nodo.datos)
  const directorio = new Uint8Array(sectoresDirectorio * SECTOR)
  const vista = new DataView(directorio.buffer)
  nodos.forEach((nodo, indice) => {
    const base = indice * 128
    const nombre = nodo.nombre.slice(0, 31)
    for (let i = 0; i < nombre.length; i += 1) vista.setUint16(base + i * 2, nombre.charCodeAt(i), true)
    vista.setUint16(base + 64, (nombre.length + 1) * 2, true)
    directorio[base + 66] = nodo.tipo
    directorio[base + 67] = 1
    vista.setUint32(base + 68, 0xffffffff, true)
    vista.setUint32(base + 72, 0xffffffff, true)
    vista.setUint32(base + 76, nodo.hijos[0] ?? 0xffffffff, true)
    vista.setUint32(base + 116, nodo.primero ?? (nodo.tipo === 5 ? 0xfffffffe : 0), true)
    vista.setUint32(base + 120, nodo.datos?.length ?? 0, true)
  })
  for (const nodo of nodos) nodo.hijos.forEach((hijo, orden) => vista.setUint32(hijo * 128 + 72, nodo.hijos[orden + 1] ?? 0xffffffff, true))
  for (let i = 0; i < sectoresDirectorio; i += 1) contenido[i] = directorio.subarray(i * SECTOR, (i + 1) * SECTOR)
  let sectoresFat = 1
  while (sectoresFat * 128 < fat.length + sectoresFat) sectoresFat += 1
  const inicioFat = fat.length
  for (let i = 0; i < sectoresFat; i += 1) fat.push(0xfffffffd)
  const tabla = new Uint8Array(sectoresFat * SECTOR).fill(0xff)
  const enTabla = new DataView(tabla.buffer)
  fat.forEach((valor, indice) => enTabla.setUint32(indice * 4, valor, true))
  const cabecera = new Uint8Array(SECTOR)
  const enCabecera = new DataView(cabecera.buffer)
  cabecera.set([0xd0, 0xcf, 0x11, 0xe0, 0xa1, 0xb1, 0x1a, 0xe1])
  enCabecera.setUint16(24, 0x3e, true)
  enCabecera.setUint16(26, 3, true)
  enCabecera.setUint16(28, 0xfffe, true)
  enCabecera.setUint16(30, 9, true)
  enCabecera.setUint16(32, 6, true)
  enCabecera.setUint32(44, sectoresFat, true)
  enCabecera.setUint32(48, 0, true)
  enCabecera.setUint32(56, 1, true)
  enCabecera.setUint32(60, 0xfffffffe, true)
  enCabecera.setUint32(68, 0xfffffffe, true)
  for (let i = 0; i < 109; i += 1) enCabecera.setUint32(76 + i * 4, i < sectoresFat ? inicioFat + i : 0xffffffff, true)
  return unir(cabecera, ...contenido, tabla)
}

export function armarMacros(codigo) {
  return armarOle([
    { ruta: 'VBA/dir', datos: comprimirVba('dir') },
    { ruta: 'VBA/ThisDocument', datos: unir(new Uint8Array(16), comprimirVba(`Attribute VB_Name = "ThisDocument"\r\n${codigo}`)) },
    { ruta: 'PROJECT', datos: 'ID="{00000000-0000-0000-0000-000000000000}"' },
  ])
}

const RECURSOS_ANDROID = [['name', 0x01010003], ['permission', 0x01010006], ['versionName', 0x0101021c], ['label', 0x01010001]]

export function armarManifiesto({ paquete = 'com.ejemplo.app', version = '1.0', permisos = [], servicios = [], acciones = [] } = {}) {
  const textos = RECURSOS_ANDROID.map(([nombre]) => nombre)
  const lugarDe = (texto) => {
    if (!textos.includes(texto)) textos.push(texto)
    return textos.indexOf(texto)
  }
  const elementos = [
    ['manifest', [['package', paquete], ['versionName', version]]],
    ...permisos.map((permiso) => ['uses-permission', [['name', permiso]]]),
    ['application', []],
    ...servicios.map((permiso) => ['service', [['name', '.Servicio'], ['permission', permiso]]]),
    ...acciones.map((accion) => ['action', [['name', accion]]]),
  ].map(([nombre, atributos]) => {
    const cuerpo = unir(
      numeros([0xffffffff, 4], [lugarDe(nombre), 4], [20, 2], [20, 2], [atributos.length, 2], [0, 2], [0, 2], [0, 2]),
      ...atributos.map(([clave, valor]) => numeros([0xffffffff, 4], [lugarDe(clave), 4], [lugarDe(valor), 4], [8, 2], [0, 1], [3, 1], [lugarDe(valor), 4])),
    )
    return unir(numeros([0x0102, 2], [16, 2], [16 + cuerpo.length, 4], [1, 4], [0xffffffff, 4]), cuerpo)
  })
  const escritos = textos.map((texto) => unir(Uint8Array.of(texto.length, codificar(texto).length), texto, Uint8Array.of(0)))
  let lugar = 0
  const lugares = escritos.map((escrito) => {
    const propio = lugar
    lugar += escrito.length
    return [propio, 4]
  })
  const cadenas = unir(...escritos, new Uint8Array((4 - (lugar % 4)) % 4))
  const inicio = 28 + textos.length * 4
  const lista = unir(numeros([1, 2], [28, 2], [inicio + cadenas.length, 4], [textos.length, 4], [0, 4], [0x100, 4], [inicio, 4], [0, 4], ...lugares), cadenas)
  const recursos = numeros([0x0180, 2], [8, 2], [8 + RECURSOS_ANDROID.length * 4, 4], ...RECURSOS_ANDROID.map(([, id]) => [id, 4]))
  const todo = unir(lista, recursos, ...elementos)
  return unir(numeros([3, 2], [8, 2], [8 + todo.length, 4]), todo)
}

export function armarApk(manifiesto = {}, otras = []) {
  return armarZip([{ nombre: 'AndroidManifest.xml', datos: armarManifiesto(manifiesto) }, { nombre: 'classes.dex', datos: 'dex\n035' }, ...otras])
}

const TIPOS_OFFICE = '<?xml version="1.0"?><Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"/>'

export function armarDocx(texto, { macros = null, relaciones = '' } = {}) {
  return armarZip([
    { nombre: '[Content_Types].xml', datos: TIPOS_OFFICE },
    { nombre: 'word/document.xml', datos: `<?xml version="1.0"?><w:document><w:body>${texto.split('\n').map((linea) => `<w:p><w:r><w:t>${linea}</w:t></w:r></w:p>`).join('')}</w:body></w:document>` },
    ...(relaciones ? [{ nombre: 'word/_rels/document.xml.rels', datos: `<Relationships>${relaciones}</Relationships>` }] : []),
    ...(macros === null ? [] : [{ nombre: 'word/vbaProject.bin', datos: armarMacros(macros) }]),
  ])
}

export function armarXlsx(textos = ['Total']) {
  return armarZip([
    { nombre: '[Content_Types].xml', datos: TIPOS_OFFICE },
    { nombre: 'xl/workbook.xml', datos: '<workbook><sheets><sheet name="Hoja1"/></sheets></workbook>' },
    { nombre: 'xl/sharedStrings.xml', datos: `<sst>${textos.map((texto) => `<si><t>${texto}</t></si>`).join('')}</sst>` },
  ])
}

export function armarPdf({ objetos = [], texto = 'Factura', catalogo = '', pagina = '', comprimir = false, cola = '' } = {}) {
  const contenido = codificar(`BT /F1 14 Tf 60 760 Td ${texto.split('\n').map((linea) => `(${linea.replace(/[()\\]/g, '\\$&')}) Tj 0 -20 Td`).join(' ')} ET`)
  const guardado = comprimir ? new Uint8Array(deflateSync(contenido)) : contenido
  const base = [
    `<< /Type /Catalog /Pages 2 0 R ${catalogo} >>`,
    '<< /Type /Pages /Kids [3 0 R] /Count 1 >>',
    `<< /Type /Page /Parent 2 0 R /MediaBox [0 0 595 842] /Contents 4 0 R /Resources << /Font << /F1 5 0 R >> >> ${pagina} >>`,
    unir(`<< /Length ${guardado.length} ${comprimir ? '/Filter /FlateDecode' : ''} >>\nstream\n`, guardado, '\nendstream'),
    '<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>',
    ...objetos,
  ]
  const partes = [codificar('%PDF-1.7\n')]
  const lugares = []
  let largo = partes[0].length
  base.forEach((objeto, indice) => {
    const parte = unir(`${indice + 1} 0 obj\n`, objeto, '\nendobj\n')
    lugares.push(largo)
    partes.push(parte)
    largo += parte.length
  })
  partes.push(codificar(`xref\n0 ${base.length + 1}\n0000000000 65535 f \n${lugares.map((lugar) => `${String(lugar).padStart(10, '0')} 00000 n \n`).join('')}trailer\n<< /Size ${base.length + 1} /Root 1 0 R >>\nstartxref\n${largo}\n%%EOF\n`))
  return unir(...partes, cola)
}

function campoTar(texto, largo) {
  const salida = new Uint8Array(largo)
  salida.set(codificar(texto).subarray(0, largo))
  return salida
}

export function armarTar(entradas) {
  const partes = []
  for (const { nombre, datos } of entradas) {
    const bytes = enBytes(datos)
    const octal = (valor, largo) => campoTar(`${valor.toString(8).padStart(largo - 1, '0')}\0`, largo)
    const cabecera = unir(campoTar(nombre, 100), octal(0o644, 8), octal(0, 8), octal(0, 8), octal(bytes.length, 12), octal(0, 12), campoTar('        ', 8), '0', new Uint8Array(100), 'ustar\0', '00', new Uint8Array(247))
    const suma = cabecera.reduce((total, byte) => total + byte, 0)
    cabecera.set(campoTar(`${suma.toString(8).padStart(6, '0')}\0 `, 8), 148)
    partes.push(cabecera, bytes, new Uint8Array((512 - (bytes.length % 512)) % 512))
  }
  return unir(...partes, new Uint8Array(1024))
}

export function armarIso(entradas) {
  const SECTOR = 2048
  const doble = (valor, largo) => {
    const salida = new Uint8Array(largo * 2)
    const vista = new DataView(salida.buffer)
    if (largo === 4) {
      vista.setUint32(0, valor, true)
      vista.setUint32(4, valor, false)
    } else {
      vista.setUint16(0, valor, true)
      vista.setUint16(2, valor, false)
    }
    return salida
  }
  const ficha = (nombre, sector, largo, carpeta = false) => {
    const bytes = enBytes(nombre)
    const total = 33 + bytes.length + (bytes.length % 2 ? 0 : 1)
    return unir(Uint8Array.of(total, 0), doble(sector, 4), doble(largo, 4), new Uint8Array(7), Uint8Array.of(carpeta ? 2 : 0, 0, 0), doble(1, 2), Uint8Array.of(bytes.length), bytes, new Uint8Array(total - 33 - bytes.length))
  }
  const primerDato = 20
  let sector = primerDato
  const archivos = entradas.map(({ nombre, datos }) => {
    const bytes = enBytes(datos)
    const propio = { nombre: `${nombre};1`, bytes, sector }
    sector += Math.max(1, Math.ceil(bytes.length / SECTOR))
    return propio
  })
  const carpeta = unir(ficha(Uint8Array.of(0), 19, SECTOR, true), ficha(Uint8Array.of(1), 19, SECTOR, true), ...archivos.map((archivo) => ficha(archivo.nombre, archivo.sector, archivo.bytes.length)))
  const salida = new Uint8Array(sector * SECTOR)
  const volumen = 16 * SECTOR
  salida.set(unir(Uint8Array.of(1), 'CD001', Uint8Array.of(1)), volumen)
  salida.set(doble(sector, 4), volumen + 80)
  salida.set(doble(SECTOR, 2), volumen + 128)
  salida.set(ficha(Uint8Array.of(0), 19, SECTOR, true), volumen + 156)
  salida.set(unir(Uint8Array.of(255), 'CD001', Uint8Array.of(1)), 17 * SECTOR)
  salida.set(carpeta, 19 * SECTOR)
  for (const archivo of archivos) salida.set(archivo.bytes, archivo.sector * SECTOR)
  return salida
}

function enVariable(valor) {
  const salida = []
  let resto = valor
  do {
    salida.push((resto & 0x7f) | (resto > 0x7f ? 0x80 : 0))
    resto = Math.floor(resto / 128)
  } while (resto)
  return Uint8Array.from(salida)
}

export function armarRar(entradas, { cifrado = false } = {}) {
  const bloque = (campos, datos = new Uint8Array()) => {
    const cuerpo = unir(...campos)
    const conLargo = unir(enVariable(cuerpo.length), cuerpo)
    return unir(numeros([crc32(conLargo), 4]), conLargo, datos)
  }
  const partes = [Uint8Array.of(0x52, 0x61, 0x72, 0x21, 0x1a, 0x07, 0x01, 0x00), bloque([enVariable(1), enVariable(0), enVariable(0)])]
  for (const { nombre, datos = 'x' } of entradas) {
    const bytes = enBytes(datos)
    const enNombre = codificar(nombre)
    const extra = cifrado ? unir(enVariable(2), enVariable(1), enVariable(0)) : new Uint8Array()
    partes.push(
      bloque(
        [
          enVariable(2), enVariable(cifrado ? 3 : 2), ...(cifrado ? [enVariable(extra.length)] : []), enVariable(bytes.length), enVariable(0),
          enVariable(bytes.length), enVariable(0), enVariable(0), enVariable(0), enVariable(enNombre.length), enNombre, extra,
        ],
        bytes,
      ),
    )
  }
  partes.push(bloque([enVariable(5), enVariable(0), enVariable(0)]))
  return unir(...partes)
}

const enBase64 = (bytes) => Buffer.from(bytes).toString('base64').replace(/.{76}/g, '$&\r\n')

export function armarCorreo({ de, para = 'Ana Prueba <ana@example.com>', responder, asunto, cabeceras = [], html, texto, adjuntos = [], fecha = 'Tue, 01 Dec 2026 10:00:00 -0300' }) {
  const limite = '----=_Parte_1'
  const conTildes = (valor) => valor.replace(/[^\p{ASCII}]+/gu, (parte) => `=?UTF-8?B?${Buffer.from(parte).toString('base64')}?=`)
  const cuerpo = html === undefined ? { tipo: 'text/plain', dato: texto } : { tipo: 'text/html', dato: html }
  const enPartes = [
    `--${limite}\r\nContent-Type: ${cuerpo.tipo}; charset="UTF-8"\r\nContent-Transfer-Encoding: base64\r\n\r\n${enBase64(enBytes(cuerpo.dato ?? ''))}\r\n`,
    ...adjuntos.map(({ nombre, tipo = 'application/octet-stream', datos, cid }) => `--${limite}\r\nContent-Type: ${tipo}; name="${conTildes(nombre)}"\r\nContent-Disposition: ${cid ? 'inline' : 'attachment'}; filename="${conTildes(nombre)}"\r\n${cid ? `Content-ID: <${cid}>\r\n` : ''}Content-Transfer-Encoding: base64\r\n\r\n${enBase64(enBytes(datos))}\r\n`),
  ]
  return [
    ...cabeceras,
    `From: ${conTildes(de)}`,
    `To: ${para}`,
    ...(responder ? [`Reply-To: ${conTildes(responder)}`] : []),
    `Subject: ${conTildes(asunto ?? '')}`,
    `Date: ${fecha}`,
    'MIME-Version: 1.0',
    `Content-Type: multipart/mixed; boundary="${limite}"`,
    '',
    `${enPartes.join('')}--${limite}--\r\n`,
  ].join('\r\n')
}
