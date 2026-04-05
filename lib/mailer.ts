import nodemailer from 'nodemailer'

const transporter = nodemailer.createTransport({
  host: process.env.SMTP_HOST,
  port: Number(process.env.SMTP_PORT) || 587,
  secure: false,
  auth: {
    user: process.env.SMTP_USER,
    pass: process.env.SMTP_PASS,
  },
})

export interface ClaseAfectada {
  materia: string
  horaInicio: string
  horaFin: string
  diaSemana: string
  carrera: string
  semestre: string
}

export interface DatosSolicitud {
  solicitante: { nombre: string; correo: string; rol: string; campus: string }
  tipo: 'AUSENCIA' | 'TARDE_TEMPRANO'
  fechaInicio: string
  fechaFin: string
  todoElDia: boolean
  horaInicio?: string
  horaFin?: string
  justificacion: string
  clases: ClaseAfectada[]
}

function tipoPermiso(tipo: string) {
  return tipo === 'AUSENCIA' ? 'Ausencia' : 'Llegada tarde / Salida temprana'
}

function formatFechas(inicio: string, fin: string) {
  if (inicio === fin) return inicio
  return `del ${inicio} al ${fin}`
}

function horarioTexto(datos: DatosSolicitud) {
  if (datos.todoElDia) return 'todo el día'
  return `de ${datos.horaInicio} a ${datos.horaFin} hrs`
}

function clasesHtml(clases: ClaseAfectada[]) {
  if (!clases.length) return '<p>No se detectaron clases afectadas en el horario.</p>'
  return `
    <table style="width:100%;border-collapse:collapse;margin-top:8px;">
      <thead>
        <tr style="background:#1e3a5f;color:#fff;">
          <th style="padding:8px;text-align:left;">Materia</th>
          <th style="padding:8px;text-align:left;">Carrera</th>
          <th style="padding:8px;text-align:left;">Horario</th>
          <th style="padding:8px;text-align:left;">Día</th>
        </tr>
      </thead>
      <tbody>
        ${clases.map((c, i) => `
          <tr style="background:${i % 2 === 0 ? '#f8fafc' : '#fff'};">
            <td style="padding:8px;border-bottom:1px solid #e2e8f0;">${c.materia}</td>
            <td style="padding:8px;border-bottom:1px solid #e2e8f0;">${c.carrera} (${c.semestre})</td>
            <td style="padding:8px;border-bottom:1px solid #e2e8f0;">${c.horaInicio} - ${c.horaFin}</td>
            <td style="padding:8px;border-bottom:1px solid #e2e8f0;">${c.diaSemana}</td>
          </tr>`).join('')}
      </tbody>
    </table>`
}

const baseHtml = (contenido: string) => `
<!DOCTYPE html>
<html>
<head><meta charset="UTF-8"><meta name="viewport" content="width=device-width,initial-scale=1"></head>
<body style="margin:0;padding:0;font-family:Arial,sans-serif;background:#f1f5f9;">
  <div style="max-width:620px;margin:30px auto;background:#fff;border-radius:10px;overflow:hidden;box-shadow:0 2px 12px rgba(0,0,0,.1);">
    <div style="background:#1e3a5f;padding:24px 32px;text-align:center;">
      <h1 style="color:#fff;margin:0;font-size:22px;letter-spacing:1px;">NovaUniversitas</h1>
      <p style="color:#94b8d8;margin:4px 0 0;font-size:13px;">Sistema de Gestión de Permisos Docentes</p>
    </div>
    <div style="padding:28px 32px;">
      ${contenido}
    </div>
    <div style="background:#f8fafc;padding:16px 32px;text-align:center;border-top:1px solid #e2e8f0;">
      <p style="color:#94a3b8;font-size:12px;margin:0;">Este correo fue generado automáticamente. Por favor no responda directamente.</p>
    </div>
  </div>
</body>
</html>`

// ── Correo COMPLETO (Vice Rector, RH, Jefe de Carrera) ──────────────────────
export function htmlCorreoCompleto(datos: DatosSolicitud) {
  return baseHtml(`
    <h2 style="color:#1e3a5f;margin-top:0;">Solicitud de Permiso Docente</h2>
    <p style="color:#475569;">Se ha registrado la siguiente solicitud de permiso:</p>
    <table style="width:100%;border-collapse:collapse;margin-bottom:20px;">
      <tr><td style="padding:6px 0;color:#64748b;width:160px;">Docente:</td><td style="padding:6px 0;font-weight:600;color:#1e293b;">${datos.solicitante.nombre}</td></tr>
      <tr><td style="padding:6px 0;color:#64748b;">Correo:</td><td style="padding:6px 0;color:#1e293b;">${datos.solicitante.correo}</td></tr>
      <tr><td style="padding:6px 0;color:#64748b;">Campus:</td><td style="padding:6px 0;color:#1e293b;">${datos.solicitante.campus}</td></tr>
      <tr><td style="padding:6px 0;color:#64748b;">Tipo de permiso:</td><td style="padding:6px 0;color:#1e293b;"><span style="background:#dbeafe;color:#1d4ed8;padding:2px 10px;border-radius:20px;font-size:13px;">${tipoPermiso(datos.tipo)}</span></td></tr>
      <tr><td style="padding:6px 0;color:#64748b;">Fecha(s):</td><td style="padding:6px 0;color:#1e293b;">${formatFechas(datos.fechaInicio, datos.fechaFin)}</td></tr>
      <tr><td style="padding:6px 0;color:#64748b;">Horario:</td><td style="padding:6px 0;color:#1e293b;">${horarioTexto(datos)}</td></tr>
    </table>
    <div style="background:#f8fafc;border-left:4px solid #1e3a5f;padding:14px 18px;border-radius:0 6px 6px 0;margin-bottom:20px;">
      <p style="color:#64748b;font-size:13px;margin:0 0 4px;text-transform:uppercase;letter-spacing:.5px;">Justificación</p>
      <p style="color:#1e293b;margin:0;line-height:1.6;">${datos.justificacion}</p>
    </div>
    <h3 style="color:#1e3a5f;font-size:15px;">Clases afectadas</h3>
    ${clasesHtml(datos.clases)}
  `)
}

// ── Correo SIMPLE (asistentes, Servicios Escolares) ──────────────────────────
export function htmlCorreoSimple(datos: DatosSolicitud) {
  const accion = datos.tipo === 'AUSENCIA' ? 'no se presentará' : 'llegará tarde / saldrá temprano'
  return baseHtml(`
    <h2 style="color:#1e3a5f;margin-top:0;">Aviso de Ausencia Docente</h2>
    <p style="color:#475569;">Le informamos que el/la docente <strong style="color:#1e293b;">${datos.solicitante.nombre}</strong> 
    <strong>${accion}</strong> el día <strong>${formatFechas(datos.fechaInicio, datos.fechaFin)}</strong> 
    (${horarioTexto(datos)}).</p>
    <h3 style="color:#1e3a5f;font-size:15px;">Clases involucradas</h3>
    ${clasesHtml(datos.clases)}
    <p style="color:#94a3b8;font-size:13px;margin-top:20px;">Para más información, comuníquese con el área administrativa.</p>
  `)
}

// ── Magic Link ───────────────────────────────────────────────────────────────
export function htmlMagicLink(url: string) {
  return baseHtml(`
    <h2 style="color:#1e3a5f;margin-top:0;">Acceso al Sistema</h2>
    <p style="color:#475569;">Has solicitado acceso al Sistema de Permisos Docentes de NovaUniversitas.</p>
    <p style="color:#475569;">Haz clic en el siguiente botón para iniciar sesión. El enlace es válido por <strong>24 horas</strong>.</p>
    <div style="text-align:center;margin:30px 0;">
      <a href="${url}" style="background:#1e3a5f;color:#fff;padding:14px 32px;border-radius:8px;text-decoration:none;font-size:16px;font-weight:600;display:inline-block;">
        Iniciar Sesión →
      </a>
    </div>
    <p style="color:#94a3b8;font-size:13px;">Si no solicitaste este acceso, ignora este correo. No se realizará ningún cambio en tu cuenta.</p>
  `)
}

// ── Función principal de envío de notificaciones ─────────────────────────────
export async function enviarNotificaciones(
  datos: DatosSolicitud,
  correosCompletos: string[],
  correosSimples: string[],
) {
  const errores: string[] = []

  // Correos completos
  for (const correo of correosCompletos) {
    try {
      await transporter.sendMail({
        from: process.env.EMAIL_FROM,
        to: correo,
        subject: `[NovaUniversitas] Permiso docente – ${datos.solicitante.nombre} – ${datos.fechaInicio}`,
        html: htmlCorreoCompleto(datos),
      })
    } catch (e) {
      errores.push(`Error enviando a ${correo}: ${e}`)
    }
  }

  // Correos simples
  for (const correo of correosSimples) {
    try {
      await transporter.sendMail({
        from: process.env.EMAIL_FROM,
        to: correo,
        subject: `[NovaUniversitas] Aviso de ausencia – ${datos.solicitante.nombre} – ${datos.fechaInicio}`,
        html: htmlCorreoSimple(datos),
      })
    } catch (e) {
      errores.push(`Error enviando a ${correo}: ${e}`)
    }
  }

  if (errores.length) console.error('Errores de envío:', errores)
  return { enviados: correosCompletos.length + correosSimples.length, errores }
}

// ── Magic Link sender ─────────────────────────────────────────────────────────
export async function enviarMagicLink(correo: string, url: string) {
  await transporter.sendMail({
    from: process.env.EMAIL_FROM,
    to: correo,
    subject: '[NovaUniversitas] Tu enlace de acceso',
    html: htmlMagicLink(url),
  })
}
