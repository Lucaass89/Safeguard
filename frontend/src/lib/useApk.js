import { useEffect, useState } from 'react'
import { APK_POR_DEFECTO, archivoApk } from './apk.js'

export function useApk() {
  const [apk, setApk] = useState(APK_POR_DEFECTO)
  useEffect(() => {
    let activo = true
    fetch('/app/version.json', { cache: 'no-store' })
      .then((respuesta) => (respuesta.ok ? respuesta.json() : null))
      .then((datos) => {
        if (activo) setApk(archivoApk(datos))
      })
      .catch(() => {})
    return () => {
      activo = false
    }
  }, [])
  return apk
}
