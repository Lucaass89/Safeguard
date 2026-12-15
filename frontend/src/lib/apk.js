export const APK_POR_DEFECTO = '/app/safeguard-1.8.apk'

export function archivoApk(datos) {
  const archivo = datos?.archivo
  if (typeof archivo !== 'string') return APK_POR_DEFECTO
  if (!/^\/app\/[\w.-]+\.apk$/.test(archivo)) return APK_POR_DEFECTO
  return archivo
}
