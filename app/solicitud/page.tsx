'use client'
import { useState } from 'react'
import { useSession, signOut } from 'next-auth/react'
import { useRouter } from 'next/navigation'

type Tipo = 'AUSENCIA' | 'TARDE_TEMPRANO' | ''

interface ClaseDetectada {
  materia: string
  horaInicio: string
  horaFin: string
  diaSemana: string
  carrera: string
  semestre: string
}

interface Resultado {
  solicitudId: number
  clasesDetectadas: number
  correosEnviados: number
  errores: string[]
}

export default function SolicitudPage() {
  const { data: session, status } = useSession()
  const router = useRouter()

  const [tipo, setTipo] = useState<Tipo>('')
  const [fechaInicio, setFechaInicio] = useState('')
  const [fechaFin, setFechaFin] = useState('')
  const [todoElDia, setTodoElDia] = useState(true)
  const [horaInicio, setHoraInicio] = useState('08:00')
  const [horaFin, setHoraFin] = useState('09:00')
  const [justificacion, setJustificacion] = useState('')
  const [cargando, setCargando] = useState(false)
  const [error, setError] = useState('')
  const [resultado, setResultado] = useState<Resultado | null>(null)

  if (status === 'loading') return <PantallaCarga />
  if (!session) { router.push('/login'); return null }

  const user = session.user as any

  async function handleEnviar(e: React.FormEvent) {
    e.preventDefault()
    setError('')
    if (!tipo) { setError('Selecciona el tipo de permiso.'); return }
    if (!fechaInicio) { setError('Selecciona al menos una fecha.'); return }
    if (!justificacion.trim()) { setError('Escribe una justificación.'); return }
    if (!todoElDia && horaInicio >= horaFin) {
      setError('La hora de inicio debe ser anterior a la hora de fin.'); return
    }

    setCargando(true)
    try {
      const res = await fetch('/api/solicitud', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          tipo,
          fechaInicio,
          fechaFin: fechaFin || fechaInicio,
          todoElDia,
          horaInicio: todoElDia ? undefined : horaInicio,
          horaFin: todoElDia ? undefined : horaFin,
          justificacion: justificacion.trim(),
        }),
      })
      const data = await res.json()
      if (!res.ok) { setError(data.error || 'Error al enviar.'); return }
      setResultado(data)
    } catch {
      setError('Error de conexión. Intenta nuevamente.')
    } finally {
      setCargando(false)
    }
  }

  function reiniciar() {
    setTipo('')
    setFechaInicio('')
    setFechaFin('')
    setTodoElDia(true)
    setHoraInicio('08:00')
    setHoraFin('09:00')
    setJustificacion('')
    setResultado(null)
    setError('')
  }

  if (resultado) return <PantallaExito resultado={resultado} onNueva={reiniciar} />

  return (
    <div className="min-h-screen bg-slate-100">
      {/* Nav */}
      <nav className="bg-[#1e3a5f] px-6 py-4 flex items-center justify-between shadow-md">
        <div>
          <span className="text-white font-bold text-lg">NovaUniversitas</span>
          <span className="text-blue-300 text-sm ml-3">Permisos Docentes</span>
        </div>
        <div className="flex items-center gap-4">
          <span className="text-blue-200 text-sm hidden sm:block">{user?.nombre || user?.name || user?.email}</span>
          <button
            onClick={() => signOut({ callbackUrl: '/login' })}
            className="text-blue-200 hover:text-white text-sm transition"
          >
            Cerrar sesión
          </button>
        </div>
      </nav>

      {/* Content */}
      <div className="max-w-2xl mx-auto px-4 py-8">
        <div className="bg-white rounded-2xl shadow-sm overflow-hidden">
          <div className="bg-gradient-to-r from-[#1e3a5f] to-[#2d5a8e] px-8 py-6">
            <h1 className="text-2xl font-bold text-white">Solicitud de Permiso</h1>
            <p className="text-blue-200 text-sm mt-1">
              Completa el formulario. Las notificaciones se enviarán automáticamente.
            </p>
          </div>

          <form onSubmit={handleEnviar} className="px-8 py-8 space-y-6">

            {/* Tipo de permiso */}
            <div>
              <label className="block text-sm font-semibold text-slate-700 mb-3">
                Tipo de permiso <span className="text-red-500">*</span>
              </label>
              <div className="grid grid-cols-2 gap-3">
                {[
                  { value: 'AUSENCIA', label: 'Ausencia total', desc: 'No se presentará', icon: '🚫' },
                  { value: 'TARDE_TEMPRANO', label: 'Tarde / Temprano', desc: 'Llegada tarde o salida temprana', icon: '🕐' },
                ].map(op => (
                  <button
                    key={op.value}
                    type="button"
                    onClick={() => setTipo(op.value as Tipo)}
                    className={`p-4 rounded-xl border-2 text-left transition-all ${
                      tipo === op.value
                        ? 'border-[#1e3a5f] bg-blue-50'
                        : 'border-slate-200 hover:border-slate-300 bg-white'
                    }`}
                  >
                    <div className="text-2xl mb-1">{op.icon}</div>
                    <div className="font-semibold text-slate-800 text-sm">{op.label}</div>
                    <div className="text-slate-400 text-xs mt-0.5">{op.desc}</div>
                  </button>
                ))}
              </div>
            </div>

            {/* Fechas */}
            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-semibold text-slate-700 mb-1">
                  Fecha inicio <span className="text-red-500">*</span>
                </label>
                <input
                  type="date"
                  value={fechaInicio}
                  onChange={e => { setFechaInicio(e.target.value); if (!fechaFin) setFechaFin(e.target.value) }}
                  required
                  className="w-full border border-slate-300 rounded-lg px-3 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-[#1e3a5f]"
                />
              </div>
              <div>
                <label className="block text-sm font-semibold text-slate-700 mb-1">
                  Fecha fin
                  <span className="text-slate-400 font-normal ml-1">(si aplica)</span>
                </label>
                <input
                  type="date"
                  value={fechaFin}
                  min={fechaInicio}
                  onChange={e => setFechaFin(e.target.value)}
                  className="w-full border border-slate-300 rounded-lg px-3 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-[#1e3a5f]"
                />
              </div>
            </div>

            {/* Horario */}
            <div>
              <label className="block text-sm font-semibold text-slate-700 mb-3">
                Horario afectado <span className="text-red-500">*</span>
              </label>
              <div className="space-y-3">
                <label className="flex items-center gap-3 cursor-pointer">
                  <input
                    type="radio"
                    checked={todoElDia}
                    onChange={() => setTodoElDia(true)}
                    className="w-4 h-4 accent-[#1e3a5f]"
                  />
                  <span className="text-sm text-slate-700">Todo el día</span>
                </label>
                <label className="flex items-center gap-3 cursor-pointer">
                  <input
                    type="radio"
                    checked={!todoElDia}
                    onChange={() => setTodoElDia(false)}
                    className="w-4 h-4 accent-[#1e3a5f]"
                  />
                  <span className="text-sm text-slate-700">Rango de horas específico</span>
                </label>

                {!todoElDia && (
                  <div className="flex items-center gap-3 ml-7 bg-slate-50 rounded-lg p-3">
                    <div>
                      <label className="text-xs text-slate-500 block mb-1">Desde</label>
                      <input
                        type="time"
                        value={horaInicio}
                        onChange={e => setHoraInicio(e.target.value)}
                        className="border border-slate-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-[#1e3a5f]"
                      />
                    </div>
                    <span className="text-slate-400 mt-4">→</span>
                    <div>
                      <label className="text-xs text-slate-500 block mb-1">Hasta</label>
                      <input
                        type="time"
                        value={horaFin}
                        onChange={e => setHoraFin(e.target.value)}
                        className="border border-slate-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-[#1e3a5f]"
                      />
                    </div>
                  </div>
                )}
              </div>
            </div>

            {/* Justificación */}
            <div>
              <label className="block text-sm font-semibold text-slate-700 mb-1">
                Justificación <span className="text-red-500">*</span>
              </label>
              <textarea
                value={justificacion}
                onChange={e => setJustificacion(e.target.value)}
                placeholder="Describe el motivo de tu solicitud de permiso..."
                rows={4}
                required
                className="w-full border border-slate-300 rounded-lg px-4 py-3 text-sm focus:outline-none focus:ring-2 focus:ring-[#1e3a5f] resize-none"
              />
              <p className="text-xs text-slate-400 mt-1">{justificacion.length} caracteres</p>
            </div>

            {/* Info automática */}
            <div className="bg-blue-50 border border-blue-200 rounded-xl p-4 text-sm text-blue-800">
              <div className="flex gap-2">
                <span className="text-blue-500 mt-0.5">ℹ️</span>
                <div>
                  <p className="font-semibold mb-1">Detección automática</p>
                  <p className="text-blue-600 text-xs leading-relaxed">
                    Al enviar, el sistema detectará automáticamente tus clases afectadas y notificará a todos los involucrados: Vice Rectoría, Recursos Humanos, Jefe de Carrera, Servicios Escolares y profesores de sala.
                  </p>
                </div>
              </div>
            </div>

            {/* Error */}
            {error && (
              <div className="bg-red-50 border border-red-200 rounded-lg px-4 py-3 text-red-600 text-sm">
                ⚠️ {error}
              </div>
            )}

            {/* Submit */}
            <button
              type="submit"
              disabled={cargando}
              className="w-full bg-[#1e3a5f] hover:bg-[#2d5a8e] text-white font-semibold py-3.5 rounded-xl transition-all disabled:opacity-60 disabled:cursor-not-allowed text-sm"
            >
              {cargando ? (
                <span className="flex items-center justify-center gap-2">
                  <svg className="animate-spin h-4 w-4" viewBox="0 0 24 24" fill="none">
                    <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                    <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z" />
                  </svg>
                  Procesando y enviando notificaciones...
                </span>
              ) : '📨 Enviar solicitud'}
            </button>
          </form>
        </div>
      </div>
    </div>
  )
}

function PantallaCarga() {
  return (
    <div className="min-h-screen flex items-center justify-center bg-slate-100">
      <div className="text-[#1e3a5f] text-lg font-semibold animate-pulse">Cargando...</div>
    </div>
  )
}

function PantallaExito({ resultado, onNueva }: { resultado: Resultado; onNueva: () => void }) {
  return (
    <div className="min-h-screen flex items-center justify-center bg-slate-100 p-4">
      <div className="bg-white rounded-2xl shadow-sm w-full max-w-md overflow-hidden">
        <div className="bg-gradient-to-r from-green-600 to-emerald-600 px-8 py-8 text-center">
          <div className="w-16 h-16 bg-white/20 rounded-full flex items-center justify-center mx-auto mb-3">
            <svg className="w-8 h-8 text-white" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M5 13l4 4L19 7" />
            </svg>
          </div>
          <h2 className="text-2xl font-bold text-white">¡Solicitud enviada!</h2>
          <p className="text-green-100 text-sm mt-1">Las notificaciones fueron enviadas automáticamente</p>
        </div>
        <div className="px-8 py-6 space-y-3">
          <div className="flex justify-between items-center py-2 border-b border-slate-100">
            <span className="text-slate-500 text-sm">Folio</span>
            <span className="font-mono font-bold text-[#1e3a5f]">#{resultado.solicitudId}</span>
          </div>
          <div className="flex justify-between items-center py-2 border-b border-slate-100">
            <span className="text-slate-500 text-sm">Clases detectadas</span>
            <span className="font-semibold text-slate-800">{resultado.clasesDetectadas}</span>
          </div>
          <div className="flex justify-between items-center py-2 border-b border-slate-100">
            <span className="text-slate-500 text-sm">Correos enviados</span>
            <span className="font-semibold text-green-600">{resultado.correosEnviados} ✓</span>
          </div>
          {resultado.errores?.length > 0 && (
            <div className="bg-amber-50 border border-amber-200 rounded-lg p-3 text-xs text-amber-700">
              ⚠️ {resultado.errores.length} correo(s) no pudieron enviarse. Contacta al administrador.
            </div>
          )}
          <button
            onClick={onNueva}
            className="w-full mt-4 bg-[#1e3a5f] text-white font-semibold py-3 rounded-xl hover:bg-[#2d5a8e] transition text-sm"
          >
            Nueva solicitud
          </button>
        </div>
      </div>
    </div>
  )
}
