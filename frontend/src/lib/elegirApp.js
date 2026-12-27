import { campanasHechas, textoDiferencia, ultimaCampana } from './resumenPhishguard.js'
import { toco } from './tableroEquipo.js'

const SIN_CONTAR = 'No pudimos contar tus revisiones'

export function datoSafeLink({ total = 0, peligrosos = 0, error = false } = {}) {
  if (error) return SIN_CONTAR
  if (!total) return 'Todavía no revisaste nada'
  const revisiones = total === 1 ? '1 revisión' : `${total} revisiones`
  if (!peligrosos) return `${revisiones} · ningún engaño por ahora`
  const enganos = peligrosos === 1 ? '1 engaño frenado' : `${peligrosos} engaños frenados`
  return `${revisiones} · ${enganos}`
}

export function datoPhishGuard(tablero) {
  if (!tablero) return ''
  const correos = tablero.eventos?.length ?? 0
  const campanas = campanasHechas(tablero)
  if (campanas === 0) return 'Todavía no armaste ninguna campaña'
  const enCampanas = campanas === 1 ? '1 campaña' : `${campanas} campañas`
  if (correos === 0) return `${enCampanas} · todavía no salió ningún correo`
  const tocaron = tablero.eventos.filter(toco).length
  return `${enCampanas} · ${Math.round((tocaron / correos) * 100)} % tocó el enlace`
}

export function cifraSafeLink({ total = 0, peligrosos = 0, error = false } = {}) {
  if (error) return { cifra: '', unidad: '', detalle: `${SIN_CONTAR}.` }
  if (!total) {
    return { cifra: '', unidad: '', detalle: 'Todavía no revisaste nada. Probá con algo que te llegó.' }
  }
  return {
    cifra: total.toLocaleString('es-AR'),
    unidad: total === 1 ? 'revisión' : 'revisiones',
    detalle: !peligrosos ? 'Ningún engaño por ahora' : peligrosos === 1 ? 'Frenaste 1 engaño' : `Frenaste ${peligrosos} engaños`,
  }
}

export function cifraPhishGuard(tablero) {
  if (!tablero) return null
  const ultima = ultimaCampana(tablero)
  if (!ultima) {
    const personas = tablero.empleados?.length ?? 0
    return {
      cifra: '',
      unidad: '',
      detalle: personas ? 'Tu equipo está cargado: armá la primera simulación.' : 'Cargá a tu equipo y armá la primera simulación.',
      diferencia: null,
    }
  }
  return {
    cifra: `${ultima.porcentaje} %`,
    unidad: 'tocó el enlace',
    detalle: `en «${ultima.nombre}»`,
    diferencia: textoDiferencia(ultima.diferencia, ultima.reciente),
  }
}
