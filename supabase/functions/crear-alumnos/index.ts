// Spec 002, T14: alta de alumnos desde el CSV. Crea cuentas ya aprobadas y envía la invitación.
// La clave service_role solo existe aquí (variable de entorno de la función), nunca en el cliente ni en el repo.
import { createClient } from 'npm:@supabase/supabase-js@2'

const cors = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
}
const json = (estado: number, cuerpo: unknown) =>
  new Response(JSON.stringify(cuerpo), {
    status: estado,
    headers: { ...cors, 'Content-Type': 'application/json' },
  })

type Alumno = {
  nombre: string
  correo: string
  nacimiento: string
  telefono?: string
  clases?: string[]
  tutor?: { nombre: string; contacto: string; consentimiento: boolean }
}

const CORREO = /^[^\s@]+@[^\s@]+\.[^\s@]+$/
const MAX_FILAS = 200

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: cors })
  if (req.method !== 'POST') return json(405, { error: 'Método no permitido' })

  const url = Deno.env.get('SUPABASE_URL')!
  const usuario = createClient(url, Deno.env.get('SUPABASE_ANON_KEY')!, {
    global: { headers: { Authorization: req.headers.get('Authorization') ?? '' } },
  })
  const { data: sesion } = await usuario.auth.getUser()
  if (!sesion.user) return json(401, { error: 'Sesión no válida' })

  // Quien llama debe ser Dean o Rector activo; el Dean solo actúa en su academia.
  const { data: yo } = await usuario
    .from('perfiles')
    .select('rol, estado, academia_id')
    .eq('id', sesion.user.id)
    .single()
  if (!yo || yo.estado !== 'activo' || !['dean', 'rector'].includes(yo.rol)) {
    return json(403, { error: 'No tienes permiso para dar de alta alumnos' })
  }

  let cuerpo: { academiaId?: string; alumnos?: Alumno[]; redirectTo?: string }
  try {
    cuerpo = await req.json()
  } catch {
    return json(400, { error: 'Cuerpo no válido' })
  }
  const academiaId = yo.rol === 'dean' ? yo.academia_id : cuerpo.academiaId
  const alumnos = cuerpo.alumnos ?? []
  if (!academiaId) return json(400, { error: 'Falta la academia' })
  if (alumnos.length === 0 || alumnos.length > MAX_FILAS) {
    return json(400, { error: `Envía entre 1 y ${MAX_FILAS} alumnos` })
  }

  const admin = createClient(url, Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!, {
    auth: { persistSession: false },
  })
  const { data: academia } = await admin
    .from('academias')
    .select('id')
    .eq('id', academiaId)
    .eq('activa', true)
    .maybeSingle()
  if (!academia) return json(400, { error: 'La academia no existe o está desactivada' })
  const { data: clases } = await admin
    .from('clases')
    .select('id, nombre')
    .eq('academia_id', academiaId)
    .eq('activa', true)
  const clasePorNombre = new Map((clases ?? []).map((c) => [c.nombre.toLowerCase(), c.id]))
  const hoy = new Date().toLocaleDateString('sv-SE', { timeZone: 'Europe/Madrid' })

  const resultados: { correo: string; ok: boolean; error?: string }[] = []
  for (const a of alumnos) {
    const correo = (a.correo ?? '').trim()
    if (!CORREO.test(correo) || !a.nombre?.trim() || !a.nacimiento) {
      resultados.push({ correo, ok: false, error: 'Datos incompletos' })
      continue
    }
    const { data, error } = await admin.auth.admin.inviteUserByEmail(correo, {
      redirectTo: cuerpo.redirectTo,
      data: {
        rol: 'alumno',
        academia_id: academiaId,
        nombre: a.nombre.trim(),
        telefono: (a.telefono ?? '').trim(),
        nacimiento: a.nacimiento,
        tutor_nombre: a.tutor?.nombre,
        tutor_contacto: a.tutor?.contacto,
        tutor_consentimiento: a.tutor?.consentimiento,
      },
    })
    if (error || !data.user) {
      const limite = /rate limit/i.test(error?.message ?? '')
      resultados.push({
        correo,
        ok: false,
        error: limite
          ? 'Se alcanzó el límite de correos de Supabase; reintenta más tarde'
          : /already|registered/i.test(error?.message ?? '')
            ? 'Ya existe una cuenta con ese correo'
            : 'No se pudo crear la cuenta',
      })
      continue
    }
    // Cuenta ya aprobada (R3): no pasa por la aprobación del Dean.
    const id = data.user.id
    await admin.from('perfiles').update({ estado: 'activo' }).eq('id', id)
    await admin
      .from('tutores')
      .update({ verificado_por: sesion.user.id, verificado_en: new Date().toISOString() })
      .eq('alumno_id', id)
    const filas = (a.clases ?? [])
      .map((n) => clasePorNombre.get(n.toLowerCase()))
      .filter((c): c is string => !!c)
      .map((clase_id) => ({ alumno_id: id, clase_id, desde: hoy }))
    if (filas.length) await admin.from('matriculas').insert(filas)
    resultados.push({ correo, ok: true })
  }
  return json(200, { resultados })
})
