import { separarRemitente } from './pistasMensaje.js'

const TIENDAS = new Set(['TIENDA', 'MERCADOLIBRE'])

const CLAVE = { id: 'clave', etiqueta: 'Clave', tipo: 'password' }
const CONTRASENA = { id: 'clave', etiqueta: 'Contraseña', tipo: 'password' }
const CORREO_EMPRESA = { id: 'usuario', etiqueta: 'Correo de la empresa', tipo: 'text', teclado: 'email' }
const DNI = { id: 'dni', etiqueta: 'DNI', tipo: 'text', teclado: 'numeric' }

const GENERAL = {
  id: 'general',
  marca: 'Tu cuenta',
  firmaElRemitente: true,
  seccion: 'Acceso',
  titulo: 'Ingresá a tu cuenta',
  texto: 'Para seguir, confirmá tus datos.',
  campos: [{ id: 'usuario', etiqueta: 'Usuario o correo', tipo: 'text' }, CONTRASENA],
  boton: 'Ingresar',
}

const PAGINAS = {
  BANCO: {
    id: 'banco',
    marca: 'Home banking',
    firmaElRemitente: true,
    seccion: 'Home banking',
    titulo: 'Ingresá a tu cuenta',
    texto: 'Por seguridad, volvé a validar tus datos para seguir operando.',
    campos: [{ id: 'usuario', etiqueta: 'Usuario', tipo: 'text' }, CLAVE],
    boton: 'Ingresar',
  },
  ORGANISMO: {
    id: 'organismo',
    marca: 'Agencia de Recaudación',
    firmaElRemitente: true,
    seccion: 'Trámites en línea',
    titulo: 'Ingresá con tu clave fiscal',
    texto: 'Confirmá tus datos para seguir con el trámite.',
    campos: [
      { id: 'usuario', etiqueta: 'CUIT o CUIL', tipo: 'text', teclado: 'numeric' },
      { id: 'clave', etiqueta: 'Clave fiscal', tipo: 'password' },
    ],
    boton: 'Ingresar',
  },
  PAQUETE: {
    id: 'envio',
    marca: 'Seguimiento de envíos',
    firmaElRemitente: true,
    seccion: 'Seguimiento',
    titulo: 'Tu envío',
    texto: 'Confirmá tus datos para seguir con la entrega.',
    campos: [
      { id: 'nombre', etiqueta: 'Nombre y apellido', tipo: 'text' },
      DNI,
      { id: 'direccion', etiqueta: 'Dirección de entrega', tipo: 'text' },
    ],
    boton: 'Confirmar',
  },
  COLEGIO: {
    id: 'colegio',
    marca: 'Portal de familias',
    seccion: 'Comunicaciones',
    titulo: 'Ingresá al portal',
    texto: 'Usá los datos de la persona adulta a cargo.',
    campos: [DNI, CLAVE],
    boton: 'Ingresar',
  },
  RRHH: {
    id: 'interno',
    marca: 'Recursos Humanos',
    firmaElRemitente: true,
    seccion: 'Portal interno',
    titulo: 'Ingresá con tu cuenta de la empresa',
    texto: 'La necesitamos para mostrarte tu información.',
    campos: [CORREO_EMPRESA, CONTRASENA],
    boton: 'Ingresar',
  },
  CEO: {
    id: 'pagos',
    marca: 'Pagos a proveedores',
    seccion: 'Autorizaciones',
    titulo: 'Confirmá la transferencia',
    texto: 'Ingresá con tu cuenta de la empresa para autorizarla.',
    campos: [CORREO_EMPRESA, CONTRASENA],
    boton: 'Autorizar',
  },
  AMENAZA_REAL: {
    id: 'ayuda',
    marca: 'Centro de ayuda',
    seccion: 'Reclamos',
    titulo: 'Tenés un reclamo pendiente',
    texto: 'Ingresá a tu cuenta para responderlo antes de que venza.',
    campos: [{ id: 'usuario', etiqueta: 'Correo o celular', tipo: 'text' }, CONTRASENA],
    boton: 'Ingresar',
  },
}

export const MARCA_TIENDA = 'Vitrina'

export function esTienda(categoria) {
  return TIENDAS.has(categoria)
}

function nombreDelRemitente(remitente) {
  const { nombre } = separarRemitente(remitente)
  return /[@/]|\w\.\w/.test(nombre) ? '' : nombre
}

export function paginaTrampa({ categoria, remitente } = {}) {
  const { firmaElRemitente, ...pagina } = PAGINAS[categoria] ?? GENERAL
  const nombre = firmaElRemitente ? nombreDelRemitente(remitente) : ''
  return { ...pagina, marca: nombre || pagina.marca }
}
