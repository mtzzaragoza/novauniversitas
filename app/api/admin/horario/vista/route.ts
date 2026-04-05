import { NextRequest, NextResponse } from 'next/server'
import { auth } from '@/auth'
import { prisma } from '@/lib/db'

export async function GET(req: NextRequest) {
  const session = await auth()
  if (!session?.user?.email) return NextResponse.json({ error: 'No autorizado' }, { status: 401 })

  const { searchParams } = new URL(req.url)
  const carreraId = Number(searchParams.get('carreraId'))
  const semestre = searchParams.get('semestre') ?? undefined

  if (!carreraId) return NextResponse.json({ error: 'carreraId requerido' }, { status: 400 })

  const clases = await prisma.clase.findMany({
    where: {
      carreraId,
      ...(semestre ? { semestre } : {}),
    },
    include: {
      titular: { select: { id: true, nombre: true, email: true } },
      asistentes: {
        include: {
          asistente: { select: { id: true, nombre: true, email: true } },
          campus: { select: { nombre: true } },
        },
        orderBy: { posicion: 'asc' },
      },
    },
    orderBy: [{ diaSemana: 'asc' }, { horaInicio: 'asc' }],
  })

  return NextResponse.json(clases)
}
