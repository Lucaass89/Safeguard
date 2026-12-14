export const ESTAFA_POR_DENTRO = {
  canal: 'Mensaje de texto',
  remitente: '+54 9 11 ••••-7812',
  hora: 'Hoy, 10:42',
  partes: [
    { texto: 'Correo: ' },
    { texto: 'tu paquete está retenido', pista: 'gancho' },
    { texto: ' por falta de franqueo. ' },
    { texto: 'Abonalo hoy antes de las 20 h o vuelve al remitente.', pista: 'apuro' },
    { texto: ' Pagá ' },
    { texto: '$1.890', pista: 'plata' },
    { texto: ' acá: ' },
    { texto: 'correo-envios-ar.top/pago', pista: 'enlace' },
  ],
  pistas: [
    {
      id: 'remitente',
      titulo: 'Te escribe un número cualquiera',
      texto: 'El correo no te manda SMS desde un celular. Cualquiera puede empezar el mensaje con «Correo».',
    },
    {
      id: 'gancho',
      titulo: 'Te habla de algo que esperás',
      texto: 'Casi todos estamos esperando un paquete. Por eso este cuento le llega a tanta gente.',
    },
    {
      id: 'apuro',
      titulo: 'Te apura con una amenaza',
      texto: 'El plazo corto es para que no lo pienses ni se lo consultes a nadie.',
    },
    {
      id: 'plata',
      titulo: 'Te pide un pago chico',
      texto: 'Es poca plata para que pagues sin dudar. Lo que buscan son los datos de tu tarjeta.',
    },
    {
      id: 'enlace',
      titulo: 'La dirección no es la del correo',
      texto: 'Termina en .top y suma palabras sueltas. SafeLink la marca en rojo antes de que la abras.',
    },
  ],
}

export function pistasNumeradas(estafa = ESTAFA_POR_DENTRO) {
  const porId = new Map(estafa.pistas.map((pista) => [pista.id, pista]))
  const orden = []
  const sumar = (id) => {
    if (id && porId.has(id) && !orden.includes(id)) orden.push(id)
  }
  sumar(porId.has('remitente') ? 'remitente' : null)
  for (const parte of estafa.partes) sumar(parte.pista)
  const numero = (id) => orden.indexOf(id) + 1
  const vistos = new Set()
  return {
    remitente: porId.has('remitente') ? { texto: estafa.remitente, pista: 'remitente', numero: 1 } : { texto: estafa.remitente },
    partes: estafa.partes.map((parte) => {
      if (!parte.pista || !porId.has(parte.pista)) return { texto: parte.texto }
      const primera = !vistos.has(parte.pista)
      vistos.add(parte.pista)
      return { texto: parte.texto, pista: parte.pista, numero: primera ? numero(parte.pista) : null }
    }),
    pistas: orden.map((id) => ({ ...porId.get(id), numero: numero(id) })),
  }
}

export function textoDelMensaje(estafa = ESTAFA_POR_DENTRO) {
  return estafa.partes.map((parte) => parte.texto).join('')
}

export function partirUltimaPalabra(texto) {
  const limpio = String(texto ?? '')
  const corte = limpio.trimEnd().lastIndexOf(' ')
  if (corte < 0) return ['', limpio]
  return [limpio.slice(0, corte + 1), limpio.slice(corte + 1)]
}
