import { createClient } from 'https://esm.sh/@supabase/supabase-js@2'
import { cuentaDeServicio, enviarAvisos } from './fcm.ts'
import { configCorreo, mandarCorreo } from '../_shared/correo.ts'
import { conCors, demasiados, pasaLimite } from '../_shared/seguridad.ts'

const cors = {
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
}

const SITIO = 'https://safeguard-ar.vercel.app'
const HORA = new Intl.DateTimeFormat('es-AR', {
  timeZone: 'America/Argentina/Buenos_Aires',
  day: 'numeric',
  month: 'long',
  hour: '2-digit',
  minute: '2-digit',
})

function json(body: unknown, status = 200) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { ...cors, 'Content-Type': 'application/json' },
  })
}

function administra(rol: string | null) {
  const texto = (rol ?? '').trim().toLowerCase()
  return texto.startsWith('admin') || texto === 'tecnico'
}

function escapar(valor: string) {
  return valor.replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;')
}

function describir(agente: string) {
  if (/SafeGuardApp\//.test(agente)) return 'la app de SafeGuard en Android'
  const navegador = /Edg\//.test(agente)
    ? 'Edge'
    : /OPR\//.test(agente)
      ? 'Opera'
      : /Firefox\//.test(agente)
        ? 'Firefox'
        : /Chrome\//.test(agente)
          ? 'Chrome'
          : /Safari\//.test(agente)
            ? 'Safari'
            : 'un navegador'
  const sistema = /Android/.test(agente)
    ? 'Android'
    : /iPhone|iPad/.test(agente)
      ? 'iPhone o iPad'
      : /Windows/.test(agente)
        ? 'Windows'
        : /Mac OS X/.test(agente)
          ? 'Mac'
          : /Linux/.test(agente)
            ? 'Linux'
            : ''
  return sistema ? `${navegador} en ${sistema}` : navegador
}

async function huellaDe(usuarioId: string, dispositivo: string) {
  const bytes = new TextEncoder().encode(`${usuarioId}:${dispositivo}`)
  const digest = await crypto.subtle.digest('SHA-256', bytes)
  return [...new Uint8Array(digest)].map((b) => b.toString(16).padStart(2, '0')).join('')
}

Deno.serve(conCors(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: cors })

  const url = Deno.env.get('SUPABASE_URL') ?? ''
  const publica = Deno.env.get('SUPABASE_ANON_KEY') ?? Deno.env.get('SUPABASE_PUBLISHABLE_KEY') ?? ''
  const comoUsuario = createClient(url, publica, {
    global: { headers: { Authorization: req.headers.get('Authorization') ?? '' } },
  })
  const { data: quien } = await comoUsuario.auth.getUser()
  const usuario = quien?.user
  if (!usuario?.id) return json({ ok: false }, 401)

  let dispositivo = ''
  try {
    const body = await req.json()
    dispositivo = typeof body?.dispositivo === 'string' ? body.dispositivo.trim() : ''
  } catch {
    dispositivo = ''
  }
  if (!/^[A-Za-z0-9-]{16,64}$/.test(dispositivo)) return json({ ok: false }, 400)

  const admin = createClient(url, Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') ?? '')
  if (!(await pasaLimite(admin, `avisar-ingreso:${usuario.id}`, 20, 3600))) return demasiados()

  const { data: membresia } = await admin
    .from('usuarios_admin')
    .select('rol')
    .eq('auth_user_id', usuario.id)
    .maybeSingle()
  if (!administra(membresia?.rol ?? null)) return json({ ok: true, aviso: 'nada' })

  const huella = await huellaDe(usuario.id, dispositivo)
  const ahora = new Date()
  const descripcion = describir(req.headers.get('User-Agent') ?? '').slice(0, 80)

  const { data: conocidos, error: falloLectura } = await admin
    .from('admin_dispositivos')
    .select('huella')
    .eq('usuario_id', usuario.id)
  if (falloLectura) return json({ ok: false }, 500)

  if ((conocidos ?? []).some((fila) => fila.huella === huella)) {
    await admin
      .from('admin_dispositivos')
      .update({ ultimo_ingreso: ahora.toISOString(), descripcion })
      .eq('usuario_id', usuario.id)
      .eq('huella', huella)
    return json({ ok: true, aviso: 'nada' })
  }

  const { error: falloAlta } = await admin
    .from('admin_dispositivos')
    .insert({ usuario_id: usuario.id, huella, descripcion })
  if (falloAlta) return json({ ok: true, aviso: 'nada' })

  if ((conocidos ?? []).length === 0) return json({ ok: true, aviso: 'primero' })

  const cuando = HORA.format(ahora)
  const titulo = 'Entraron a tu cuenta desde un dispositivo nuevo'
  const resumen = `Desde ${descripcion}, el ${cuando} (hora de Argentina).`

  let alCelular = 0
  const cuenta = cuentaDeServicio()
  if (cuenta) {
    const { data: celulares } = await admin.from('push_dispositivos').select('token').eq('usuario_id', usuario.id)
    try {
      const resultado = await enviarAvisos(cuenta, (celulares ?? []).map((fila) => fila.token), {
        titulo,
        texto: `${resumen} Si no fuiste vos, cambiá la contraseña.`,
        ruta: '/perfil/seguridad',
      })
      alCelular = resultado.enviados
      if (resultado.invalidos.length > 0) {
        await admin.from('push_dispositivos').delete().in('token', resultado.invalidos)
      }
    } catch {
      alCelular = 0
    }
  }

  const correo = configCorreo()
  const para = usuario.email?.trim()
  let porCorreo = false
  if (correo && para) {
    const parrafos = [
      `Entraron a tu cuenta de SafeGuard, la que administra PhishGuard en tu empresa, desde un dispositivo que no habíamos visto. ${resumen}`,
      'Si fuiste vos, no hace falta que hagas nada.',
      `Si no fuiste vos, cambiá la contraseña ya desde ${SITIO}/panel/perfil. Nunca te vamos a pedir la contraseña por correo ni por WhatsApp.`,
    ]
    try {
      await mandarCorreo(correo, {
        nombre: 'SafeGuard',
        para,
        asunto: titulo,
        texto: parrafos.join('\n\n'),
        html: parrafos.map((parrafo) => `<p>${escapar(parrafo)}</p>`).join(''),
      })
      porCorreo = true
    } catch {
      porCorreo = false
    }
  }

  return json({ ok: true, aviso: porCorreo || alCelular > 0 ? 'enviado' : 'sin destinatario' })
}))
