import { NextResponse } from 'next/server'
import { prisma } from '@/lib/db'

export async function GET() {
  const campus = await prisma.campus.findMany({ orderBy: { nombre: 'asc' } })
  return NextResponse.json(campus)
}
