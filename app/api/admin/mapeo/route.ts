import { NextRequest, NextResponse } from 'next/server'
import { auth } from '@/auth'
import { prisma } from '@/lib/db'
import mammoth from 'mammoth'

export const maxDuration = 60

const DIA_IDX = [2, 4, 6, 8, 10]

function limpiar(h: string) { return h.replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim() }
function normalizar(s: string) { return s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().trim() }

function extraerCeldas(fila: string): string[] {
  const re = /<td[^>]*>([\s\S]*?)<\/td>/gi
  const r: string[] = []
  let m
  while ((m = re.exec(fila)) !== null) r.push(limpiar(m[1]))
  return r
}

function separarProfesores(texto: string): string[] {
  const re = /(?:Dr\.|Dra\.|M\.C\.|M\.A\.|M\.E\.|M\.D\.|M\.G\.|M\.T\.|M\.F\.|D\.C\.|I\.A\.|I\.F\.|I\.C\.|I\.T\.|L\.I\.|L\.A\.|L\.M\.|L\.C\.|L\.B\.|Ing\.|Mtro\.|Mtra\.|I\.F\.B\.|I\.A\.Z\.)/g
  const positions: number[] = []
  let m
  while ((m = re.exec(texto)) !== null) { if (m.index > 0) positions.push(m.index) }
  if (positions.length === 0) return [texto.trim()]
  const result: string[] = []
  let start = 0
  for (const pos of positions) { const p = texto.slice(start, pos).trim(); if (p.length > 3) result.push(p); start = pos }
  const last = texto.slice(start).trim(); if (last.length > 3) result.push(last)
  return result.length > 0 ? result : [texto.trim()]
}

function buscarUsuario(nombre: string, usuarios: any[], mapeoMap: Record<string, string>): any {
  if (!nombre || nombre.length < 3) return null
  const mapeoId = mapeoMap[nombre.trim().toLowerCase()]
  if (mapeoId) return usuarios.find((u: any) => u.id === mapeoId) ?? null
  const n = normalizar(nombre)
  const partes = n.split(' ').filter(Boolean)
  let u = usuarios.find((u: any) => normalizar(u.nombre) === n)
  if (u) return u
  const sig = partes.filter((p: string) => p.length > 2 && !p.match(/^[a-z]\.?$/))
  if (sig.length >= 2) { const ap2 = sig.slice(-2).join(' '); if (ap2.length > 4) { u = usuarios.find((u: any) => normalizar(u.nombre).includes(ap2)); if (u) return u } }
  const ult = sig[sig.length - 1] ?? ''; if (ult.length > 4) { u = usuarios.find((u: any) => normalizar(u.nombre).includes(ult)); if (u) return u }
  if (sig.length >= 2) { const pen = sig[sig.length - 2] ?? ''; if (pen.length > 4) { u = usuarios.find((u: any) => normalizar(u.nombre).includes(pen)); if (u) return u } }
  return null
}

async function verificarAdmin() {
  const session = await auth()
  if (!session?.user?.email) return null
  const u = await prisma.user.findUnique({ where: { email: session.user.email } })
  if (!u || u.rol !== 'ADMIN') return null
  return u
}

export async function GET(req: NextRequest) {
  if (!await verificarAdmin()) return NextResponse.json({ error: 'No autorizado' }, { status: 401 })
  const mapeos = await (prisma as any).mapeoNombre.findMany({ orderBy: { nombreWord: 'asc' } })
  return NextResponse.json(mapeos)
}

export async function POST(req: NextRequest) {
  if (!await verificarAdmin()) return NextResponse.json({ error: 'No autorizado' }, { status: 401 })

  try {
    const formData = await req.formData()
    const file = formData.get('file') as File | null

    if (!file) return NextResponse.json({ sinMatch: [], error: 'No se recibió archivo' })

    const [usuarios, mapeos] = await Promise.all([
      prisma.user.findMany({ where: { activo: true } }),
      (prisma as any).mapeoNombre.findMany(),
    ])

    const mapeoMap: Record<string, string> = {}
    for (const m of mapeos) mapeoMap[(m as any).nombreWord.trim().toLowerCase()] = (m as any).usuarioId

    const sinMatch = new Map<string, { tipo: string; archivos: string[] }>()

    const buffer = Buffer.from(await file.arrayBuffer())
    const { value: html } = await mammoth.convertToHtml({ buffer })
    const partes = html.split(/(<table[\s\S]*?<\/table>)/gi)

    for (const parte of partes) {
      if (!parte.startsWith('<table')) continue
      const filaRE = /<tr[^>]*>[\s\S]*?<\/tr>/gi
      let fm
      while ((fm = filaRE.exec(parte)) !== null) {
        const c = extraerCeldas(fm[0])
        if (c.length !== 11) continue
        const codigo = c[1]?.trim() ?? ''
        const esST = /^ST/i.test(codigo)
        const esSala = codigo && codigo.toUpperCase() !== 'MAT' && !esST

        for (let di = 0; di < 5; di++) {
          const contenido = c[DIA_IDX[di]]?.trim() ?? ''
          if (!contenido) continue
          if (normalizar(contenido).includes('tutoria') || normalizar(contenido).includes('asesoria')) continue

          if (esST) {
            const nombres = separarProfesores(contenido)
            for (const nombre of nombres) {
              if (!nombre || nombre.length < 3) continue
              if (!buscarUsuario(nombre, usuarios as any[], mapeoMap)) {
                const key = nombre.trim()
                if (!sinMatch.has(key)) sinMatch.set(key, { tipo: 'TITULAR', archivos: [] })
                const entry = sinMatch.get(key)!
                if (!entry.archivos.includes(file.name)) entry.archivos.push(file.name)
              }
            }
          } else if (esSala) {
            if (!buscarUsuario(contenido, usuarios as any[], mapeoMap)) {
              const key = contenido.trim()
              if (!sinMatch.has(key)) sinMatch.set(key, { tipo: 'ASISTENTE', archivos: [] })
              const entry = sinMatch.get(key)!
              if (!entry.archivos.includes(file.name)) entry.archivos.push(file.name)
            }
          }
        }
      }
    }

    const resultado = Array.from(sinMatch.entries())
      .map(([nombre, info]) => ({ nombre, ...info }))
      .sort((a, b) => a.nombre.localeCompare(b.nombre))

    return NextResponse.json({ sinMatch: resultado })
  } catch (e: any) {
    console.error('ERROR MAPEO POST:', e.message)
    return NextResponse.json({ error: e.message, sinMatch: [] }, { status: 500 })
  }
}

export async function PUT(req: NextRequest) {
  if (!await verificarAdmin()) return NextResponse.json({ error: 'No autorizado' }, { status: 401 })
  const { nombreWord, usuarioId } = await req.json()
  if (!nombreWord || !usuarioId) return NextResponse.json({ error: 'Faltan datos' }, { status: 400 })
  const mapeo = await (prisma as any).mapeoNombre.upsert({
    where: { nombreWord: nombreWord.trim() },
    update: { usuarioId },
    create: { nombreWord: nombreWord.trim(), usuarioId },
  })
  return NextResponse.json(mapeo)
}

export async function DELETE(req: NextRequest) {
  if (!await verificarAdmin()) return NextResponse.json({ error: 'No autorizado' }, { status: 401 })
  const { searchParams } = new URL(req.url)
  const id = Number(searchParams.get('id'))
  await (prisma as any).mapeoNombre.delete({ where: { id } })
  return NextResponse.json({ ok: true })
}
