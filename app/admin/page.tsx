import { prisma } from '@/lib/db'

export default async function AdminPage() {
  const [titulares, asistentes, solicitudes] = await Promise.all([
    prisma.user.count({ where: { rol: 'TITULAR', activo: true } }),
    prisma.user.count({ where: { rol: 'ASISTENTE', activo: true } }),
    prisma.solicitud.count(),
  ])
  const recientes = await prisma.solicitud.findMany({
    take: 5,
    orderBy: { createdAt: 'desc' },
    include: { solicitante: { include: { campus: true } } },
  })

  return (
    <div className="p-8">
      <h2 className="text-2xl font-bold text-[#1e3a5f] mb-6">Resumen General</h2>

      {/* Stats */}
      <div className="grid grid-cols-3 gap-4 mb-8">
        {[
          { label: 'Profesores Titulares', value: titulares, color: 'bg-blue-600', icon: '👨‍🏫' },
          { label: 'Profesores Asistentes', value: asistentes, color: 'bg-indigo-600', icon: '👩‍🏫' },
          { label: 'Solicitudes Totales', value: solicitudes, color: 'bg-emerald-600', icon: '📋' },
        ].map(s => (
          <div key={s.label} className="bg-white rounded-xl p-6 shadow-sm flex items-center gap-4">
            <div className={`${s.color} w-12 h-12 rounded-xl flex items-center justify-center text-2xl`}>
              {s.icon}
            </div>
            <div>
              <p className="text-3xl font-bold text-slate-800">{s.value}</p>
              <p className="text-slate-500 text-sm">{s.label}</p>
            </div>
          </div>
        ))}
      </div>

      {/* Solicitudes recientes */}
      <div className="bg-white rounded-xl shadow-sm overflow-hidden">
        <div className="px-6 py-4 border-b border-slate-100">
          <h3 className="font-bold text-slate-800">Solicitudes Recientes</h3>
        </div>
        {recientes.length === 0 ? (
          <div className="px-6 py-8 text-center text-slate-400 text-sm">
            No hay solicitudes aún.
          </div>
        ) : (
          <table className="w-full text-sm">
            <thead>
              <tr className="bg-slate-50 text-slate-500 text-xs uppercase tracking-wide">
                <th className="px-6 py-3 text-left">Docente</th>
                <th className="px-6 py-3 text-left">Campus</th>
                <th className="px-6 py-3 text-left">Tipo</th>
                <th className="px-6 py-3 text-left">Fecha permiso</th>
                <th className="px-6 py-3 text-left">Enviado</th>
              </tr>
            </thead>
            <tbody>
              {recientes.map((s: any, i: number) => (
                <tr key={s.id} className={i % 2 === 0 ? 'bg-white' : 'bg-slate-50'}>
                  <td className="px-6 py-3 font-medium text-slate-800">{s.solicitante.nombre}</td>
                  <td className="px-6 py-3 text-slate-500">{s.solicitante.campus?.nombre ?? '—'}</td>
                  <td className="px-6 py-3">
                    <span className={`px-2 py-0.5 rounded-full text-xs font-medium ${
                      s.tipo === 'AUSENCIA' ? 'bg-red-100 text-red-700' : 'bg-amber-100 text-amber-700'
                    }`}>
                      {s.tipo === 'AUSENCIA' ? 'Ausencia' : 'Tarde/Temprano'}
                    </span>
                  </td>
                  <td className="px-6 py-3 text-slate-500">{new Date(s.fechaInicio).toLocaleDateString('es-MX')}</td>
                  <td className="px-6 py-3 text-slate-400 text-xs">{new Date(s.createdAt).toLocaleDateString('es-MX')}</td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
    </div>
  )
}
