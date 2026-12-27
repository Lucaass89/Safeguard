export function siguenCerca(texto, patron, cuanto) {
  let visto = -Infinity
  for (const { index, 1: primero } of texto.matchAll(patron)) {
    if (primero !== undefined) visto = index
    else if (index - visto <= cuanto) return true
  }
  return false
}

const HALLAZGOS = [
  {
    id: 'defensas',
    peso: 55,
    fuerza: 'fuerte',
    texto: 'Trata de apagar el antivirus o de borrar las copias de seguridad.',
    patron: /(?:set|add)-mppreference|disablerealtimemonitoring|amsiutils|amsiscanbuffer|vssadmin(?:\.exe)?\s+delete|wbadmin(?:\.exe)?\s+delete|bcdedit(?:\.exe)?\s+\/set/i,
  },
  {
    id: 'roba',
    peso: 55,
    fuerza: 'fuerte',
    texto: 'Busca las contraseñas y las sesiones guardadas en tu navegador.',
    patron: /\\login data|user data\\+[\w ]+\\+(?:network\\+)?cookies|logins\.json|key4\.db|cookies\.sqlite|telegram desktop\\+tdata|wallet\.dat/i,
    ademas: (texto) => siguenCerca(texto, /(\\local state)|encrypted_key|cryptunprotectdata/gi, 4000),
  },
  {
    id: 'bot',
    peso: 45,
    fuerza: 'fuerte',
    texto: 'Manda lo que junta a un chat de Telegram o de Discord, como hacen los que roban datos.',
    patron: /api\.telegram\.org\/bot|discord(?:app)?\.com\/api\/webhooks/i,
  },
  {
    id: 'descarga',
    peso: 30,
    fuerza: 'media',
    texto: 'Baja algo de internet sin preguntarte.',
    patron: /invoke-webrequest|(?<![\w-])iwr(?![\w-])|downloadstring|downloadfile|downloaddata|urldownloadtofile|start-bitstransfer|net\.webclient|msxml2\.(?:server)?xmlhttp|microsoft\.xmlhttp|winhttprequest|bitsadmin|certutil[^\n]{0,60}-urlcache|(?<![\w-])curl(?:\.exe)?\s+(?=\S)[^\n]{0,80}https?:|mshta(?:\.exe)?["'\s]+https?:|adodb\.stream/i,
  },
  {
    id: 'ejecuta',
    peso: 30,
    fuerza: 'media',
    texto: 'Ejecuta programas en tu computadora.',
    patron: /wscript\.shell|shell\.application|shellexecute|(?<![\w.])shell\s*(?:\(\s*["'\w]|["']|[\w.]+\s*,\s*(?:\d|vb))|powershell|pwsh(?:\.exe)?|cmd(?:\.exe)?["']?\s*\/[ckv]|(?<![\w])mshta|rundll32|regsvr32|wmic(?:\.exe)?\s|winmgmts|start-process|invoke-expression|(?<![\w-])iex(?![\w-])|createthread|virtualalloc|createprocess/i,
  },
  {
    id: 'esconde',
    peso: 25,
    fuerza: 'media',
    texto: 'Está escrito para esconder lo que hace.',
    patron: /-e(?:nc|ncodedcommand|c)?\s+[a-z0-9+/=]{40,}|frombase64string|-w(?:indowstyle)?\s+h(?:idden)?(?![a-z])|-e(?:p|xecutionpolicy)\s+bypass|strreverse|(?:chrw?\$?\(\s*\d[^()]*\)\s*[&+]\s*){4,}|(?:string\.fromcharcode\([^)]{80,})|unescape\(\s*["']%u?[0-9a-f]{2}|_0x[a-f0-9]{4}[\s\S]{0,420}_0x[a-f0-9]{4}|-join[\s(]*\[char/i,
  },
  {
    id: 'queda',
    peso: 20,
    fuerza: 'media',
    texto: 'Se deja instalado para arrancar solo cada vez que prendés la compu.',
    patron: /currentversion\\+run(?:once)?(?![a-z])|schtasks(?:\.exe)?\s+\/create|register-scheduledtask|\\start menu\\programs\\startup|shell:startup/i,
  },
]

const LARGO = 3_000_000

export function leerOrdenes(texto) {
  const fuente = String(texto ?? '').slice(0, LARGO)
  const junto = fuente.replace(/["']\s*[&+]\s*["']/g, '').replace(/\^(?=\w)/g, '').replace(/`(?=\w)/g, '')
  const trae = ({ patron, ademas }) => [fuente, junto].some((parte) => patron.test(parte) || ademas?.(parte))
  return HALLAZGOS.filter(trae).map(({ id, peso, fuerza, texto: motivo }) => ({ id, peso, fuerza, texto: motivo }))
}

const SIN_RUIDO = /(?:schemas\.(?:microsoft|openxmlformats|xmlsoap)|www\.w3\.org|purl\.org|ns\.adobe\.com|iptc\.org|schemas\.android\.com|java\.sun\.com|apache\.org\/licenses)/i

export function direccionesEn(texto, maximo = 40) {
  const halladas = new Set()
  for (const hallado of String(texto ?? '').slice(0, LARGO).matchAll(/https?:\/\/[^\s"'<>()\\^`{}|\u0000-\u001f\u007f-\u009f]{4,2000}/gi)) {
    const limpia = hallado[0].replace(/(?<![.,;:!?])[.,;:!?]+$/, '')
    if (!SIN_RUIDO.test(limpia)) halladas.add(limpia)
    if (halladas.size >= maximo) break
  }
  return [...halladas]
}

export function textosDelBinario(bytes, { minimo = 6, tope = 6_000_000 } = {}) {
  const fuente = bytes.subarray(0, tope)
  const salida = []
  let actual = ''
  for (let i = 0; i < fuente.length; i += 1) {
    const byte = fuente[i]
    if (byte >= 32 && byte < 127) actual += String.fromCharCode(byte)
    else {
      if (actual.length >= minimo) salida.push(actual)
      actual = ''
    }
  }
  if (actual.length >= minimo) salida.push(actual)
  for (const paridad of [0, 1]) {
    let ancho = ''
    for (let i = paridad; i + 1 < fuente.length; i += 2) {
      if (fuente[i + 1] === 0 && fuente[i] >= 32 && fuente[i] < 127) ancho += String.fromCharCode(fuente[i])
      else {
        if (ancho.length >= minimo) salida.push(ancho)
        ancho = ''
      }
    }
    if (ancho.length >= minimo) salida.push(ancho)
  }
  return salida.join('\n')
}
