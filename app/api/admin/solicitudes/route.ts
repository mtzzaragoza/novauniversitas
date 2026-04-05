import { NextRequest, NextResponse } from 'next/server'
import { auth } from '@/auth'
import { prisma } from '@/lib/db'

export async function GET(req: NextRequest) {
  const session = await auth()
  if (!session?.user?.email) return NextResponse.json({ error: 'No autorizado' }, { status: 401 })

  const usuario = await prisma.user.findUnique({ where: { email: session.user.email } })
  if (!usuario || usuario.rol !== 'ADMIN') return NextResponse.json({ error: 'No autorizado' }, { status: 403 })

  const { searchParams } = new URL(req.url)
  const page = Number(searchParams.get('page') ?? 1)
  const limit = 20
  const skip = (page - 1) * limit

  const [total, solicitudes] = await Promise.all([
    prisma.solicitud.count(),
    prisma.solicitud.findMany({
      skip,
      take: limit,
      orderBy: { createdAt: 'desc' },
      include: { solicitante: { include: { campus: true, carrera: true } } },
    }),
  ])

  return NextResponse.json({ total, page, solicitudes })
}
