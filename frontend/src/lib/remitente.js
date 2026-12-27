import { analizar, dominioBase, dominioEsMarca, esDominioOficial, esTldBarato } from './analisis.js'
import { MARCAS, marcaEnTexto, plataformaDe } from './marcas.js'
import { puestoValido } from './populares.js'
import { PUNTAJE } from './puntaje.js'

const PERSONALES = new Set([
  'gmail.com', 'googlemail.com', 'hotmail.com', 'hotmail.com.ar', 'hotmail.es', 'outlook.com', 'outlook.com.ar', 'outlook.es', 'live.com',
  'live.com.ar', 'msn.com', 'yahoo.com', 'yahoo.com.ar', 'yahoo.es', 'ymail.com', 'icloud.com', 'me.com', 'mac.com', 'aol.com', 'gmx.com',
  'gmx.net', 'gmx.es', 'proton.me', 'protonmail.com', 'pm.me', 'tutanota.com', 'tuta.io', 'mail.com', 'zoho.com', 'yandex.com', 'yandex.ru',
  'mail.ru', 'fibertel.com.ar', 'speedy.com.ar', 'arnet.com.ar', 'ciudad.com.ar',
])

const ENVIAN_POR = { facebook: ['facebookmail.com', 'metamail.com', 'meta.com'], discord: ['discordapp.com'], amazon: ['amazonses.com'] }

const ORGANISMO = /(?:^|\.)(?:gob|gov|edu|mil|int)\.ar$/i

const AREAS = [
  [/(?<![a-z])(?:soporte|support|help ?desk|mesa de ayuda|servicio tecnico)(?![a-z])/, 'un área de soporte'],
  [/(?<![a-z])(?:sistemas|it|administrador(?:a)? (?:del? )?(?:correo|sistema|red)|webmaster|postmaster|mail admin\w*)(?![a-z])/, 'un área de sistemas'],
  [/(?<![a-z])(?:rr ?\.?hh|recursos humanos|human resources|payroll|liquidacion(?:es)? de (?:sueldos|haberes))(?![a-z])/, 'Recursos Humanos'],
  [/(?<![a-z])(?:gerencia|gerente general|ceo|direccion general|presidencia|tesoreria)(?![a-z])/, 'la dirección de una empresa'],
  [/(?<![a-z])(?:seguridad|security|prevencion de fraudes?|verificaciones?)(?![a-z])/, 'un área de seguridad'],
  [/(?<![a-z])(?:banco|bank|home ?banking)(?![a-z])/, 'un banco'],
  [/(?<![a-z])(?:gobierno|ministerio|municipalidad|poder judicial|juzgado|policia|fiscalia|registro civil|migraciones|infracciones|multas)(?![a-z])/, 'un organismo público'],
]

const CON_CARGO = /(?<![a-z])(?:banco|soporte|seguridad|atencion|avisos?|alertas?|notificaciones|ayuda|equipo|oficial|clientes?|tarjetas?|bank|support|security|service|no ?-?reply|informes?|cuentas?|verificacion|argentina)(?![a-z])/
const TAMBIEN_APELLIDO = new Set(['santander', 'galicia', 'macro', 'patagonia', 'provincia', 'ciudad', 'nacion', 'claro', 'personal', 'modo', 'naranjax'])

const plano = (texto) => String(texto ?? '').normalize('NFD').replace(/\p{M}/gu, '').toLowerCase()

export function esCuentaPersonal(dominio) {
  return PERSONALES.has(String(dominio ?? '').toLowerCase())
}

export function esRemitenteOficial(dominio) {
  if (!dominio || esCuentaPersonal(dominio) || plataformaDe(dominio)) return false
  return esDominioOficial(dominio) || ORGANISMO.test(dominio) || Object.values(ENVIAN_POR).some((lista) => lista.includes(dominioBase(dominio)))
}

export function remitenteEsMarca(dominio, id) {
  if (!dominio || esCuentaPersonal(dominio) || plataformaDe(dominio)) return false
  return dominioEsMarca(dominio, id) || (ENVIAN_POR[id] ?? []).includes(dominioBase(dominio))
}

function marcaDelNombre(nombre) {
  const claro = plano(nombre).replace(/[^a-z0-9 ]+/g, ' ').replace(/\s+/g, ' ').trim()
  if (!claro) return null
  const hallada = marcaEnTexto(claro)
  const palabras = claro.split(' ')
  if (hallada) {
    const persona = TAMBIEN_APELLIDO.has(hallada.marca) && palabras.length <= 4 && palabras.length > 1 && !CON_CARGO.test(claro) && !palabras[0].startsWith(hallada.marca.slice(0, 5))
    return persona ? null : hallada
  }
  const comun = MARCAS.find((marca) => marca.comunes.some((palabra) => claro === palabra || (palabras.includes(palabra) && CON_CARGO.test(claro))))
  return comun ? { marca: comun.id, nombre: comun.nombre, oficial: comun.principal } : null
}

export function areaDelNombre(nombre) {
  const claro = plano(nombre)
  return AREAS.find(([patron]) => patron.test(claro))?.[1] ?? null
}

const senal = (id, grupo, peso, fuerza, texto) => ({ id, grupo, peso, fuerza, texto })

function delCorreoMismo(de, consultado) {
  const senales = []
  const { nombre, email, dominio } = de
  const datos = consultado && dominio && dominioBase(consultado.dominio ?? '') === dominioBase(dominio) ? consultado : null
  const popular = Boolean(datos && puestoValido(datos.puesto_popular))
  const marca = marcaDelNombre(nombre)
  const ajena = marca && dominio && !remitenteEsMarca(dominio, marca.marca) && !popular ? marca : null
  const personal = esCuentaPersonal(dominio)

  const mostrado = nombre.match(/(?<![\w.+-])[\w.+-]+@([\w-]+(?:\.[\w-]+)+)/)?.[1]?.toLowerCase()
  if (mostrado && dominio && dominioBase(mostrado) !== dominioBase(dominio)) {
    senales.push(senal('cor_otra_direccion', 'cor_nombre', 50, 'fuerte', `En el nombre muestra una dirección de ${mostrado}, pero escribe desde ${dominio}.`))
  }
  if (ajena) {
    senales.push(senal('cor_marca_ajena', 'cor_nombre', 50, 'fuerte', `Se presenta como ${ajena.nombre}, pero escribe desde ${dominio}, que no es suyo (${ajena.oficial}).`))
  }
  if (dominio && !personal && !esRemitenteOficial(dominio) && !popular) {
    const sitio = analizar(`https://${dominio}`)
    const imita = sitio?.senales.filter((una) => ['marca', 'engano'].includes(una.grupo) && una.puntos > 0).sort((a, b) => b.puntos - a.puntos)[0]
    if (imita) senales.push(senal('cor_dominio_parecido', 'cor_dominio', Math.min(55, imita.puntos), 'fuerte', `La dirección de quien escribe (${dominio}) imita a la de una marca. ${imita.texto}`))
    else if (esTldBarato(dominio.split('.').pop())) senales.push(senal('cor_dominio_barato', 'cor_dominio', 14, 'debil', `Escribe desde una dirección .${dominio.split('.').pop()}, un final que se usa mucho para engañar.`))
  }
  if (personal && !ajena) {
    const usuario = email.split('@')[0].replace(/[._+-]+/g, ' ')
    const enUsuario = marcaDelNombre(usuario)
    const area = areaDelNombre(nombre)
    if (enUsuario && (CON_CARGO.test(plano(usuario)) || !TAMBIEN_APELLIDO.has(enUsuario.marca))) {
      senales.push(senal('cor_marca_personal', 'cor_nombre', 45, 'fuerte', `Usa el nombre de ${enUsuario.nombre} en una cuenta gratuita de ${dominio}. Las empresas escriben desde su propio dominio.`))
    } else if (area) {
      senales.push(senal('cor_area_personal', 'cor_nombre', 32, 'media', `Se presenta como ${area}, pero escribe desde una cuenta gratuita de ${dominio}.`))
    }
  }
  if (Number.isFinite(datos?.edad_dias) && datos.edad_dias <= PUNTAJE.edad.recienteDias) {
    const nuevo = datos.edad_dias <= PUNTAJE.edad.muyRecienteDias
    const cuando = datos.edad_dias < 1 ? 'hoy' : datos.edad_dias === 1 ? 'hace 1 día' : `hace ${datos.edad_dias} días`
    senales.push(senal('cor_dominio_nuevo', 'cor_edad', nuevo ? PUNTAJE.edad.pesoMuyReciente : PUNTAJE.edad.pesoReciente, 'media', `El dominio desde el que escriben se creó ${cuando}.`))
  }
  return { senales, marca, ajena, popular }
}

export function leerRemitente(correo, datos = null) {
  const de = correo.de[0] ?? null
  const { spf, dkim, dmarc, politica, hay } = correo.autenticacion
  const senales = []
  const notas = []
  if (!de) {
    return {
      senales,
      notas: correo.texto.trim() || correo.html ? [{ id: 'cor_sin_remitente', texto: 'Con lo que pegaste no se ve quién lo mandó. Fijate en la dirección completa de quien escribe, no solo en el nombre.' }] : [],
      oficial: false,
      verificado: false,
    }
  }

  const propio = delCorreoMismo(de, datos)
  senales.push(...propio.senales)
  const oficial = esRemitenteOficial(de.dominio) || propio.popular
  const verificado = dmarc === 'pass'
  const nombreOficial = propio.marca && remitenteEsMarca(de.dominio, propio.marca.marca) ? propio.marca.nombre : de.dominio

  if (dmarc === 'fail') {
    const estricta = politica && politica !== 'none'
    senales.push(
      oficial || estricta
        ? senal('cor_dmarc', 'cor_control', oficial ? 60 : 50, 'fuerte', `Dice venir de ${nombreOficial}, pero ese dominio no autorizó este envío (DMARC falló). Lo mandó otra persona.`)
        : senal('cor_dmarc', 'cor_control', 22, 'media', `No se pudo comprobar que lo haya mandado ${de.dominio} (DMARC falló).`),
    )
  } else if (!verificado && hay && dkim !== 'pass') {
    if (spf === 'fail') senales.push(senal('cor_spf', 'cor_control', 35, 'media', `No salió de un servidor autorizado por ${de.dominio} (SPF falló).`))
    else if (spf === 'softfail') senales.push(senal('cor_spf', 'cor_control', 16, 'debil', `El servidor que lo mandó no figura entre los de ${de.dominio}.`))
    if (dkim === 'fail' && spf !== 'pass') senales.push(senal('cor_dkim', 'cor_control', 15, 'media', 'La firma del correo no coincide: pudo haber sido cambiado en el camino.'))
  } else if (!hay && oficial && !correo.reenviado) {
    notas.push({ id: 'cor_sin_control', texto: `Dice venir de la dirección oficial de ${nombreOficial}, pero con lo que pegaste no se puede comprobar: ese dato se puede falsificar.` })
  }

  const responde = correo.responderA
  if (responde?.dominio && !(oficial && verificado) && dominioBase(responde.dominio) !== dominioBase(de.dominio)) {
    const aPersonal = esCuentaPersonal(responde.dominio) && !esCuentaPersonal(de.dominio)
    if (aPersonal) senales.push(senal('cor_responde_otro', 'cor_responde', verificado ? 14 : 28, 'media', `Si contestás, la respuesta le llega a una cuenta gratuita de ${responde.dominio}, no a ${de.dominio}.`))
    else if (!verificado) senales.push(senal('cor_responde_otro', 'cor_responde', 16, 'debil', `Si contestás, la respuesta va a ${responde.dominio}, no a ${de.dominio}.`))
  }
  if (correo.de.filter((uno) => uno.email).length > 1) senales.push(senal('cor_varios', 'cor_control', 20, 'media', 'El correo dice venir de más de una dirección.'))
  if (!verificado && correo.retorno?.dominio && dominioBase(correo.retorno.dominio) !== dominioBase(de.dominio) && spf !== 'pass') {
    senales.push(senal('cor_retorno', 'cor_tecnico', 8, 'debil', `Los avisos de error de este correo van a ${correo.retorno.dominio}, no a ${de.dominio}.`))
  }
  if (correo.fecha && correo.fecha.getTime() > Date.now() + 2 * 86_400_000) senales.push(senal('cor_futuro', 'cor_tecnico', 10, 'debil', 'La fecha del correo está en el futuro.'))

  const reenviado = correo.reenviado?.de
  if (reenviado?.dominio && reenviado.email !== de.email) {
    for (const una of delCorreoMismo(reenviado, datos).senales) {
      if (!senales.some((otra) => otra.id === una.id)) senales.push(una)
    }
  }
  return { senales, notas, oficial, verificado, marca: propio.marca }
}
