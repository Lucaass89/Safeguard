import { nivelDesde } from './analisis.js'
import { nuevaSenal, puntajeFinal } from './puntaje.js'

const ENLACES_CON_MOTIVO = 3
const sinSenales = (motivo) => motivo.startsWith('No aparecen')

export function armarResultado({
  propias = [],
  engano = null,
  extras = [],
  enlaces = [],
  peor = null,
  sinMirar = false,
  notas = [],
  siNada,
  contenido,
  url,
  dominio,
  pide = [],
  ...datos
}) {
  const suyas = [...propias.map((senal) => ('puntos' in senal ? senal : nuevaSenal(senal))), ...(engano?.senales ?? []), ...extras]
  const deEnlace = (peor?.senales ?? []).filter((senal) => senal.id !== 'tope_sin_senal_fuerte')
  const avisos = notas.map((nota) => nuevaSenal({ peso: 0, grupo: 'nota', fuerza: null, ...nota }))
  const senales = [...suyas, ...deEnlace, ...avisos]
  const puntuacion = puntajeFinal(suyas.reduce((total, senal) => total + senal.puntos, 0) + (peor?.puntuacion ?? 0), senales)
  const sinVerificar = sinMirar || enlaces.some((enlace) => enlace.sinVerificar)

  const hallados = [
    ...suyas.filter((senal) => propias.length && !engano?.senales.includes(senal) && !extras.includes(senal)).map((senal) => senal.texto),
    ...(engano?.motivos ?? []),
    ...extras.map((senal) => senal.texto),
    ...enlaces
      .filter((enlace) => enlace.puntuacion > 0 || enlace === peor)
      .slice(0, ENLACES_CON_MOTIVO)
      .flatMap((enlace) => enlace.motivos.filter((motivo) => !sinSenales(motivo))),
  ]
  const motivos = [...(hallados.length || !siNada || sinMirar ? hallados : [siNada]), ...avisos.map((senal) => senal.texto)]
  if (!motivos.length && siNada) motivos.push(siNada)

  return {
    url,
    host: peor?.host ?? null,
    dominio,
    puntuacion,
    nivel: nivelDesde(puntuacion, sinVerificar),
    sinVerificar,
    faltaMirar: Boolean(sinMirar),
    plataforma: peor?.plataforma ?? null,
    parecido: peor?.parecido ?? null,
    diferencia: peor?.diferencia ?? null,
    motivos: [...new Set(motivos)],
    siNada: siNada ?? null,
    senales,
    enlaces,
    contenido,
    pide: [...new Set([...(engano?.pide ?? []), ...pide])],
    evidencias: engano?.evidencias ?? [],
    ...datos,
  }
}
