import { analizar, motivosLimpios } from '../../src/lib/analisis.js'
import { edicionVigente } from '../../src/lib/estafasSemana.js'
import { leerPagina } from '../../../supabase/functions/safelink-enriquecer/pagina.js'

export const CORREO = 'cuenta.demo@example.com'
export const CLAVE = 'una-clave-inventada'
export const ZONA = 'America/Argentina/Buenos_Aires'
const DIA = 24 * 60 * 60 * 1000

export const USUARIO = {
  id: '6b1f5c2e-0d4a-4f7b-9c3e-a11ce0de0a7a',
  aud: 'authenticated',
  role: 'authenticated',
  email: CORREO,
  app_metadata: { provider: 'email', providers: ['email'] },
  user_metadata: { full_name: 'Ana Prueba' },
  created_at: '2026-09-01T12:00:00Z',
}

export const SITIOS = [
  { direccion: 'https://mercadopago-cobro.com/pagar', archivo: 'estacionamiento.html', dias: 3 },
  { direccion: 'https://bna-acceso.com/clave', archivo: 'ingreso.html', dias: 6 },
]

const ANTERIORES = [
  { url: 'https://www.bna.com.ar/Personas', entrada: 'web', horas: 2 },
  { url: 'https://tienda-ofertas.xyz/cuotas', entrada: 'web', horas: 20 },
  { url: 'https://correo-argentino-envios.top/seguimiento', entrada: 'web', horas: 26 },
]

export function horaDeGrabacion(ahora = new Date()) {
  const dia = new Intl.DateTimeFormat('en-CA', { timeZone: ZONA }).format(ahora)
  let hora = new Date(`${dia}T10:30:00-03:00`)
  while (edicionVigente(undefined, hora)) hora = new Date(hora.getTime() + DIA)
  return hora.getTime()
}

export function historialInicial(ahora) {
  return ANTERIORES.map(({ url, entrada, horas }, indice) => {
    const resultado = analizar(url)
    return {
      id: `anterior-${indice + 1}`,
      usuario_id: USUARIO.id,
      url_analizada: resultado.url,
      dominio: resultado.dominioDestino ?? resultado.dominio,
      nivel_riesgo: resultado.nivel,
      explicacion: motivosLimpios(resultado.motivos).join(' '),
      puntuacion_riesgo: resultado.puntuacion,
      entrada,
      fecha_analisis: new Date(ahora - horas * 3600e3).toISOString(),
    }
  })
}

export function enriquecimiento(url, sitios, ahora) {
  const destino = new URL(url.includes('://') ? url : `https://${url}`).toString()
  const dominio = new URL(destino).hostname.replace(/^www\./, '')
  const sitio = sitios.find((uno) => uno.direccion === destino)
  if (!sitio) {
    return { error: 'El dominio no existe o no tiene servidor', fallo: 'no_resuelve', cadena: [destino], destino, dominio }
  }
  return {
    destino,
    cadena: [destino],
    acortado: false,
    dominio,
    registrado_en: new Date(ahora - sitio.dias * 86_400_000).toISOString(),
    edad_dias: sitio.dias,
    cert_dias: sitio.dias,
    frase_edad: `Este sitio se registró hace ${sitio.dias} días.`,
    frase_certificado: `El primer certificado se emitió hace ${sitio.dias} días.`,
    ...leerPagina(sitio.html, destino),
    puesto_popular: null,
  }
}
