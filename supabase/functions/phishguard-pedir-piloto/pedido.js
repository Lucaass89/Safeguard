export const DIAS_DE_PILOTO = 60
export const PERSONAS_DE_PILOTO = 50

export const TIPOS_DE_PEDIDO = [
  ['pyme', 'Una empresa o PyME'],
  ['educativa', 'Un colegio o instituto'],
  ['otra', 'Otra organización'],
]

export const PEDIDO_VACIO = {
  organizacion: '',
  tipo: '',
  personas: '',
  nombre: '',
  correo: '',
  telefono: '',
  mensaje: '',
}

const LARGO_MENSAJE = 800
const CORREO = /^[a-z0-9._%+-]+@[a-z0-9-]+(\.[a-z0-9-]+)*\.[a-z]{2,}$/
const TELEFONO = /^[0-9+()\- ]{6,25}$/

function texto(valor) {
  return String(valor ?? '').replace(/[\s\p{Cc}]+/gu, ' ').trim()
}

export function leerPedido(entrada) {
  const datos = {
    organizacion: texto(entrada?.organizacion),
    tipo: texto(entrada?.tipo),
    personas: Number(/^\d{1,5}$/.test(texto(entrada?.personas)) ? texto(entrada.personas) : 0),
    nombre: texto(entrada?.nombre),
    correo: texto(entrada?.correo).toLowerCase(),
    telefono: texto(entrada?.telefono),
    mensaje: texto(entrada?.mensaje),
  }
  const errores = {}

  if (datos.organizacion.length < 2 || datos.organizacion.length > 120) {
    errores.organizacion = 'Escribí el nombre de tu organización.'
  }
  if (!TIPOS_DE_PEDIDO.some(([clave]) => clave === datos.tipo)) {
    errores.tipo = 'Elegí qué tipo de organización es.'
  }
  if (datos.personas < 1 || datos.personas > 10000) {
    errores.personas = 'Escribí cuántas personas son, con un número.'
  }
  if (datos.nombre.length < 2 || datos.nombre.length > 120) {
    errores.nombre = 'Escribí tu nombre y apellido.'
  }
  if (!CORREO.test(datos.correo) || datos.correo.length > 254) {
    errores.correo = 'Escribí un correo válido, por ejemplo nombre@empresa.com.'
  }
  if (datos.telefono && !TELEFONO.test(datos.telefono)) {
    errores.telefono = 'El teléfono solo puede tener números, espacios, +, - y paréntesis.'
  }
  if (datos.mensaje.length > LARGO_MENSAJE) {
    errores.mensaje = `El mensaje puede tener hasta ${LARGO_MENSAJE} caracteres.`
  }

  return { datos, errores, valido: Object.keys(errores).length === 0 }
}

export function lineasDelPedido(datos) {
  const tipo = TIPOS_DE_PEDIDO.find(([clave]) => clave === datos.tipo)?.[1] ?? ''
  return [
    ['Organización', datos.organizacion],
    ['Qué es', tipo],
    ['Personas', String(datos.personas || '')],
    ['Nombre', datos.nombre],
    ['Correo', datos.correo],
    ['Teléfono', datos.telefono],
    ['Mensaje', datos.mensaje],
  ].filter(([, valor]) => valor)
}

export function textoDelPedido(datos) {
  return lineasDelPedido(datos)
    .map(([rotulo, valor]) => `${rotulo}: ${valor}`)
    .join('\n')
}
