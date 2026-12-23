export function armarRegistro(token, evento, escrito = '') {
  const llamada = {
    p_token: String(token),
    p_evento: String(evento),
  }
  if (escrito !== '' && (llamada.p_token === escrito || llamada.p_evento === escrito)) {
    throw new Error('El valor escrito no puede viajar como token ni como evento')
  }
  return llamada
}

const MARCAS = ['hizo_clic', 'ingreso_datos', 'capacitado', 'reconocio']

const DEJA = {
  clic: { hizo_clic: true },
  datos: { hizo_clic: true, ingreso_datos: true },
  capacitacion: { capacitado: true },
  reconocimiento: { reconocio: true },
}

export function conEvento(ficha, evento) {
  return ficha ? { ...ficha, ...DEJA[evento] } : ficha
}

export function combinarFichas(previa, nueva) {
  if (!previa) return nueva
  if (!nueva) return previa
  const juntas = { ...previa, ...nueva }
  for (const marca of MARCAS) juntas[marca] = Boolean(previa[marca] || nueva[marca])
  return juntas
}

export function pasoInicial(ficha) {
  if (ficha.hizo_clic || ficha.ingreso_datos || ficha.capacitado) return 'leccion'
  return ficha.reconocio ? 'reconocimiento' : 'pagina'
}
