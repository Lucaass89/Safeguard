export const CLAVE_RECARGA = 'sg-recarga-por-trozo'
export const ESPERA_RECARGA = 15_000

const FALLOS_DE_CARGA = [
  /failed to fetch dynamically imported module/i,
  /error loading dynamically imported module/i,
  /importing a module script failed/i,
  /unable to preload css/i,
  /expected a javascript(?:-or-wasm)? module script/i,
  /loading (?:css )?chunk \S+ failed/i,
]

export function esFalloDeCarga(error) {
  if (!error) return false
  const texto = typeof error === 'string' ? error : `${error.name ?? ''} ${error.message ?? ''}`
  return FALLOS_DE_CARGA.some((patron) => patron.test(texto))
}

function almacenDeLaPestana() {
  try {
    return window.sessionStorage
  } catch {
    return null
  }
}

export function entornoDelNavegador() {
  return { almacen: almacenDeLaPestana(), ahora: () => Date.now(), recargar: () => window.location.reload() }
}

export function conRecarga(importar, entorno = entornoDelNavegador()) {
  return () =>
    importar().catch((error) => {
      const { almacen, ahora, recargar } = entorno
      if (!esFalloDeCarga(error) || !almacen) throw error
      const momento = ahora()
      let ultima
      try {
        ultima = Number(almacen.getItem(CLAVE_RECARGA)) || 0
      } catch {
        throw error
      }
      if (momento - ultima < ESPERA_RECARGA) throw error
      try {
        almacen.setItem(CLAVE_RECARGA, String(momento))
      } catch {
        throw error
      }
      recargar()
      return new Promise(() => {})
    })
}

export function exportado(importar, nombre) {
  return () => importar().then((modulo) => ({ default: modulo[nombre] }))
}
