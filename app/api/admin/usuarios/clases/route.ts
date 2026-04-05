import { NextRequest, NextResponse } from 'next/server'
import { auth } from '@/auth'
import { prisma } from '@/lib/db'

export async function GET(req: NextRequest) {
  const session = await auth()
  if (!session?.user?.email) return NextResponse.json({ error: 'No autorizado' }, { status: 401 })

  const { searchParams } = new URL(req.url)
  const userId = searchParams.get('userId')
  if (!userId) return NextResponse.json({ error: 'userId requerido' }, { status: 400 })

  // Clases como titular
  const comoTitular = await prisma.clase.findMany({
    where: { titularId: userId },
    select: { id: true, materia: true, diaSemana: true, horaInicio: true, horaFin: true, semestre: true, carrera: { select: { nombre: true } } },
    orderBy: [{ diaSemana: 'asc' }, { horaInicio: 'asc' }],
  })

  // Clases como asistente
  const asignaciones = await prisma.asignacionSala.findMany({
    where: { asistenteId: userId },
    include: {
      clase: {
        select: { id: true, materia: true, diaSemana: true, horaInicio: true, horaFin: true, semestre: true, carrera: { select: { nombre: true } } }
      },
      campus: { select: { nombre: true } }
    },
  })
  const comoAsistente = asignaciones.map((a: any) => ({
    ...a.clase,
    comoAsistente: true,
    campusAsistente: a.campus?.nombre,
  }))

  // Unir y deduplicar
  const todas = [...comoTitular.map((c: any) => ({...c, comoAsistente: false})), ...comoAsistente]
  const unicas = todas.filter((c, idx, arr) => arr.findIndex(x => x.id === c.id && x.comoAsistente === c.comoAsistente) === idx)

  return NextResponse.json(unicas)
}
