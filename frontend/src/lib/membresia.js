const NADA = { rol: null, organizacionId: null, unicoAdmin: null }

function almacenDeSesion() {
  try {
    return globalThis.sessionStorage ?? null
  } catch {
    return null
  }
}

export function esAdministrador(rol) {
  return typeof rol === 'string' && rol.toLowerCase().startsWith('admin')
}

export function leerPertenencia(id, almacen = almacenDeSesion()) {
  if (!id) return null
  try {
    const valor = almacen?.getItem(`sg-acceso:${id}`)
    if (valor === '1') return true
    if (valor === '0') return false
    return null
  } catch {
    return null
  }
}

export function guardarPertenencia(id, pertenece, almacen = almacenDeSesion()) {
  try {
    almacen?.setItem(`sg-acceso:${id}`, pertenece ? '1' : '0')
  } catch {
    void 0
  }
}

let ultima = null

export function recordarMembresia(leida) {
  if (leida?.datos) ultima = leida
}

export function membresiaRecordada(id = ultima?.id) {
  return ultima && ultima.id === id ? ultima : null
}

export function olvidarMembresia() {
  ultima = null
}

export function membresiaDe(fila, administradores = null) {
  if (!fila) return { pertenece: false, rol: null, organizacionId: null, unicoAdmin: false }
  return {
    pertenece: true,
    rol: fila.rol ?? null,
    organizacionId: fila.organizacion_id ?? null,
    unicoAdmin: esAdministrador(fila.rol) ? (administradores === null ? null : administradores === 1) : false,
  }
}

export function vistaDeMembresia({ id = null, cargandoSesion = false, estado = null, pertenece = null } = {}) {
  if (!id) return { cargando: cargandoSesion, fallo: false, pertenece: null, ...NADA }
  const propio = estado?.id === id ? estado : null
  if (propio?.datos) return { cargando: cargandoSesion, fallo: false, ...propio.datos }
  const fallo = propio?.fallo === true
  return { cargando: cargandoSesion || !fallo, fallo, pertenece, ...NADA }
}
