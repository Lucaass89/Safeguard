const ZONA = 'America/Argentina/Buenos_Aires'

export function fechaLarga(valor) {
  return new Date(valor).toLocaleDateString('es-AR', { timeZone: ZONA, day: 'numeric', month: 'long', year: 'numeric' })
}

function personas(cantidad) {
  return cantidad === 1 ? '1 persona' : `${cantidad} personas`
}

export function avisoDeRefuerzo({ nombre, enviados, rechazados = 0 }) {
  if (enviados === 0) {
    return {
      asunto: `PhishGuard: «${nombre}» no pudo salir`,
      parrafos: [
        rechazados === 1
          ? 'El refuerzo era para 1 persona y no le llegó porque su dirección de correo no existe o no está aprobada.'
          : `El refuerzo era para ${rechazados} personas y no les llegó porque su dirección de correo no existe o no está aprobada.`,
        'Si el correo está mal escrito, quitá a esa persona en Tu empresa y volvé a cargarla.',
      ],
      ruta: '/panel/empresa',
      boton: 'Ir a Tu empresa',
    }
  }
  const parrafos = [
    `Hoy salió «${nombre}» a ${personas(enviados)}: quienes habían tocado el enlace hace tres semanas reciben otra práctica, un poco más difícil.`,
    'No hace falta que hagas nada. Si alguien te pregunta por el mensaje, decile que hizo bien en preguntar. En el tablero ves cómo les va.',
  ]
  if (rechazados > 0) {
    parrafos.push(
      rechazados === 1
        ? 'A 1 persona no le llegó porque su dirección de correo no existe o no está aprobada. Revisala en Tu empresa.'
        : `A ${rechazados} personas no les llegó porque su dirección de correo no existe o no está aprobada. Revisalas en Tu empresa.`,
    )
  }
  return { asunto: `PhishGuard: hoy salió «${nombre}»`, parrafos, ruta: '/panel/tablero', boton: 'Ver el tablero' }
}

export function avisoDeKit({ nombre, canal }) {
  return {
    asunto: `PhishGuard: hoy toca mandar «${nombre}» por ${canal}`,
    entrada: `Pasaron tres semanas y toca el refuerzo de quienes habían tocado el enlace. PhishGuard no manda mensajes por ${canal}: acá tenés el de cada persona, listo para copiar.`,
  }
}

export function avisoDePlan({ tipo, piloto, hasta, nombre }) {
  const que = piloto ? 'piloto' : 'plan'
  const cuando = fechaLarga(hasta)
  const boton = piloto ? 'Pagar el primer mes' : 'Pagar otro mes'
  if (tipo === 'por_terminar') {
    return {
      asunto: `Tu ${que} de PhishGuard termina el ${cuando}`,
      parrafos: [
        `El ${que} de PhishGuard de ${nombre} termina el ${cuando}.`,
        piloto
          ? 'Si querés seguir, podés pagar el primer mes desde tu panel. Los días que te quedan se suman.'
          : 'Si querés seguir, podés pagar otro mes desde tu panel. Los días que te quedan se suman.',
        'Si no pagás, no se cobra nada: las campañas quedan en pausa y seguís viendo el tablero, los informes y tu equipo.',
      ],
      ruta: '/adquirir',
      boton,
    }
  }
  return {
    asunto: `Terminó tu ${que} de PhishGuard`,
    parrafos: [
      `El ${que} de PhishGuard de ${nombre} terminó el ${cuando}. Las campañas y los refuerzos quedaron en pausa.`,
      'No se borró nada: podés entrar a ver el tablero, los informes y tu equipo.',
      'Cuando quieras seguir, pagás un mes desde tu panel y retomás donde estabas. Nada se cobra solo.',
    ],
    ruta: '/adquirir',
    boton,
  }
}
