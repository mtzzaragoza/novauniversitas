'use client'
import { useState } from 'react'

export interface Campo {
  key: string
  label: string
  type?: 'text' | 'email' | 'select'
  options?: { value: string; label: string }[]
  required?: boolean
  readOnly?: boolean
}

interface Props {
  titulo: string
  icono: string
  datos: any[]
  campos: Campo[]
  entidad: string
  onGuardar: (datos: any) => Promise<void>
  onEliminar: (id: number) => Promise<void>
  columnas: { key: string; label: string; render?: (row: any) => string }[]
}

export default function CrudTabla({ titulo, icono, datos, campos, entidad, onGuardar, onEliminar, columnas }: Props) {
  const [showModal, setShowModal] = useState(false)
  const [editando, setEditando] = useState<any | null>(null)
  const [form, setForm] = useState<Record<string, string>>({})
  const [cargando, setCargando] = useState(false)
  const [error, setError] = useState('')
  const [confirmDelete, setConfirmDelete] = useState<number | null>(null)

  function abrirNuevo() {
    setEditando(null)
    setForm({})
    setError('')
    setShowModal(true)
  }

  function abrirEditar(row: any) {
  setEditando(row)
  const f: Record<string, string> = {}
  campos.forEach(c => {
    if (c.key === 'correo') {
      // Siempre tomar el email directo del usuario, no de relaciones
      f['correo'] = row['email'] ?? ''
    } else if (c.key === 'campusId') {
      f['campusId'] = row['campusId'] ? String(row['campusId']) : ''
    } else if (c.key === 'carreraId') {
      f['carreraId'] = row['carreraId'] ? String(row['carreraId']) : ''
    } else {
      f[c.key] = row[c.key] !== undefined ? String(row[c.key]) : ''
    }
  })
  setForm(f)
  setError('')
  setShowModal(true)
}
     

  async function handleGuardar() {
    setCargando(true)
    setError('')
    try {
      await onGuardar({ entidad, ...(editando ? { id: editando.id } : {}), ...form })
      setShowModal(false)
    } catch (e: any) {
      setError(e.message || 'Error al guardar')
    } finally {
      setCargando(false)
    }
  }

  async function handleEliminar(id: number) {
    setCargando(true)
    try { await onEliminar(id) } finally { setCargando(false); setConfirmDelete(null) }
  }

  return (
    <div className="bg-white rounded-xl shadow-sm overflow-hidden">
      {/* Header */}
      <div className="px-6 py-4 border-b border-slate-100 flex items-center justify-between">
        <h3 className="font-bold text-slate-800 flex items-center gap-2">
          <span>{icono}</span> {titulo}
          <span className="bg-slate-100 text-slate-500 text-xs px-2 py-0.5 rounded-full ml-1">{datos.length}</span>
        </h3>
        <button
          onClick={abrirNuevo}
          className="bg-[#1e3a5f] text-white text-sm px-4 py-2 rounded-lg hover:bg-[#2d5a8e] transition"
        >
          + Agregar
        </button>
      </div>

      {/* Tabla */}
      {datos.length === 0 ? (
        <div className="px-6 py-8 text-center text-slate-400 text-sm">Sin registros aún.</div>
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="bg-slate-50 text-slate-500 text-xs uppercase tracking-wide">
                {columnas.map(c => <th key={c.key} className="px-6 py-3 text-left">{c.label}</th>)}
                <th className="px-6 py-3 text-center">Acciones</th>
              </tr>
            </thead>
            <tbody>
              {datos.map((row, i) => (
                <tr key={row.id ?? i} className={i % 2 === 0 ? 'bg-white' : 'bg-slate-50'}>
                  {columnas.map(c => (
                    <td key={c.key} className="px-6 py-3 text-slate-700">
                      {c.render ? c.render(row) : (row[c.key] ?? '—')}
                    </td>
                  ))}
                  <td className="px-6 py-3 text-center">
                    <div className="flex items-center justify-center gap-2">
                      <button onClick={() => abrirEditar(row)} className="text-blue-600 hover:underline text-xs">Editar</button>
                      <span className="text-slate-300">|</span>
                      <button onClick={() => setConfirmDelete(row.id)} className="text-red-500 hover:underline text-xs">Eliminar</button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {/* Modal edición */}
      {showModal && (
        <div className="fixed inset-0 bg-black/40 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-2xl shadow-2xl w-full max-w-md">
            <div className="px-6 py-5 border-b border-slate-100">
              <h4 className="font-bold text-[#1e3a5f]">{editando ? 'Editar registro' : 'Nuevo registro'}</h4>
            </div>
            <div className="px-6 py-5 space-y-4">
              {campos.map(c => (
                <div key={c.key}>
                  <label className="block text-sm font-medium text-slate-700 mb-1">{c.label}{c.required && <span className="text-red-500 ml-1">*</span>}</label>
                  {c.type === 'select' ? (
                    <select
                      value={form[c.key] ?? ''}
                      onChange={e => setForm(f => ({ ...f, [c.key]: e.target.value }))}
                      className="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-[#1e3a5f]"
                    >
                      <option value="">Selecciona...</option>
                      {c.options?.map(o => <option key={o.value} value={o.value}>{o.label}</option>)}
                    </select>
                  ) : (
                    <input
                      type={c.type ?? 'text'}
                      value={form[c.key] ?? ''}
                      onChange={e => setForm(f => ({ ...f, [c.key]: e.target.value }))}
                      readOnly={c.readOnly}
                      className="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-[#1e3a5f] disabled:bg-slate-50"
                    />
                  )}
                </div>
              ))}
              {error && <p className="text-red-500 text-sm">{error}</p>}
            </div>
            <div className="px-6 py-4 border-t border-slate-100 flex gap-3 justify-end">
              <button onClick={() => setShowModal(false)} className="px-4 py-2 text-sm text-slate-600 hover:text-slate-800">Cancelar</button>
              <button
                onClick={handleGuardar}
                disabled={cargando}
                className="bg-[#1e3a5f] text-white px-5 py-2 rounded-lg text-sm hover:bg-[#2d5a8e] disabled:opacity-60 transition"
              >
                {cargando ? 'Guardando...' : 'Guardar'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Confirm delete */}
      {confirmDelete !== null && (
        <div className="fixed inset-0 bg-black/40 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-2xl shadow-2xl w-full max-w-sm p-6 text-center">
            <div className="text-4xl mb-3">⚠️</div>
            <h4 className="font-bold text-slate-800 mb-2">¿Eliminar registro?</h4>
            <p className="text-slate-500 text-sm mb-5">Esta acción lo marcará como inactivo en el sistema.</p>
            <div className="flex gap-3 justify-center">
              <button onClick={() => setConfirmDelete(null)} className="px-5 py-2 text-sm text-slate-600 border border-slate-300 rounded-lg hover:bg-slate-50">Cancelar</button>
              <button onClick={() => handleEliminar(confirmDelete)} disabled={cargando} className="px-5 py-2 text-sm bg-red-600 text-white rounded-lg hover:bg-red-700 disabled:opacity-60 transition">
                {cargando ? 'Eliminando...' : 'Sí, eliminar'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
