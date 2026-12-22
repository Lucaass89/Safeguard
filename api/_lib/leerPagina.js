export function cuantoHay() {
  const cuerpo = document.body
  if (!cuerpo) return ''
  const letras = (cuerpo.innerText ?? '').trim().length
  const cosas = cuerpo.querySelectorAll('input, img, svg, iframe, canvas, video').length
  return letras + cosas > 0 ? `${location.href}|${letras}|${cosas}|${document.readyState}` : ''
}

export function leerLoQueSeVe() {
  const DE_TARJETA = /cvv|cvc|csc|card.?num|cardnumber|numero.?(?:de.?)?tarjeta|cc-(?:number|csc|exp)|nro.?tarjeta/i
  const DE_CODIGO = /otp|one-time-code|token|codigo|c[oó]digo|verification.?code|sms.?code/i
  const DE_DATOS = /dni|cuil|cuit|documento|cbu|cvu/i
  const PIEZAS_DE_CONTROL =
    '.cf-turnstile, [name="cf-turnstile-response"], #challenge-form, #challenge-stage, #challenge-running, .h-captcha, [name="h-captcha-response"], .g-recaptcha:not([data-size="invisible"]), #px-captcha, #sec-if-cpt-container, iframe[src*="challenges.cloudflare.com"], iframe[src*="hcaptcha.com"], iframe[src*="captcha-delivery.com"], iframe[src*="arkoselabs.com"], iframe[src*="_Incapsula_Resource"], iframe[src*="recaptcha"]:not([src*="size=invisible"])'
  const DICE_CONTROL =
    /no soy un robot|(?:que|si) (?:usted |t[uú] |vos )?(?:no )?(?:sos|eres|es) (?:una? )?(?:ser )?(?:human[oa]|bot|robot)\b|(?:you are|you['’]re|i am|i['’]m) (?:(?:a )?human|not a (?:ro)?bot)\b|checking (?:your browser|if the site connection is secure)/i
  const TECLA_EJECUTAR = /(?:\bwin(?:dows)?|⊞)(?:[\s()[\]⊞"'“”]|key|button|logo|tecla)*\+\s*["'“”[(]?[rx]\b/i
  const TECLA_PEGAR = /\b(?:ctrl|control)[\s)\]"'“”]*\+\s*["'“”[(]?v\b/i
  const deLetra = (valor) => String(valor ?? '').replace(/\s+/g, ' ').trim()
  const seVe = (nodo) => {
    const caja = nodo.getBoundingClientRect()
    if (caja.width < 8 || caja.height < 8) return false
    const estilo = getComputedStyle(nodo)
    return estilo.visibility !== 'hidden' && estilo.display !== 'none' && Number(estilo.opacity) > 0.05
  }
  const pide = { clave: false, tarjeta: false, codigo: false, datos: false }
  const zonas = []
  const vista = window.visualViewport ?? { width: innerWidth, height: innerHeight, offsetLeft: 0, offsetTop: 0 }
  const anotar = (que, nodo) => {
    pide[que] = true
    const caja = nodo.getBoundingClientRect()
    const lugar = [(caja.left - vista.offsetLeft) / vista.width, (caja.top - vista.offsetTop) / vista.height, caja.width / vista.width, caja.height / vista.height]
    const [x, y, w, h] = lugar.map((valor) => Math.round(valor * 10000) / 10000)
    if (zonas.length < 4 && y >= 0 && y + h <= 1 && x + w > 0 && x < 1) zonas.push({ que, x, y, w, h })
  }
  for (const campo of document.querySelectorAll('input, textarea')) {
    if (['hidden', 'submit', 'button', 'checkbox', 'radio', 'search', 'image'].includes(campo.type) || !seVe(campo)) continue
    const rotulo = campo.labels?.[0]?.textContent ?? ''
    const datos = `${campo.name} ${campo.id} ${campo.autocomplete} ${campo.placeholder} ${campo.getAttribute('aria-label') ?? ''} ${rotulo}`.slice(0, 400)
    if (DE_TARJETA.test(datos)) anotar('tarjeta', campo)
    else if (campo.type === 'password') anotar('clave', campo)
    else if (DE_CODIGO.test(datos)) anotar('codigo', campo)
    else if (DE_DATOS.test(datos)) anotar('datos', campo)
  }
  const texto = deLetra(document.body?.innerText)
  const seLlena = [...document.querySelectorAll('input, textarea, select')].some((campo) => !['hidden', 'submit', 'button', 'checkbox', 'radio', 'image', 'reset'].includes(campo.type) && seVe(campo))
  const orden = texto.length < 1500 && TECLA_EJECUTAR.test(texto) && TECLA_PEGAR.test(texto)
  const control = !orden && !seLlena && texto.length < 900 && (Boolean(document.querySelector(PIEZAS_DE_CONTROL)) || DICE_CONTROL.test(texto))
  const deFondo = (nodo) => seVe(nodo) && getComputedStyle(nodo).backgroundImage.includes('url(')
  const hayImagen =
    [...document.images].some(seVe) || Boolean(document.querySelector('canvas, video, svg, iframe')) || [...document.querySelectorAll('body, body *')].slice(0, 300).some(deFondo)
  const titulos = [...document.querySelectorAll('h1, h2')].filter(seVe).slice(0, 3).map((nodo) => deLetra(nodo.textContent).slice(0, 120))
  const nombreDe = (nodo) => deLetra(nodo.getAttribute('alt') || nodo.getAttribute('aria-label') || nodo.querySelector?.('title')?.textContent).slice(0, 80)
  const logo = [...document.querySelectorAll('img[alt], svg, [role="img"][aria-label]')]
    .slice(0, 400)
    .find((nodo) => nombreDe(nodo) && /logo|marca|brand/i.test(`${nombreDe(nodo)} ${nodo.getAttribute('class')} ${nodo.id} ${(nodo.getAttribute('src') ?? '').slice(0, 300)}`) && seVe(nodo))
  const sitio = document.querySelector('meta[property="og:site_name"]')?.content ?? ''
  return {
    titulo: deLetra(document.title).slice(0, 140),
    encabezado: [deLetra(sitio).slice(0, 60), ...titulos].filter(Boolean).join(' · ').slice(0, 300),
    logo: logo ? nombreDe(logo) : '',
    vacia: !control && !seLlena && !texto && !hayImagen,
    control,
    orden,
    pide,
    zonas,
  }
}
