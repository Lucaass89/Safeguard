import { leerPedido, textoDelPedido } from './pedidoPiloto.js'
import { leerPersonas } from './precioPhishguard.js'

async function cuerpoDe(error) {
  try {
    return (await error?.context?.json?.()) ?? null
  } catch {
    return null
  }
}

async function respuestaDe(invocar, cuerpo) {
  try {
    const { data, error } = await invocar(cuerpo)
    return error ? await cuerpoDe(error) : data
  } catch {
    return null
  }
}

export async function pedirPiloto(invocar, pedido) {
  const { datos, errores, valido } = leerPedido({ ...pedido, personas: leerPersonas(pedido?.personas) ?? pedido?.personas })
  if (!valido) return { estado: 'revisar', datos, errores }

  const cuerpo = await respuestaDe(invocar, { ...datos, sitio: pedido?.sitio ?? '' })
  if (cuerpo?.ok) return { estado: 'mandado', datos, errores: {} }
  if (cuerpo?.errores) return { estado: 'revisar', datos, errores: cuerpo.errores }
  return {
    estado: 'fallo',
    datos,
    errores: {},
    texto:
      cuerpo?.motivo === 'limite'
        ? 'Ya llegaron varios pedidos desde tu conexión, así que este no salió.'
        : 'No pudimos mandar tu pedido.',
  }
}

export function completarConLaCuenta(pedido, cuenta) {
  return { ...pedido, nombre: pedido.nombre || cuenta.nombre, correo: pedido.correo || cuenta.correo }
}

export function pedidoPorMensaje(datos) {
  return `Hola, quiero pedir un piloto de PhishGuard.\n\n${textoDelPedido(datos)}`
}
