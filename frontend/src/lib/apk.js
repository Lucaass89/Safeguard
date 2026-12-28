export const APK_POR_DEFECTO = '/app/safeguard-1.9.1.apk'

export function archivoApk(datos) {
  const archivo = datos?.archivo
  if (typeof archivo !== 'string') return APK_POR_DEFECTO
  if (!/^\/app\/[\w.-]+\.apk$/.test(archivo)) return APK_POR_DEFECTO
  return archivo
}

export function sistemaDelCelular(agente = '', plataforma = '', toques = 0) {
  if (/Android/i.test(agente)) return 'android'
  if (/iPad|iPhone|iPod/.test(agente) || (plataforma === 'MacIntel' && toques > 1)) return 'ios'
  return 'otro'
}

export function esAndroid({ userAgent, platform, maxTouchPoints } = window.navigator) {
  return sistemaDelCelular(userAgent, platform, maxTouchPoints) === 'android'
}
