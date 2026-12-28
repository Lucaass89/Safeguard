const DEL_EDITOR_VIEJO = '\u0002\u00ce\u0002\0\0\0\0\0\u00c0\0\0\0\0\0\0F'
const COMIENZO = 28
const LARGO_LEIDO = 100_000
const ES_LETRA = 8
const NOMBRE_DE_LETRA = 40
const TRAE_ORDENES =
  /https?:|\\\\[\w.-]{3,}\\|cmd(?:\.exe)?\s*\/|mshta|powershell|regsvr32|rundll32|certutil|bitsadmin|winexec|loadlibrary|urldownload|%(?:temp|tmp|appdata|public|comspec)%|\.(?:exe|dll|hta|scr|vbs|bat|sct|wsf)(?![a-z])/i

const enTexto = (bytes) => new TextDecoder('windows-1252').decode(bytes)

export const delEditorViejo = (bytes) => enTexto(bytes).includes(DEL_EDITOR_VIEJO)

export function ecuacionConTrampa(ecuacion) {
  const datos = ecuacion.subarray(0, LARGO_LEIDO)
  if (TRAE_ORDENES.test(enTexto(datos))) return true
  let hasta = -1
  for (let i = datos.indexOf(ES_LETRA, COMIENZO); i !== -1; i = datos.indexOf(ES_LETRA, i + 1)) {
    const desde = i + 3
    if (hasta < desde) hasta = datos.indexOf(0, desde)
    if (hasta === -1) return datos.length - desde >= NOMBRE_DE_LETRA
    if (hasta - desde >= NOMBRE_DE_LETRA) return true
  }
  return false
}
