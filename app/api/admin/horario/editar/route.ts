import { NextRequest, NextResponse } from 'next/server'
import { auth } from '@/auth'
import { prisma } from '@/lib/db'

async function verificarAdmin() {
  const session = await auth()
  if (!session?.user?.email) return null
  const u = await prisma.user.findUnique({ where: { email: session.user.email } })
  if (!u || u.rol !== 'ADMIN') return null
  return u
}

export async function PUT(req: NextRequest) {
  if (!await verificarAdmin()) return NextResponse.json({ error: 'No autorizado' }, { status: 401 })

  const body = await req.json()
  const { claseId, titularId, asistentes } = body

  try {
    // Actualizar titular — titularId puede ser Int en la BD real
    await (prisma.clase as any).update({
      where: { id: Number(claseId) },
      data: { titularId: titularId ? Number(titularId) : null },
    })

    // Eliminar asignaciones actuales
    await prisma.asignacionSala.deleteMany({
      where: { claseId: Number(claseId) }
    })

    // Crear nuevas asignaciones
    for (const a of asistentes) {
      if (!a.usuarioId) continue
      await (prisma.asignacionSala as any).create({
        data: {
          claseId: Number(claseId),
          asistenteId: Number(a.usuarioId),
          campusId: Number(a.campusId),
          posicion: Number(a.posicion),
          codigoSala: a.codigoSala || 'ST',
        },
      })
    }

    return NextResponse.json({ ok: true })
  } catch (e: any) {
    console.error('Error editar horario:', e.message)
    return NextResponse.json({ error: e.message }, { status: 500 })
  }
}
