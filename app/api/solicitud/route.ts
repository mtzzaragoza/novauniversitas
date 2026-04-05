import { NextRequest, NextResponse } from 'next/server'
import { auth } from '@/auth'
import { prisma } from '@/lib/db'
import { detectarClasesYDestinatarios } from '@/lib/detectar-clases'
import { enviarNotificaciones } from '@/lib/mailer'

export async function POST(req: NextRequest) {
  try {
    const session = await auth()
    if (!session?.user?.email) {
      return NextResponse.json({ error: 'No autorizado' }, { status: 401 })
    }

    const usuario = await prisma.user.findUnique({
      where: { email: session.user.email },
    })
    if (!usuario || !usuario.activo) {
      return NextResponse.json({ error: 'Usuario no encontrado' }, { status: 403 })
    }

    const body = await req.json()
    const { tipo, fechaInicio, fechaFin, todoElDia, horaInicio, horaFin, justificacion } = body

    // Validaciones básicas
    if (!tipo || !fechaInicio || !fechaFin || !justificacion?.trim()) {
      return NextResponse.json({ error: 'Faltan campos requeridos' }, { status: 400 })
    }
    if (!['AUSENCIA', 'TARDE_TEMPRANO'].includes(tipo)) {
      return NextResponse.json({ error: 'Tipo de permiso inválido' }, { status: 400 })
    }
    if (!todoElDia && (!horaInicio || !horaFin)) {
      return NextResponse.json({ error: 'Especifica el rango horario' }, { status: 400 })
    }

    // Parsear como fecha local (mediodía) para evitar desfase de zona horaria UTC-6
    const [iy, im, id] = fechaInicio.split('-').map(Number)
    const [fy, fm, fd] = fechaFin.split('-').map(Number)
    const inicio = new Date(iy, im - 1, id, 12, 0, 0)
    const fin = new Date(fy, fm - 1, fd, 12, 0, 0)
    if (isNaN(inicio.getTime()) || isNaN(fin.getTime()) || inicio > fin) {
      return NextResponse.json({ error: 'Fechas inválidas' }, { status: 400 })
    }

    // Detectar clases y destinatarios automáticamente
    const { datos, correosCompletos, correosSimples, clasesIds } =
      await detectarClasesYDestinatarios({
        solicitanteId: Number(usuario.id),
        tipo,
        fechaInicio: inicio,
        fechaFin: fin,
        todoElDia: Boolean(todoElDia),
        horaInicio,
        horaFin,
        justificacion: justificacion.trim(),
      })

    // Guardar solicitud en BD
    const solicitud = await prisma.solicitud.create({
      data: {
        solicitanteId: Number(usuario.id),
        tipo,
        fechaInicio: inicio,
        fechaFin: fin,
        todoElDia: Boolean(todoElDia),
        horaInicio: todoElDia ? null : horaInicio,
        horaFin: todoElDia ? null : horaFin,
        justificacion: justificacion.trim(),
        clasesJson: JSON.stringify(clasesIds),
        correosJson: JSON.stringify({ completos: correosCompletos, simples: correosSimples }),
      },
    })

    // Enviar correos
    const resultado = await enviarNotificaciones(datos, correosCompletos, correosSimples)

    return NextResponse.json({
      success: true,
      solicitudId: solicitud.id,
      clasesDetectadas: datos.clases.length,
      correosEnviados: resultado.enviados,
      errores: resultado.errores,
    })
  } catch (error) {
    console.error('Error en solicitud:', error)
    return NextResponse.json({ error: 'Error interno del servidor' }, { status: 500 })
  }
}

export async function GET(req: NextRequest) {
  try {
    const session = await auth()
    if (!session?.user?.email) {
      return NextResponse.json({ error: 'No autorizado' }, { status: 401 })
    }
    const usuario = await prisma.user.findUnique({
      where: { email: session.user.email },
    })
    if (!usuario) return NextResponse.json({ error: 'No encontrado' }, { status: 404 })

    const solicitudes = await prisma.solicitud.findMany({
      where: { solicitanteId: usuario.id },
      orderBy: { createdAt: 'desc' },
      take: 20,
    })
    return NextResponse.json(solicitudes)
  } catch (error) {
    return NextResponse.json({ error: 'Error interno' }, { status: 500 })
  }
}
