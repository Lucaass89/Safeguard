export function esc(valor) {
  return String(valor)
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
}

export function remitenteVisible(plantilla) {
  const nombre = (plantilla?.remitente_falso ?? '')
    .trim()
    .replace(/<[^>]*>/g, '')
    .replaceAll('"', '')
    .replace(/[\r\n]+/g, ' ')
    .trim()
  return nombre || 'Notificaciones'
}

export function asuntoCreible(plantilla) {
  const asunto = (plantilla?.asunto_mail ?? '').trim()
  return asunto || 'Tenés una notificación pendiente'
}

const CUERPO_POR_DEFECTO = 'Tenés una notificación pendiente. Ingresá para verla: {link}'

export function correoHtml(plantilla, link) {
  const crudo = plantilla?.cuerpo_html ?? CUERPO_POR_DEFECTO
  const boton = `<a href="${esc(link)}" style="display:inline-block;margin:18px 0;padding:12px 22px;background:#2563eb;color:#ffffff;text-decoration:none;border-radius:6px;font-weight:600;font-size:15px">Ingresar ahora</a>`
  const cuerpo = crudo
    .split('{link}')
    .map((parte) => esc(parte).replaceAll('\n', '<br/>'))
    .join(boton)
  const incluyeBoton = crudo.includes('{link}')
  return `<!doctype html>
<html lang="es"><head><meta charset="utf-8"/><meta name="viewport" content="width=device-width, initial-scale=1"/><title>${esc(asuntoCreible(plantilla))}</title></head>
<body style="margin:0;padding:24px 12px;background:#f3f4f6">
  <div style="font-family:Arial,Helvetica,sans-serif;font-size:15px;line-height:1.6;color:#1f2937;max-width:560px;margin:0 auto;padding:28px;border:1px solid #e5e7eb;border-radius:10px;background:#ffffff">
    <p style="margin:0 0 4px">${cuerpo}</p>
    ${incluyeBoton ? '' : boton}
    <p style="margin:24px 0 0;font-size:12px;color:#9aa4b2">Si no esperabas este mensaje, ignoralo.</p>
  </div>
</body></html>`
}

export function correoTexto(plantilla, link) {
  const crudo = plantilla?.cuerpo_html ?? CUERPO_POR_DEFECTO
  if (crudo.includes('{link}')) return crudo.replaceAll('{link}', link)
  return `${crudo}\n\n${link}`
}

const NOMBRE_DEL_CANAL = { whatsapp: 'WhatsApp', sms: 'SMS', email: 'correo' }

export function nombreDelCanal(canal) {
  return NOMBRE_DEL_CANAL[canal] ?? canal
}

export function kitDeCampana({ nombre, canal, personas }) {
  const bloques = personas
    .map(
      (persona) => `<div style="margin:0 0 18px;padding:14px 16px;border:1px solid #e5e7eb;border-radius:10px;font-family:sans-serif;font-size:14px;color:#1f2937">
          <p style="margin:0 0 6px;font-weight:600">${esc(persona.nombre)}${
        persona.email ? ` · <span style="color:#667085;font-weight:400">${esc(persona.email)}</span>` : ''
      }</p>
          <p style="margin:0 0 4px"><strong>Para mandar:</strong> <a href="${esc(persona.sim)}">${esc(persona.sim)}</a></p>
          <p style="margin:0"><strong>Lo hiciste bien:</strong> <a href="${esc(persona.bien)}">${esc(persona.bien)}</a></p>
        </div>`,
    )
    .join('')

  const html = `
      <p style="font-family:sans-serif;font-size:15px;color:#1f2937">Campaña <strong>${esc(nombre)}</strong> por ${esc(nombreDelCanal(canal))}.</p>
      <p style="font-family:sans-serif;font-size:14px;color:#667085">Copiá el enlace de cada persona y mandáselo por el canal de la campaña. El de "lo hiciste bien" es para quien no caiga.</p>
      ${bloques || '<p style="font-family:sans-serif">Sin destinatarios.</p>'}
    `

  const lista = personas
    .map(
      (persona) =>
        `${persona.nombre}${persona.email ? ` (${persona.email})` : ''}\nPara mandar: ${persona.sim}\nLo hiciste bien: ${persona.bien}`,
    )
    .join('\n\n')

  const texto = [
    `Campaña ${nombre} por ${nombreDelCanal(canal)}.`,
    'Copiá el enlace de cada persona y mandáselo por el canal de la campaña.',
    '',
    lista || 'Sin destinatarios.',
  ].join('\n')

  return { html, texto }
}

const CODIGOS_DE_DESTINO = new Set(['501', '550', '551', '553', '555'])
const DETALLES_DE_DESTINO = /^(5\.1\.[0-6]|5\.1\.10|5\.2\.\d+|5\.5\.2)$/

export function direccionRechazada(error) {
  const respuesta = String(error?.response ?? '')
  if (!respuesta) return error?.code === 'EENVELOPE' ? 'La dirección no es válida.' : ''
  const partes = /^(\d{3})[ -](5\.\d{1,3}\.\d{1,3})?/.exec(respuesta)
  if (!partes || !CODIGOS_DE_DESTINO.has(partes[1])) return ''
  if (partes[2] && !DETALLES_DE_DESTINO.test(partes[2])) return ''
  return 'El servidor de correo rechazó esta dirección.'
}
