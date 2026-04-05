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

export async function GET(req: NextRequest) {
  if (!await verificarAdmin()) return NextResponse.json({ error: 'No autorizado' }, { status: 401 })
  const { searchParams } = new URL(req.url)
  const tipo = searchParams.get('tipo')

  if (tipo === 'se') return NextResponse.json(await prisma.serviciosEscolares.findMany({ include: { campus: true } }))
  if (tipo === 'receptor') return NextResponse.json(await prisma.receptorFijo.findMany())
  if (tipo === 'carrera') return NextResponse.json(await prisma.carrera.findMany())

  const where: any = {}
  if (tipo === 'titular') where.rol = 'TITULAR'
  else if (tipo === 'asistente') where.rol = 'ASISTENTE'
  else if (tipo === 'admin') where.rol = 'ADMIN'

  return NextResponse.json(await prisma.user.findMany({
    where, include: { campus: true, carrera: true }, orderBy: { nombre: 'asc' }
  }))
}

export async function POST(req: NextRequest) {
  if (!await verificarAdmin()) return NextResponse.json({ error: 'No autorizado' }, { status: 401 })
  const body = await req.json()
  const { entidad, ...data } = body

  try {
    if (entidad === 'usuario') {
      const u = await prisma.user.create({
        data: {
          nombre: data.nombre,
          name: data.nombre,
          email: data.correo || data.email,
          rol: data.rol || 'ASISTENTE',
          campusId: data.campusId ? Number(data.campusId) : null,
          carreraId: data.carreraId ? Number(data.carreraId) : null,
          activo: true,
        }
      })
      return NextResponse.json(u)
    }
    if (entidad === 'se') return NextResponse.json(await prisma.serviciosEscolares.create({ data }))
    if (entidad === 'receptor') return NextResponse.json(await prisma.receptorFijo.create({ data }))
    return NextResponse.json({ error: 'Entidad no válida' }, { status: 400 })
  } catch (e: any) {
    if (e.code === 'P2002') return NextResponse.json({ error: 'El correo ya existe' }, { status: 409 })
    return NextResponse.json({ error: e.message }, { status: 500 })
  }
}

export async function PUT(req: NextRequest) {
  if (!await verificarAdmin()) return NextResponse.json({ error: 'No autorizado' }, { status: 401 })
  const body = await req.json()
  const { entidad, id, ...data } = body

  try {
    if (entidad === 'usuario') {
      // Convertir id a número (la BD usa Int aunque el schema diga String)
      const numId = Number(id)
      const actual = await (prisma.user as any).findUnique({ where: { id: numId } })
      if (!actual) return NextResponse.json({ error: 'Usuario no encontrado' }, { status: 404 })

      const nuevoEmail = data.correo || data.email
      const u = await (prisma.user as any).update({
        where: { id: numId },
        data: {
          nombre: data.nombre,
          name: data.nombre,
          rol: data.rol,
          activo: data.activo !== undefined
            ? (data.activo === 'true' || data.activo === true)
            : actual.activo,
          campusId: data.campusId ? Number(data.campusId) : null,
          carreraId: data.carreraId ? Number(data.carreraId) : null,
          ...(nuevoEmail && nuevoEmail !== actual.email ? { email: nuevoEmail } : {}),
        }
      })
      return NextResponse.json(u)
    }
    if (entidad === 'se') return NextResponse.json(
      await prisma.serviciosEscolares.update({ where: { id: Number(id) }, data })
    )
    if (entidad === 'receptor') return NextResponse.json(
      await prisma.receptorFijo.update({ where: { id: Number(id) }, data })
    )
    return NextResponse.json({ error: 'Entidad no válida' }, { status: 400 })
  } catch (e: any) {
    if (e.code === 'P2002') return NextResponse.json({ error: 'El correo ya existe' }, { status: 409 })
    return NextResponse.json({ error: e.message }, { status: 500 })
  }
}

export async function DELETE(req: NextRequest) {
  if (!await verificarAdmin()) return NextResponse.json({ error: 'No autorizado' }, { status: 401 })
  const { searchParams } = new URL(req.url)
  const entidad = searchParams.get('entidad')
  const id = searchParams.get('id')!

  try {
    if (entidad === 'usuario') {
      await (prisma.user as any).update({
        where: { id: Number(id) },
        data: { activo: false }
      })
      return NextResponse.json({ ok: true })
    }
    if (entidad === 'se') {
      await prisma.serviciosEscolares.update({ where: { id: Number(id) }, data: { activo: false } })
      return NextResponse.json({ ok: true })
    }
    if (entidad === 'receptor') {
      await prisma.receptorFijo.update({ where: { id: Number(id) }, data: { activo: false } })
      return NextResponse.json({ ok: true })
    }
    return NextResponse.json({ error: 'Entidad no válida' }, { status: 400 })
  } catch (e: any) {
    return NextResponse.json({ error: e.message }, { status: 500 })
  }
}
