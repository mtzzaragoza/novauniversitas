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

export async function POST(req: NextRequest) {
  if (!await verificarAdmin()) return NextResponse.json({ error: 'No autorizado' }, { status: 401 })
  const { entidad, ...data } = await req.json()
  try {
    const c = await prisma.carrera.create({ data })
    return NextResponse.json(c)
  } catch (e: any) {
    if (e.code === 'P2002') return NextResponse.json({ error: 'La carrera ya existe' }, { status: 409 })
    return NextResponse.json({ error: 'Error al crear' }, { status: 500 })
  }
}

export async function PUT(req: NextRequest) {
  if (!await verificarAdmin()) return NextResponse.json({ error: 'No autorizado' }, { status: 401 })
  const { entidad, id, ...data } = await req.json()
  try {
    const c = await prisma.carrera.update({ where: { id }, data })
    return NextResponse.json(c)
  } catch {
    return NextResponse.json({ error: 'Error al actualizar' }, { status: 500 })
  }
}

export async function DELETE(req: NextRequest) {
  if (!await verificarAdmin()) return NextResponse.json({ error: 'No autorizado' }, { status: 401 })
  const { searchParams } = new URL(req.url)
  const id = Number(searchParams.get('id'))
  try {
    await prisma.carrera.delete({ where: { id } })
    return NextResponse.json({ ok: true })
  } catch {
    return NextResponse.json({ error: 'No se puede eliminar (tiene clases o usuarios asignados)' }, { status: 400 })
  }
}
