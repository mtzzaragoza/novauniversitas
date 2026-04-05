import mammoth from 'mammoth'
import { prisma } from './db'

const DIAS = ['lunes', 'martes', 'miercoles', 'jueves', 'viernes']
const DIA_IDX = [2, 4, 6, 8, 10]

function normalizar(str: string) {
  return str.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().trim()
}
function limpiar(html: string) {
  return html.replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim()
}
function campusPorPosicion(pos: number) {
  return ['San Jacinto', 'Juxtlahuaca', 'Nopala'][pos] ?? 'Nopala'
}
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
  for (const pos of positions) {
    const p = texto.slice(start, pos).trim()
    if (p.length > 3) result.push(p)
    start = pos
  }
  const last = texto.slice(start).trim()
  if (last.length > 3) result.push(last)
  return result.length > 0 ? result : [texto.trim()]
}

function buscarUsuario(nombre: string, usuarios: any[], mapeoMap: Record<string, string> = {}): any {
  if (!nombre || nombre.length < 3) return null

  // 0. Mapeo manual (máxima prioridad)
  const mapeoId = mapeoMap[nombre.trim().toLowerCase()]
  if (mapeoId) return usuarios.find((u: any) => u.id === mapeoId) ?? null

  const n = normalizar(nombre)
  const partes = n.split(' ').filter(Boolean)

  // 1. Exacto
  let u = usuarios.find((u: any) => normalizar(u.nombre) === n)
  if (u) return u

  // 2. Filtrar iniciales
  const sig = partes.filter((p: string) => p.length > 2 && !p.match(/^[a-z]\.?$/))

  // 3. Últimas 2 palabras significativas
  if (sig.length >= 2) {
    const ap2 = sig.slice(-2).join(' ')
    if (ap2.length > 4) {
      u = usuarios.find((u: any) => normalizar(u.nombre).includes(ap2))
      if (u) return u
    }
  }

  // 4. Último token significativo
  const ult = sig[sig.length - 1] ?? ''
  if (ult.length > 4) {
    u = usuarios.find((u: any) => normalizar(u.nombre).includes(ult))
    if (u) return u
  }

  // 5. Penúltimo token significativo
  if (sig.length >= 2) {
    const pen = sig[sig.length - 2] ?? ''
    if (pen.length > 4) {
      u = usuarios.find((u: any) => normalizar(u.nombre).includes(pen))
      if (u) return u
    }
  }

  // 6. Match difuso — tolerar 1 carácter diferente (ej: Lustre vs Liustre)
  for (const candidate of usuarios) {
    const un = normalizar(candidate.nombre)
    let coincidencias = 0
    for (const p of sig) {
      if (p.length < 4) continue
      const palabrasU = un.split(' ').filter(Boolean)
      for (const pu of palabrasU) {
        if (Math.abs(pu.length - p.length) <= 1) {
          let diffs = 0
          const minLen = Math.min(pu.length, p.length)
          for (let i = 0; i < minLen; i++) { if (pu[i] !== p[i]) diffs++ }
          if (diffs <= 1) { coincidencias++; break }
        }
      }
    }
    if (coincidencias >= 2) return candidate
  }

  return null
}

function detectarEncabezado(texto: string, carreras: any[]): { carreraId: number; semestre: string } | null {
  const t = normalizar(texto)
  const semMatch = texto.match(/(SEGUNDO|CUARTO|SEXTO|OCTAVO|DÉCIMO|DECIMO|PRIMER|TERCER)\s+SEMESTRE/i)
  const semestre = semMatch ? semMatch[0] : 'N/A'
  let carreraId: number | null = null

  if (t.includes('licenciatura en inform')) carreraId = carreras.find((c: any) => normalizar(c.nombre).includes('informatic'))?.id ?? null
  else if (t.includes('desarrollo de software') || t.includes('ingenieria en desarrollo')) carreraId = carreras.find((c: any) => normalizar(c.nombre).includes('software'))?.id ?? null
  else if (t.includes('licenciatura en emprendimiento') || t.includes('mipymes') || t.includes('ledm')) carreraId = carreras.find((c: any) => normalizar(c.nombre).includes('mipymes') || normalizar(c.nombre).includes('emprendimiento'))?.id ?? null
  else if (t.includes('licenciatura en administracion') || t.includes('licenciatura en administración')) carreraId = carreras.find((c: any) => normalizar(c.nombre).includes('administr'))?.id ?? null
  else if (t.includes('ingenieria en agronomia') || t.includes('ingeniería en agronomía')) carreraId = carreras.find((c: any) => normalizar(c.nombre).includes('agronomi'))?.id ?? null
  else if (t.includes('sistemas agroalimentarios') || t.includes('agroalimentarios')) carreraId = carreras.find((c: any) => normalizar(c.nombre).includes('agroalimentarios'))?.id ?? null

  if (!carreraId) return null
  return { carreraId, semestre }
}

function detectarMultiplesEncabezados(texto: string, carreras: any[]): { carreraId: number; semestre: string }[] {
  const resultados: { carreraId: number; semestre: string }[] = []
  const partes = texto.split(/(?=INGENIERÍA EN|LICENCIATURA EN)/i).filter(p => p.trim().length > 5)
  if (partes.length <= 1) {
    const enc = detectarEncabezado(texto, carreras)
    if (enc) resultados.push(enc)
  } else {
    for (const parte of partes) {
      const enc = detectarEncabezado(parte, carreras)
      if (enc) resultados.push(enc)
    }
  }
  return resultados
}

export async function parsearHorarioDesdeDocx(buffer: Buffer, nombreArchivo: string): Promise<{
  clasesCreadas: number
  errores: string[]
}> {
  const errores: string[] = []
  let clasesCreadas = 0

  const { value: html } = await mammoth.convertToHtml({ buffer })

  const [usuarios, campusList, carreras, mapeos] = await Promise.all([
    prisma.user.findMany({ where: { activo: true } }),
    prisma.campus.findMany(),
    prisma.carrera.findMany(),
    (prisma as any).mapeoNombre.findMany(),
  ])

  const campusMap: Record<string, number> = {}
  campusList.forEach((c: any) => { campusMap[c.nombre] = c.id })

  const mapeoMap: Record<string, string> = {}
  for (const m of mapeos) mapeoMap[(m as any).nombreWord.trim().toLowerCase()] = (m as any).usuarioId

  let encActual = detectarEncabezado(normalizar(nombreArchivo), carreras)

  const partes = html.split(/(<table[\s\S]*?<\/table>)/gi)

  const colaEncabezados: { carreraId: number; semestre: string }[] = []
  for (const parte of partes) {
    if (parte.startsWith('<table')) continue
    const txt = limpiar(parte)
    if (txt.length < 5) continue
    const encs = detectarMultiplesEncabezados(txt, carreras)
    for (const enc of encs) colaEncabezados.push(enc)
  }

  let encIdx = 0
  for (const parte of partes) {
    if (!parte.startsWith('<table')) continue
    const enc = colaEncabezados[encIdx] ?? encActual
    if (enc) { encActual = enc; encIdx++ }
    if (!encActual) { errores.push('Sin carrera detectada para una tabla'); continue }
    await procesarTabla(parte, encActual.carreraId, encActual.semestre, usuarios, campusMap, errores, (n: number) => { clasesCreadas += n }, mapeoMap)
  }

  return { clasesCreadas, errores }
}

async function procesarTabla(
  tablaHtml: string,
  carreraId: number,
  semestre: string,
  usuarios: any[],
  campusMap: Record<string, number>,
  errores: string[],
  onCreated: (n: number) => void,
  mapeoMap: Record<string, string> = {}
) {
  const filaRE = /<tr[^>]*>[\s\S]*?<\/tr>/gi
  const filas: string[] = []
  let fm
  while ((fm = filaRE.exec(tablaHtml)) !== null) filas.push(fm[0])

  let horaActual = ''
  type Bloque = { materia: string; titular: string; asistentes: { nombre: string; codigo: string }[]; esPresencial: boolean }
  const bloques: Record<string, Bloque> = {}
  DIAS.forEach(d => { bloques[d] = { materia: '', titular: '', asistentes: [], esPresencial: false } })

  const guardar = async () => {
    if (!horaActual) return
    const horaFin = `${String(Number(horaActual.split(':')[0]) + 1).padStart(2, '0')}:00`

    for (let di = 0; di < DIAS.length; di++) {
      const dia = DIAS[di]
      const b = bloques[dia]
      if (!b.materia) continue
      const nm = normalizar(b.materia)
      if (nm.includes('tutoria') || nm.includes('asesoria') || nm.includes('servicio social')) continue

      const titular = b.titular ? buscarUsuario(b.titular, usuarios, mapeoMap) : null
      if (b.titular && !titular && !nm.includes('ingles') && !nm.includes('inglés')) {
        errores.push(`Sin registro: "${b.titular}"`)
      }

      try {
        const clase = await (prisma.clase as any).upsert({
          where: {
            materia_carreraId_diaSemana_horaInicio: {
              materia: b.materia, carreraId, diaSemana: dia, horaInicio: horaActual,
            }
          },
          update: { titularId: titular?.id ?? null, horaFin, semestre },
          create: {
            materia: b.materia, carreraId, semestre, diaSemana: dia,
            horaInicio: horaActual, horaFin,
            titularId: titular?.id ?? null,
            esPresencial: b.esPresencial || (!b.titular && b.asistentes.length === 0),
          }
        })
        onCreated(1)

        for (let idx = 0; idx < b.asistentes.length; idx++) {
          const { nombre, codigo } = b.asistentes[idx]
          const asistente = buscarUsuario(nombre, usuarios, mapeoMap)
          if (!asistente) { errores.push(`Sin registro: "${nombre}"`); continue }
          const campusId = campusMap[campusPorPosicion(idx)]
          if (!campusId) continue
          try {
            await (prisma.asignacionSala as any).upsert({
              where: { claseId_asistenteId: { claseId: clase.id, asistenteId: asistente.id } },
              update: { posicion: idx + 1, codigoSala: codigo, campusId },
              create: { claseId: clase.id, asistenteId: asistente.id, campusId, posicion: idx + 1, codigoSala: codigo },
            })
          } catch { /* duplicado */ }
        }
      } catch (e) { errores.push(`Error: ${b.materia} ${dia} ${horaActual}: ${e}`) }
    }
    DIAS.forEach(d => { bloques[d] = { materia: '', titular: '', asistentes: [], esPresencial: false } })
  }

  for (const fila of filas) {
    const celdas = extraerCeldas(fila)
    if (celdas.length !== 11) continue

    const horaMatch = celdas[0]?.match(/^(\d{2}:\d{2})$/)
    if (horaMatch) { await guardar(); horaActual = horaMatch[1] }
    if (!horaActual) continue

    const codigo = celdas[1]?.trim() ?? ''
    const esMAT = codigo.toUpperCase() === 'MAT'
    const esST = /^ST/i.test(codigo)
    const esSala = codigo && !esMAT && !esST

    for (let di = 0; di < DIAS.length; di++) {
      const dia = DIAS[di]
      const contenido = celdas[DIA_IDX[di]]?.trim() ?? ''
      if (!contenido) continue

      if (esMAT) {
        if (!bloques[dia].materia) bloques[dia].materia = contenido
      } else if (esST) {
        const nombres = separarProfesores(contenido)
        const primer = nombres[0].trim()
        if (!bloques[dia].titular) bloques[dia].titular = primer
      } else if (esSala) {
        if (!bloques[dia].titular && bloques[dia].asistentes.length === 0) {
          bloques[dia].titular = contenido
          bloques[dia].esPresencial = true
        } else if (bloques[dia].titular && !bloques[dia].esPresencial) {
          if (!bloques[dia].asistentes.some((a: any) => normalizar(a.nombre) === normalizar(contenido))) {
            bloques[dia].asistentes.push({ nombre: contenido, codigo })
          }
        }
      }
    }
  }
  await guardar()
}
