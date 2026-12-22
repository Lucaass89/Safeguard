import { crudoParaVer } from './qrContenido.js'
import { inicialDe } from './vistaPrevia.js'

const FALTA = /^(?:No figura|Sin |No viene)/

function montoLegible(monto) {
  const [, moneda, numero, sufijo = ''] = String(monto).match(/^(\D*?)\s*(\d+(?:\.\d+)?)\s*(\D.*)?$/) ?? []
  if (!numero) return monto
  const valor = Number(numero)
  const decimales = /\.\d*[1-9]/.test(numero) ? Math.min(8, Math.max(2, numero.split('.')[1].length)) : 0
  return [moneda, valor.toLocaleString('es-AR', { minimumFractionDigits: decimales, maximumFractionDigits: decimales }), sufijo].filter(Boolean).join(' ')
}

export function enGrupos(numero, de = 4) {
  return String(numero).replace(new RegExp(`(.{${de}})(?=.)`, 'g'), '$1 ')
}

const VISTAS = {
  wifi: (dato) => ({ red: dato('Red'), seguridad: dato('Seguridad').split(' (')[0], abierta: dato('Seguridad').startsWith('Abierta'), usa: ['Red', 'Seguridad'] }),
  pago: (dato) => {
    const cuenta = dato('CBU') || dato('CVU')
    if (!dato('Receptor') && !dato('Moneda')) return { cuenta: enGrupos(cuenta), que: dato('CBU') ? 'CBU' : 'CVU', usa: ['CBU', 'CVU'] }
    if (dato('Moneda')) return { monto: montoLegible(dato('Monto')) || null, receptor: dato('A nombre de') || null, red: dato('Moneda'), cripto: true, usa: ['Moneda', 'Monto', 'A nombre de'] }
    const monto = dato('Monto')
    const receptor = dato('Receptor')
    return { monto: FALTA.test(monto) ? null : montoLegible(monto), receptor: FALTA.test(receptor) ? null : receptor, red: dato('Red de cobro'), usa: ['Receptor', 'Monto', 'Red de cobro'] }
  },
  sms: (dato) => ({ numero: dato('Número'), texto: FALTA.test(dato('Mensaje')) ? '' : dato('Mensaje'), usa: ['Número', 'Mensaje'] }),
  telefono: (dato) => ({ numero: dato('Número') || dato('Marca'), desvia: Boolean(dato('Marca')), usa: ['Número', 'Marca'] }),
  correo: (dato) => ({ para: dato('Para'), asunto: dato('Asunto'), texto: dato('Texto'), usa: ['Para', 'Asunto', 'Texto'] }),
  contacto: (dato) => ({ nombre: dato('Nombre'), empresa: dato('Empresa'), inicial: inicialDe(dato('Nombre')), usa: ['Nombre', 'Empresa'] }),
  ubicacion: (dato) => ({ lugar: dato('Lugar'), coordenadas: dato('Coordenadas'), usa: ['Lugar', 'Coordenadas'] }),
  evento: (dato, leido) => ({
    nombre: dato('Evento'),
    dia: leido.fecha ? String(leido.fecha.getDate()) : '',
    mes: leido.fecha ? leido.fecha.toLocaleDateString('es-AR', { month: 'short' }).replace('.', '') : '',
    usa: ['Evento'],
  }),
  texto: (_, leido) => ({ texto: leido.crudo.trim(), usa: [] }),
  app: (dato) => ({ app: dato('App') || dato('Abre'), usa: ['App', 'Abre'] }),
  llave: (dato) => ({ servicio: FALTA.test(dato('Servicio')) ? '' : dato('Servicio'), usa: ['Servicio'] }),
  vincula: (_, leido) => ({ app: leido.app, usa: ['Cuenta', 'La abre en', 'Conecta'] }),
}

export function vistaDeQr(leido) {
  const dato = (clave) => String(leido.datos.find(([nombre]) => nombre === clave)?.[1] ?? '')
  const { usa = [], ...campos } = VISTAS[leido.tipo]?.(dato, leido) ?? {}
  return { tipo: leido.tipo, ...campos, resto: leido.datos.filter(([nombre]) => !usa.includes(nombre)) }
}

const RESUMEN = {
  wifi: ({ red }) => red,
  pago: ({ cuenta, que, monto, receptor, red }) => (cuenta ? `${que} ${cuenta}` : [monto, receptor && `a ${receptor}`].filter(Boolean).join(' ') || red),
  sms: ({ numero }) => `Para ${numero}`,
  telefono: ({ numero }) => numero,
  correo: ({ para }) => para,
  contacto: ({ nombre }) => nombre,
  ubicacion: ({ lugar, coordenadas }) => lugar || coordenadas,
  evento: ({ nombre }) => nombre,
  llave: ({ servicio }) => servicio,
  vincula: ({ app }) => app,
}

export function resumenDeQr(leido) {
  return RESUMEN[leido.tipo]?.(vistaDeQr(leido)) || crudoParaVer(leido.crudo).slice(0, 160)
}

export function conSentido(leido, resultado) {
  if (leido.tipo === 'web') return Boolean(resultado)
  if (leido.tipo !== 'texto') return Boolean(leido.nivel)
  return Boolean(resultado) && (resultado.nivel === 'rojo' || resultado.nivel === 'amarillo' || Boolean(resultado.enlaces?.length))
}
