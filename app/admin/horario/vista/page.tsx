'use client'
import { useEffect, useState, useCallback } from 'react'

const DIAS = ['lunes', 'martes', 'miercoles', 'jueves', 'viernes']
const DIAS_LABEL: Record<string, string> = { lunes:'Lunes', martes:'Martes', miercoles:'Miércoles', jueves:'Jueves', viernes:'Viernes' }
const HORAS = ['08:00','09:00','10:00','11:00','12:00','13:00','14:00','15:00','16:00','17:00']
const COLORES = ['bg-blue-50 border-blue-300','bg-green-50 border-green-300','bg-purple-50 border-purple-300','bg-amber-50 border-amber-300','bg-rose-50 border-rose-300','bg-cyan-50 border-cyan-300','bg-indigo-50 border-indigo-300','bg-teal-50 border-teal-300']

export default function VistaHorarioPage() {
  const [clases, setClases] = useState<any[]>([])
  const [carreras, setCarreras] = useState<any[]>([])
  const [usuarios, setUsuarios] = useState<any[]>([])
  const [carreraId, setCarreraId] = useState('')
  const [cargando, setCargando] = useState(false)
  const [editModal, setEditModal] = useState<any | null>(null)
  const [guardando, setGuardando] = useState(false)
  const [msgOk, setMsgOk] = useState('')

  useEffect(() => { cargarInicial() }, [])
  useEffect(() => { if (carreraId) cargarClases() }, [carreraId])

  async function cargarInicial() {
    const [cars, tits, asis] = await Promise.all([
      fetch('/api/admin/usuarios?tipo=carrera').then(r => r.json()),
      fetch('/api/admin/usuarios?tipo=titular').then(r => r.json()),
      fetch('/api/admin/usuarios?tipo=asistente').then(r => r.json()),
    ])
    setCarreras(Array.isArray(cars) ? cars : [])
    const todos = [...(Array.isArray(tits) ? tits : []), ...(Array.isArray(asis) ? asis : [])]
      .sort((a, b) => a.nombre.localeCompare(b.nombre))
    setUsuarios(todos)
    if (cars.length > 0) setCarreraId(String(cars[0].id))
  }

  async function cargarClases() {
    setCargando(true)
    const res = await fetch(`/api/admin/horario/vista?carreraId=${carreraId}`)
    const d = await res.json()
    setClases(Array.isArray(d) ? d : [])
    setCargando(false)
  }

  async function guardarEdicion() {
    setGuardando(true)
    try {
      const res = await fetch('/api/admin/horario/editar', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          claseId: editModal.id,
          titularId: editModal.titularId || null,
          asistentes: editModal.asistentes.map((a: any) => ({
            usuarioId: a.asistenteId,
            posicion: a.posicion,
            campusId: a.campusId,
            codigoSala: a.codigoSala || 'ST',
          })),
        }),
      })
      if (!res.ok) throw new Error('Error al guardar')
      setMsgOk('✅ Guardado correctamente')
      setTimeout(() => setMsgOk(''), 3000)
      setEditModal(null)
      await cargarClases()
    } catch (e: any) {
      alert('Error: ' + e.message)
    } finally {
      setGuardando(false)
    }
  }

  const semestres = Array.from(new Set(clases.map(c => c.semestre))).filter(Boolean).sort() as string[]

  const colorMap: Record<string, string> = {}
  let ci = 0
  function getColor(m: string) { if (!colorMap[m]) colorMap[m] = COLORES[ci++ % COLORES.length]; return colorMap[m] }

  function renderTabla(clasesDelSem: any[]) {
    const mapa: Record<string, Record<string, any>> = {}
    for (const c of clasesDelSem) {
      if (!mapa[c.horaInicio]) mapa[c.horaInicio] = {}
      mapa[c.horaInicio][c.diaSemana] = c
    }
    const horasConClases = HORAS.filter(h => mapa[h])
    if (!horasConClases.length) return null

    return (
      <div className="overflow-x-auto rounded-xl border border-slate-200 shadow-sm">
        <table className="w-full text-xs border-collapse min-w-[900px]">
          <thead>
            <tr className="bg-[#1e3a5f] text-white">
              <th className="px-3 py-2 text-left w-14">Hora</th>
              {DIAS.map(d => <th key={d} className="px-2 py-2 text-center">{DIAS_LABEL[d]}</th>)}
            </tr>
          </thead>
          <tbody>
            {horasConClases.map((hora, i) => (
              <tr key={hora} className={i % 2 === 0 ? 'bg-white' : 'bg-slate-50'}>
                <td className="px-3 py-2 font-bold text-slate-500 border-r border-slate-200 align-top whitespace-nowrap">{hora}</td>
                {DIAS.map(dia => {
                  const c = mapa[hora]?.[dia]
                  if (!c) return <td key={dia} className="px-2 py-2 border-r border-slate-100 min-w-[160px]"></td>
                  return (
                    <td key={dia} className="px-2 py-2 border-r border-slate-100 align-top min-w-[160px]">
                      <div className={`rounded-lg border p-2 ${getColor(c.materia)}`}>
                        <div className="font-bold text-slate-800 leading-tight mb-1">{c.materia}</div>
                        {c.titular
                          ? <div className="text-slate-600 text-xs">👨‍🏫 {c.titular.nombre}</div>
                          : <div className="text-red-500 text-xs font-semibold">⚠️ Sin titular</div>
                        }
                        {c.asistentes?.length > 0 && (
                          <div className="mt-1 pt-1 border-t border-black/10 space-y-0.5">
                            {c.asistentes.map((a: any, idx: number) => (
                              <div key={idx} className="text-slate-500 text-xs">
                                {['🔵','🟠','🟢'][idx] ?? '📍'} {a.asistente.nombre.split(' ').slice(1,4).join(' ')}
                              </div>
                            ))}
                          </div>
                        )}
                        <button onClick={() => setEditModal({
                          ...c,
                          titularId: c.titular?.id ?? '',
                          asistentes: c.asistentes?.length > 0 ? c.asistentes.map((a: any) => ({
                            asistenteId: a.asistente.id,
                            posicion: a.posicion,
                            campusId: a.campusId,
                            codigoSala: a.codigoSala,
                            _nombre: a.asistente.nombre,
                          })) : [{asistenteId:'',posicion:1,campusId:'',codigoSala:''},{asistenteId:'',posicion:2,campusId:'',codigoSala:''},{asistenteId:'',posicion:3,campusId:'',codigoSala:''}],
                        })}
                          className="mt-2 w-full text-center text-xs text-[#1e3a5f] hover:bg-white/60 rounded py-0.5 transition border border-[#1e3a5f]/20">
                          ✏️ Editar
                        </button>
                      </div>
                    </td>
                  )
                })}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    )
  }

  // Cargar campus para el modal
  const [campusList, setCampusList] = useState<any[]>([])
  useEffect(() => { fetch('/api/campus').then(r => r.json()).then(d => setCampusList(Array.isArray(d) ? d : [])) }, [])

  return (
    <div className="p-6">
      <div className="flex items-center justify-between mb-5">
        <h2 className="text-2xl font-bold text-[#1e3a5f]">Ver y Editar Horario</h2>
        {msgOk && <span className="text-green-600 text-sm font-semibold bg-green-50 px-4 py-2 rounded-lg">{msgOk}</span>}
      </div>

      <div className="flex gap-4 mb-6 items-end flex-wrap">
        <div>
          <label className="block text-xs font-semibold text-slate-500 mb-1">Carrera</label>
          <select value={carreraId} onChange={e => setCarreraId(e.target.value)}
            className="border border-slate-300 rounded-xl px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-[#1e3a5f]">
            {carreras.map((c: any) => <option key={c.id} value={String(c.id)}>{c.nombre}</option>)}
          </select>
        </div>
        {!cargando && clases.length > 0 && (
          <div className="flex gap-2 flex-wrap">
            <span className="bg-blue-50 border border-blue-200 text-blue-700 px-3 py-1.5 rounded-lg text-xs">📚 {clases.length} clases</span>
            <span className="bg-green-50 border border-green-200 text-green-700 px-3 py-1.5 rounded-lg text-xs">📖 {new Set(clases.map(c => c.materia)).size} materias</span>
            <span className="bg-purple-50 border border-purple-200 text-purple-700 px-3 py-1.5 rounded-lg text-xs">🗓️ {semestres.length} semestres</span>
            {clases.filter(c => !c.titular).length > 0 && (
              <span className="bg-red-50 border border-red-200 text-red-600 px-3 py-1.5 rounded-lg text-xs">⚠️ {clases.filter(c => !c.titular).length} sin titular</span>
            )}
          </div>
        )}
      </div>

      {cargando ? (
        <div className="text-center py-16 text-slate-400 animate-pulse">Cargando horario...</div>
      ) : clases.length === 0 ? (
        <div className="bg-amber-50 border border-amber-200 rounded-xl p-8 text-center">
          <p className="text-amber-700 font-semibold">No hay clases para esta carrera</p>
          <a href="/admin/horario" className="text-sm text-amber-600 hover:underline mt-2 block">Ir a Cargar Horario →</a>
        </div>
      ) : (
        <div className="space-y-8">
          {semestres.map(sem => {
            const clasesDelSem = clases.filter(c => c.semestre === sem)
            const sinTitular = clasesDelSem.filter(c => !c.titular).length
            return (
              <div key={sem}>
                <div className="flex items-center gap-3 mb-3">
                  <div className="h-px flex-1 bg-slate-200"></div>
                  <div className="flex items-center gap-2 bg-[#1e3a5f] text-white px-4 py-1.5 rounded-full text-sm font-semibold">
                    <span>{sem}</span>
                    <span className="bg-white/20 px-2 py-0.5 rounded-full text-xs">{new Set(clasesDelSem.map(c => c.materia)).size} materias</span>
                    {sinTitular > 0 && <span className="bg-red-500/80 px-2 py-0.5 rounded-full text-xs">⚠️ {sinTitular} sin titular</span>}
                  </div>
                  <div className="h-px flex-1 bg-slate-200"></div>
                </div>
                {renderTabla(clasesDelSem)}
              </div>
            )
          })}
        </div>
      )}

      <div className="mt-4 flex gap-4 text-xs text-slate-400 flex-wrap border-t border-slate-100 pt-4">
        <span>🔵 San Jacinto</span><span>🟠 Juxtlahuaca</span><span>🟢 Nopala</span>
        <span>Haz clic en ✏️ <strong>Editar</strong> en cualquier clase para asignar titular y asistentes</span>
      </div>

      {/* Modal de edición de clase */}
      {editModal && (
        <div className="fixed inset-0 bg-black/40 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-2xl shadow-2xl w-full max-w-lg max-h-[90vh] overflow-y-auto">
            <div className="px-6 py-5 border-b border-slate-100 sticky top-0 bg-white">
              <h3 className="font-bold text-[#1e3a5f]">{editModal.materia}</h3>
              <p className="text-slate-400 text-xs mt-0.5 capitalize">{editModal.diaSemana} · {editModal.horaInicio} – {editModal.horaFin} · {editModal.semestre}</p>
            </div>
            <div className="px-6 py-5 space-y-5">
              {/* Titular */}
              <div>
                <label className="text-xs font-bold text-slate-700 mb-2 block uppercase tracking-wide">👨‍🏫 Profesor Titular</label>
                <select value={editModal.titularId}
                  onChange={e => setEditModal((m: any) => ({...m, titularId: e.target.value}))}
                  className="w-full border border-slate-300 rounded-xl px-3 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-[#1e3a5f]">
                  <option value="">— Sin titular (clase presencial) —</option>
                  {usuarios.map((u: any) => (
                    <option key={u.id} value={u.id}>{u.nombre}</option>
                  ))}
                </select>
              </div>

              {/* Asistentes */}
              <div>
                <label className="text-xs font-bold text-slate-700 mb-2 block uppercase tracking-wide">🏫 Asistentes de Sala</label>
                <div className="space-y-3">
                  {[0,1,2].map(idx => {
                    const a = editModal.asistentes[idx] ?? {asistenteId:'',posicion:idx+1,campusId:'',codigoSala:''}
                    const campusLabel = ['🔵 San Jacinto','🟠 Juxtlahuaca','🟢 Nopala'][idx]
                    return (
                      <div key={idx} className="bg-slate-50 rounded-xl p-3">
                        <p className="text-xs font-semibold text-slate-500 mb-2">{campusLabel}</p>
                        <div className="flex gap-2">
                          <select value={a.asistenteId}
                            onChange={e => {
                              const newAs = [...editModal.asistentes]
                              newAs[idx] = {...(newAs[idx] ?? {posicion:idx+1,codigoSala:'ST'}), asistenteId: e.target.value, posicion: idx+1, campusId: campusList[idx]?.id ?? ''}
                              setEditModal((m: any) => ({...m, asistentes: newAs}))
                            }}
                            className="flex-1 border border-slate-300 rounded-lg px-2 py-2 text-xs focus:outline-none focus:ring-2 focus:ring-[#1e3a5f]">
                            <option value="">— Sin asistente —</option>
                            {usuarios.map((u: any) => (
                              <option key={u.id} value={u.id}>{u.nombre}</option>
                            ))}
                          </select>
                          <input value={a.codigoSala || ''}
                            onChange={e => {
                              const newAs = [...editModal.asistentes]
                              newAs[idx] = {...(newAs[idx] ?? {posicion:idx+1,asistenteId:''}), codigoSala: e.target.value}
                              setEditModal((m: any) => ({...m, asistentes: newAs}))
                            }}
                            placeholder="Sala (ej: A4E2)"
                            className="w-24 border border-slate-300 rounded-lg px-2 py-2 text-xs focus:outline-none focus:ring-2 focus:ring-[#1e3a5f]" />
                        </div>
                      </div>
                    )
                  })}
                </div>
              </div>
            </div>
            <div className="px-6 py-4 border-t border-slate-100 flex justify-end gap-3 sticky bottom-0 bg-white">
              <button onClick={() => setEditModal(null)} className="px-4 py-2 text-sm text-slate-600 hover:text-slate-800">Cancelar</button>
              <button onClick={guardarEdicion} disabled={guardando}
                className="bg-[#1e3a5f] text-white px-5 py-2 rounded-xl text-sm hover:bg-[#2d5a8e] disabled:opacity-60 transition">
                {guardando ? 'Guardando...' : '💾 Guardar cambios'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
