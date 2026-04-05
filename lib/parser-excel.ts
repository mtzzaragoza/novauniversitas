import { prisma } from './db'

const IGNORAR = ['tutoría', 'tutoria', 'asesoría', 'asesoria', 'servicio social']

function normalizar(s: string) {
  return s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().trim()
}
function ignorarMateria(materia: string): boolean {
  return IGNORAR.some(i => normalizar(materia).includes(i))
}
function parsearCorreos(valor: any): string[] {
  if (!valor) return []
  return String(valor).split(',').map(c => c.trim().toLowerCase()).filter(c => c.includes('@'))
}

async function obtenerOCrearUsuario(
  correo: string, nombre: string | null, rol: 'TITULAR' | 'ASISTENTE',
  campusId: number | null, carreraId: number | null, usuarioMap: Record<string, any>
): Promise<any> {
  const key = correo.toLowerCase().trim()
  if (usuarioMap[key]) return usuarioMap[key]
  const nombreFinal = nombre?.trim() || correo.split('@')[0]
  try {
    const nuevo = await (prisma.user as any).create({
      data: { nombre: nombreFinal, name: nombreFinal, email: key, rol, activo: true,
              campusId: campusId ?? null, carreraId: carreraId ?? null }
    })
    usuarioMap[key] = nuevo
    return nuevo
  } catch (e: any) {
    if (e.code === 'P2002') {
      const existente = await prisma.user.findUnique({ where: { email: key } })
      if (existente) { usuarioMap[key] = existente; return existente }
    }
    return null
  }
}

export async function parsearHorarioDesdeExcel(buffer: Buffer): Promise<{
  clasesCreadas: number; usuariosCreados: number; errores: string[]
}> {
  const errores: string[] = []
  let clasesCreadas = 0
  let usuariosCreados = 0

  const XLSX = await import('xlsx')
  const wb = XLSX.read(buffer, { type: 'buffer' })
  const ws = wb.Sheets['HORARIO']
  if (!ws) return { clasesCreadas: 0, usuariosCreados: 0, errores: ['No se encontró la hoja "HORARIO"'] }

  // Detectar si es plantilla v4 (14 cols con nombres) o v3 (10 cols sin nombres)
  const primeraFila: any[] = XLSX.utils.sheet_to_json(ws, { header: 1, range: 2 })[0] as any[] || []
  const esV4 = primeraFila.length >= 14 && String(primeraFila[7] || '').toLowerCase().includes('nombre')

  const headerCols = esV4 ? [
    'carrera','semestre','materia','dia','horaInicio','horaFin',
    'titularEmail','titularNombre',
    'asistente1Email','asistente1Nombre',
    'asistente2Email','asistente2Nombre',
    'asistente3Email','asistente3Nombre',
  ] : [
    'carrera','semestre','materia','dia','horaInicio','horaFin',
    'titularEmail','asistente1Email','asistente2Email','asistente3Email',
  ]

  const filas: any[] = XLSX.utils.sheet_to_json(ws, { header: headerCols, range: 3, defval: null })

  const [campusList, carreras, usuarios] = await Promise.all([
    prisma.campus.findMany(),
    prisma.carrera.findMany(),
    prisma.user.findMany({ where: { activo: true } }),
  ])

  const campusMap: Record<string, number> = {}
  campusList.forEach((c: any) => { campusMap[c.nombre] = c.id })
  const carreraMap: Record<string, number> = {}
  carreras.forEach((c: any) => { carreraMap[normalizar(c.nombre)] = c.id })
  const usuarioMap: Record<string, any> = {}
  usuarios.forEach((u: any) => { if (u.email) usuarioMap[u.email.toLowerCase().trim()] = u })

  const gruposV4 = [
    { emailKey: 'asistente1Email', nombreKey: 'asistente1Nombre', campusNombre: 'San Jacinto' },
    { emailKey: 'asistente2Email', nombreKey: 'asistente2Nombre', campusNombre: 'Juxtlahuaca' },
    { emailKey: 'asistente3Email', nombreKey: 'asistente3Nombre', campusNombre: 'Nopala' },
  ]
  const gruposV3 = [
    { emailKey: 'asistente1Email', nombreKey: null, campusNombre: 'San Jacinto' },
    { emailKey: 'asistente2Email', nombreKey: null, campusNombre: 'Juxtlahuaca' },
    { emailKey: 'asistente3Email', nombreKey: null, campusNombre: 'Nopala' },
  ]
  const grupos = esV4 ? gruposV4 : gruposV3

  for (const fila of filas) {
    if (!fila.carrera || !fila.materia || !fila.dia) continue
    if (ignorarMateria(String(fila.materia))) continue

    const carreraId = carreraMap[normalizar(String(fila.carrera))]
    if (!carreraId) { errores.push(`Carrera no encontrada: "${fila.carrera}"`); continue }

    const semestre = String(fila.semestre || 'N/A').trim()
    const materia = String(fila.materia).trim()
    const dia = normalizar(String(fila.dia))
    const horaInicio = String(fila.horaInicio || '').trim()
    const horaFin = String(fila.horaFin || '').trim()
    if (!horaInicio || !dia) continue

    // Titular
    const titularEmail = String(fila.titularEmail || '').trim().toLowerCase()
    const titularNombre = esV4 && fila.titularNombre ? String(fila.titularNombre).trim() : null
    let titular: any = null

    if (titularEmail && titularEmail.includes('@')) {
      const antes = !!usuarioMap[titularEmail]
      titular = await obtenerOCrearUsuario(titularEmail, titularNombre, 'TITULAR', null, carreraId, usuarioMap)
      if (titular && !antes) usuariosCreados++
      if (!titular) errores.push(`Error titular: "${titularEmail}" en ${materia}`)
    }

    const esPresencial = !titularEmail && grupos.every(g => !fila[g.emailKey])

    // Clase
    let clase: any
    try {
      clase = await (prisma.clase as any).upsert({
        where: { materia_carreraId_diaSemana_horaInicio: { materia, carreraId, diaSemana: dia, horaInicio } },
        update: { titularId: titular ? Number(titular.id) : null,
                  horaFin: horaFin || `${String(Number(horaInicio.split(':')[0])+1).padStart(2,'0')}:00`,
                  semestre, esPresencial },
        create: { materia, carreraId, semestre, diaSemana: dia, horaInicio,
                  horaFin: horaFin || `${String(Number(horaInicio.split(':')[0])+1).padStart(2,'0')}:00`,
                  titularId: titular ? Number(titular.id) : null, esPresencial }
      })
      clasesCreadas++
    } catch (e) { errores.push(`Error: "${materia}" ${dia} ${horaInicio}: ${e}`); continue }

    // Asistentes
    await (prisma.asignacionSala as any).deleteMany({ where: { claseId: Number(clase.id) } })

    let posicion = 1
    for (const { emailKey, nombreKey, campusNombre } of grupos) {
      const campusId = campusMap[campusNombre]
      if (!campusId) continue
      const correos = parsearCorreos(fila[emailKey])
      const nombre = nombreKey && fila[nombreKey] ? String(fila[nombreKey]).trim() : null

      // Separar nombres por coma en el mismo orden que los correos
      const nombres = nombre ? nombre.split(',').map((n: string) => n.trim()) : []

      for (let ci = 0; ci < correos.length; ci++) {
        const correo = correos[ci]
        const nombreAsistente = nombres[ci] || nombres[0] || null
        const antes = !!usuarioMap[correo]
        const asistente = await obtenerOCrearUsuario(correo, nombreAsistente, 'ASISTENTE', campusId, carreraId, usuarioMap)
        if (asistente && !antes) usuariosCreados++
        if (!asistente) { errores.push(`Error asistente: "${correo}" en ${materia}`); continue }
        try {
          await (prisma.asignacionSala as any).create({
            data: { claseId: Number(clase.id), asistenteId: Number(asistente.id),
                    campusId: Number(campusId), posicion,
                    codigoSala: campusNombre.substring(0,2).toUpperCase() }
          })
          posicion++
        } catch { /* duplicado */ }
      }
    }
  }

  return { clasesCreadas, usuariosCreados, errores }
}
