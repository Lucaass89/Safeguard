import { analizar, motivosLimpios } from '../../src/lib/analisis.js'

export const CORREO = 'cuenta.demo@example.com'
export const CLAVE = 'una-clave-inventada'
export const ZONA = 'America/Argentina/Buenos_Aires'

export const USUARIO = {
  id: '6b1f5c2e-0d4a-4f7b-9c3e-a11ce0de0a7a',
  aud: 'authenticated',
  role: 'authenticated',
  email: CORREO,
  app_metadata: { provider: 'email', providers: ['email'] },
  user_metadata: { full_name: 'Ana Prueba' },
  created_at: '2026-09-01T12:00:00Z',
}

const ANTERIORES = [
  { url: 'https://www.bna.com.ar/Personas', entrada: 'web', horas: 2 },
  { url: 'https://tienda-ofertas.xyz/cuotas', entrada: 'web', horas: 20 },
  { url: 'https://correo-argentino-envios.top/seguimiento', entrada: 'web', horas: 26 },
]

export function horaDeGrabacion(ahora = new Date()) {
  const dia = new Intl.DateTimeFormat('en-CA', { timeZone: ZONA }).format(ahora)
  return new Date(`${dia}T10:30:00-03:00`).getTime()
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

export function enriquecimiento(url) {
  const destino = new URL(url.includes('://') ? url : `https://${url}`).toString()
  return {
    error: 'El dominio no existe o no tiene servidor',
    fallo: 'no_resuelve',
    cadena: [destino],
    destino,
    dominio: new URL(destino).hostname.replace(/^www\./, ''),
  }
}
