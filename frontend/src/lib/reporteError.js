import { motivosLimpios } from './analisis.js'
import { sinConsulta } from './enlace.js'
import { sinDatosPropios } from './frasesFaro.js'
import { textoGuardable } from './textoGuardable.js'

export const ESPERADOS = [
  { id: 'peligroso', etiqueta: 'Es peligroso' },
  { id: 'legitimo', etiqueta: 'Es un sitio legítimo y el resultado se equivocó' },
  { id: 'otro', etiqueta: 'Otra cosa' },
]

const CANALES = new Set(['enlace', 'whatsapp', 'pdf', 'correo', 'archivo', 'qr'])
const NIVELES = new Set(['verde', 'amarillo', 'rojo', 'gris'])
export const TOPE_COMENTARIO = 500

const CON_ESQUEMA = new Set(['enlace', 'qr'])

function direccionParaReportar(url, canal) {
  const texto = String(url ?? '').trim()
  if (/^https?:\/\//i.test(texto)) return sinConsulta(texto).slice(0, 2048)
  if (!CON_ESQUEMA.has(canal)) return null
  const esquema = texto.match(/^([a-z][a-z0-9+.-]*):/i)
  return esquema ? `${esquema[1].toLowerCase()}:` : null
}

export function claveReporte(caso) {
  return `${caso.nivel}|${caso.url ?? ''}|${(caso.motivos ?? []).join('|')}`
}

export function armarReporteError(caso, esperado, comentario) {
  if (!caso || !NIVELES.has(caso.nivel) || !ESPERADOS.some((opcion) => opcion.id === esperado)) return null
  const dominio = String(caso.dominio ?? '').trim().toLowerCase()
  const canal = CANALES.has(caso.canal) ? caso.canal : 'enlace'
  return {
    p_url: direccionParaReportar(caso.url, canal),
    p_dominio: /^[\p{L}\p{N}.-]{1,253}$/u.test(dominio) ? dominio : null,
    p_canal: canal,
    p_nivel: caso.nivel,
    p_esperado: esperado,
    p_motivos: motivosLimpios(caso.motivos).slice(0, 20).map((motivo) => textoGuardable(sinDatosPropios(motivo).slice(0, 400))),
    p_comentario: textoGuardable(String(comentario ?? '').trim().slice(0, TOPE_COMENTARIO)) || null,
  }
}
