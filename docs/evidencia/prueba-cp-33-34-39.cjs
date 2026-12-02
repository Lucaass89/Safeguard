const { chromium, devices } = require('playwright')
const S = process.argv[2] || __dirname
const BASE = 'http://localhost:5179'
const correo = [
  'Delivered-To: persona@example.com',
  'Received: from mail.mp-seguridad.net (mail.mp-seguridad.net [203.0.113.9])',
  'Authentication-Results: mx.google.com; spf=fail smtp.mailfrom=mp-seguridad.net; dkim=fail header.d=mercadopago.com.ar; dmarc=fail header.from=mercadopago.com.ar',
  'From: Mercado Pago <soporte@mp-seguridad.net>',
  'Reply-To: cobros@pagos-rapidos.ru',
  'To: persona@example.com',
  'Subject: Tu cuenta fue suspendida',
  'Date: Sat, 28 Nov 2026 10:00:00 -0300',
  'Content-Type: text/html; charset=UTF-8',
  '',
  '<p>Tu cuenta fue suspendida. Ingresá ahora para reactivarla:</p><a href="https://mp-seguridad.net/login">https://www.mercadopago.com.ar</a>',
].join('\n')

const casos = [
  { id: 'CP-33', texto: 'Hola, soy del Banco. Tu cuenta se bloquea hoy. Mandame el código que te llegó por SMS y entrá acá: bit.ly/3xYzAbc' },
  { id: 'CP-34', texto: correo },
  { id: 'CP-39-factura', pdf: S + '/factura_prueba.pdf' },
  { id: 'CP-39-convenio', pdf: require('path').join(__dirname, '../../frontend/public/convenio-piloto-safeguard.pdf') },
]

;(async () => {
  const navegador = await chromium.launch()
  const pixel = devices['Pixel 7']
  for (const c of casos) {
    const ctx = await navegador.newContext({ ...pixel, userAgent: pixel.userAgent + ' SafeGuardApp/7' })
    const p = await ctx.newPage()
    await p.goto(BASE + '/safelink', { waitUntil: 'networkidle' })
    const t0 = Date.now()
    if (c.pdf) {
      await p.setInputFiles('input.slapp-archivo-input', c.pdf)
    } else {
      await p.fill('textarea', c.texto)
      await p.click('button.slapp-revisar')
    }
    await p.waitForTimeout(1500)
    await p.waitForFunction(() => !document.querySelector('.slapp-pasos, [class*="pasos"]'), null, { timeout: 30000 }).catch(() => {})
    await p.waitForTimeout(12000)
    const texto = (await p.evaluate(() => document.body.innerText)).replace(/\s+/g, ' ')
    await p.screenshot({ path: `${S}/${c.id}.png` })
    console.log(c.id, ((Date.now() - t0) / 1000).toFixed(1) + 's', texto.slice(0, 420))
    await ctx.close()
  }
  await navegador.close()
})().catch((e) => { console.error('FALLO', e.message); process.exit(1) })
