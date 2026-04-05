import { prisma } from './db'
import { format } from 'date-fns'
import { es } from 'date-fns/locale'
import type { ClaseAfectada, DatosSolicitud } from './mailer'

const DIAS: Record<string, string> = {
  0: 'domingo', 1: 'lunes', 2: 'martes', 3: 'miercoles',
  4: 'jueves', 5: 'viernes', 6: 'sabado',
}

// Genera la lista de fechas entre inicio y fin
function generarFechas(inicio: Date, fin: Date): Date[] {
  const fechas: Date[] = []
  const cur = new Date(inicio)
  while (cur <= fin) {
    fechas.push(new Date(cur))
    cur.setDate(cur.getDate() + 1)
  }
  return fechas
}

// Verifica si una hora está dentro del rango afectado
function horaEnRango(horaClase: string, inicio: string, fin: string): boolean {
  const [h, m] = horaClase.split(':').map(Number)
  const [hi, mi] = inicio.split(':').map(Number)
  const [hf, mf] = fin.split(':').map(Number)
  const t = h * 60 + m
  return t >= hi * 60 + mi && t < hf * 60 + mf
}

export async function detectarClasesYDestinatarios(params: {
  solicitanteId: string | number
  tipo: 'AUSENCIA' | 'TARDE_TEMPRANO'
  fechaInicio: Date
  fechaFin: Date
  todoElDia: boolean
  horaInicio?: string
  horaFin?: string
  justificacion: string
}) {
  const { solicitanteId, tipo, fechaInicio, fechaFin, todoElDia, horaInicio, horaFin, justificacion } = params

  // Datos del solicitante
  const solicitante = await prisma.user.findUnique({
    where: { id: Number(solicitanteId) as any },
    include: { campus: true, carrera: true },
  })
  if (!solicitante) throw new Error('Solicitante no encontrado')

  const esTitular = solicitante.rol === 'TITULAR'
  const fechas = generarFechas(fechaInicio, fechaFin)
  const diasAfectados = Array.from(new Set(fechas.map(f => DIAS[f.getDay()])))
    .filter(d => !['domingo', 'sabado'].includes(d))

  // Buscar clases afectadas
  let clasesRaw: any[] = []

  if (esTitular) {
    // Si es titular: buscar todas sus clases en los días afectados
    clasesRaw = await prisma.clase.findMany({
      where: {
        titularId: Number(solicitanteId) as any,
        diaSemana: { in: diasAfectados },
        ...(!todoElDia && horaInicio && horaFin ? {} : {}),
      },
      include: {
        carrera: true,
        asistentes: {
          include: { asistente: true, campus: true },
          orderBy: { posicion: 'asc' },
        },
      },
    })
  } else {
    // Si es asistente: buscar las clases donde aparece como asistente
    const asignaciones = await prisma.asignacionSala.findMany({
      where: { asistenteId: Number(solicitanteId) as any },
      include: {
        clase: {
          include: {
            carrera: true,
            titular: true,
            asistentes: {
              include: { asistente: true, campus: true },
              orderBy: { posicion: 'asc' },
            },
          },
        },
      },
    })
    clasesRaw = asignaciones
      .map(a => a.clase)
      .filter(c => diasAfectados.includes(c.diaSemana))
  }

  // Filtrar por rango horario si aplica
  if (!todoElDia && horaInicio && horaFin) {
    clasesRaw = clasesRaw.filter(c =>
      horaEnRango(c.horaInicio, horaInicio, horaFin)
    )
  }

  // Construir lista de clases afectadas para el correo
  const clases: ClaseAfectada[] = clasesRaw.map(c => ({
    materia: c.materia,
    horaInicio: c.horaInicio,
    horaFin: c.horaFin,
    diaSemana: c.diaSemana.charAt(0).toUpperCase() + c.diaSemana.slice(1),
    carrera: c.carrera.nombre,
    semestre: c.semestre,
  }))

  // ── Construir destinatarios ───────────────────────────────────────────────

  // 1. Receptores fijos: Vice Rector + RH
  const receptoresFijos = await prisma.receptorFijo.findMany({
    where: { activo: true },
  })
  const correosCompletos = receptoresFijos
    .filter(r => r.tipo === 'VICE_RECTOR' || r.tipo === 'RECURSOS_HUMANOS')
    .map(r => r.correo)

  // 2. Jefe de carrera correspondiente
  const carreraDelSolicitante = solicitante.carrera
    || (clasesRaw[0]?.carrera ?? null)
  if (carreraDelSolicitante) {
    correosCompletos.push(carreraDelSolicitante.jefaturaCorreo)
  }

  // 3. Servicios Escolares de los 3 campus (simple)
  const serviciosEscolares = await prisma.serviciosEscolares.findMany({
    where: { activo: true },
  })
  const correosSimples = serviciosEscolares.map(s => s.correo)

  // 4. Involucrados en las clases (simple)
  const correosInvolucrados = new Set<string>()
  for (const clase of clasesRaw) {
    if (esTitular) {
      // Notificar a los asistentes
      for (const a of clase.asistentes) {
        if (a.asistente.email !== solicitante.email) {
          correosInvolucrados.add(a.asistente.email)
        }
      }
    } else {
      // Notificar al titular y demás asistentes
      if (clase.titular && clase.titular.email !== solicitante.email) {
        correosInvolucrados.add(clase.titular.email)
      }
      for (const a of clase.asistentes) {
        if (a.asistente.email !== solicitante.email) {
          correosInvolucrados.add(a.asistente.email)
        }
      }
    }
  }
  Array.from(correosInvolucrados).forEach(c => correosSimples.push(c))

  // Deduplicar y limpiar
  const limpio = (arr: string[]) =>
    [...new Set(arr.map(c => c.trim().toLowerCase()).filter(Boolean))]

  const datos: DatosSolicitud = {
    solicitante: {
      nombre: solicitante.nombre,
      correo: solicitante.email,
      rol: solicitante.rol,
      campus: solicitante.campus?.nombre ?? 'N/A',
    },
    tipo,
    fechaInicio: format(fechaInicio, "dd 'de' MMMM 'de' yyyy", { locale: es }),
    fechaFin: format(fechaFin, "dd 'de' MMMM 'de' yyyy", { locale: es }),
    todoElDia,
    horaInicio,
    horaFin,
    justificacion,
    clases,
  }

  return {
    datos,
    correosCompletos: limpio(correosCompletos),
    correosSimples: limpio(correosSimples),
    clasesIds: clasesRaw.map(c => c.id),
  }
}
