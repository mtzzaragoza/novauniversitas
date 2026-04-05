'use client'
import { useEffect, useState, useCallback } from 'react'

type Usuario = {
  id: string
  nombre: string
  email: string
  rol: string
  activo: boolean
  campus?: { nombre: string }
  carrera?: { nombre: string }
  _clases?: number
}

export default function UsuariosPage() {
  const [usuarios, setUsuarios] = useState<Usuario[]>([])
  const [filtrados, setFiltrados] = useState<Usuario[]>([])
  const [busqueda, setBusqueda] = useState('')
  const [filtroRol, setFiltroRol] = useState('TODOS')
  const [cargando, setCargando] = useState(true)
  const [modal, setModal] = useState<Usuario | null>(null)
  const [modalClases, setModalClases] = useState<any[] | null>(null)
  const [form, setForm] = useState<Record<string, string>>({})
  const [carreras, setCarreras] = useState<any[]>([])
  const [campus, setCampus] = useState<any[]>([])
  const [guardando, setGuardando] = useState(false)
  const [error, setError] = useState('')
  const [confirmDelete, setConfirmDelete] = useState<string | null>(null)

  useEffect(() => { cargarTodo() }, [])

  async function cargarTodo() {
    setCargando(true)
    const [titulares, asistentes, admins, cars, camps] = await Promise.all([
      fetch('/api/admin/usuarios?tipo=titular').then(r => r.json()),
      fetch('/api/admin/usuarios?tipo=asistente').then(r => r.json()),
      fetch('/api/admin/usuarios?tipo=admin').then(r => r.json()),
      fetch('/api/admin/usuarios?tipo=carrera').then(r => r.json()),
      fetch('/api/campus').then(r => r.json()),
    ])
    const todos = [
      ...(Array.isArray(titulares) ? titulares : []),
      ...(Array.isArray(asistentes) ? asistentes : []),
      ...(Array.isArray(admins) ? admins : []),
    ].sort((a, b) => a.nombre.localeCompare(b.nombre))
    setUsuarios(todos)
    setFiltrados(todos)
    setCarreras(Array.isArray(cars) ? cars : [])
    setCampus(Array.isArray(camps) ? camps : [])
    setCargando(false)
  }

  useEffect(() => {
    let r = usuarios
    if (busqueda) {
      const b = busqueda.toLowerCase()
      r = r.filter(u => u.nombre.toLowerCase().includes(b) || u.email.toLowerCase().includes(b))
    }
    if (filtroRol !== 'TODOS') r = r.filter(u => u.rol === filtroRol)
    setFiltrados(r)
  }, [busqueda, filtroRol, usuarios])

  function abrirEditar(u: Usuario) {
    setModal(u)
    setModalClases(null)
    setForm({
      nombre: u.nombre,
      correo: u.email,
      rol: u.rol,
      campusId: u.campus ? String(campus.find(c => c.nombre === u.campus?.nombre)?.id ?? '') : '',
      carreraId: u.carrera ? String(carreras.find(c => c.nombre === u.carrera?.nombre)?.id ?? '') : '',
      activo: String(u.activo),
    })
    setError('')
  }

  function abrirNuevo() {
    setModal({ id: '', nombre: '', email: '', rol: 'ASISTENTE', activo: true })
    setModalClases(null)
    setForm({ nombre: '', correo: '', rol: 'ASISTENTE', campusId: '', carreraId: '', activo: 'true' })
    setError('')
  }

  async function verClases(u: Usuario) {
    setModal(u)
    setModalClases(null)
    const res = await fetch(`/api/admin/usuarios/clases?userId=${u.id}`)
    const d = await res.json()
    setModalClases(Array.isArray(d) ? d : [])
  }

  async function guardar() {
    setGuardando(true)
    setError('')
    try {
      const method = modal?.id ? 'PUT' : 'POST'
      const body = {
        entidad: 'usuario',
        ...(modal?.id ? { id: modal.id } : {}),
        nombre: form.nombre,
        correo: form.correo,
        rol: form.rol,
        campusId: form.campusId ? Number(form.campusId) : null,
        carreraId: form.carreraId ? Number(form.carreraId) : null,
        activo: form.activo === 'true',
      }
      const res = await fetch('/api/admin/usuarios', {
        method,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(body),
      })
      if (!res.ok) { const e = await res.json(); throw new Error(e.error) }
      setModal(null)
      await cargarTodo()
    } catch (e: any) {
      setError(e.message)
    } finally {
      setGuardando(false)
    }
  }

  async function eliminar(id: string) {
    await fetch(`/api/admin/usuarios?entidad=usuario&id=${id}`, { method: 'DELETE' })
    setConfirmDelete(null)
    await cargarTodo()
  }

  const rolColor: Record<string, string> = {
    TITULAR: 'bg-blue-100 text-blue-700',
    ASISTENTE: 'bg-green-100 text-green-700',
    ADMIN: 'bg-purple-100 text-purple-700',
  }

  return (
    <div className="p-6">
      <div className="flex items-center justify-between mb-6">
        <div>
          <h2 className="text-2xl font-bold text-[#1e3a5f]">Gestión de Usuarios</h2>
          <p className="text-slate-500 text-sm mt-0.5">{usuarios.length} usuarios registrados</p>
        </div>
        <button onClick={abrirNuevo}
          className="bg-[#1e3a5f] text-white px-5 py-2.5 rounded-xl text-sm font-semibold hover:bg-[#2d5a8e] transition">
          + Nuevo usuario
        </button>
      </div>

      {/* Filtros */}
      <div className="flex gap-3 mb-5 flex-wrap">
        <div className="flex-1 min-w-[200px]">
          <input
            type="text"
            placeholder="🔍 Buscar por nombre o correo..."
            value={busqueda}
            onChange={e => setBusqueda(e.target.value)}
            className="w-full border border-slate-300 rounded-xl px-4 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-[#1e3a5f]"
          />
        </div>
        {['TODOS','TITULAR','ASISTENTE','ADMIN'].map(r => (
          <button key={r} onClick={() => setFiltroRol(r)}
            className={`px-4 py-2 rounded-xl text-sm font-medium transition ${filtroRol === r ? 'bg-[#1e3a5f] text-white' : 'bg-white border border-slate-300 text-slate-600 hover:bg-slate-50'}`}>
            {r === 'TODOS' ? `Todos (${usuarios.length})` : `${r} (${usuarios.filter(u => u.rol === r).length})`}
          </button>
        ))}
      </div>

      {/* Tabla */}
      <div className="bg-white rounded-2xl shadow-sm overflow-hidden border border-slate-200">
        {cargando ? (
          <div className="py-16 text-center text-slate-400 animate-pulse">Cargando usuarios...</div>
        ) : filtrados.length === 0 ? (
          <div className="py-16 text-center text-slate-400">No se encontraron usuarios</div>
        ) : (
          <table className="w-full text-sm">
            <thead>
              <tr className="bg-slate-50 text-slate-500 text-xs uppercase tracking-wide border-b border-slate-200">
                <th className="px-5 py-3 text-left">Nombre</th>
                <th className="px-5 py-3 text-left">Correo</th>
                <th className="px-5 py-3 text-left">Rol</th>
                <th className="px-5 py-3 text-left">Campus</th>
                <th className="px-5 py-3 text-left">Carrera</th>
                <th className="px-5 py-3 text-left">Estado</th>
                <th className="px-5 py-3 text-center">Acciones</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {filtrados.map(u => (
                <tr key={u.id} className={`hover:bg-slate-50 transition ${!u.activo ? 'opacity-50' : ''}`}>
                  <td className="px-5 py-3 font-medium text-slate-800">{u.nombre}</td>
                  <td className="px-5 py-3 text-slate-500 text-xs">{u.email}</td>
                  <td className="px-5 py-3">
                    <span className={`px-2.5 py-1 rounded-full text-xs font-semibold ${rolColor[u.rol] ?? 'bg-slate-100 text-slate-600'}`}>
                      {u.rol}
                    </span>
                  </td>
                  <td className="px-5 py-3 text-slate-500 text-xs">{u.campus?.nombre ?? '—'}</td>
                  <td className="px-5 py-3 text-slate-500 text-xs max-w-[180px] truncate">{u.carrera?.nombre ?? '—'}</td>
                  <td className="px-5 py-3">
                    <span className={`text-xs font-medium ${u.activo ? 'text-green-600' : 'text-red-400'}`}>
                      {u.activo ? '✅ Activo' : '❌ Inactivo'}
                    </span>
                  </td>
                  <td className="px-5 py-3">
                    <div className="flex items-center justify-center gap-2">
                      <button onClick={() => verClases(u)}
                        className="text-slate-400 hover:text-[#1e3a5f] transition text-xs" title="Ver clases">📚</button>
                      <button onClick={() => abrirEditar(u)}
                        className="text-blue-500 hover:text-blue-700 text-xs font-medium">Editar</button>
                      <button onClick={() => setConfirmDelete(u.id)}
                        className="text-red-400 hover:text-red-600 text-xs font-medium">Eliminar</button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>

      {/* Modal editar/crear */}
      {modal !== null && (
        <div className="fixed inset-0 bg-black/40 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-2xl shadow-2xl w-full max-w-lg">
            <div className="px-6 py-5 border-b border-slate-100 flex items-center justify-between">
              <h3 className="font-bold text-[#1e3a5f] text-lg">
                {modalClases !== null ? `Clases de ${modal.nombre}` : modal.id ? 'Editar usuario' : 'Nuevo usuario'}
              </h3>
              <button onClick={() => setModal(null)} className="text-slate-400 hover:text-slate-600 text-xl">×</button>
            </div>

            {modalClases !== null ? (
              <div className="px-6 py-5 max-h-[400px] overflow-y-auto">
                {modalClases.length === 0 ? (
                  <p className="text-slate-400 text-sm text-center py-8">No tiene clases asignadas en el horario.</p>
                ) : (
                  <table className="w-full text-xs">
                    <thead>
                      <tr className="bg-slate-50 text-slate-500 uppercase tracking-wide">
                        <th className="px-3 py-2 text-left">Materia</th>
                        <th className="px-3 py-2 text-left">Día</th>
                        <th className="px-3 py-2 text-left">Hora</th>
                        <th className="px-3 py-2 text-left">Semestre</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {modalClases.map((c: any) => (
                        <tr key={c.id}>
                          <td className="px-3 py-2 font-medium">{c.materia}</td>
                          <td className="px-3 py-2 capitalize">{c.diaSemana}</td>
                          <td className="px-3 py-2">{c.horaInicio}</td>
                          <td className="px-3 py-2 text-slate-400">{c.semestre}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                )}
              </div>
            ) : (
              <div className="px-6 py-5 space-y-4">
                <div className="grid grid-cols-2 gap-4">
                  <div className="col-span-2">
                    <label className="text-xs font-semibold text-slate-600 mb-1 block">Nombre completo *</label>
                    <input value={form.nombre} onChange={e => setForm(f => ({...f, nombre: e.target.value}))}
                      className="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-[#1e3a5f]"
                      placeholder="Ej: Dr. Juan Pérez López" />
                  </div>
                  <div className="col-span-2">
                    <label className="text-xs font-semibold text-slate-600 mb-1 block">Correo institucional *</label>
                    <input value={form.correo} onChange={e => setForm(f => ({...f, correo: e.target.value}))}
                      type="email"
                      className="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-[#1e3a5f]"
                      placeholder="nombre@novauniversitas.edu.mx" />
                  </div>
                  <div>
                    <label className="text-xs font-semibold text-slate-600 mb-1 block">Rol *</label>
                    <select value={form.rol} onChange={e => setForm(f => ({...f, rol: e.target.value}))}
                      className="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-[#1e3a5f]">
                      <option value="TITULAR">Titular</option>
                      <option value="ASISTENTE">Asistente</option>
                      <option value="ADMIN">Admin</option>
                    </select>
                  </div>
                  <div>
                    <label className="text-xs font-semibold text-slate-600 mb-1 block">Estado</label>
                    <select value={form.activo} onChange={e => setForm(f => ({...f, activo: e.target.value}))}
                      className="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-[#1e3a5f]">
                      <option value="true">Activo</option>
                      <option value="false">Inactivo</option>
                    </select>
                  </div>
                  <div>
                    <label className="text-xs font-semibold text-slate-600 mb-1 block">Campus</label>
                    <select value={form.campusId} onChange={e => setForm(f => ({...f, campusId: e.target.value}))}
                      className="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-[#1e3a5f]">
                      <option value="">Sin asignar</option>
                      {campus.map((c: any) => <option key={c.id} value={String(c.id)}>{c.nombre}</option>)}
                    </select>
                  </div>
                  <div>
                    <label className="text-xs font-semibold text-slate-600 mb-1 block">Carrera</label>
                    <select value={form.carreraId} onChange={e => setForm(f => ({...f, carreraId: e.target.value}))}
                      className="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-[#1e3a5f]">
                      <option value="">Sin asignar</option>
                      {carreras.map((c: any) => <option key={c.id} value={String(c.id)}>{c.nombre}</option>)}
                    </select>
                  </div>
                </div>
                {error && <p className="text-red-500 text-sm bg-red-50 px-3 py-2 rounded-lg">{error}</p>}
              </div>
            )}

            <div className="px-6 py-4 border-t border-slate-100 flex justify-end gap-3">
              <button onClick={() => setModal(null)} className="px-4 py-2 text-sm text-slate-600 hover:text-slate-800">Cancelar</button>
              {modalClases === null && (
                <button onClick={guardar} disabled={guardando}
                  className="bg-[#1e3a5f] text-white px-5 py-2 rounded-lg text-sm hover:bg-[#2d5a8e] disabled:opacity-60 transition">
                  {guardando ? 'Guardando...' : 'Guardar cambios'}
                </button>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Confirm delete */}
      {confirmDelete && (
        <div className="fixed inset-0 bg-black/40 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-2xl shadow-2xl w-full max-w-sm p-6 text-center">
            <div className="text-4xl mb-3">⚠️</div>
            <h4 className="font-bold text-slate-800 mb-2">¿Desactivar usuario?</h4>
            <p className="text-slate-500 text-sm mb-5">El usuario quedará inactivo y no podrá iniciar sesión.</p>
            <div className="flex gap-3 justify-center">
              <button onClick={() => setConfirmDelete(null)} className="px-5 py-2 text-sm border border-slate-300 rounded-lg hover:bg-slate-50">Cancelar</button>
              <button onClick={() => eliminar(confirmDelete)} className="px-5 py-2 text-sm bg-red-600 text-white rounded-lg hover:bg-red-700 transition">Desactivar</button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
