import { lector } from './zip.js'

const ID_NOMBRE = 0x01010003
const ID_PERMISO = 0x01010006
const ID_VERSION = 0x0101021c
const ID_ETIQUETA = 0x01010001

function textosDe(bytes, leer, lugar) {
  const cuantos = Math.min(leer.u32(lugar + 8), 20_000)
  const utf8 = Boolean(leer.u32(lugar + 16) & 0x100)
  const inicio = lugar + leer.u32(lugar + 20)
  const tabla = lugar + leer.u16(lugar + 2)
  const textos = []
  for (let i = 0; i < cuantos; i += 1) {
    let donde = inicio + leer.u32(tabla + i * 4)
    if (utf8) {
      if (leer.u8(donde) & 0x80) donde += 1
      donde += 1
      let largo = leer.u8(donde)
      donde += 1
      if (largo & 0x80) {
        largo = ((largo & 0x7f) << 8) | leer.u8(donde)
        donde += 1
      }
      textos.push(new TextDecoder('utf-8').decode(bytes.subarray(donde, donde + largo)))
    } else {
      let largo = leer.u16(donde)
      donde += 2
      if (largo & 0x8000) {
        largo = ((largo & 0x7fff) << 16) | leer.u16(donde)
        donde += 2
      }
      textos.push(new TextDecoder('utf-16le').decode(bytes.subarray(donde, donde + Math.min(largo, 4000) * 2)))
    }
  }
  return textos
}

export function leerManifiesto(bytes) {
  const leer = lector(bytes)
  if (leer.u16(0) !== 3) return null
  let textos = []
  let recursos = []
  const elementos = []
  let lugar = leer.u16(2)
  let conTextos = false
  while (lugar + 8 <= bytes.length && elementos.length < 20_000) {
    const tipo = leer.u16(lugar)
    const largo = leer.u32(lugar + 4)
    if (largo < 8) break
    if (tipo === 1 && !conTextos) {
      textos = textosDe(bytes, leer, lugar)
      conTextos = true
    }
    if (tipo === 0x0180) recursos = Array.from({ length: Math.min(5000, (largo - 8) / 4) }, (_, i) => leer.u32(lugar + 8 + i * 4))
    if (tipo === 0x0102) {
      const cuerpo = lugar + leer.u16(lugar + 2)
      const inicio = cuerpo + leer.u16(cuerpo + 8)
      const paso = leer.u16(cuerpo + 10) || 20
      const cuantos = Math.min(leer.u16(cuerpo + 12), 200)
      const atributos = []
      for (let i = 0; i < cuantos; i += 1) {
        const donde = inicio + i * paso
        const nombre = leer.u32(donde + 4)
        const crudo = leer.u32(donde + 8)
        const clase = leer.u8(donde + 15)
        const dato = leer.u32(donde + 16)
        atributos.push({ nombre: textos[nombre] ?? '', recurso: recursos[nombre] ?? 0, valor: clase === 3 ? (textos[dato] ?? textos[crudo] ?? '') : (textos[crudo] ?? '') })
      }
      elementos.push({ nombre: textos[leer.u32(cuerpo + 4)] ?? '', atributos })
    }
    lugar += largo
  }
  if (!elementos.length) return null
  const valor = (elemento, recurso, nombre) => elemento?.atributos.find((atributo) => atributo.recurso === recurso || (!atributo.recurso && atributo.nombre === nombre))?.valor ?? ''
  const todos = (nombre) => elementos.filter((elemento) => elemento.nombre === nombre)
  const principal = todos('manifest')[0]
  return {
    paquete: principal?.atributos.find((atributo) => atributo.nombre === 'package')?.valor ?? '',
    version: valor(principal, ID_VERSION, 'versionName'),
    etiqueta: valor(todos('application')[0], ID_ETIQUETA, 'label'),
    permisos: [...new Set(elementos.filter((elemento) => /^uses-permission/.test(elemento.nombre)).map((elemento) => valor(elemento, ID_NOMBRE, 'name')).filter(Boolean))],
    servicios: [...new Set(elementos.filter((elemento) => ['service', 'receiver'].includes(elemento.nombre)).map((elemento) => valor(elemento, ID_PERMISO, 'permission')).filter(Boolean))],
    acciones: [...new Set(todos('action').map((elemento) => valor(elemento, ID_NOMBRE, 'name')).filter(Boolean))],
  }
}

const PODERES = [
  {
    id: 'accesibilidad',
    peso: 45,
    texto: 'Pide el permiso de accesibilidad: puede leer tu pantalla y tocar por vos, por ejemplo adentro de la app del banco.',
    si: ({ servicios }) => servicios.includes('android.permission.BIND_ACCESSIBILITY_SERVICE'),
  },
  {
    id: 'sms',
    peso: 30,
    texto: 'Puede leer tus SMS, donde te llegan los códigos para entrar a tus cuentas.',
    si: ({ permisos, acciones }) => permisos.some((permiso) => /\.(?:READ_SMS|RECEIVE_SMS)$/.test(permiso)) || acciones.includes('android.provider.Telephony.SMS_RECEIVED'),
  },
  {
    id: 'encima',
    peso: 20,
    texto: 'Puede mostrar ventanas encima de otras apps, como una pantalla falsa de tu banco.',
    si: ({ permisos }) => permisos.includes('android.permission.SYSTEM_ALERT_WINDOW'),
  },
  {
    id: 'administrador',
    peso: 25,
    texto: 'Puede quedar como administradora del celular: bloquearlo o impedir que la desinstales.',
    si: ({ servicios }) => servicios.includes('android.permission.BIND_DEVICE_ADMIN'),
  },
  {
    id: 'notificaciones',
    peso: 20,
    texto: 'Puede leer todas tus notificaciones, también las que traen códigos.',
    si: ({ servicios }) => servicios.includes('android.permission.BIND_NOTIFICATION_LISTENER_SERVICE'),
  },
  {
    id: 'instala',
    peso: 20,
    texto: 'Puede instalar otras apps en tu celular.',
    si: ({ permisos }) => permisos.includes('android.permission.REQUEST_INSTALL_PACKAGES'),
  },
]

export function poderesDe(manifiesto) {
  if (!manifiesto) return []
  return PODERES.filter((poder) => poder.si(manifiesto)).map(({ id, peso, texto }) => ({ id, peso, texto }))
}
