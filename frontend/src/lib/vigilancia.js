export const SITIO_VIGILADO = 'https://safeguard-ar.vercel.app'
export const HORAS_LISTA = 24
export const FUNCIONES = [
  'eliminar-cuenta',
  'familia-avisar',
  'phishguard-avisar-caida',
  'phishguard-avisar-campana',
  'phishguard-avisar-ingreso',
  'phishguard-diario',
  'phishguard-generar-plantilla',
  'phishguard-mercadopago',
  'phishguard-pedir-piloto',
  'safelink-enriquecer',
  'safelink-faro',
  'safelink-listas',
]

const TOPES = [
  ['pantalla', 1, 'Pantallas que dejaron de andar y mostraron «Algo falló»'],
  ['servidor', 2, 'Fallas de la base o de una función'],
  ['navegador', 3, 'Errores sueltos en el navegador'],
  ['tareas', 1, 'Fallas en las tareas programadas (la lista de OpenPhish, los correos diarios o el pedido a GitHub para vigilar)'],
]

export function guionDe(html) {
  return /<script[^>]+src="(\/assets\/[^"]+\.js)"/.exec(String(html ?? ''))?.[1] ?? null
}

export function funcionArranca(estado) {
  return estado >= 200 && estado < 500 && estado !== 404
}

export function listaAlDia(filas, ahora) {
  const visto = Date.parse(filas?.[0]?.visto_en ?? '')
  return Number.isFinite(visto) && ahora - visto <= HORAS_LISTA * 3_600_000
}

export function erroresParaAvisar(estado) {
  return TOPES.filter(([clave, minimo]) => Number(estado?.[clave] ?? 0) >= minimo).map(([clave, , texto]) => `${texto}: ${estado[clave]}`)
}

export function decidirCaida(fallas, abierto) {
  if (fallas.length && !abierto) return 'abrir'
  if (fallas.length) return 'nada'
  return abierto ? 'cerrar' : 'nada'
}

export function textoCaida(fallas, hora) {
  return [
    `La revisión automática del ${hora} encontró esto, dos veces seguidas:`,
    '',
    ...fallas.map((falla) => `- ${falla}`),
    '',
    'Dónde mirar: [Vercel](https://www.vercel-status.com), [Supabase](https://status.supabase.com) y los registros de cada panel.',
    'Este aviso se cierra solo cuando todo vuelve a responder.',
  ].join('\n')
}

export function textoErrores(errores) {
  return [
    'Desde el último aviso cerrado, o en las últimas 24 horas:',
    '',
    ...errores.map((error) => `- ${error}`),
    '',
    'El detalle está en Supabase, en la tabla `errores_app` (qué falló, en qué pantalla y con qué navegador). Las tareas programadas, en `cron.job_run_details` y `net._http_response`.',
    'No pegues acá datos de personas: este repositorio es público.',
    'Cerralo cuando esté resuelto. Mientras siga abierto no se abre otro.',
  ].join('\n')
}
