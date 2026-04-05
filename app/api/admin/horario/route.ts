import { NextRequest, NextResponse } from 'next/server'
import { auth } from '@/auth'
import { prisma } from '@/lib/db'
import { parsearHorarioDesdeDocx } from '@/lib/parser-horario'
import { parsearHorarioDesdeExcel } from '@/lib/parser-excel'

export const runtime = 'nodejs'

async function verificarAdmin() {
  const session = await auth()
  if (!session?.user?.email) return null
  const u = await prisma.user.findUnique({ where: { email: session.user.email } })
  if (!u || u.rol !== 'ADMIN') return null
  return u
}

export async function POST(req: NextRequest) {
  if (!await verificarAdmin()) {
    return NextResponse.json({ error: 'No autorizado' }, { status: 401 })
  }
  try {
    const formData = await req.formData()
    const file = formData.get('file') as File | null
    if (!file) return NextResponse.json({ error: 'No se recibió archivo' }, { status: 400 })

    const arrayBuffer = await file.arrayBuffer()
    const buffer = Buffer.from(arrayBuffer)

    let clasesCreadas = 0
    let errores: string[] = []

    let usuariosCreados = 0

    if (file.name.endsWith('.xlsx') || file.name.endsWith('.xls')) {
      const result = await parsearHorarioDesdeExcel(buffer)
      clasesCreadas = result.clasesCreadas
      usuariosCreados = result.usuariosCreados
      errores = result.errores
    } else if (file.name.endsWith('.docx')) {
      const result = await parsearHorarioDesdeDocx(buffer, file.name)
      clasesCreadas = result.clasesCreadas
      errores = result.errores
    } else {
      return NextResponse.json({ error: 'Formato no soportado. Use .xlsx o .docx' }, { status: 400 })
    }

    // Clasificar errores por tipo
    const sinTitular = errores.filter(e => e.includes('titular'))
    const sinAsistente = errores.filter(e => e.includes('asistente') || e.includes('Asistente'))
    const sinCarrera = errores.filter(e => e.includes('Carrera'))
    const otros = errores.filter(e => !e.includes('titular') && !e.includes('asistente') && !e.includes('Asistente') && !e.includes('Carrera'))

    return NextResponse.json({
      ok: true,
      clasesCreadas,
      usuariosCreados,
      errores,
      resumen: {
        sinTitular: sinTitular.length,
        sinAsistente: sinAsistente.length,
        sinCarrera: sinCarrera.length,
        otros: otros.length,
        detalles: {
          sinTitular: [...new Set(sinTitular)],
          sinAsistente: [...new Set(sinAsistente)],
          sinCarrera: [...new Set(sinCarrera)],
          otros: [...new Set(otros)],
        }
      }
    })
  } catch (e: any) {
    console.error('Error parseando horario:', e)
    return NextResponse.json({ error: e.message }, { status: 500 })
  }
}

export async function DELETE(req: NextRequest) {
  if (!await verificarAdmin()) {
    return NextResponse.json({ error: 'No autorizado' }, { status: 401 })
  }
  await prisma.asignacionSala.deleteMany()
  await prisma.clase.deleteMany()
  return NextResponse.json({ ok: true })
}
