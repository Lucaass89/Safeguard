export function primerNombre(usuario) {
  if (!usuario) return ''
  const meta = usuario.user_metadata ?? {}
  const completo = (meta.full_name || meta.name || '').trim()
  if (!completo || completo === usuario.email) return ''
  return completo.split(/\s+/)[0]
}

export function momentoDelDia(hora) {
  if (hora >= 5 && hora < 12) return 'dia'
  if (hora >= 12 && hora < 20) return 'tarde'
  return 'noche'
}

const SALUDOS = { dia: 'Buen día', tarde: 'Buenas tardes', noche: 'Buenas noches' }

export function saludo(hora) {
  return SALUDOS[momentoDelDia(hora)]
}

export function saludoPara(usuario, hora = new Date().getHours()) {
  const nombre = primerNombre(usuario)
  return nombre ? `${saludo(hora)}, ${nombre}` : saludo(hora)
}
