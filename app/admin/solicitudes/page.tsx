'use client'
import { useEffect, useState } from 'react'

export default function SolicitudesAdminPage() {
  const [solicitudes, setSolicitudes] = useState<any[]>([])
  const [total, setTotal] = useState(0)
  const [page, setPage] = useState(1)
  const [cargando, setCargando] = useState(true)

  async function cargar(p: number) {
    setCargando(true)
    const res = await fetch(`/api/admin/solicitudes?page=${p}`)
    const d = await res.json()
    setSolicitudes(d.solicitudes ?? [])
    setTotal(d.total ?? 0)
    setCargando(false)
  }

  useEffect(() => { cargar(page) }, [page])

  const totalPages = Math.ceil(total / 20)

  return (
    <div className="p-8">
      <h2 className="text-2xl font-bold text-[#1e3a5f] mb-6">
        Historial de Solicitudes
        <span className="ml-3 bg-slate-100 text-slate-500 text-sm px-3 py-1 rounded-full font-normal">{total} total</span>
      </h2>

      <div className="bg-white rounded-xl shadow-sm overflow-hidden">
        {cargando ? (
          <div className="py-12 text-center text-slate-400">Cargando...</div>
        ) : solicitudes.length === 0 ? (
          <div className="py-12 text-center text-slate-400">No hay solicitudes.</div>
        ) : (
          <>
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="bg-slate-50 text-slate-500 text-xs uppercase tracking-wide">
                    <th className="px-6 py-3 text-left">#</th>
                    <th className="px-6 py-3 text-left">Docente</th>
                    <th className="px-6 py-3 text-left">Campus</th>
                    <th className="px-6 py-3 text-left">Tipo</th>
                    <th className="px-6 py-3 text-left">Fecha permiso</th>
                    <th className="px-6 py-3 text-left">Horario</th>
                    <th className="px-6 py-3 text-left">Justificación</th>
                    <th className="px-6 py-3 text-left">Enviado</th>
                  </tr>
                </thead>
                <tbody>
                  {solicitudes.map((s: any, i: number) => (
                    <tr key={s.id} className={i % 2 === 0 ? 'bg-white' : 'bg-slate-50'}>
                      <td className="px-6 py-3 font-mono text-slate-400 text-xs">#{s.id}</td>
                      <td className="px-6 py-3 font-medium text-slate-800">{s.solicitante?.nombre}</td>
                      <td className="px-6 py-3 text-slate-500">{s.solicitante?.campus?.nombre ?? '—'}</td>
                      <td className="px-6 py-3">
                        <span className={`px-2 py-0.5 rounded-full text-xs font-medium ${
                          s.tipo === 'AUSENCIA' ? 'bg-red-100 text-red-700' : 'bg-amber-100 text-amber-700'
                        }`}>
                          {s.tipo === 'AUSENCIA' ? 'Ausencia' : 'Tarde/Temprano'}
                        </span>
                      </td>
                      <td className="px-6 py-3 text-slate-600">
                        {new Date(s.fechaInicio).toLocaleDateString('es-MX')}
                        {s.fechaFin && s.fechaFin !== s.fechaInicio && ` – ${new Date(s.fechaFin).toLocaleDateString('es-MX')}`}
                      </td>
                      <td className="px-6 py-3 text-slate-500 text-xs">
                        {s.todoElDia ? 'Todo el día' : `${s.horaInicio} – ${s.horaFin}`}
                      </td>
                      <td className="px-6 py-3 text-slate-600 max-w-xs truncate" title={s.justificacion}>
                        {s.justificacion}
                      </td>
                      <td className="px-6 py-3 text-slate-400 text-xs">
                        {new Date(s.createdAt).toLocaleDateString('es-MX')} {new Date(s.createdAt).toLocaleTimeString('es-MX', { hour: '2-digit', minute: '2-digit' })}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            {/* Paginación */}
            {totalPages > 1 && (
              <div className="px-6 py-4 border-t border-slate-100 flex items-center justify-between">
                <span className="text-sm text-slate-500">Página {page} de {totalPages}</span>
                <div className="flex gap-2">
                  <button onClick={() => setPage(p => Math.max(1, p - 1))} disabled={page === 1}
                    className="px-3 py-1.5 text-sm border border-slate-300 rounded-lg disabled:opacity-40 hover:bg-slate-50 transition">
                    ← Anterior
                  </button>
                  <button onClick={() => setPage(p => Math.min(totalPages, p + 1))} disabled={page === totalPages}
                    className="px-3 py-1.5 text-sm border border-slate-300 rounded-lg disabled:opacity-40 hover:bg-slate-50 transition">
                    Siguiente →
                  </button>
                </div>
              </div>
            )}
          </>
        )}
      </div>
    </div>
  )
}
